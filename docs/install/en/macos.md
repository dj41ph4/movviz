# Install Movviz on Mac

This guide installs the Movviz server on a Mac. It takes about 15 minutes. You will type three commands in Terminal: they are given below, you just copy them.

## What you need

- A Mac running **macOS 13 Ventura or later**, Apple silicon (M1, M2…) or Intel.
- An **administrator** account on this Mac, with its password.
- To be **in front of the Mac's screen**: the installer opens System Settings windows.
- The Mac must stay on for Movviz to work. A Mac mini makes a very good server.

## Step 1 — Install Homebrew (recommended)

Homebrew provides FFmpeg, the tool that adapts videos to each screen. Without it, some videos will not play.

1. Open [brew.sh](https://brew.sh).
2. Copy the command shown under **Install Homebrew**.
3. Open **Terminal** (Launchpad → Other → Terminal, or **Cmd + Space** then type `Terminal`).
4. Paste the command, press **Enter** and follow the instructions. You will be asked for your password: nothing appears while you type, this is normal.

If Homebrew is already installed, go to step 2.

## Step 2 — Download Movviz

1. Open the [latest Movviz release](https://github.com/dj41ph4/movviz/releases/latest) page.
2. In the **Assets** section, click **`movviz-macos.tar.gz`**.
3. The file lands in your **Downloads** folder. Do not open it: the next step takes care of it.

## Step 3 — Run the installer

In Terminal, copy these lines one by one and press **Enter** after each:

```bash
cd ~/Downloads
tar -xzf movviz-macos.tar.gz
cd movviz
sudo ./packaging/macos/install.sh
```

Type your password when asked. The installer explains each step and asks for confirmation.

## Step 4 — Give the macOS permissions

The installer checks each permission and only opens the ones that are missing. Follow what it shows:

| What macOS asks | What you do |
| --- | --- |
| **Automatic login** | In the System Settings window that opens (Users & Groups), choose your account. Movviz starts with your session. |
| **Full Disk Access** | The right Settings page opens, and Finder shows a file named `node`. Drag `node` into the list and turn it on. Without this, macOS blocks external drives. |
| **Local Network** (macOS 15 and later) | The first time, macOS shows a request: click **Allow**. |

The installer sets sleep by itself (the Mac no longer goes to sleep, the screen can still turn off) and the firewall.

> If **FileVault** is on, automatic login is not possible. After each restart of the Mac, sign in once so that Movviz starts.

## Step 5 — First start

1. Open Safari or Chrome on **`http://localhost:9810`**.
2. The setup wizard starts. Create your **administrator account** (write down the name and password).
3. At the **Downloads** step, choose where your movies and shows will be stored.

**External drive:** a drive formatted on Windows (NTFS) is read-only on a Mac. The wizard detects it and offers to **prepare the drive**, which **erases all its content**. Copy your files somewhere else before you accept.

## Step 6 — Open Movviz from the TV or phone

1. On the Mac: **System Settings → Network**, click your connection (Wi-Fi or Ethernet) then **Details**. Write down the **IP address**, for example `192.168.1.42`.
2. On your other devices, the Movviz address is **`http://192.168.1.42:9810`** (with your own numbers).

## Update

In Movviz: **Settings → Version and data → Version and backup → Check for updates**. Movviz updates and restarts by itself, keeping your settings and your permissions.

## Uninstall

In Terminal:

```bash
cd ~/Downloads/movviz
sudo ./packaging/macos/uninstall.sh
```

Your settings and your movies are kept in `/Users/Shared/Movviz`.

## If something goes wrong

| Problem | Solution |
| --- | --- |
| `http://localhost:9810` does not open | Wait a minute, then run the installer again and choose **Check macOS permissions**. |
| The external drive does not appear | Full Disk Access is missing: run the installer again and choose **Check macOS permissions**. |
| Movviz does not start after a restart | Sign in on the Mac (required if FileVault is on). |
| Downloads stay stuck | Your router must let ports **55000** and **55001** (TCP and UDP) through to the Mac. |

Movviz log: `~/Library/Logs/Movviz/movviz.log`. To go further (ports, service, archive verification): [macOS technical guide](../../../packaging/macos/README-MACOS.md).
