# Replays a real one-click update on a disposable Windows runner: a published
# older version is installed, an administrator clicks Update through the same
# API as the interface, and the result is followed the way the browser sees it.
param(
    [Parameter(Mandatory = $true)][string]$Installer,
    [Parameter(Mandatory = $true)][string]$From,
    [string]$Scenario = 'nominal',
    # Not yet published installer, served to the installed update service in
    # place of the GitHub download. Empty: the really published latest version.
    [string]$Candidate = '',
    [string]$CandidateVersion = '',
    # The installed older version already has the reversible updater.
    [switch]$NewService,
    # Before publication the interface cannot offer the candidate yet: hand the
    # same request to the update service directly.
    [switch]$Direct,
    [switch]$Cleanup,
    [int]$ObserveMinutes = 9
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'This test is restricted to disposable GitHub Actions runners' }
if (Get-Service -Name Movviz, MovvizUpdate -ErrorAction SilentlyContinue) { throw 'Refusing to overwrite existing services' }
. (Join-Path $PSScriptRoot 'windows-update-e2e-helpers.ps1')
$install = Join-Path $env:ProgramFiles 'Movviz'
$state = Join-Path $env:ProgramData 'MovvizUpdater'
$base = 'http://127.0.0.1:9810'
$holders = @()

function Start-Holder([string]$Name, [string]$Code) {
    $file = Join-Path $env:RUNNER_TEMP "holder-$Name.ps1"
    $ready = Join-Path $env:RUNNER_TEMP "holder-$Name.ready"
    [IO.File]::WriteAllText($file, $Code.Replace('@@READY@@', $ready))
    $process = Start-Process powershell.exe -ArgumentList @('-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', ('"{0}"' -f $file)) -WindowStyle Hidden -PassThru
    $limit = (Get-Date).AddSeconds(40)
    while (-not (Test-Path $ready)) {
        if ($process.HasExited -or (Get-Date) -gt $limit) { throw "Holder $Name did not start" }
        Start-Sleep -Milliseconds 300
    }
    Write-Host "Condition en place : $Name (PID $($process.Id))"
    return $process
}

function Get-Backstage {
    $services = foreach ($name in 'Movviz', 'MovvizUpdate') {
        $line = (& sc.exe query $name) -join ' '
        if ($line -match 'STATE\s+:\s+\d+\s+(\S+)') { "$name=$($matches[1])" } else { "$name=ABSENT" }
    }
    $status = '-'
    try { $s = [IO.File]::ReadAllText((Join-Path $state 'status.json')) | ConvertFrom-Json; $status = "$($s.status) $($s.version) $($s.error)" } catch { }
    $setup = @(Get-Process -Name 'Movviz-Setup-*' -ErrorAction SilentlyContinue).Count
    "$($services -join ' ') | etat=[$status] | installeur=$setup"
}

function Assert-True([bool]$Condition, [string]$Message) {
    if ($Condition) { Write-Host "  ok - $Message" } else { Write-Host "  ECHEC - $Message"; $script:failures += $Message }
}
$failures = @()

function Set-CandidateSource {
    # The installed update service stays the real one, in its real service;
    # only its two network calls receive the local installer.
    $file = Join-Path $install 'updater\update-service.ps1'
    $size = (Get-Item $Candidate).Length
    $digest = (Get-FileHash $Candidate -Algorithm SHA256).Hash.ToLowerInvariant()
    $name = "Movviz-Setup-$CandidateVersion.exe"
    $fake = @"
function Invoke-RestMethod { param(`$Uri, `$Headers, `$TimeoutSec)
    if (`$Uri -like 'https://api.github.com/*') { return [pscustomobject]@{ tag_name = 'v$CandidateVersion'; draft = `$false; prerelease = `$false; assets = @([pscustomobject]@{ name = '$name'; size = $size; digest = 'sha256:$digest'; browser_download_url = 'https://github.com/dj41ph4/movviz/releases/download/v$CandidateVersion/$name' }) } }
    Microsoft.PowerShell.Utility\Invoke-RestMethod @PSBoundParameters }
function Save-MovvizInstaller { param(`$Uri, `$OutFile, `$Size, `$Version) Write-UpdateStatus 'downloading' `$Version '' @{ percent = 50 }; Start-Sleep 4; Copy-Item '$Candidate' `$OutFile }
if (-not (Get-Command Test-Payload -ErrorAction SilentlyContinue)) {
    function Invoke-WebRequest { param(`$Uri, `$OutFile, [switch]`$UseBasicParsing, `$TimeoutSec) Copy-Item '$Candidate' `$OutFile }
}
"@
    $text = [IO.File]::ReadAllText($file)
    $anchor = ". (Join-Path `$PSScriptRoot 'update-worker.ps1')"
    if (-not $text.Contains($anchor)) { throw 'Update service script not recognised' }
    [IO.File]::WriteAllText($file, $text.Replace($anchor, "$anchor`r`n$fake"))
    Restart-Service MovvizUpdate
    Start-Sleep 5
}

# --- 1. older published version, default folder -----------------------------
$log = Join-Path $env:RUNNER_TEMP 'movviz-bootstrap.log'
$setup = Start-Process -FilePath $Installer -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/SP-', ('/LOG="{0}"' -f $log)) -PassThru
if (-not $setup.WaitForExit(240000)) { throw 'First installation timed out' }
if ($setup.ExitCode -ne 0) { throw "First installation failed: $($setup.ExitCode)" }
Wait-MovvizServicesReady -Version $From
Write-Host "Version $From installee dans $install"
if ($Candidate) { Set-CandidateSource }

# --- 2. administrator account of this throwaway installation ----------------
$account = @{ username = 'essai-admin'; password = [guid]::NewGuid().ToString('N') } | ConvertTo-Json
Invoke-RestMethod "$base/api/auth/register" -Method Post -ContentType 'application/json' -Body $account -SessionVariable web | Out-Null
$check = $null
for ($i = 0; $i -lt 10 -and -not $Direct; $i++) {
    $check = Invoke-RestMethod "$base/api/system/update" -WebSession $web -TimeoutSec 30
    if ($check.latestVersion) { break }
    Start-Sleep -Seconds 15
}
if ($Direct) { $target = $CandidateVersion } else {
    Write-Host "L'interface propose : $($check | Select-Object currentVersion, latestVersion, updateAvailable, oneClickSupported | ConvertTo-Json -Compress)"
    if (-not $check.updateAvailable) { throw 'No update offered' }
    $target = $check.latestVersion
}
if ($Candidate -and $target -cne $CandidateVersion) { throw "The candidate must carry the latest published version ($target)" }
Start-Sleep -Seconds 15
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*\Movviz\*' } | ForEach-Object { Write-Host "  processus $($_.ProcessId) <- $($_.ParentProcessId) : $($_.CommandLine)" }

# --- 3. condition of a real computer ----------------------------------------
switch ($Scenario) {
    'nominal' { }
    'deux-de-suite' {
        $first = '1.29.65'
        [IO.File]::WriteAllText((Join-Path $state 'request.json'), "{`"version`":`"$first`"}")
        $limit = (Get-Date).AddMinutes(6)
        do { Start-Sleep 3; $b = Get-Backstage } until ($b -match "complete $first" -or $b -match 'error' -or (Get-Date) -gt $limit)
        Write-Host "Premiere mise a jour : $b"
        Wait-MovvizServicesReady -Version $first
    }
    'services-ouverts' {
        # What the Services console, Task Manager or a monitoring tool does.
        $holders += Start-Holder 'services' @'
Add-Type -Namespace Native -Name Sc -MemberDefinition '[DllImport("advapi32.dll", CharSet=CharSet.Unicode, SetLastError=true)] public static extern System.IntPtr OpenSCManager(System.IntPtr m, System.IntPtr d, uint a); [DllImport("advapi32.dll", CharSet=CharSet.Unicode, SetLastError=true)] public static extern System.IntPtr OpenService(System.IntPtr h, string n, uint a);'
$scm = [Native.Sc]::OpenSCManager([IntPtr]::Zero, [IntPtr]::Zero, 5)
$svc = [Native.Sc]::OpenService($scm, 'Movviz', 0x0014)
if ($svc -eq [IntPtr]::Zero) { exit 1 }
Set-Content '@@READY@@' 1
Start-Sleep 3600
'@
    }
    'fichier-ouvert' {
        $holders += Start-Holder 'fichier' @'
$f = [IO.File]::Open("$env:ProgramFiles\Movviz\app\package.json", 'Open', 'Read', 'Read')
Set-Content '@@READY@@' 1
Start-Sleep 3600
'@
    }
    'fichier-bref' {
        $holders += Start-Holder 'fichier' @'
$f = [IO.File]::Open("$env:ProgramFiles\Movviz\app\package.json", 'Open', 'Read', 'Read')
Set-Content '@@READY@@' 1
while (-not (Get-Process 'Movviz-Setup-*' -ErrorAction SilentlyContinue)) { Start-Sleep -Milliseconds 200 }
while ((Get-Service Movviz -ErrorAction SilentlyContinue).Status -eq 'Running') { Start-Sleep -Milliseconds 200 }
Start-Sleep 15
'@
    }
    'version-cassee' { }
    'coupure' { }
    'port' {
        $xml = Join-Path $install 'service\movviz-service.xml'
        $text = [IO.File]::ReadAllText($xml)
        [IO.File]::WriteAllText($xml, $text.Replace('name="PORT" value="9810"', 'name="PORT" value="9899"'))
        Restart-Service Movviz
        $base = 'http://127.0.0.1:9899'
        for ($i = 0; $i -lt 60; $i++) { try { if ((Invoke-RestMethod "$base/api/healthz" -TimeoutSec 5).ok) { break } } catch { }; Start-Sleep 2 }
    }
    'dossier-ouvert' {
        $holders += Start-Holder 'dossier' @'
Set-Location "$env:ProgramFiles\Movviz\app\engine"
[Environment]::CurrentDirectory = (Get-Location).ProviderPath
Set-Content '@@READY@@' 1
Start-Sleep 3600
'@
    }
    'ffmpeg' {
        $ff = Join-Path $install 'runtime\ffmpeg\ffmpeg.exe'
        $holders += Start-Process $ff -ArgumentList '-hide_banner -loglevel error -re -f lavfi -i testsrc=size=320x240 -f null -' -WindowStyle Hidden -PassThru
    }
    'antivirus' {
        try { Set-MpPreference -DisableRealtimeMonitoring $false -DisableIOAVProtection $false -DisableBehaviorMonitoring $false; Remove-MpPreference -ExclusionPath 'C:\', 'D:\' -ErrorAction SilentlyContinue } catch { Write-Warning $_ }
        Start-Sleep 10
        try { Get-MpComputerStatus | Select-Object AMRunningMode, RealTimeProtectionEnabled, BehaviorMonitorEnabled | Format-List | Out-String | Write-Host } catch { Write-Warning $_ }
    }
    default { throw "Unknown scenario $Scenario" }
}

# --- 4. the click, then what the browser sees -------------------------------
$started = [DateTime]::UtcNow
try {
    if ($Direct) { [IO.File]::WriteAllText((Join-Path $state 'request.json'), "{`"version`":`"$target`"}"); throw 'demande deposee directement (version pas encore publiee)' }
    $answer = Invoke-WebRequest "$base/api/system/update" -Method Post -ContentType 'application/json' -Body '{"automatic":false}' -WebSession $web -UseBasicParsing -TimeoutSec 30
    Write-Host "Clic : HTTP $($answer.StatusCode) $($answer.Content)"
} catch { Write-Host "Clic : $($_.Exception.Message) $($_.ErrorDetails.Message)" }
$last = ''; $outcome = "RIEN AFFICHE apres $ObserveMinutes minutes (l'indicateur tourne toujours)"
$deadline = $started.AddMinutes($ObserveMinutes)
$cut = $false
while ([DateTime]::UtcNow -lt $deadline) {
    if ($Scenario -eq 'coupure' -and -not $cut) {
        $limit = (Get-Date).AddMinutes(4)
        while (-not (Test-Path "$install\swap.json") -and (Get-Date) -lt $limit) { Start-Sleep -Milliseconds 50 }
        Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -match 'apply-update|update-service' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
        Get-Process 'Movviz-Setup-*' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
        $cut = $true
        Write-Host "Coupure : installeur et service de mise a jour tues. swap.json=$(Test-Path "$install\swap.json") $([IO.File]::ReadAllText("$install\swap.json"))"
    }
    Start-Sleep -Seconds 3
    $progress = $null
    try { $progress = Invoke-RestMethod "$base/api/system/update?progress=1" -WebSession $web -TimeoutSec 5; $seen = "$($progress.status) $($progress.version) $($progress.error)" }
    catch { $code = [int]$_.Exception.Response.StatusCode; $seen = if ($code) { "HTTP $code" } else { 'serveur injoignable' } }
    try { $h = Invoke-RestMethod "$base/api/healthz" -TimeoutSec 5; $running = "$($h.version) ok=$($h.ok)" } catch { $running = '-' }
    $line = "navigateur=[$seen] version=[$running] || $(Get-Backstage)"
    if ($line -ne $last) { Write-Host ("[t+{0,4:n0}s] {1}" -f ([DateTime]::UtcNow - $started).TotalSeconds, $line); $last = $line }
    if ($progress -and $progress.version -ceq $target) {
        if ($progress.status -eq 'error' -and [DateTime]::Parse($progress.updatedAt).ToUniversalTime() -ge $started.AddSeconds(-1)) { $outcome = "ERREUR AFFICHEE : $($progress.error)"; break }
        if ($progress.status -eq 'complete' -and $running -ceq "$target ok=True") { $outcome = "REUSSIE en $([int]([DateTime]::UtcNow - $started).TotalSeconds) s"; break }
    }
}

# --- 5. state left on the computer ------------------------------------------
Write-Host "RESULTAT [$Scenario] $From -> $target : $outcome"
Write-Host "Coulisses : $(Get-Backstage)"
foreach ($part in 'app\server.js', 'app\package.json', 'runtime\node.exe', 'service\movviz-service.exe', 'updater\movviz-updater.exe') { Write-Host "  $part present=$(Test-Path (Join-Path $install $part))" }
Get-ChildItem $state -Filter 'setup-*.log' | Sort-Object LastWriteTime | Select-Object -Last 1 | ForEach-Object {
    Write-Host "--- $($_.Name) (lignes utiles)"
    Get-Content $_.FullName | Where-Object { $_ -match 'exception|error|fail|denied|in use|exit code|abort|rolling|retry|Deleting directory: .{0,60}\\(app|runtime|service)$|Exec|succeeded' } | Select-Object -First 60
    Write-Host '--- fin du journal'; Get-Content $_.FullName -Tail 12
}
if ($Candidate) {
    $refused = $Scenario -in @('fichier-ouvert', 'version-cassee', 'coupure')
    $expected = if ($refused) { $From } else { $CandidateVersion }
    Write-Host "Verifications (version attendue : $expected)"
    if ($refused) { Assert-True ($outcome -like 'ERREUR AFFICHEE*') "l'echec est affiche dans la page : $outcome" } else { Assert-True ($outcome -like 'REUSSIE*') "mise a jour reussie : $outcome" }
    if ($NewService -and $refused) { Assert-True ([bool]$progress.code -and $progress.restored) "raison exploitable : $($progress.code), remise en place : $($progress.restored)" }
    Start-Sleep 25 # the update service restarts with the scripts it received
    $h = $null; try { $h = Invoke-RestMethod "$base/api/healthz" -TimeoutSec 10 } catch { }
    Assert-True ($h -and $h.version -ceq $expected) "Movviz repond en version $($h.version)"
    $me = $null; try { $me = Invoke-RestMethod "$base/api/auth/me" -WebSession $web -TimeoutSec 10 } catch { }
    Assert-True (($me | ConvertTo-Json -Depth 5) -match 'essai-admin') 'compte et session conserves'
    foreach ($name in 'Movviz', 'MovvizUpdate') { Assert-True ((Get-Service $name -ErrorAction SilentlyContinue).Status -eq 'Running') "service $name actif" }
    $beat = Join-Path $state 'heartbeat'
    Assert-True (((Get-Date).ToUniversalTime() - (Get-Item $beat).LastWriteTimeUtc).TotalSeconds -lt 20) 'service de mise a jour pret pour la suivante'
    foreach ($leftover in 'swap.json', 'new', 'old') { Assert-True (-not (Test-Path (Join-Path $install $leftover))) "aucun reste : $leftover" }
    # The engine only answers requests carrying its token: a refusal is an answer.
    $engine = $false; try { $engine = [bool](Invoke-RestMethod 'http://127.0.0.1:9820/health' -TimeoutSec 10) } catch { $engine = [int]$_.Exception.Response.StatusCode -eq 401 }
    Assert-True $engine 'moteur de telechargement actif'
    $listed = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\{7C3F2A10-9E4B-4F8A-A1D2-4B6E0C9F1A22}_is1').DisplayVersion
    Assert-True ($listed -ceq $expected) "version affichee par Windows : $listed"
}
$holders | ForEach-Object { try { Stop-Process -Id $_.Id -Force } catch { } }
"| $Scenario | $From -> $target | $outcome | $((Get-Backstage) -replace '\|', '/') |" | Out-File $env:GITHUB_STEP_SUMMARY -Append -Encoding utf8
if ($Cleanup) { Remove-MovvizTestInstallation }
if ($Candidate) { if ($failures.Count) { Write-Host "$($failures.Count) verification(s) en echec"; exit 1 }; exit 0 }
if ($outcome -notlike 'REUSSIE*') { exit 1 }
exit 0
