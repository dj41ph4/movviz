param([Parameter(Mandatory = $true)][string]$Installer, [Parameter(Mandatory = $true)][string]$Version)
$ErrorActionPreference = 'Stop'
# This installs real services. Never run it against a developer/user machine.
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'This test is restricted to disposable GitHub Actions runners' }
if (Get-Service -Name Movviz, MovvizUpdate -ErrorAction SilentlyContinue) { throw 'Refusing to overwrite existing services' }
. (Join-Path $PSScriptRoot 'windows-update-e2e-helpers.ps1')
$installRoot = Join-Path $env:RUNNER_TEMP 'Movviz-Updater-E2E'
$state = Join-Path $env:ProgramData 'MovvizUpdater'
$setup = Start-Process -FilePath $Installer -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/SP-', ('/DIR="{0}"' -f $installRoot), ('/LOG="{0}"' -f (Join-Path $env:RUNNER_TEMP 'movviz-bootstrap.log'))) -WindowStyle Hidden -PassThru
if (-not $setup.WaitForExit(180000)) { throw 'Bootstrap installer timed out after three minutes; inspect movviz-bootstrap.log' }
if ($setup.ExitCode -ne 0) { throw "Bootstrap installer failed: $($setup.ExitCode)" }
Write-Host 'Bootstrap installation completed.'
Wait-MovvizServicesReady -Version $Version
Write-Host "Bootstrap services and HTTP version $Version verified."
Assert-MovvizFirewall
Get-NetFirewallRule -Group 'Movviz' | Remove-NetFirewallRule # the update must open the ports again
function Get-UpdaterScripts { (Get-ChildItem -LiteralPath (Join-Path $installRoot 'updater') -Filter '*.ps1' | Sort-Object Name | ForEach-Object { (Get-FileHash -LiteralPath $_.FullName).Hash }) -join ',' }
$updaterScripts = Get-UpdaterScripts
$updaterPid = (Get-CimInstance Win32_Service -Filter "Name='MovvizUpdate'").ProcessId
# Simulate older installed metadata, then restart to invalidate the app's
# cached version. The update below downloads and runs the real published EXE.
Stop-Service -Name Movviz
$packageFile = Join-Path $installRoot 'app\package.json'
$package = Get-Content -LiteralPath $packageFile -Raw | ConvertFrom-Json
$package.version = '0.0.0'
[IO.File]::WriteAllText($packageFile, ($package | ConvertTo-Json -Depth 100))
Start-Service -Name Movviz
Wait-MovvizServicesReady -Version '0.0.0'
$oldMovvizPid = (Get-CimInstance Win32_Service -Filter "Name='Movviz'").ProcessId
Write-Host "Old version running (Movviz PID $oldMovvizPid); updater PID $updaterPid. Queuing $Version."
[IO.File]::WriteAllText((Join-Path $state 'request.json'), (@{ version = $Version } | ConvertTo-Json -Compress))
$deadline = [DateTime]::UtcNow.AddMinutes(15)
$lastStatus = ''
do {
    Start-Sleep -Seconds 3
    $updaterStopped = (Get-Service -Name MovvizUpdate).Status -ne 'Running'
    if (Test-Path -LiteralPath (Join-Path $state 'status.json')) {
        try { $status = Get-Content -LiteralPath (Join-Path $state 'status.json') -Raw | ConvertFrom-Json } catch { continue }
        if ($status.status -ne $lastStatus) { Write-Host "Updater status: $($status.status)"; $lastStatus = $status.status }
        if ($status.status -eq 'error') { throw "Update failed: $($status.error)" }
        if ($status.status -eq 'complete' -and $status.version -ceq $Version) {
            $health = Invoke-RestMethod -Uri 'http://127.0.0.1:9810/api/healthz' -TimeoutSec 10
            if (-not $health.ok -or $health.version -cne $Version) { throw 'Wrong running version after update' }
            if ((Get-Service -Name Movviz).Status -ne 'Running') { throw 'Movviz service did not recover' }
            if ((Get-CimInstance Win32_Service -Filter "Name='Movviz'").ProcessId -eq $oldMovvizPid) { throw 'Movviz was not actually restarted' }
            if ((Get-UpdaterScripts) -cne $updaterScripts) {
                # It has received other scripts: once its work is done, and only
                # then, it starts again with them.
                Start-Sleep -Seconds 20
                if ((Get-Service -Name MovvizUpdate).Status -ne 'Running') { throw 'Movviz Update did not start again with its new scripts' }
                $updaterPid = 'renewed'
            } elseif ((Get-CimInstance Win32_Service -Filter "Name='MovvizUpdate'").ProcessId -ne $updaterPid) { throw 'Updater was killed or restarted during installation' }
            Assert-MovvizFirewall
            Write-Host "PASS: published $Version installed by Movviz Update, updater PID $updaterPid, Movviz running and correct HTTP version."
            exit 0
        }
    }
    if ($updaterStopped) { throw 'Movviz Update was stopped during installation' }
} while ([DateTime]::UtcNow -lt $deadline)
throw 'Timed out waiting for real Windows update'
