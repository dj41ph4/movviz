$ErrorActionPreference = 'Stop'
$StateDirectory = Join-Path $env:ProgramData 'MovvizUpdater'
$InstallDirectory = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'update-worker.ps1')
$request = Join-Path $StateDirectory 'request.json'
$active = Join-Path $StateDirectory 'active.json'
$pending = Join-Path $StateDirectory 'pending'
function Remove-PendingSlot {
    if (Test-Path -LiteralPath $pending) {
        # A crash just after publication can leave the temporary hard-link
        # name behind. Remove only our known leaf filenames, never recurse.
        Get-ChildItem -LiteralPath $pending -File | Where-Object { $_.Name -match '^[a-fA-F0-9-]{36}\.tmp$' } | Remove-Item -Force
        [IO.Directory]::Delete($pending)
    }
}
function Get-ScriptStamp {
    (Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.ps1' -File | Sort-Object Name | ForEach-Object { "$($_.Name):$((Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash)" }) -join ';'
}
function Restore-AfterFailure {
    # Best-effort recovery even when the installer was killed or failed after
    # stopping Movviz. Returns $true when a usable program is in place.
    try { [void](Restore-InterruptedSwap) } catch { Write-Warning "Recovery failed: $($_.Exception.Message)" }
    try { Start-Service -Name Movviz -ErrorAction Stop } catch { }
    return (Test-Payload $InstallDirectory) -and -not (Test-Path -LiteralPath (Join-Path $InstallDirectory 'swap.json'))
}
$loadedScripts = Get-ScriptStamp
# Never silently replay an interrupted installation after a machine restart.
if (Test-Path -LiteralPath $active) {
    $interruptedVersion = ''
    try { $interruptedVersion = [string](Get-Content -LiteralPath $active -Raw | ConvertFrom-Json).version } catch { }
    $restored = Restore-AfterFailure
    Write-UpdateStatus 'error' $interruptedVersion 'Update interrupted. Check setup logs before retrying.' @{ code = 'interrupted'; restored = $restored }
    Remove-Item -LiteralPath $active -Force
    Remove-PendingSlot
} elseif (Test-Path -LiteralPath (Join-Path $InstallDirectory 'swap.json')) {
    # Same accident during an installation started by hand.
    [void](Restore-AfterFailure)
}
while ($true) {
    try { [IO.File]::WriteAllText((Join-Path $StateDirectory 'heartbeat'), [DateTime]::UtcNow.ToString('o')) } catch { }
    if (Test-Path -LiteralPath $request) {
        $version = ''
        try {
            Move-Item -LiteralPath $request -Destination $active
            $job = Get-Content -LiteralPath $active -Raw | ConvertFrom-Json
            $version = [string]$job.version
            Invoke-MovvizUpdate $version
        } catch {
            $failure = $_
            $restored = Restore-AfterFailure
            Write-UpdateStatus 'error' $version $failure.Exception.Message @{ code = (Get-UpdateFailureCode $failure 'install_failed'); restored = $restored }
        } finally {
            if (Test-Path -LiteralPath $active) { Remove-Item -LiteralPath $active -Force }
            Remove-PendingSlot
        }
        # The installer has replaced these scripts: let the service manager
        # start them again, so the next update runs with the current code.
        if ((Get-ScriptStamp) -cne $loadedScripts) { exit 1 }
    }
    # A web crash between reserving the slot and publishing the request must
    # not block future updates forever. Only our stale slot is removed.
    if ((Test-Path -LiteralPath $pending) -and -not (Test-Path -LiteralPath $request)) {
        if ((Get-Item -LiteralPath $pending).LastWriteTimeUtc -lt [DateTime]::UtcNow.AddMinutes(-1)) {
            Remove-PendingSlot
        }
    }
    Start-Sleep -Seconds 3
}
