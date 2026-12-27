# Reversible replacement of the installed program. Dot-sourced by
# apply-update.ps1 (run by the installer) and update-service.ps1 (recovery).
#
#   {app}\new   payload copied by the installer while Movviz keeps running
#   {app}\old   program being replaced, kept until the new one has answered
#   {app}\swap.json   exists only while a replacement is not confirmed
#
# Everything is moved by renames on one volume, so going back is as cheap as
# going forward and no state leaves the computer without a usable program.
# The caller sets $InstallDirectory and $StateDirectory.

$PayloadNames = @('service', 'runtime', 'app')
$PayloadProbe = @('service\movviz-service.exe', 'runtime\node.exe', 'app\server.js', 'app\package.json')
# Settings a user may have edited in movviz-service.xml, as its comments suggest.
$UserServiceSettings = @('PORT', 'MOVVIZ_WEB_PORT', 'HOSTNAME', 'MOVVIZ_ENGINE_PORT', 'MOVVIZ_TORRENT_PORT', 'MOVVIZ_TORRENT_PORT_SERIES', 'MOVVIZ_CONFIG_DIR', 'MOVVIZ_DATA_DIR')

function New-UpdateFailure([string]$Code, [string]$Detail) {
    $failure = New-Object System.Exception($Detail)
    $failure.Data['code'] = $Code
    return $failure
}

function Get-UpdateFailureCode($ErrorRecord, [string]$Default) {
    $exception = $ErrorRecord.Exception
    while ($exception) {
        if ($exception.Data -and $exception.Data.Contains('code')) { return [string]$exception.Data['code'] }
        $exception = $exception.InnerException
    }
    return $Default
}

function Test-Payload([string]$Root) {
    foreach ($relative in $PayloadProbe) {
        if (-not (Test-Path -LiteralPath (Join-Path $Root $relative))) { return $false }
    }
    return $true
}

function Get-PayloadVersion([string]$Root) {
    try { return [string]([IO.File]::ReadAllText((Join-Path $Root 'app\package.json')) | ConvertFrom-Json).version } catch { return '' }
}

# --- processes and Windows service (replaced by fakes in the tests) ---------

function Stop-MovvizProcesses {
    # Our own leftovers (detached engine, ffmpeg...). Everything that runs from
    # the program folders, never the updater nor this installer.
    $roots = @($PayloadNames + 'old' + 'new' | ForEach-Object { (Join-Path $InstallDirectory $_) + '\' })
    foreach ($process in @(Get-Process -ErrorAction SilentlyContinue)) {
        $path = $null
        try { $path = $process.Path } catch { }
        if (-not $path) { continue }
        foreach ($root in $roots) {
            if ($path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
                try { Stop-Process -Id $process.Id -Force -ErrorAction Stop } catch { }
                break
            }
        }
    }
    # A node.exe installed elsewhere but running our files.
    try {
        $app = Join-Path $InstallDirectory 'app'
        foreach ($process in @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -OperationTimeoutSec 15 -ErrorAction Stop)) {
            if ($process.CommandLine -and $process.CommandLine.IndexOf($app + '\', [StringComparison]::OrdinalIgnoreCase) -ge 0) {
                try { Stop-Process -Id $process.ProcessId -Force -ErrorAction Stop } catch { }
            }
        }
    } catch { }
}

function Stop-MovvizService {
    $service = Get-Service -Name Movviz -ErrorAction SilentlyContinue
    if ($service) {
        try {
            if ($service.Status -ne 'Stopped') {
                if ($service.Status -ne 'StopPending') { $service.Stop() }
                $service.WaitForStatus('Stopped', [TimeSpan]::FromSeconds(45))
            }
        } catch { } finally { $service.Dispose() }
    }
    Stop-MovvizProcesses
}

function Get-MovvizServiceState {
    try {
        $key = Get-ItemProperty -LiteralPath 'HKLM:\SYSTEM\CurrentControlSet\Services\Movviz' -ErrorAction Stop
        return @{ path = ([string]$key.ImagePath).Trim('"'); deleted = $key.DeleteFlag -eq 1; disabled = $key.Start -eq 4 }
    } catch { return @{ path = ''; deleted = $false; disabled = $false } }
}

function Invoke-ServiceWrapper([string]$Command) {
    $wrapper = Join-Path $InstallDirectory 'service\movviz-service.exe'
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { & $wrapper $Command | Out-Null } finally { $ErrorActionPreference = $previous }
    return $LASTEXITCODE
}

function Start-MovvizService([int]$TimeoutSeconds = 60) {
    # An existing registration is kept: unregistering it leaves the service
    # "marked for deletion" as long as any window or tool still looks at it.
    $wrapper = Join-Path $InstallDirectory 'service\movviz-service.exe'
    $deadline = [DateTime]::UtcNow.AddSeconds($TimeoutSeconds)
    while ($true) {
        # Refused by Windows itself, or by a program that stops at once?
        $reason = 'service_blocked'
        try {
            $state = Get-MovvizServiceState
            if ($state.path -and $state.path -ine $wrapper) { [void](Invoke-ServiceWrapper 'uninstall'); $state.path = '' }
            if (-not $state.path) {
                $code = Invoke-ServiceWrapper 'install'
                if ($code -ne 0) { throw "Service registration failed ($code)" }
            }
            if ($state.disabled) { Set-Service -Name Movviz -StartupType Automatic -ErrorAction Stop }
            if (-not $state.deleted) { $reason = 'start_failed' }
            Start-Service -Name Movviz -ErrorAction Stop
            return
        } catch { $problem = $_.Exception.Message }
        if ([DateTime]::UtcNow -ge $deadline) { throw (New-UpdateFailure $reason $problem) }
        Start-Sleep -Seconds 3
    }
}

function Get-ServicePort([string]$Name, [int]$Default) {
    try {
        [xml]$xml = [IO.File]::ReadAllText((Join-Path $InstallDirectory 'service\movviz-service.xml'))
        $port = @($xml.service.env | Where-Object { $_.name -ceq $Name })[0].value
        if ($port -match '^\d{1,5}$') { return [int]$port }
    } catch { }
    return $Default
}

function Get-MovvizPort { return (Get-ServicePort 'PORT' 9810) }

function Set-MovvizFirewall {
    # A Windows service never triggers the "allow this app" question: without
    # these rules, phones and TVs on the same network are silently refused.
    # Written again by every installation and update, with the ports in use.
    # Never a reason to refuse a version: another firewall may be in charge.
    try {
        Import-Module NetSecurity -ErrorAction Stop
        $web = Get-MovvizPort
        $torrent = @((Get-ServicePort 'MOVVIZ_TORRENT_PORT' 55000), (Get-ServicePort 'MOVVIZ_TORRENT_PORT_SERIES' 55001) | Select-Object -Unique)
        Get-NetFirewallRule -Group 'Movviz' -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction Stop
        $common = @{ Group = 'Movviz'; Direction = 'Inbound'; Action = 'Allow'; ErrorAction = 'Stop' }
        New-NetFirewallRule @common -DisplayName 'Movviz - Web' -Protocol TCP -LocalPort $web -Profile Private, Domain | Out-Null
        # Windows 11 declares most home networks "public": the devices of the
        # same network are let in, nobody else.
        New-NetFirewallRule @common -DisplayName 'Movviz - Web (public network)' -Protocol TCP -LocalPort $web -Profile Public -RemoteAddress LocalSubnet | Out-Null
        foreach ($protocol in 'TCP', 'UDP') {
            New-NetFirewallRule @common -DisplayName "Movviz - Downloads ($protocol)" -Protocol $protocol -LocalPort $torrent -Profile Any | Out-Null
        }
        return $true
    } catch { Write-Host "Windows Firewall not configured: $($_.Exception.Message)"; return $false }
}

function Wait-MovvizVersion([string]$Version, [int]$TimeoutSeconds = 300) {
    # Only the version matters here: a full disk reported by healthz is not a
    # reason to go back to the previous program.
    $url = "http://127.0.0.1:$(Get-MovvizPort)/api/healthz"
    $deadline = [DateTime]::UtcNow.AddSeconds($TimeoutSeconds)
    $wrapper = Join-Path $InstallDirectory 'service\movviz-service.exe'
    $starts = @{}
    do {
        try {
            $answer = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
            if (($answer.Content | ConvertFrom-Json).version -ceq $Version) { return $true }
        } catch {
            try {
                $reader = New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())
                if (($reader.ReadToEnd() | ConvertFrom-Json).version -ceq $Version) { return $true }
            } catch { }
        }
        # Windows starts a crashed service again every few seconds: a slow start
        # keeps one process, a broken version goes through many.
        foreach ($process in @(Get-Process -Name 'movviz-service' -ErrorAction SilentlyContinue)) {
            if ($process.Path -ieq $wrapper) { $starts[$process.Id] = $true }
        }
        if ($starts.Count -ge 5) { return $false }
        Start-Sleep -Seconds 1
    } while ([DateTime]::UtcNow -lt $deadline)
    return $false
}

function Set-DisplayedVersion([string]$Version) {
    # "Installed apps" already shows the version that has just been refused.
    if ($Version -notmatch '^\d+\.\d+\.\d+$') { return }
    $key = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\{7C3F2A10-9E4B-4F8A-A1D2-4B6E0C9F1A22}_is1'
    try { if (Test-Path -LiteralPath $key) { Set-ItemProperty -LiteralPath $key -Name DisplayVersion -Value $Version -ErrorAction Stop } } catch { }
}

function Get-FileUsers([string]$Path) {
    # Asks Windows which programs hold a file, to name them in the interface.
    try {
        if (-not ('MovvizUpdate.FileUsers' -as [type])) {
            Add-Type -TypeDefinition @'
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text;
namespace MovvizUpdate { public static class FileUsers {
  [StructLayout(LayoutKind.Sequential)] struct Id { public int Pid; public System.Runtime.InteropServices.ComTypes.FILETIME Start; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Info { public Id Process;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string App; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 64)] public string Service;
    public int Type; public uint Status; public uint Session; [MarshalAs(UnmanagedType.Bool)] public bool Restartable; }
  [DllImport("rstrtmgr.dll", CharSet = CharSet.Unicode)] static extern int RmStartSession(out uint h, int flags, StringBuilder key);
  [DllImport("rstrtmgr.dll", CharSet = CharSet.Unicode)] static extern int RmRegisterResources(uint h, uint n, string[] files, uint a, IntPtr b, uint c, string[] d);
  [DllImport("rstrtmgr.dll")] static extern int RmGetList(uint h, out uint needed, ref uint count, [In, Out] Info[] list, ref uint reasons);
  [DllImport("rstrtmgr.dll")] static extern int RmEndSession(uint h);
  public static string[] Of(string file) { uint h; var names = new List<string>();
    if (RmStartSession(out h, 0, new StringBuilder(64)) != 0) return names.ToArray();
    try { if (RmRegisterResources(h, 1, new[] { file }, 0, IntPtr.Zero, 0, null) != 0) return names.ToArray();
      uint needed, count = 16, reasons = 0; var list = new Info[16];
      if (RmGetList(h, out needed, ref count, list, ref reasons) == 0) for (int i = 0; i < count; i++) if (!names.Contains(list[i].App)) names.Add(list[i].App);
    } finally { RmEndSession(h); } return names.ToArray(); } } }
'@
        }
        return ([MovvizUpdate.FileUsers]::Of($Path) | Where-Object { $_ }) -join ', '
    } catch { return '' }
}

# --- moves ------------------------------------------------------------------

function Move-Tree([string]$From, [string]$To) {
    # Renames at the highest level Windows accepts: a folder is refused when a
    # file below is open or when it is a program's current folder, but what it
    # contains can usually still be renamed one by one. Calling it again
    # continues where it stopped; calling it the other way round undoes it.
    if (-not [IO.Directory]::Exists($From)) { return }
    if (-not [IO.Directory]::Exists($To)) {
        try { [IO.Directory]::Move($From, $To); return } catch { }
        [void][IO.Directory]::CreateDirectory($To)
    }
    $blocked = $null
    foreach ($directory in [IO.Directory]::GetDirectories($From)) {
        try { Move-Tree $directory (Join-Path $To ([IO.Path]::GetFileName($directory))) } catch { if (-not $blocked) { $blocked = $_.Exception } }
    }
    foreach ($file in [IO.Directory]::GetFiles($From)) {
        $target = Join-Path $To ([IO.Path]::GetFileName($file))
        try {
            if ([IO.File]::Exists($target)) { [IO.File]::SetAttributes($target, 'Normal'); [IO.File]::Delete($target) }
            [IO.File]::Move($file, $target)
        } catch { if (-not $blocked) { $blocked = New-UpdateFailure 'file_in_use' $file } }
    }
    if ($blocked) { throw $blocked }
    # An emptied folder held by another program is harmless and stays there.
    try { [IO.Directory]::Delete($From) } catch { }
}

function Move-PayloadPart([string]$From, [string]$To, [int]$TimeoutSeconds) {
    # Antivirus and backup tools hold a file for seconds: insist before failing.
    $deadline = [DateTime]::UtcNow.AddSeconds($TimeoutSeconds)
    while ($true) {
        try { Move-Tree $From $To; return } catch {
            if ([DateTime]::UtcNow -ge $deadline) { throw }
        }
        Stop-MovvizProcesses
        Start-Sleep -Seconds 1
    }
}

function Remove-PayloadLeftover([string]$Path, [int]$TimeoutSeconds = 10) {
    $deadline = [DateTime]::UtcNow.AddSeconds($TimeoutSeconds)
    while (Test-Path -LiteralPath $Path) {
        try { Remove-Item -LiteralPath $Path -Recurse -Force -ErrorAction Stop; return } catch { }
        if ([DateTime]::UtcNow -ge $deadline) { return }
        Start-Sleep -Seconds 1
    }
}

# --- replacement ------------------------------------------------------------

function Copy-ServiceSettings([string]$OldFile, [string]$NewFile) {
    # The service definition is replaced with the program: carry over a port or
    # a media folder changed by hand, compared with the defaults it shipped with.
    if (-not (Test-Path -LiteralPath $OldFile)) { return }
    $defaultsFile = [IO.Path]::ChangeExtension($OldFile, '.default.xml')
    if (-not (Test-Path -LiteralPath $defaultsFile)) { $defaultsFile = $NewFile }
    try {
        [xml]$old = [IO.File]::ReadAllText($OldFile)
        [xml]$defaults = [IO.File]::ReadAllText($defaultsFile)
        $new = New-Object Xml.XmlDocument
        $new.PreserveWhitespace = $true
        $new.LoadXml([IO.File]::ReadAllText($NewFile))
        $changed = $false
        foreach ($name in $UserServiceSettings) {
            $mine = $old.SelectSingleNode("/service/env[@name='$name']")
            $shipped = $defaults.SelectSingleNode("/service/env[@name='$name']")
            $target = $new.SelectSingleNode("/service/env[@name='$name']")
            if (-not $mine -or -not $shipped -or -not $target) { continue }
            if ($mine.GetAttribute('value') -cne $shipped.GetAttribute('value')) {
                $target.SetAttribute('value', $mine.GetAttribute('value'))
                $changed = $true
            }
        }
        if ($changed) {
            Copy-Item -LiteralPath $NewFile -Destination ([IO.Path]::ChangeExtension($NewFile, '.default.xml')) -Force
            [IO.File]::WriteAllText($NewFile, $new.OuterXml, (New-Object Text.UTF8Encoding($false)))
        }
    } catch { Write-Warning "Service settings not carried over: $($_.Exception.Message)" }
}

function Restore-PreviousPayload([int]$MoveTimeoutSeconds = 60) {
    # Puts the previous program back, whatever step was reached.
    $old = Join-Path $InstallDirectory 'old'
    $new = Join-Path $InstallDirectory 'new'
    $marker = Join-Path $InstallDirectory 'swap.json'
    $swap = $null
    try { $swap = [IO.File]::ReadAllText($marker) | ConvertFrom-Json } catch { }
    Stop-MovvizService
    foreach ($name in $PayloadNames) {
        $saved = Join-Path $old $name
        if (-not [IO.Directory]::Exists($saved)) { continue }
        $current = Join-Path $InstallDirectory $name
        # Listed once every old file had left: what is there now is the new one.
        if ($swap -and @($swap.placed) -contains $name) { Move-PayloadPart $current (Join-Path $new $name) $MoveTimeoutSeconds }
        Move-PayloadPart $saved $current $MoveTimeoutSeconds
    }
    if (-not (Test-Payload $InstallDirectory)) { throw 'The previous program could not be put back completely' }
    Set-DisplayedVersion (Get-PayloadVersion $InstallDirectory)
    Start-MovvizService
    Remove-Item -LiteralPath $marker -Force
    Remove-PayloadLeftover $new
    Remove-PayloadLeftover $old
}

function Enter-SwapLock([int]$TimeoutSeconds) {
    $mutex = New-Object Threading.Mutex($false, 'Global\MovvizPayloadSwap')
    try { if ($mutex.WaitOne([TimeSpan]::FromSeconds($TimeoutSeconds))) { return $mutex } }
    catch [Threading.AbandonedMutexException] { return $mutex }
    $mutex.Dispose()
    return $null
}

function Restore-InterruptedSwap {
    # Power cut or killed installer in the middle of a replacement.
    # Returns $true when a previous program was put back.
    if (-not (Test-Path -LiteralPath (Join-Path $InstallDirectory 'swap.json'))) { return $false }
    $lock = Enter-SwapLock 0
    if (-not $lock) { return $false }
    try { Restore-PreviousPayload; return $true } finally { $lock.ReleaseMutex(); $lock.Dispose() }
}

function Install-StagedPayload([string]$Version, [int]$MoveTimeoutSeconds = 60, [int]$StartTimeoutSeconds = 300) {
    # Returns @{ code; detail; restored; previousVersion }, code '' on success.
    $new = Join-Path $InstallDirectory 'new'
    $old = Join-Path $InstallDirectory 'old'
    $marker = Join-Path $InstallDirectory 'swap.json'
    $result = @{ version = $Version; code = ''; detail = ''; restored = $false; previousVersion = '' }
    $lock = Enter-SwapLock 600
    if (-not $lock) { $result.code = 'already_running'; $result.detail = 'Another replacement is running'; return $result }
    $reversible = $false
    try {
        if (Test-Path -LiteralPath $marker) { Restore-StagedAside }
        $reversible = Test-Payload $InstallDirectory
        $result.previousVersion = Get-PayloadVersion $InstallDirectory
        if (-not (Test-Payload $new) -or (Get-PayloadVersion $new) -cne $Version) { throw (New-UpdateFailure 'payload_incomplete' $new) }
        Remove-PayloadLeftover $old $MoveTimeoutSeconds
        if (Test-Path -LiteralPath $old) { throw (New-UpdateFailure 'file_in_use' $old) }
        Stop-MovvizService
        [void][IO.Directory]::CreateDirectory($old)
        $placed = @()
        foreach ($name in $PayloadNames) {
            [IO.File]::WriteAllText($marker, (@{ version = $Version; previousVersion = $result.previousVersion; placed = $placed } | ConvertTo-Json -Compress))
            Move-PayloadPart (Join-Path $InstallDirectory $name) (Join-Path $old $name) $MoveTimeoutSeconds
            $placed += $name
            [IO.File]::WriteAllText($marker, (@{ version = $Version; previousVersion = $result.previousVersion; placed = $placed } | ConvertTo-Json -Compress))
            Move-PayloadPart (Join-Path $new $name) (Join-Path $InstallDirectory $name) $MoveTimeoutSeconds
        }
        Copy-ServiceSettings (Join-Path $old 'service\movviz-service.xml') (Join-Path $InstallDirectory 'service\movviz-service.xml')
        Start-MovvizService
        if ($reversible -and -not (Wait-MovvizVersion $Version $StartTimeoutSeconds)) {
            throw (New-UpdateFailure 'start_failed' "Movviz $Version did not answer after its installation")
        }
        Remove-Item -LiteralPath $marker -Force
        Remove-PayloadLeftover $new
        Remove-PayloadLeftover $old
    } catch {
        $result.code = Get-UpdateFailureCode $_ 'install_failed'
        $result.detail = $_.Exception.Message
        if ($result.code -eq 'file_in_use') {
            $users = Get-FileUsers $result.detail
            if ($users) { $result.detail = "$($result.detail) ($users)" }
        }
        if (Test-Path -LiteralPath $marker) {
            if ($reversible) {
                try { Restore-PreviousPayload $MoveTimeoutSeconds; $result.restored = $true }
                catch { $result.detail = "$($result.detail) - $($_.Exception.Message)" }
            } else {
                # First installation, or a program already broken: nothing worth
                # going back to, the new files stay for the next attempt.
                Remove-Item -LiteralPath $marker -Force
            }
        } else {
            $result.restored = $reversible
            if ($reversible) { Set-DisplayedVersion $result.previousVersion }
        }
    } finally { $lock.ReleaseMutex(); $lock.Dispose() }
    return $result
}

function Restore-StagedAside {
    # A replacement was interrupted earlier and the installer has just copied a
    # fresh payload in {app}\new: finish the recovery without losing it.
    $new = Join-Path $InstallDirectory 'new'
    $aside = Join-Path $InstallDirectory 'new.next'
    Remove-PayloadLeftover $aside
    Move-PayloadPart $new $aside 30
    try { Restore-PreviousPayload } finally {
        Remove-PayloadLeftover $new
        Move-PayloadPart $aside $new 30
    }
}
