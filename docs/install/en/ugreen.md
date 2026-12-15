# Install Movviz on a UGREEN NAS

This guide installs Movviz from the App Center of a UGREEN NAS. It takes about 10 minutes.

> The UGREEN package is still **experimental**: it has not been tested on every model yet. If you run into a problem, the [Docker guide](docker.md) also works on UGREEN.

## What you need

- A UGREEN NAS running **UGOS Pro**.
- UGREEN's **Docker** app, version 1.7 or later, installed from the App Center (Movviz relies on it).
- To know your NAS's **processor**: **`amd64`** for an Intel processor (most DXP models), **`arm64`** for an ARM processor. If in doubt, look at **Settings → System** (or **System information**) in UGOS.

## Step 1 — Prepare two folders

With the UGOS **Files** app, create two folders on your volume:

| Folder | Content | Example |
| --- | --- | --- |
| **Configuration** | settings, accounts, database | `docker/movviz/config` |
| **Media** | downloads **and** library | `data` |

> Keep downloads and library in **the same Media folder**. Movviz creates `torrents/` and `media/` there by itself: a finished movie is then moved instantly instead of being copied.

## Step 2 — Find your user ID (PUID and PGID)

Movviz must write to your folders with **your** account.

1. In UGOS, open **Control Panel → Terminal** and turn on **SSH**.
2. On your computer, open a terminal (on Windows: **Start**, type `PowerShell`) and connect:

```bash
ssh your-name@NAS-ADDRESS
```

3. Type:

```bash
id
```

4. The result looks like `uid=1000(paul) gid=10(admin)`. Write down **PUID = 1000** and **PGID = 10** (your own numbers). You can then turn SSH off.

## Step 3 — Download Movviz

1. Open the [latest Movviz release](https://github.com/dj41ph4/movviz/releases/latest).
2. In **Assets**, download the **`.upk`** file that matches your processor (`amd64` or `arm64`).

## Step 4 — Install

1. Open the **App Center**.
2. Choose manual installation (settings icon or **Manual install**), then select the `.upk` file.
3. The installer asks for four settings:

| Setting | What you enter |
| --- | --- |
| **Configuration folder** | the Configuration folder from step 1 |
| **Media folder** | the Media folder from step 1 |
| **User ID** | your PUID (step 2) |
| **Group ID** | your PGID (step 2) |

4. Click **Activate** and wait for the installation to finish.

## Step 5 — First start

1. Open **`http://NAS-ADDRESS:9810`**, for example `http://192.168.1.20:9810`.
2. The setup wizard starts. Tick the box to accept the privacy policy, then create your **administrator account**.

## Update

Download the new `.upk` and redo **step 4**. The folders you chose are kept.

## If something goes wrong

Error messages can be read in **Docker → Containers → movviz → Logs**.

| Message or problem | Solution |
| --- | --- |
| "Operation Failed" during installation, with `address already in use` in the logs | Another program uses port 9810, 55000 or 55001. Stop it, then reinstall. |
| `/config is not writable` | Wrong PUID or PGID: redo step 2, then reinstall with the right numbers. |
| `/data is not writable` | Same fix, for the Media folder. |
| No logs, no container | One of the two folders does not exist: redo step 1. |
| Downloads stay stuck | Your router must let ports **55000** and **55001** (TCP and UDP) through to the NAS. |
