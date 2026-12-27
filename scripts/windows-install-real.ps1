# First installation, repair of a computer left without Movviz by a failed
# update, then removal. Real services: disposable GitHub Actions runners only.
param([Parameter(Mandatory = $true)][string]$Installer, [Parameter(Mandatory = $true)][string]$Version)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'This test is restricted to disposable GitHub Actions runners' }
if (Get-Service -Name Movviz, MovvizUpdate -ErrorAction SilentlyContinue) { throw 'Refusing to overwrite existing services' }
. (Join-Path $PSScriptRoot 'windows-update-e2e-helpers.ps1')
$install = Join-Path $env:ProgramFiles 'Movviz'
$base = 'http://127.0.0.1:9810'
function Install-ByHand([string]$Name) {
    $log = Join-Path $env:RUNNER_TEMP 'movviz-bootstrap.log'
    $setup = Start-Process -FilePath $Installer -ArgumentList @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/SP-', ('/LOG="{0}"' -f $log)) -PassThru
    [void]$setup.Handle
    if (-not $setup.WaitForExit(300000)) { throw "$Name timed out" }
    if ($setup.ExitCode -ne 0) { Get-Content $log -Tail 40; throw "$Name failed: $($setup.ExitCode)" }
    Wait-MovvizServicesReady -Version $Version
    foreach ($leftover in 'swap.json', 'new', 'old') { if (Test-Path (Join-Path $install $leftover)) { throw "$Name left $leftover behind" } }
    Assert-MovvizFirewall
    Write-Host "ok - $Name"
}
Install-ByHand 'premiere installation'
$account = @{ username = 'essai-admin'; password = [guid]::NewGuid().ToString('N') } | ConvertTo-Json
Invoke-RestMethod "$base/api/auth/register" -Method Post -ContentType 'application/json' -Body $account -SessionVariable web | Out-Null
Start-Sleep 5

# The state in which earlier versions left a computer.
Stop-Service Movviz
Get-Process node, ffmpeg -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$install\*" } | Stop-Process -Force
Start-Sleep 2
& "$install\service\movviz-service.exe" uninstall | Out-Null
foreach ($part in 'app', 'runtime', 'service') { Remove-Item "$install\$part" -Recurse -Force }
Write-Host 'Installation detruite comme par une ancienne mise a jour ratee.'
Install-ByHand 'reparation en relancant un installeur'
$me = Invoke-RestMethod "$base/api/auth/me" -WebSession $web
if (($me | ConvertTo-Json -Depth 5) -notmatch 'essai-admin') { throw 'Account lost' }
Write-Host 'ok - compte conserve'

# The final question about personal data waits for an answer: files first.
$remove = Start-Process "$install\unins000.exe" -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -PassThru
$limit = (Get-Date).AddMinutes(3)
$parts = 'app', 'runtime', 'service', 'updater\movviz-updater.exe'
while (@($parts | Where-Object { Test-Path "$install\$_" }).Count -and (Get-Date) -lt $limit) { Start-Sleep 2 }
$left = @($parts | Where-Object { Test-Path "$install\$_" })
if ($left.Count) { throw "Not removed: $($left -join ', ')" }
if (Get-Service Movviz, MovvizUpdate -ErrorAction SilentlyContinue) { throw 'A service is still registered' }
if (-not (Test-Path "$env:ProgramData\Movviz")) { throw 'Personal data removed without an answer' }
if (Get-NetFirewallRule -Group 'Movviz' -ErrorAction SilentlyContinue) { throw 'Firewall rules left behind' }
Write-Host 'ok - desinstallation complete, donnees personnelles conservees'
Get-Process | Where-Object { $_.Name -match '^(unins000|_unins|_iu14D2N)' } | Stop-Process -Force -ErrorAction SilentlyContinue
exit 0
