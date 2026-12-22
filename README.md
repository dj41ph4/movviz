<p align="center">
  <strong>English</strong> · <a href="README.fr.md">Français</a> · <a href="README.nl.md">Nederlands</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a>
</p>

<div align="center">

<br>

<img src="public/brand/m/movviz-logo-h-960.webp" width="580" alt="MOVVIZ" />

<br>

### Your catalog. Your server. Your rules.

<p><strong>Current version: v1.29.61</strong></p>

**A complete self-hosted media platform — from discovery to playback.**

<br>

<a href="https://github.com/dj41ph4/movviz/releases/latest"><img src="https://img.shields.io/badge/DOWNLOAD-WINDOWS-7C3AED?style=for-the-badge&logo=windows&logoColor=white&labelColor=0B1026" alt="Download MOVVIZ for Windows" /></a>
<a href="https://github.com/dj41ph4/movviz/releases/latest"><img src="https://img.shields.io/badge/MACOS-APPLE_SILICON_%2F_INTEL-E6E9F5?style=for-the-badge&logo=apple&logoColor=white&labelColor=0B1026" alt="MOVVIZ for macOS" /></a>
<a href="https://github.com/dj41ph4/movviz/releases/latest"><img src="https://img.shields.io/badge/LINUX-x64-C04BFF?style=for-the-badge&logo=linux&logoColor=white&labelColor=0B1026" alt="MOVVIZ for Linux" /></a>
<a href="https://hub.docker.com/r/dj41ph4/movviz"><img src="https://img.shields.io/badge/DOCKER-NAS-34E2FF?style=for-the-badge&logo=docker&logoColor=0B1026&labelColor=0B1026" alt="MOVVIZ on Docker" /></a>

<a href="https://github.com/dj41ph4/movviz/releases/latest"><img src="https://img.shields.io/badge/SYNOLOGY-DSM_7.2-4A90E2?style=for-the-badge&logo=synology&logoColor=white&labelColor=0B1026" alt="MOVVIZ for Synology" /></a>
<a href="https://github.com/dj41ph4/movviz/releases/latest"><img src="https://img.shields.io/badge/UGREEN-UGOS_PRO-43E6A0?style=for-the-badge&labelColor=0B1026" alt="MOVVIZ for UGREEN" /></a>
<a href="https://github.com/dj41ph4/movviz/releases/latest"><img src="https://img.shields.io/badge/ANDROID_TV-APK-7C3AED?style=for-the-badge&logo=googletv&logoColor=white&labelColor=0B1026" alt="MOVVIZ for Android TV" /></a>
<a href="https://github.com/dj41ph4/movviz/releases/latest"><img src="https://img.shields.io/badge/ANDROID-APK-C04BFF?style=for-the-badge&logo=android&logoColor=white&labelColor=0B1026" alt="MOVVIZ for Android" /></a>

<br><br>

<img src="https://img.shields.io/github/v/release/dj41ph4/movviz?style=flat-square&label=release&labelColor=131836&color=7C3AED" alt="Release" />
<img src="https://img.shields.io/badge/Android_TV-native-7C3AED?style=flat-square&logo=googletv&logoColor=white&labelColor=131836" alt="Native Android TV" />
<img src="https://img.shields.io/badge/Android-native-C04BFF?style=flat-square&logo=android&logoColor=white&labelColor=131836" alt="Native Android" />
<img src="https://img.shields.io/badge/Tizen-beta-34E2FF?style=flat-square&logo=samsung&logoColor=white&labelColor=131836" alt="Tizen beta" />
<img src="https://img.shields.io/badge/iPhone_%2F_iPad-Safari-E6E9F5?style=flat-square&logo=safari&logoColor=white&labelColor=131836" alt="iPhone and iPad" />
<img src="https://img.shields.io/badge/Chromecast_%2F_DLNA-Play_on…-34E2FF?style=flat-square&logo=googlecast&logoColor=white&labelColor=131836" alt="Chromecast and DLNA" />
<img src="https://img.shields.io/badge/Plex-optional-E5A00D?style=flat-square&logo=plex&labelColor=131836" alt="Plex optional" />
<img src="https://img.shields.io/badge/GPL--3.0-open_source-43E6A0?style=flat-square&labelColor=131836" alt="GPL-3.0" />

<br><br>

**Discover · Request · Search · Download · Organize · Watch · Recommend**

<br><br>

<img src="assets/screenshots/readme-hero-promo.webp" width="600" alt="MOVVIZ overview — desktop, TV, mobile, acquisition, playback and AI" />

<br><br>

[**Why MOVVIZ**](#-why-movviz) · [**Features**](#-one-app-the-entire-workflow) · [**Platforms**](#-every-platform) · [**Everything MOVVIZ does**](#-everything-movviz-does) · [**Installation**](#-installation) · [**Architecture**](#-architecture) · [**Changelog**](CHANGELOG.en.md)

<br>

</div>

---

## ✦ Why MOVVIZ

Self-hosted media stacks are powerful, but they often turn into a chain of separate applications: one for requests, one for movies, one for TV shows, one for indexers, one for downloading, one for playback, and one for monitoring.

**MOVVIZ turns that chain into a single product.**

```text
Discover
   ↓
Request
   ↓
Find the right release
   ↓
Download
   ↓
Import and organize
   ↓
Watch
   ↓
Sync viewing history
   ↓
Recommend what comes next
```

The same system knows what you want, what you own, what is missing, what is downloading, what is available, what you have watched, and what you might enjoy next.

> **One user state. One interface. One media universe.**

| Usually | With MOVVIZ |
| --- | --- |
| A request app | ✅ Built-in requests, permissions and approval |
| A movie manager + a TV show manager | ✅ One library for movies and TV shows |
| An indexer aggregator | ✅ Torznab / Newznab indexers, built-in catalog and anti-blocking resolver |
| A torrent client | ✅ Embedded WebTorrent |
| A playback server | ✅ Adaptive Direct Play / Remux / transcoding player |
| A statistics tool | ✅ History, statistics and active sessions |
| A recommendation assistant | ✅ MOVVIZ AI, connected to your library and history |

<table>
<tr>
<td width="50%" align="center"><img src="assets/screenshots/discover.webp" width="100%" alt="MOVVIZ Discover interface" /></td>
<td width="50%" align="center"><img src="assets/screenshots/library.webp" width="100%" alt="MOVVIZ Library interface" /></td>
</tr>
<tr>
<td align="center"><sub><b>Discover</b> — cinematic discovery, services and recommendations.</sub></td>
<td align="center"><sub><b>Your library</b> — one place for movies, series, collections and availability.</sub></td>
</tr>
</table>

---

## ⚡ One app, the entire workflow

<table>
<tr>
<td width="33%" valign="top">

### 🎬 Discover

- Cinematic hero
- Trending and new releases
- Netflix / Disney+ / Prime Video…
- Movies and TV shows
- Genres, studios, networks
- Actors and directors
- Collections and sagas
- Release calendar
- Personal suggestions
- Trailers
- Seasonal rows

</td>
<td width="33%" valign="top">

### 🔎 Acquire

- Torznab / Newznab
- Multi-indexer search
- Release scoring
- Configurable qualities
- Custom formats
- Integrated WebTorrent
- Automatic import
- Renaming
- Quality upgrades
- Season packs and complete series
- Anime and fan editions

</td>
<td width="33%" valign="top">

### ▶️ Watch

- Direct Play
- Remux
- FFmpeg transcoding
- Hardware acceleration
- HDR → SDR when required
- Audio / subtitles
- Intro / credits
- Next episode
- Exact resume point
- Play on Chromecast / DLNA
- iPhone and iPad

</td>
</tr>
<tr>
<td width="33%" valign="top">

### 👤 Understand

- Watched / unwatched
- History
- Progress
- Ratings
- Likes / dislikes
- My List
- Preferences
- Isolated profiles
- Recommendations
- Statistics
- Per-profile language

</td>
<td width="33%" valign="top">

### 🧠 Assist

- MOVVIZ AI
- Natural conversation
- Library context
- User history
- Explained recommendations
- Fact-checking web search
- In-app actions
- Dictation and voice
- Typo-tolerant
- Follows you across screens

</td>
<td width="33%" valign="top">

### 🩺 Operate

- Doctor MOVVIZ
- Service health
- Centralized logs
- Scheduled jobs
- FFmpeg benchmarks
- CPU / RAM / latency
- Backup / restore
- One-click updates
- Self-repair
- Essential / Expert modes

</td>
</tr>
</table>

---

## 🎞️ A player that adapts to the client

MOVVIZ does not transcode by default. It chooses the lightest processing path required by the media file and the capabilities of the device.

```mermaid
flowchart LR
    F[Media file] --> E{Playback Engine}
    C[Client capabilities] --> E
    E -->|Compatible| D[Direct Play]
    E -->|Container / audio| R[Remux]
    E -->|Unsupported codec| T[Transcoding]
    T --> G[GPU when available]
    T --> P[CPU fallback]
    T --> H[HDR / DV → SDR when required]
```

**The best transcode is the one you avoid when it is not needed.**

| Hardware acceleration | Where |
| --- | --- |
| **NVIDIA NVENC** | Windows, Linux, Docker |
| **Intel Quick Sync (QSV)** | Windows, Linux, Docker, NAS with an iGPU |
| **VAAPI** | Linux, Docker, NAS |
| **AMD AMF** | Windows |
| **Apple VideoToolbox** | macOS |

Badly muxed MKVs (tracks written at the end of the file) are fixed on the fly so they still play directly, Dolby Vision is detected, and audio and subtitles follow the profile language.

---

## 🌊 Integrated WebTorrent

MOVVIZ includes its own BitTorrent engine based on **WebTorrent**.

No separate torrent client is required for the main workflow.

```text
Movie / TV show
    ↓
Indexer search
    ↓
Analysis and scoring
    ↓
Selection
    ↓
WebTorrent
    ↓
Download
    ↓
Import / rename
    ↓
Library
```

MOVVIZ handles movie/TV queues, resume, limits, progress, seeding after import, orphaned torrents, and quality upgrades.

---

## 📺 One product, every screen

<table>
<tr>
<td width="25%" valign="top" align="center">

### 🖥 Desktop / Web

Full interface  
Administration  
Library  
Discovery  
Downloads  
Player  
MOVVIZ AI

</td>
<td width="25%" valign="top" align="center">

### 📺 Android TV

**Native app**  
Kotlin  
Jetpack Compose  
Media3  
D-pad  
10-foot UI

</td>
<td width="25%" valign="top" align="center">

### 📱 Android

**Native app**  
Portrait  
Landscape  
Foldables  
Native player  
Voice AI

</td>
<td width="25%" valign="top" align="center">

### 📺 Samsung TV

Tizen  
Remote control  
TV interface  
**Status: beta**

</td>
</tr>
<tr>
<td width="25%" valign="top" align="center">

### 🍏 iPhone / iPad

Safari  
Touch interface  
Adapted playback  
Dolby Vision detected

</td>
<td width="25%" valign="top" align="center">

### 📡 Play on…

Chromecast / Google Cast  
DLNA TVs  
Samsung Smart View  
From any screen

</td>
<td width="25%" valign="top" align="center">

### 🧩 Movviz Companion

Browser extension  
Chrome · Edge · Brave · Firefox  
One-click requests  
Live status

</td>
<td width="25%" valign="top" align="center">

### 🔗 API

Per-user API tokens  
Webhooks  
LifeHub export  
Notifications

</td>
</tr>
</table>

The backend remains shared: history, resume points, library, downloads, and user context are not reimplemented separately for each screen. A change on one device shows up **instantly** on the others.

<p align="center">
  <img src="assets/screenshots/mobile.webp" width="220" alt="MOVVIZ native Android mobile interface" />
</p>
<p align="center"><sub><b>Native Android client</b> — the same library, history and downloads in a touch-first interface.</sub></p>

---

## 🧭 Every platform

### Server

| Platform | Architectures | Package | Updates |
| --- | --- | --- | --- |
| 🪟 **Windows** | x64 | `Movviz-Setup-x.y.z.exe` installer, Windows service | One-click and automatic, through the *Movviz Update* service |
| 🍎 **macOS** 13+ | Apple Silicon, Intel | `movviz-macos.tar.gz` + guided installer | One-click and automatic |
| 🐧 **Linux** | x64 | `movviz-linux-x64.tar.gz` + systemd service | One-click |
| 🐳 **Docker** | amd64, arm64 | `dj41ph4/movviz:latest` | New image |
| 🟦 **Synology** DSM 7.2+ | x86_64, armv8 | Native `.spk` package | Package Center |
| 🟩 **UGREEN** UGOS Pro | amd64, arm64 | Native `.upk` package | App Center |
| 🗄 **Other NAS** (QNAP, Unraid, TrueNAS…) | amd64, arm64 | Docker | New image |

### Clients

| Client | Technology | Status | Updates |
| --- | --- | --- | --- |
| 🖥 **Web / desktop** (Chrome, Edge, Firefox, Safari) | Next.js / React | Stable | With the server |
| 📱 **Mobile and tablet browser** | Adaptive touch interface | Stable | With the server |
| 🍏 **iPhone / iPad** | Safari, adapted playback | Stable | With the server |
| 📺 **Android TV / Google TV** | Kotlin, Compose for TV, Media3 | Stable | Built into the app |
| 📱 **Android phone, tablet and foldable** | Kotlin, Compose, Media3 | Stable | Built into the app |
| 📺 **Samsung TV** (Tizen) | JavaScript, AVPlay | Beta | `.wgt` package |
| 📡 **Chromecast / Google Cast, DLNA TVs, Samsung Smart View** | Play on… | Stable | — |
| 🧩 **Movviz Companion** (Chrome, Edge, Brave, Firefox) | Browser extension | Stable | Releases |

---

## 👤 Real user context

MOVVIZ keeps concepts separate when they need to remain separate.

```text
PROFILE
├── History
├── Watched / unwatched
├── Progress
├── Resume point
├── Ratings
├── My List
├── Preferences
├── Language (interface, audio, subtitles)
├── Recommendations
└── AI context
```

Watching the same movie several times does not create several movies. Leaving after a few minutes does not mark it as watched. Clearing a resume point does not erase viewing history.

Each profile has its own context and its own recommendations.

---

## 🤖 MOVVIZ AI

MOVVIZ AI is not a chatbot bolted onto the side of the application.

It can use MOVVIZ context: library, history, ratings, preferences, actors, directors, collections, availability, and the application's current state.

```text
“I want a short, dark, finished series
that I have never watched.”

MOVVIZ AI
├── understands the request
├── checks your history
├── excludes what you already watched
├── uses your preferences
├── verifies available data
└── suggests the best candidates
```

Then the conversation can continue:

```text
— What is special about the second one?
— Same genre, but shorter.
— Add that one.
— Play it.
```

The application remains responsible for facts, data, and actions. AI focuses on understanding, reasoning, choosing, and explaining.

Powered by **Google Gemini** (several keys used in turn) with **real web search** to check facts. Suggestions arrive as clickable cards, the conversation continues by voice and follows you from one screen to the next.

---

## 🟠 Plex: integrated, never required

Plex is an **optional integration**, not the core of MOVVIZ.

MOVVIZ can synchronize information such as the library, history, resume points, watched states, or profiles while remaining fully capable of managing and playing local files without Plex.

```mermaid
flowchart LR
    M[MOVVIZ] <-->|Library| P[Plex]
    M <-->|History| P
    M <-->|Watched / unwatched| P
    M <-->|Resume points| P
    M <-->|Profiles| P
```

Plex sign-in by **QR code** on desktop, Android TV and Samsung.

---

## 🔌 You do not start from scratch

| Source | Import / integration |
| --- | --- |
| **Netflix** | CSV viewing history |
| **Plex** | Library, history, resume points, profiles, users |
| **Trakt** | Lists |
| **IMDb** | Lists |
| **Letterboxd** | Lists |
| **Seerr / Overseerr** | Existing requests |
| **LifeHub** | Watched-history export with an API key |

Notifications: Discord, Telegram, Gotify, Slack, Pushbullet, and HTTP webhooks, plus in-app alerts.

**Movviz Companion** adds a MOVVIZ button on TMDb, IMDb, AlloCiné, SensCritique, TheTVDB, Letterboxd, Rotten Tomatoes, JustWatch, Trakt, Taste and Netflix: one click to request a movie or TV show, with its live status.

---

## 📅 Automation

MOVVIZ runs the background tasks required to keep everything consistent:

**today's releases · missing episodes · RSS · quality upgrades · metadata · imports · indexers · downloads · Plex · intros · credits · recycle bin · diagnostics · benchmarks · backups · corrupt files · duplicates · episode placement**

User actions remain higher priority than background work.

---

## ⚙️ Built to be operated, not babysat

MOVVIZ keeps day-to-day operation visible instead of hiding it behind configuration files. The Control Center checks the essentials, exposes guided paths for common tasks, and keeps advanced controls available in Expert mode when you need them.

<p align="center">
  <img src="assets/screenshots/control-center.webp" width="900" alt="MOVVIZ Control Center and settings" />
</p>

**Live health checks · guided configuration · Essential and Expert modes · diagnostics in one place.**

---

## 📚 Everything MOVVIZ does

The full catalog, area by area. Click to expand.

<details>
<summary><b>🎬 Discovery</b></summary>

<br>

- Cinematic hero with title logos, technical badges and trailer
- Home rows: Continue watching, My List, recently added, recently added episodes, MOVVIZ trending, picked for you
- Separate Movies and TV Shows, customizable rows, same order on web, Android TV and Android
- Streaming services (Netflix, Disney+, Prime Video, Max, OCS…), studios and networks
- Genres, discovery by continent, release calendar, announced movies
- Seasonal rows: Halloween, Christmas, New Year, Valentine's Day, Easter, summer
- Actor and director pages with filmography, TMDb sagas and custom collections
- TMDb, IMDb, Rotten Tomatoes, Metacritic and AlloCiné ratings
- YouTube trailers, with a fallback video when YouTube blocks playback
- Instant, typo-tolerant search on every client

</details>

<details>
<summary><b>🙋 Requests and users</b></summary>

<br>

- Requests for movies, TV shows, seasons or episodes, auto-approved or approved by an administrator
- Per-user permissions: request, complete what is missing, replace or delete (administrators)
- Issue reporting on a title (*Issues*)
- Local accounts, Plex sign-in, Plex user import, avatars
- Multiple profiles, each with its own history, resume points and recommendations
- Personal API tokens (`mvz_…`) inheriting the account's permissions
- Active sessions visible

</details>

<details>
<summary><b>🔎 Acquisition</b></summary>

<br>

- Generic Torznab and Newznab indexers, plus a ready-to-use catalog (YGGReborn, C411, Torr9, V3x, Tr4ker, NZBgeek, NZBFinder, DrunkenSlug, DOGnzb, NZBcat…)
- Built-in resolver for indexers protected by a verification page
- Release scoring, quality profiles, custom formats, required or forbidden terms, unwanted editions filtered out
- Automatic search when adding, continuous RSS, missing-item retries with progressive backoff
- Manual search with release choice, blocklist for releases and blocked torrents
- Season packs and complete series: replace or complete a started season, your choice
- Multi-episode compilations recognized, same-name series told apart
- Anime: TVDB or TMDb order per series, Fan-Kai fan editions, titled complete series sorted episode by episode
- Automatic quality upgrades, with a safe replacement that lets the current playback finish

</details>

<details>
<summary><b>🌊 Downloads</b></summary>

<br>

- Embedded WebTorrent engine, no separate client
- Movie and TV queues, priorities, speed limits, resume after restart
- Seeding after import, re-seeding, orphaned torrents cleaned up
- Configurable BitTorrent ports, manual port forwarding, Docker port mapping
- Automatic recovery of stalled downloads
- Live progress on every screen

</details>

<details>
<summary><b>📁 Library</b></summary>

<br>

- Automatic import, renaming from configurable templates, clean folders
- File analysis (codec, resolution, HDR, audio, languages) with FFprobe
- Multiple versions of the same movie
- Corrupt-file and duplicate detection, with guided resolution
- Self-correcting placement: an episode filed in the wrong place finds its way back
- Wanted, calendar, exclusions, recycle bin with restore
- Specials, double episodes, old and new numbering schemes
- External disk preparation on Mac, right from the first-run wizard

</details>

<details>
<summary><b>▶️ Playback</b></summary>

<br>

- Direct Play → Remux → transcoding decision engine, based on the file and the device
- NVENC, Quick Sync, VAAPI, AMF and VideoToolbox hardware acceleration, with CPU fallback
- HDR / Dolby Vision → SDR conversion when the screen requires it
- MKVs with tracks written at the end of the file fixed on the fly
- Audio and subtitle tracks chosen from the profile language
- Intro and credits markers, one-press "Skip credits", next episode
- Exact resume point, reliable "Watched" rule (leaving after a few minutes does not count)
- Long buffer and smooth playback, even when the window is hidden
- iPhone and iPad: playback adapted to Safari, seeking without stalls
- Native Media3 players on Android TV and Android, AVPlay on Samsung

</details>

<details>
<summary><b>📡 Play on…</b></summary>

<br>

- Casting to Chromecast and Google Cast, DLNA TVs and Samsung Smart View
- From the browser, Android, or the player while it is playing
- Network screens discovered automatically, including those near your phone away from home
- Works even far from the server
- Smoother 4K movies on a server without a graphics card, HDR → SDR following the player setting

</details>

<details>
<summary><b>👤 Profiles, accessibility and real time</b></summary>

<br>

- History, watched states, resume points, ratings, likes / dislikes, My List, viewing statistics
- "Clear playback" resets a profile without touching the library
- Profile language: interface, audio and subtitles set automatically
- Per-profile accessibility: text size, reduced motion
- Real-time events: a change on one device appears instantly on the others
- Installable web app (PWA)

</details>

<details>
<summary><b>🤖 MOVVIZ AI</b></summary>

<br>

- Natural conversation, understands you despite typos
- Full context: library, history, rewatches, series left unfinished, ratings and reviews
- Explained recommendations, filmographies and lists as clickable cards
- Actions: add to My List, request, start playback
- Real web search to check facts, aware of the date and time
- Voice dictation and spoken replies, on desktop and Android
- Conversation synced across all your screens
- Stable personality that keeps track of the conversation and cannot be manipulated

</details>

<details>
<summary><b>🩺 Operations and security</b></summary>

<br>

- Doctor MOVVIZ: guided diagnostics of the whole installation
- Service health, centralized logs, scheduled tasks with one heavy task at a time
- Performance metrics: CPU, RAM, latency, server slowdowns
- FFmpeg benchmarks, GPU detection
- Backup and restore, managed cache, protected danger zone
- One-click and automatic updates on Windows and macOS, one-click on Linux, built into the Android apps
- Searchable settings, Essential and Expert modes
- Administration limited to administrators, sensitive keys never exposed to other accounts
- Public privacy and help pages

</details>

---

## 🏗 Architecture

```mermaid
flowchart TB

    subgraph CLIENTS[Clients]
        WEB[Desktop / Web]
        IOS[iPhone / iPad]
        ATV[Android TV]
        MOB[Android]
        TIZ[Samsung Tizen]
        EXT[Movviz Companion]
        CAST[Chromecast / DLNA]
    end

    subgraph CORE[MOVVIZ Core]
        NEXT[Next.js 16 / React 19]
        API[Application API]
        EVENTS[Real-time events]
        CTX[Context Engine]
        LIB[Library]
        REC[Recommendations]
        AI[MOVVIZ AI]
        JOBS[Scheduler]
    end

    subgraph MEDIA[Media]
        PLAYER[Playback Engine]
        FFMPEG[FFmpeg / ffprobe]
        TORRENT[WebTorrent]
        INDEX[Torznab / Newznab]
        RES[Resolver]
    end

    WEB --> NEXT
    IOS --> NEXT
    ATV --> API
    MOB --> API
    TIZ --> API
    EXT --> API
    PLAYER --> CAST
    NEXT --> API
    API --> EVENTS
    API --> CTX
    API --> LIB
    API --> REC
    API --> AI
    API --> JOBS
    API --> PLAYER
    API --> TORRENT
    TORRENT --> INDEX
    INDEX --> RES
    PLAYER --> FFMPEG
```

### Technical stack

| Layer | Technology |
| --- | --- |
| Web / server | **Next.js 16** |
| UI | **React 19** |
| Language | **TypeScript strict** |
| Styling | **Tailwind CSS 4** |
| Animations | **Framer Motion** |
| Web player | **HLS.js / DASH.js / MP4Box** |
| Media | **FFmpeg / ffprobe** |
| Torrent | **WebTorrent** |
| Android TV | **Kotlin / Jetpack Compose / Media3** |
| Android mobile | **Kotlin / Jetpack Compose / Media3** |
| Samsung TV | **Tizen / AVPlay** |
| Casting | **Google Cast / DLNA (SSDP, mDNS)** |
| AI | **Google Gemini + web search** |
| Real-time | **Server-Sent Events** |
| State | **SQLite + atomic JSON** |

---

## 🚀 Installation

Everything is downloaded from the [latest release](https://github.com/dj41ph4/movviz/releases/latest).

**New to this? Follow the step-by-step guide for your device: [installation guides](docs/install/en/README.md)** — Windows, Mac, Linux, Synology, UGREEN, Docker, Android TV, Android, Samsung.

<table>
<tr>
<td width="33%" valign="top">

### 🪟 Windows

Run `Movviz-Setup-x.y.z.exe`.

Windows service and integrated update system included.

</td>
<td width="33%" valign="top">

### 🍎 macOS

Apple Silicon and Intel, macOS 13 or later.

```bash
tar -xzf movviz-macos.tar.gz
cd movviz
sudo ./packaging/macos/install.sh
```

The installer guides you through every macOS permission. One-click updates, like Windows. [macOS guide](docs/install/en/macos.md)

</td>
<td width="33%" valign="top">

### 🐧 Linux

```bash
tar -xzf movviz-linux-x64.tar.gz
cd movviz
sudo ./packaging/linux/install.sh
```

x64. For ARM64, use Docker.

</td>
</tr>
<tr>
<td width="33%" valign="top">

### 🐳 Docker / NAS

```bash
docker pull dj41ph4/movviz:latest
cd packaging/docker
sh up.sh
```

amd64 and arm64.

`up.sh` automatically maps an Intel/AMD NAS render device when available; see
[GPU/iGPU setup](packaging/docker/GPU.md). Re-run it after image updates.

</td>
<td width="33%" valign="top">

### 🟦 Synology · 🟩 UGREEN

**Synology** (DSM 7.2+): install the `.spk` matching your NAS (`x86_64` or `armv8`) from Package Center, with *Manual Install*.

**UGREEN** (UGOS Pro): install the `amd64` or `arm64` `.upk` from App Center.

</td>
<td width="33%" valign="top">

### 📺 Android · Samsung · Browser

**Android TV**: `Movviz-NX-Android-TV-client.apk`  
**Android**: `Movviz-NX-Mobile-client.apk`  
**Samsung TV**: `Movviz-Samsung-Tizen-client-unsigned.wgt` (beta, [guide](docs/install/en/samsung.md))  
**Companion**: `Movviz-Companion-extension.zip` or `.xpi` ([guide](browser-extension/README.md))

</td>
</tr>
</table>

On first access, `/setup` guides you through creating the administrator account and configuring the required services.

**Default ports: Web `9810` · BitTorrent `9820` · resolver `9830` · peer-to-peer `55000`/`55001`**

---

## 🌍 Languages

🇬🇧 English · 🇫🇷 Français · 🇳🇱 Nederlands · 🇩🇪 Deutsch · 🇮🇹 Italiano

Interface, apps, extension, release notes and guides, in all five languages.

Guides: [English](docs/guide-en.md) · [Français](docs/guide-fr.md) · [Nederlands](docs/guide-nl.md) · [Deutsch](docs/guide-de.md) · [Italiano](docs/guide-it.md)

---

## 🧭 Go further

- [Changelog](CHANGELOG.en.md)
- [Documentation](docs/)
- [Installation guides](docs/install/en/README.md)
- [macOS guide](docs/install/en/macos.md)
- [Android TV](android-tv-nx/)
- [Android mobile](android-mobile-nx/)
- [Samsung Tizen](docs/install/en/samsung.md)
- [Movviz Companion](browser-extension/)
- [Docker Hub](https://hub.docker.com/r/dj41ph4/movviz)
- [Latest release](https://github.com/dj41ph4/movviz/releases/latest)
- [Support the project on GitHub Sponsors](https://github.com/sponsors/dj41ph4)

---

<div align="center">

<img src="public/brand/m/movviz-m-640.webp" width="96" alt="MOVVIZ" />

### MOVVIZ

**Your catalog. Your server. Your rules.**

Open source · Self-hosted · GPL-3.0

</div>
