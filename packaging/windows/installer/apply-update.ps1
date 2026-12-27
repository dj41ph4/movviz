# Run by the installer once the new program is in {app}\new.
# Exit code: 0 done, 20 previous version put back, 21 no usable version.
param([Parameter(Mandatory = $true)][string]$Version)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$InstallDirectory = Split-Path -Parent $PSScriptRoot
$StateDirectory = Join-Path $env:ProgramData 'MovvizUpdater'
. (Join-Path $PSScriptRoot 'payload.ps1')
$result = Install-StagedPayload $Version
[void](Set-MovvizFirewall)
if (Test-Path -LiteralPath $StateDirectory) {
    try { [IO.File]::WriteAllText((Join-Path $StateDirectory 'last-install.json'), ($result | ConvertTo-Json -Compress)) } catch { }
}
if (-not $result.code) { Write-Host "Movviz $Version installed"; exit 0 }
Write-Host "Movviz $Version not installed: $($result.code) - $($result.detail) - restored: $($result.restored)"
if ($result.restored) { exit 20 }
exit 21
