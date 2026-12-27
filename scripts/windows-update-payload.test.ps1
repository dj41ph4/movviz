# Reversible replacement of the program, on real files in a temporary folder:
# locked file, running program, interruption at every step. The Windows service
# is faked, nothing is installed on the computer that runs these tests.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\packaging\windows\installer\payload.ps1')
$root = Join-Path ([IO.Path]::GetTempPath()) ('movviz-payload-qa-' + [guid]::NewGuid())
$realMove = ${function:Move-PayloadPart}
$realStart = ${function:Start-MovvizService}
$script:passed = 0
$script:events = New-Object Collections.ArrayList
$script:answers = $true
$script:stopAtMove = 0

function Stop-MovvizService { [void]$script:events.Add('stop'); Stop-MovvizProcesses }
function Start-MovvizService { [void]$script:events.Add('start') }
function Set-DisplayedVersion([string]$Version) { $script:displayed = $Version } # never the registry here
function Wait-MovvizVersion([string]$Version) { return $script:answers }
function Move-PayloadPart([string]$From, [string]$To, [int]$TimeoutSeconds) {
    if ($script:stopAtMove -gt 0) {
        $script:stopAtMove--
        if ($script:stopAtMove -eq 0) { throw 'POWER CUT' }
    }
    & $realMove $From $To $TimeoutSeconds
}

function New-Program([string]$Base, [string]$Version, [string]$Port = '9810') {
    foreach ($folder in 'service', 'runtime\ffmpeg', 'app\engine\src', 'app\.next\server') { [void][IO.Directory]::CreateDirectory((Join-Path $Base $folder)) }
    [IO.File]::WriteAllText((Join-Path $Base 'app\package.json'), "{`"version`":`"$Version`"}")
    [IO.File]::WriteAllText((Join-Path $Base 'service\movviz-service.xml'), "<service>`r`n  <!-- comment -->`r`n  <env name=`"PORT`" value=`"$Port`"/>`r`n  <env name=`"MOVVIZ_DATA_DIR`" value=`"%ProgramData%\Movviz\data`"/>`r`n  <env name=`"NODE_ENV`" value=`"production`"/>`r`n</service>")
    foreach ($file in 'service\movviz-service.exe', 'runtime\node.exe', 'app\server.js', 'app\engine\src\index.mjs', "app\.next\server\only-$Version.js") { [IO.File]::WriteAllText((Join-Path $Base $file), "$file $Version") }
    Copy-Item "$env:SystemRoot\System32\PING.EXE" (Join-Path $Base 'runtime\ffmpeg\ffmpeg.exe')
}
function Get-Picture {
    (Get-ChildItem -LiteralPath $InstallDirectory -Recurse -File | Where-Object { $_.FullName -notlike "$InstallDirectory\new\*" } | Sort-Object FullName |
        ForEach-Object { $_.FullName.Substring($InstallDirectory.Length) + '=' + (Get-Item -LiteralPath $_.FullName).Length }) -join "`n"
}
function Start-Case([string]$Name) {
    $script:InstallDirectory = Join-Path $root $Name
    $script:StateDirectory = Join-Path $InstallDirectory 'state'
    $script:events.Clear(); $script:displayed = ''; $script:answers = $true; $script:stopAtMove = 0
    New-Program $InstallDirectory '1.0.0'
    New-Program (Join-Path $InstallDirectory 'new') '1.0.1'
}
function Assert([bool]$Condition, [string]$Message) { if (-not $Condition) { throw "FAIL: $Message" } }
function Assert-Installed([string]$Case) {
    Assert ((Get-PayloadVersion $InstallDirectory) -ceq '1.0.1') "$Case : new version in place"
    Assert (Test-Payload $InstallDirectory) "$Case : complete program"
    Assert (-not (Test-Path "$InstallDirectory\app\.next\server\only-1.0.0.js")) "$Case : no file of the old version left"
    foreach ($leftover in 'old', 'new', 'swap.json') { Assert (-not (Test-Path "$InstallDirectory\$leftover")) "$Case : $leftover cleaned" }
    $script:passed++; Write-Host "  ok - $Case"
}
function Assert-Restored([string]$Case, [string]$Before) {
    Assert ((Get-Picture) -ceq $Before) "$Case : previous program identical, file for file`n$(Get-Picture)"
    Assert (-not (Test-Path "$InstallDirectory\swap.json")) "$Case : replacement closed"
    Assert ($script:displayed -ceq '1.0.0') "$Case : Windows shows the version in place"
    Assert ($script:events[$script:events.Count - 1] -eq 'start') "$Case : service started again"
    $script:passed++; Write-Host "  ok - $Case"
}
function Start-FileHold([string]$Path, [double]$Seconds) {
    $ready = Join-Path $root ([guid]::NewGuid().ToString())
    $code = "`$f=[IO.File]::Open('$Path','Open','Read','Read'); Set-Content '$ready' 1; Start-Sleep -Milliseconds $([int]($Seconds * 1000))"
    $process = Start-Process powershell.exe -ArgumentList @('-NoProfile', '-Command', $code) -WindowStyle Hidden -PassThru
    while (-not (Test-Path $ready)) { Start-Sleep -Milliseconds 50 }
    return $process
}

try {
    Start-Case 'nominal'
    $result = Install-StagedPayload '1.0.1' 2 1
    Assert ($result.code -eq '' -and $result.previousVersion -ceq '1.0.0') 'nominal result'
    Assert (($script:events -join ',') -eq 'stop,start') 'one stop, one start'
    Assert-Installed 'plain update'

    Start-Case 'locked'
    $before = Get-Picture
    $holder = Start-FileHold "$InstallDirectory\app\engine\src\index.mjs" 60
    $result = Install-StagedPayload '1.0.1' 2 1
    Stop-Process -Id $holder.Id -Force
    Assert ($result.code -eq 'file_in_use' -and $result.restored) "locked file reported: $($result.code) $($result.detail)"
    Assert ($result.detail -like '*index.mjs*') 'the blocked file is named'
    Assert ($result.detail -match 'index\.mjs \(.+\)') "the program holding it is named: $($result.detail)"
    Assert-Restored 'file held by another program: previous version back' $before

    Start-Case 'brief'
    $holder = Start-FileHold "$InstallDirectory\app\engine\src\index.mjs" 3
    $result = Install-StagedPayload '1.0.1' 20 1
    Assert ($result.code -eq '') "brief lock tolerated: $($result.code) $($result.detail)"
    Assert-Installed 'file held a few seconds (antivirus): update done'

    Start-Case 'folder'
    $holder = Start-Process "$env:SystemRoot\System32\PING.EXE" -ArgumentList '-n 60 127.0.0.1' -WorkingDirectory "$InstallDirectory\app\engine" -WindowStyle Hidden -PassThru
    $result = Install-StagedPayload '1.0.1' 5 1
    Stop-Process -Id $holder.Id -Force
    Assert ($result.code -eq '') "folder in use tolerated: $($result.code) $($result.detail)"
    Assert-Installed 'console opened in the program folder: update done'

    Start-Case 'running'
    $process = Start-Process "$InstallDirectory\runtime\ffmpeg\ffmpeg.exe" -ArgumentList '-n 60 127.0.0.1' -WindowStyle Hidden -PassThru
    $result = Install-StagedPayload '1.0.1' 5 1
    Assert ($result.code -eq '') "own process tolerated: $($result.code) $($result.detail)"
    Assert ($process.HasExited) 'leftover ffmpeg stopped'
    Assert-Installed 'ffmpeg still running: update done'

    Start-Case 'broken'
    $before = Get-Picture
    $script:answers = $false
    $result = Install-StagedPayload '1.0.1' 2 1
    Assert ($result.code -eq 'start_failed' -and $result.restored) 'broken version reported'
    Assert-Restored 'new version never answers: previous version back' $before

    Start-Case 'incomplete'
    $before = Get-Picture
    Remove-Item "$InstallDirectory\new\runtime\node.exe"
    $result = Install-StagedPayload '1.0.1' 2 1
    Assert ($result.code -eq 'payload_incomplete' -and $result.restored) 'incomplete copy refused'
    Assert ($script:events.Count -eq 0) 'Movviz was never stopped'
    Assert ((Get-Picture) -ceq $before) 'nothing touched'
    Assert ($script:displayed -ceq '1.0.0') 'Windows shows the version in place'
    $script:passed++; Write-Host '  ok - incomplete copy: nothing touched'

    foreach ($step in 1..6) {
        Start-Case "cut-$step"
        $before = Get-Picture
        $lock = ${function:Restore-PreviousPayload}
        # The process disappears: no recovery code runs in this attempt.
        function Restore-PreviousPayload { throw 'killed' }
        $script:stopAtMove = $step
        [void](Install-StagedPayload '1.0.1' 2 1)
        Set-Item function:Restore-PreviousPayload $lock
        Assert (Test-Path "$InstallDirectory\swap.json") "cut $step leaves a trace"
        Assert (Restore-InterruptedSwap) "cut $step recovered"
        Assert (-not (Restore-InterruptedSwap)) "cut $step recovered once"
        Assert-Restored "power cut at move $step of 6: previous version back" $before
    }

    Start-Case 'cut-then-install'
    $lock = ${function:Restore-PreviousPayload}
    function Restore-PreviousPayload { throw 'killed' }
    $script:stopAtMove = 4
    [void](Install-StagedPayload '1.0.1' 2 1)
    Set-Item function:Restore-PreviousPayload $lock
    Remove-Item "$InstallDirectory\new" -Recurse -Force
    New-Program "$InstallDirectory\new" '1.0.1'
    $result = Install-StagedPayload '1.0.1' 2 1
    Assert ($result.code -eq '' -and $result.previousVersion -ceq '1.0.0') "installer after a cut: $($result.code) $($result.detail)"
    Assert-Installed 'installer run again after a power cut: update done'

    Start-Case 'first'
    foreach ($name in $PayloadNames) { Remove-Item "$InstallDirectory\$name" -Recurse -Force }
    $script:answers = $false # a first start is not waited for
    $result = Install-StagedPayload '1.0.1' 2 1
    Assert ($result.code -eq '' -and $result.previousVersion -eq '') 'first installation'
    Assert-Installed 'first installation'

    Start-Case 'damaged'
    Remove-Item "$InstallDirectory\app\server.js", "$InstallDirectory\runtime" -Recurse -Force
    $result = Install-StagedPayload '1.0.1' 2 1
    Assert ($result.code -eq '') 'repair of a damaged program'
    Assert-Installed 'installation destroyed by an older updater: repaired'

    Start-Case 'settings'
    New-Program $InstallDirectory '1.0.0' '8080'
    [void](Install-StagedPayload '1.0.1' 2 1)
    $file = "$InstallDirectory\service\movviz-service.xml"
    Assert ((Get-MovvizPort) -eq 8080) 'port changed by hand kept'
    Assert ([IO.File]::ReadAllText($file).Contains('<!-- comment -->')) 'definition otherwise unchanged'
    New-Program "$InstallDirectory\new" '1.0.1'
    [void](Install-StagedPayload '1.0.1' 2 1)
    Assert ((Get-MovvizPort) -eq 8080) 'port still kept by the following update'
    Assert-Installed 'port changed by hand: kept'

    # The real start logic, with every call to Windows faked.
    $script:InstallDirectory = Join-Path $root 'service'
    $script:calls = New-Object Collections.ArrayList
    function Get-MovvizServiceState { return $script:service.Clone() }
    function Invoke-ServiceWrapper([string]$Command) { [void]$script:calls.Add($Command); if ($Command -eq 'install') { $script:service.path = "$InstallDirectory\service\movviz-service.exe" }; return 0 }
    function Set-Service { param($Name, $StartupType, $ErrorAction) [void]$script:calls.Add("set-$StartupType") }
    function Start-Service { param($Name, $ErrorAction) [void]$script:calls.Add('start'); if ($script:refuse) { throw 'refused' } }
    $own = "$InstallDirectory\service\movviz-service.exe"
    foreach ($case in @(
        @{ name = 'registered service kept'; path = $own; expected = 'start'; reason = '' },
        @{ name = 'first registration'; path = ''; expected = 'install,start'; reason = '' },
        @{ name = 'registered elsewhere'; path = 'D:\Old\service\movviz-service.exe'; expected = 'uninstall,install,start'; reason = '' },
        @{ name = 'disabled service enabled again'; path = $own; disabled = $true; expected = 'set-Automatic,start'; reason = '' },
        @{ name = 'program that stops at once'; path = $own; refuse = $true; expected = 'start'; reason = 'start_failed' },
        @{ name = 'service being removed by Windows'; path = $own; refuse = $true; deleted = $true; expected = 'start'; reason = 'service_blocked' }
    )) {
        $script:service = @{ path = $case.path; deleted = [bool]$case.deleted; disabled = [bool]$case.disabled }
        $script:refuse = [bool]$case.refuse
        $script:calls.Clear()
        $reason = ''
        try { & $realStart 0 } catch { $reason = Get-UpdateFailureCode $_ 'none' }
        Assert (($script:calls -join ',') -eq $case.expected) "$($case.name): $($script:calls -join ',')"
        Assert ($reason -eq $case.reason) "$($case.name): $reason"
        $script:passed++; Write-Host "  ok - $($case.name)"
    }

    # Firewall: the cmdlets are faked, no rule is written on this computer.
    function Import-Module { }
    function Get-NetFirewallRule { [void]$script:rules.Add('read ' + $args[1]); 'previous rule' }
    function Remove-NetFirewallRule { [CmdletBinding()] param([Parameter(ValueFromPipeline = $true)]$Rule) process { [void]$script:rules.Add('remove') } }
    function New-NetFirewallRule { [CmdletBinding()] param($Group, $Direction, $Action, $DisplayName, $Protocol, $LocalPort, $Profile, $RemoteAddress)
        if ($script:refuse) { throw 'firewall service stopped' }
        [void]$script:rules.Add("$Group $Direction $Action $Protocol $($LocalPort -join '+') $($Profile -join '+') $RemoteAddress".Trim()) }
    $script:rules = New-Object Collections.ArrayList
    $script:refuse = $false
    Start-Case 'firewall'
    New-Program $InstallDirectory '1.0.0' '9999'
    Assert (Set-MovvizFirewall) 'firewall: configured'
    $expected = 'read Movviz', 'remove', 'Movviz Inbound Allow TCP 9999 Private+Domain', 'Movviz Inbound Allow TCP 9999 Public LocalSubnet', 'Movviz Inbound Allow TCP 55000+55001 Any', 'Movviz Inbound Allow UDP 55000+55001 Any'
    Assert (($script:rules -join '|') -ceq ($expected -join '|')) "firewall rules: $($script:rules -join '|')"
    $script:refuse = $true
    Assert (-not (Set-MovvizFirewall)) 'firewall: a refusal does not stop the installation'
    $script:passed += 2; Write-Host '  ok - firewall rules'

    Write-Host "PASS: $script:passed replacement scenarios on real files."
} finally {
    if ($root -like "$([IO.Path]::GetTempPath())movviz-payload-qa-*") { Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue }
}
