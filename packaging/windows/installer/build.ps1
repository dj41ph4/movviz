<#
  Movviz - build the Windows installer (.exe).

  Pipeline:
    1. Build the Next.js production bundle (standalone output).
    2. Stage the app + a bundled Node runtime + NSSM service manager.
    3. Generate the app icon.
    4. Compile the Inno Setup script into dist\Movviz-Setup-<version>.exe.

  Usage (from anywhere):
      powershell -ExecutionPolicy Bypass -File packaging\windows\installer\build.ps1
#>

$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$root = Resolve-Path (Join-Path $here "..\..\..")
$stage = Join-Path $here "stage"
$tools = Join-Path $here ".tools"
$dist = Join-Path $root "dist"

function Step($m) { Write-Host "==> $m" -ForegroundColor Cyan }

# --- Version from package.json ---------------------------------------------
$pkg = Get-Content (Join-Path $root "package.json") -Raw | ConvertFrom-Json
$version = $pkg.version
Step "Building Movviz installer v$version"

# --- Locate Inno Setup compiler --------------------------------------------
$iscc = @(
  "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
  "$env:ProgramFiles\Inno Setup 6\ISCC.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw "Inno Setup 6 (ISCC.exe) not found. Install it from https://jrsoftware.org/isdl.php" }

# --- Locate bundled Node ----------------------------------------------------
$nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodeExe) { throw "node.exe not found on PATH - cannot bundle the runtime." }

# --- 1. Build ---------------------------------------------------------------
Step "Building production bundle"
Push-Location $root
try {
  if (-not (Test-Path (Join-Path $root "node_modules"))) { npm install --no-audit --no-fund }
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "next build failed" }
} finally { Pop-Location }

$standalone = Join-Path $root ".next\standalone"
if (-not (Test-Path (Join-Path $standalone "server.js"))) {
  throw "standalone server.js not found - ensure next.config has output:'standalone'."
}

# --- 2. Stage ---------------------------------------------------------------
Step "Staging files"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force (Join-Path $stage "app") | Out-Null
New-Item -ItemType Directory -Force (Join-Path $stage "runtime") | Out-Null
New-Item -ItemType Directory -Force (Join-Path $stage "service") | Out-Null
# Ephemeral download/extraction workspace used by the bundled
# FFmpeg runtime.  The previous Windows release script referenced files under
# stage\.tools before this directory existed, so Invoke-WebRequest failed with
# DirectoryNotFoundException before ffmpeg.exe/ffprobe.exe could be bundled.
New-Item -ItemType Directory -Force (Join-Path $stage ".tools") | Out-Null

# App = standalone + static + public
Copy-Item -Recurse -Force (Join-Path $standalone "*") (Join-Path $stage "app")
Copy-Item -Recurse -Force (Join-Path $root ".next\static") (Join-Path $stage "app\.next\static")
if (Test-Path (Join-Path $root "public")) {
  Copy-Item -Recurse -Force (Join-Path $root "public") (Join-Path $stage "app\public")
}
# Read at runtime via process.cwd() (src/lib/changelog.ts) for the in-app
# "what's new" popup — the standalone build's file tracer only grabs files
# reachable through static imports, never a process.cwd()-joined path, so
# these were silently missing from every installed build without this copy.
Get-ChildItem -Path $root -Filter "CHANGELOG*.md" -File | Copy-Item -Destination (Join-Path $stage "app") -Force

# Download engine — bundled next to the app so the web server spawns it on boot.
Step "Staging download engine"
$engineSrc = Join-Path $root "engine"
$engineNM = Join-Path $engineSrc "node_modules"
if (-not (Test-Path $engineNM)) {
  Write-Host "  installing engine dependencies..." -ForegroundColor DarkGray
  Push-Location $engineSrc
  try { npm install --no-audit --no-fund } finally { Pop-Location }
}
# Wipe any partial engine/ copied by Next.js standalone trace (it only grabs
# the entry point index.mjs — the rest is missing). We re-copy the full source.
$stageEngine = Join-Path $stage "app\engine"
if (Test-Path $stageEngine) { Remove-Item $stageEngine -Recurse -Force }
New-Item -ItemType Directory -Force $stageEngine | Out-Null
Copy-Item -Recurse -Force (Join-Path $engineSrc "src") (Join-Path $stageEngine "src")
Copy-Item -Force (Join-Path $engineSrc "package.json") (Join-Path $stageEngine "package.json")
Copy-Item -Recurse -Force $engineNM (Join-Path $stageEngine "node_modules")

# Cloudflare resolver — built and bundled so the web server can spawn it on demand.
Step "Staging Cloudflare resolver"
$resolverSrc = Join-Path $root "resolver"
$resolverNM = Join-Path $resolverSrc "node_modules"
if (-not (Test-Path $resolverNM)) {
  Write-Host "  installing resolver dependencies..." -ForegroundColor DarkGray
  Push-Location $resolverSrc
  try { npm install --no-audit --no-fund } finally { Pop-Location }
}
Write-Host "  building resolver TypeScript..." -ForegroundColor DarkGray
Push-Location $resolverSrc
try { npm run build } finally { Pop-Location }
$stageResolver = Join-Path $stage "app\resolver"
if (Test-Path $stageResolver) { Remove-Item $stageResolver -Recurse -Force }
New-Item -ItemType Directory -Force $stageResolver | Out-Null
Copy-Item -Recurse -Force (Join-Path $resolverSrc "dist") (Join-Path $stageResolver "dist")
Copy-Item -Force (Join-Path $resolverSrc "package.json") (Join-Path $stageResolver "package.json")
Copy-Item -Recurse -Force $resolverNM (Join-Path $stageResolver "node_modules")

# Runtime = local node.exe
Copy-Item -Force $nodeExe (Join-Path $stage "runtime\node.exe")

# Media runtime — Windows must not depend on the interactive user PATH because
# Movviz runs as a service.  Bundle a static LGPL FFmpeg build (ffmpeg+ffprobe)
# in the installer; mediaRuntime.ts resolves this directory first.
Step "Staging FFmpeg media runtime"
$ffmpegRuntimeDir = Join-Path $stage "runtime\ffmpeg"
New-Item -ItemType Directory -Force $ffmpegRuntimeDir | Out-Null
$ffmpegZip = Join-Path $stage ".tools\ffmpeg.zip"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
# BtbN renames its pinned builds on every FFmpeg point release (n9.0 → n9.1
# vanished on 2026-11-29 and every release build failed on a 404): the newest
# 9.x LGPL archive is read from the release itself, never typed here.
$ffmpegRelease = Invoke-RestMethod -Uri "https://api.github.com/repos/FFmpeg-Builds/FFmpeg-Builds/releases/tags/latest" -Headers @{ "User-Agent" = "movviz-build" }
$ffmpegAsset = $ffmpegRelease.assets | Where-Object { $_.name -match '^ffmpeg-n9\.\d+-latest-win64-lgpl-9\.\d+\.zip$' } | Sort-Object { [version]($_.name -replace '^ffmpeg-n(9\.\d+)-.*$', '$1') } | Select-Object -Last 1
if (-not $ffmpegAsset) { throw "No FFmpeg 9.x win64 LGPL build in the FFmpeg-Builds latest release" }
$ffmpegUrl = $ffmpegAsset.browser_download_url
Write-Host "  FFmpeg: $($ffmpegAsset.name)"
$ffmpegExtract = Join-Path $stage ".tools\ffmpeg-extract"
$ffmpegReady = $false
for ($attempt = 1; $attempt -le 4; $attempt++) {
  try {
    if (Test-Path $ffmpegZip) { Remove-Item -LiteralPath $ffmpegZip -Force }
    if (Test-Path $ffmpegExtract) { Remove-Item -LiteralPath $ffmpegExtract -Recurse -Force }
    # curl retries interrupted transfers; validating the ZIP also catches a
    # successful HTTP response with a truncated or invalid body.
    & curl.exe --fail --location --show-error --retry 3 --retry-all-errors --connect-timeout 30 --max-time 600 --output $ffmpegZip $ffmpegUrl
    if ($LASTEXITCODE -ne 0) { throw "FFmpeg download failed with exit code $LASTEXITCODE" }
    Expand-Archive -LiteralPath $ffmpegZip -DestinationPath $ffmpegExtract -Force -ErrorAction Stop
    foreach ($name in @("ffmpeg.exe", "ffprobe.exe")) {
      if (-not (Get-ChildItem -Path $ffmpegExtract -Recurse -Filter $name | Select-Object -First 1)) { throw "$name missing from archive" }
    }
    $ffmpegReady = $true
    break
  } catch {
    Write-Warning "FFmpeg download/extraction attempt $attempt failed: $_"
    if ($attempt -lt 4) { Start-Sleep -Seconds (5 * $attempt) }
  }
}
if (-not $ffmpegReady) { throw "Unable to download and verify the FFmpeg archive after 4 attempts" }
foreach ($name in @("ffmpeg.exe", "ffprobe.exe")) {
  $found = Get-ChildItem -Path $ffmpegExtract -Recurse -Filter $name | Select-Object -First 1
  if (-not $found) { throw "$name not found in downloaded FFmpeg archive" }
  Copy-Item -Force $found.FullName (Join-Path $ffmpegRuntimeDir $name)
}
& (Join-Path $ffmpegRuntimeDir "ffmpeg.exe") -version | Select-Object -First 1
& (Join-Path $ffmpegRuntimeDir "ffprobe.exe") -version | Select-Object -First 1
Remove-Item -Force $ffmpegZip
Remove-Item -Recurse -Force $ffmpegExtract

# Service wrapper = WinSW (single exe driven by movviz-service.xml).
$winsw = Join-Path $tools "WinSW-x64.exe"
if (-not (Test-Path $winsw)) {
  Step "Fetching WinSW (service wrapper)"
  New-Item -ItemType Directory -Force $tools | Out-Null
  try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri "https://github.com/winsw/winsw/releases/download/v2.12.0/WinSW-x64.exe" -OutFile $winsw -UseBasicParsing
  } catch {
    throw "Could not download WinSW. Place WinSW-x64.exe at $winsw and re-run. ($_)"
  }
}
Copy-Item -Force $winsw (Join-Path $stage "service\movviz-service.exe")
Copy-Item -Force (Join-Path $here "movviz-service.xml") (Join-Path $stage "service")
New-Item -ItemType Directory -Force (Join-Path $stage "updater") | Out-Null
Copy-Item -Force $winsw (Join-Path $stage "updater\movviz-updater.exe")
foreach ($file in @('movviz-updater.xml', 'update-service.ps1', 'update-worker.ps1', 'payload.ps1', 'apply-update.ps1', 'register-updater.ps1')) {
  Copy-Item -Force (Join-Path $here $file) (Join-Path $stage "updater")
}

# --- 3. Icon ----------------------------------------------------------------
Step "Generating icon"
& (Join-Path $here "make-icon.ps1") -OutFile (Join-Path $here "movviz.ico")

# --- 4. Compile installer ---------------------------------------------------
Step "Compiling installer with Inno Setup"
New-Item -ItemType Directory -Force $dist | Out-Null
& $iscc "/DAppVersion=$version" (Join-Path $here "movviz.iss")
if ($LASTEXITCODE -ne 0) { throw "ISCC failed" }

$out = Join-Path $dist "Movviz-Setup-$version.exe"
Write-Host ""
Write-Host "Installer built: $out" -ForegroundColor Green
