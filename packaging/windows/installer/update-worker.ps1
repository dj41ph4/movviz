# Loaded once by update-service.ps1. No automatic release polling: a request
# from the authenticated Movviz API is required for every installation.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
. (Join-Path $PSScriptRoot 'payload.ps1')

function Write-UpdateStatus([string]$Status, [string]$Version, [string]$Message = '', [hashtable]$Extra = @{}) {
    $state = @{ status = $Status; version = $Version; error = $Message; updatedAt = [DateTime]::UtcNow.ToString('o') }
    foreach ($key in $Extra.Keys) { $state[$key] = $Extra[$key] }
    $temp = Join-Path $StateDirectory 'status.tmp'
    $destination = Join-Path $StateDirectory 'status.json'
    # The web server may be reading the file at this very moment.
    for ($attempt = 1; ; $attempt++) {
        try {
            [IO.File]::WriteAllText($temp, ($state | ConvertTo-Json -Compress))
            Move-Item -LiteralPath $temp -Destination $destination -Force
            return
        } catch {
            if ($attempt -ge 5) { throw }
            Start-Sleep -Milliseconds 200
        }
    }
}

function Save-MovvizInstaller([string]$Uri, [string]$OutFile, [long]$Size, [string]$Version) {
    $request = [Net.HttpWebRequest]::Create($Uri)
    $request.UserAgent = 'Movviz-Updater'
    $request.Timeout = 60000
    $request.ReadWriteTimeout = 60000
    $response = $request.GetResponse()
    try {
        $source = $response.GetResponseStream()
        $target = [IO.File]::Create($OutFile)
        try {
            $buffer = New-Object byte[] 262144
            $received = [long]0
            $shown = -1
            $watch = [Diagnostics.Stopwatch]::StartNew()
            while (($count = $source.Read($buffer, 0, $buffer.Length)) -gt 0) {
                $target.Write($buffer, 0, $count)
                $received += $count
                $percent = [int][Math]::Min(99, [Math]::Floor(100 * $received / [Math]::Max(1, $Size)))
                if ($percent -ne $shown -and $watch.ElapsedMilliseconds -ge 1000) {
                    Write-UpdateStatus 'downloading' $Version '' @{ percent = $percent }
                    $shown = $percent
                    $watch.Restart()
                }
            }
        } finally { $target.Dispose() }
    } finally { $response.Dispose() }
}

function Get-VerifiedInstaller($Asset, [string]$Uri, [string]$OutFile, [string]$Version, [int]$RetrySeconds) {
    for ($attempt = 1; ; $attempt++) {
        $code = 'download_failed'
        try {
            Save-MovvizInstaller $Uri $OutFile $Asset.size $Version
            if ((Get-Item -LiteralPath $OutFile).Length -ne $Asset.size) { throw 'Installer size mismatch' }
            $code = 'checksum_mismatch'
            $hash = (Get-FileHash -LiteralPath $OutFile -Algorithm SHA256).Hash
            if ($hash -ine $Asset.digest.Substring(7)) { throw 'Installer SHA256 mismatch' }
            return
        } catch {
            if ($attempt -ge 3) { throw (New-UpdateFailure $code $_.Exception.Message) }
            Start-Sleep -Seconds ($RetrySeconds * $attempt)
        }
    }
}

function Get-MovvizRelease([string]$Version, [int]$RetrySeconds) {
    $headers = @{ 'User-Agent' = 'Movviz-Updater'; Accept = 'application/vnd.github+json' }
    for ($attempt = 1; ; $attempt++) {
        try { return Invoke-RestMethod -Uri "https://api.github.com/repos/dj41ph4/movviz/releases/tags/v$Version" -Headers $headers -TimeoutSec 30 }
        catch {
            if ($attempt -ge 3) { throw (New-UpdateFailure 'download_failed' $_.Exception.Message) }
            Start-Sleep -Seconds ($RetrySeconds * $attempt)
        }
    }
}

function Stop-MovvizSetup([Diagnostics.Process]$Setup) {
    # The installer runs from a temporary copy of itself: stop both, by the
    # name only our installers have. Never a process tree taken from a number.
    foreach ($process in @(Get-Process -Name 'Movviz-Setup-*' -ErrorAction SilentlyContinue)) {
        try { Stop-Process -Id $process.Id -Force -ErrorAction Stop } catch { }
    }
    try { if (-not $Setup.HasExited) { $Setup.Kill() } } catch { }
}

function Invoke-MovvizSetup([string]$Installer, [string]$Log, [int]$TimeoutMinutes) {
    # This process belongs to MovvizUpdate, never to Movviz. Neither the
    # application's runtime nor its WinSW executable hosts this updater.
    $arguments = @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/NOCLOSEAPPLICATIONS', '/NORESTARTAPPLICATIONS', '/SP-', ('/DIR="{0}"' -f $InstallDirectory), ('/LOG="{0}"' -f $Log))
    $setup = Start-Process -FilePath $Installer -ArgumentList $arguments -WindowStyle Hidden -PassThru
    [void]$setup.Handle # keeps ExitCode readable after the process has ended
    if (-not $setup.WaitForExit($TimeoutMinutes * 60000)) {
        Stop-MovvizSetup $setup
        throw (New-UpdateFailure 'installer_timeout' "Installer still running after $TimeoutMinutes minutes. See $Log")
    }
    return $setup.ExitCode
}

function Invoke-MovvizUpdate([string]$Version, [int]$VerificationTimeoutSeconds = 300, [int]$PollSeconds = 3, [int]$SetupTimeoutMinutes = 30, [int]$RetrySeconds = 5) {
    if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid update version' }
    $package = Get-Content -LiteralPath (Join-Path $InstallDirectory 'app\package.json') -Raw | ConvertFrom-Json
    if ([version]$Version -le [version]$package.version) { throw 'Refusing an older or already installed version' }
    Write-UpdateStatus 'downloading' $Version '' @{ percent = 0 }
    $release = Get-MovvizRelease $Version $RetrySeconds
    if ($release.draft -or $release.prerelease -or $release.tag_name -cne "v$Version") { throw 'Invalid release' }
    $name = "Movviz-Setup-$Version.exe"
    $assets = @($release.assets | Where-Object { $_.name -ceq $name })
    if ($assets.Count -ne 1) { throw 'Installer asset missing or ambiguous' }
    $asset = $assets[0]
    $expectedUrl = "https://github.com/dj41ph4/movviz/releases/download/v$Version/$name"
    if ($asset.browser_download_url -cne $expectedUrl -or $asset.digest -notmatch '^sha256:[a-fA-F0-9]{64}$') { throw 'Invalid installer URL or missing SHA256 digest' }
    $installer = Join-Path $StateDirectory $name
    $log = Join-Path $StateDirectory ("setup-{0}-{1}.log" -f $Version, [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss'))
    $report = Join-Path $StateDirectory 'last-install.json'
    try {
        Get-VerifiedInstaller $asset $expectedUrl $installer $Version $RetrySeconds
        Write-UpdateStatus 'installing' $Version
        if (Test-Path -LiteralPath $report) { Remove-Item -LiteralPath $report -Force }
        $exitCode = Invoke-MovvizSetup $installer $log $SetupTimeoutMinutes
        if ($exitCode -ne 0) {
            $result = $null
            try { $result = Get-Content -LiteralPath $report -Raw | ConvertFrom-Json } catch { }
            $failure = New-UpdateFailure 'install_failed' "Installer failed with exit code $exitCode. See $log"
            if ($result -and $result.version -ceq $Version -and $result.code) { $failure = New-UpdateFailure ([string]$result.code) ([string]$result.detail) }
            throw $failure
        }
        Write-UpdateStatus 'verifying' $Version
        if ((Get-Service -Name Movviz).Status -ne 'Running') { Start-Service -Name Movviz }
        $port = Get-MovvizPort
        $deadline = [DateTime]::UtcNow.AddSeconds($VerificationTimeoutSeconds)
        do {
            try {
                $health = Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/healthz" -TimeoutSec 5
                if ($health.ok -and $health.version -ceq $Version) {
                    Write-UpdateStatus 'complete' $Version
                    return
                }
            } catch { }
            Start-Sleep -Seconds $PollSeconds
        } while ([DateTime]::UtcNow -lt $deadline)
        throw (New-UpdateFailure 'start_failed' 'Movviz did not respond with the expected version within five minutes')
    } finally {
        if (Test-Path -LiteralPath $installer) { Remove-Item -LiteralPath $installer -Force -ErrorAction SilentlyContinue }
        # Setup logs are kept for diagnosis, not forever.
        Get-ChildItem -LiteralPath $StateDirectory -Filter 'setup-*.log' -File | Sort-Object LastWriteTimeUtc -Descending | Select-Object -Skip 10 | Remove-Item -Force -ErrorAction SilentlyContinue
    }
}
