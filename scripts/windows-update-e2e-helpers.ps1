$ErrorActionPreference = 'Stop'

function Wait-MovvizServicesReady([string]$Version, [int]$TimeoutSeconds = 120, [int]$PollSeconds = 2) {
    $deadline = [DateTime]::UtcNow.AddSeconds($TimeoutSeconds)
    $lastHealth = 'not checked'
    $consecutiveReady = 0
    do {
        $states = @()
        foreach ($name in @('Movviz', 'MovvizUpdate')) {
            $service = Get-Service -Name $name -ErrorAction SilentlyContinue
            $states += if ($service) { "$name=$($service.Status)" } else { "$name=Missing" }
        }
        $servicesReady = ($states -join ', ') -ceq 'Movviz=Running, MovvizUpdate=Running'
        $httpReady = $false
        try {
            $health = Invoke-RestMethod -Uri 'http://127.0.0.1:9810/api/healthz' -TimeoutSec 5
            $lastHealth = "ok=$($health.ok), version=$($health.version)"
            $httpReady = $health.ok -and $health.version -ceq $Version
        } catch { $lastHealth = $_.Exception.Message }
        if ($servicesReady -and $httpReady) { $consecutiveReady++ } else { $consecutiveReady = 0 }
        # WinSW can briefly report Running before its child crashes. Require
        # several healthy observations, including the exact packaged version.
        if ($consecutiveReady -ge 3) { return }
        if ([DateTime]::UtcNow -ge $deadline) { break }
        Start-Sleep -Seconds $PollSeconds
    } while ($true)
    throw "Movviz startup verification failed after $TimeoutSeconds seconds: $($states -join ', '); HTTP: $lastHealth. See Windows-update-diagnostics."
}

function Remove-MovvizTestInstallation {
    # Leaves a disposable runner as it was, for the next real installation.
    if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Restricted to disposable GitHub Actions runners' }
    $install = Join-Path $env:ProgramFiles 'Movviz'
    foreach ($name in 'MovvizUpdate', 'Movviz') {
        Stop-Service -Name $name -Force -ErrorAction SilentlyContinue
        & "$env:SystemRoot\System32\sc.exe" delete $name | Out-Null
    }
    Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$install\*" } | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 3
    foreach ($folder in $install, (Join-Path $env:ProgramData 'Movviz'), (Join-Path $env:ProgramData 'MovvizUpdater')) {
        if (Test-Path -LiteralPath $folder) { Remove-Item -LiteralPath $folder -Recurse -Force }
    }
    Remove-Item 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\{7C3F2A10-9E4B-4F8A-A1D2-4B6E0C9F1A22}_is1' -Recurse -Force -ErrorAction SilentlyContinue
    if (Get-Service -Name Movviz, MovvizUpdate -ErrorAction SilentlyContinue) { throw 'Test services are still registered' }
    Write-Host 'Test installation removed.'
}

function Save-MovvizUpdateDiagnostics(
    [string]$Destination,
    [string]$DataRoot = $env:ProgramData,
    [string]$RunnerTemp = $env:RUNNER_TEMP
) {
    New-Item -ItemType Directory -Path $Destination -Force | Out-Null
    $installRoot = Join-Path $RunnerTemp 'Movviz-Updater-E2E'
    # Stage every source on the destination volume: upload-artifact cannot
    # compute a common parent for ProgramData on C: and runner.temp on D:.
    $sources = @(
        @{ Path = (Join-Path $DataRoot 'MovvizUpdater'); Group = 'updater'; Pattern = '*.log', 'status.json' },
        @{ Path = (Join-Path $DataRoot 'Movviz\logs'); Group = 'movviz'; Pattern = '*.log' },
        # Older service XML put logpath under log, so WinSW wrote beside its EXE.
        @{ Path = (Join-Path $installRoot 'service'); Group = 'service'; Pattern = '*.log', '*.xml' },
        @{ Path = (Join-Path $installRoot 'updater'); Group = 'updater-service'; Pattern = '*.log', '*.xml' },
        @{ Path = $RunnerTemp; Group = 'bootstrap'; Pattern = 'movviz-bootstrap.log' }
    )
    foreach ($source in $sources) {
        if (-not (Test-Path -LiteralPath $source.Path)) { continue }
        $target = Join-Path $Destination $source.Group
        New-Item -ItemType Directory -Path $target -Force | Out-Null
        foreach ($pattern in $source.Pattern) {
            Get-ChildItem -LiteralPath $source.Path -Filter $pattern -File | ForEach-Object {
                try { Copy-Item -LiteralPath $_.FullName -Destination $target -Force }
                catch { Write-Warning "Cannot collect $($_.Exception.Message)" }
            }
        }
    }
    try {
        Get-CimInstance Win32_Service -Filter "Name='Movviz' OR Name='MovvizUpdate'" |
            Select-Object Name, State, ProcessId, ExitCode, ServiceSpecificExitCode, PathName |
            Format-List | Out-File -LiteralPath (Join-Path $Destination 'services.txt') -Encoding utf8
    } catch { Write-Warning "Cannot collect service state: $($_.Exception.Message)" }
    foreach ($logName in @('System', 'Application')) {
        try {
            Get-WinEvent -FilterHashtable @{ LogName = $logName; StartTime = (Get-Date).AddMinutes(-30) } -ErrorAction Stop |
                Where-Object { $_.Message -match 'Movviz|movviz-service|movviz-updater' } |
                Select-Object -First 50 TimeCreated, Id, ProviderName, Message |
                Format-List | Out-File -LiteralPath (Join-Path $Destination "$logName-events.txt") -Encoding utf8
        } catch { Write-Warning "Cannot collect $logName events: $($_.Exception.Message)" }
    }
}

function Assert-MovvizFirewall {
    $ports = @(Get-NetFirewallRule -Group 'Movviz' -ErrorAction SilentlyContinue | Where-Object { "$($_.Enabled)" -eq 'True' -and "$($_.Action)" -eq 'Allow' } | Get-NetFirewallPortFilter)
    if (@($ports | Where-Object { $_.Protocol -eq 'TCP' -and $_.LocalPort -contains '9810' }).Count -ne 2) { throw 'Windows Firewall does not let other devices reach Movviz' }
    foreach ($protocol in 'TCP', 'UDP') { if (-not ($ports | Where-Object { $_.Protocol -eq $protocol -and $_.LocalPort -contains '55000' -and $_.LocalPort -contains '55001' })) { throw "Windows Firewall blocks downloads ($protocol)" } }
    Write-Host 'ok - Windows Firewall opened for Movviz'
}
