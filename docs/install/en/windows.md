# Install Movviz on Windows

This guide installs the Movviz server on a Windows PC. It takes about 10 minutes. You do not need any technical knowledge.

## What you need

- A PC running **Windows 10 or 11, 64-bit**.
- A Windows **administrator** account (the one you normally use almost always is one).
- Space on a drive for your movies and shows.
- The PC must stay on for Movviz to work: it is the PC that streams the videos to your screens.

## Step 1 — Download the installer

1. Open the [latest Movviz release](https://github.com/dj41ph4/movviz/releases/latest) page.
2. Scroll down to the **Assets** section.
3. Click **`Movviz-Setup-x.y.z.exe`** (the numbers change with each version).
4. The file lands in your **Downloads** folder.

## Step 2 — Run the installer

1. Double-click `Movviz-Setup-x.y.z.exe`.
2. If Windows shows **"Windows protected your PC"**: click **More info**, then **Run anyway**. This message appears because the installer is not signed by a commercial publisher. It does not mean the file is dangerous.
3. Windows asks **"Do you want to allow this app to make changes to your device?"**: click **Yes**.
4. Choose the language, then click **Next** on each screen. The suggested settings are fine.
5. Tick **Create a desktop icon** if you want a shortcut.
6. Click **Install**, then **Finish**.

Movviz is installed as a **Windows service**: it starts by itself every time the PC starts, even before anyone signs in.

## Step 3 — First start

1. When the installation ends, your browser opens on Movviz. If it does not, open **`http://localhost:9810`**.
2. The setup wizard starts. Create your **administrator account** (write down the name and password).
3. Follow the wizard's steps. At the **Downloads** step, choose the drive and folder where your movies and shows will be stored.

By default, Movviz stores everything in `C:\ProgramData\Movviz\data`. If you have a larger second drive, choose it at this step.

## Step 4 — Open Movviz from the TV, phone or another PC

Your other devices need to know **the PC's address** on your network.

1. On the PC, press **Windows + R**, type `cmd` and press **Enter**.
2. Type `ipconfig` and press **Enter**.
3. Find the **IPv4 Address** line, for example `192.168.1.42`.
4. On your other devices, the Movviz address is: **`http://192.168.1.42:9810`** (with your own numbers).

Since version 1.29.69, the installer and every update open the Movviz ports in Windows Firewall by themselves (9810, 55000 and 55001).

**If other devices still cannot connect**, update Movviz, or allow it by hand:

1. Click **Start**, type `PowerShell`.
2. Right-click **Windows PowerShell** and choose **Run as administrator**.
3. Copy this line, paste it and press **Enter**:

```powershell
New-NetFirewallRule -DisplayName "Movviz" -Direction Inbound -Protocol TCP -LocalPort 9810 -Action Allow -Profile Private,Domain
```

Your network must be set to **private network**: **Settings → Network & internet → Wi-Fi or Ethernet → Network profile type → Private network**.

> Tip: to keep the address from changing, ask your router to always give the same IP address to the PC (this option is often called "static DHCP lease" or "fixed IP" in the router's interface).

## Update

In Movviz: **Settings → Version and data → Version and backup → Check for updates**. Movviz downloads the new version, installs it and restarts by itself. You can also turn on automatic updates in the same place. Your movies, settings and accounts are kept.

## Uninstall

**Windows Settings → Apps → Installed apps → Movviz → Uninstall.**

At the end, Windows asks whether to **also delete your data** (library, history, settings). The default answer is **No**: your data stays in `C:\ProgramData\Movviz` and a reinstall picks it up again.

## If something goes wrong

| Problem | Solution |
| --- | --- |
| `http://localhost:9810` does not open | Wait a minute after the installation, then try again. Restart the PC if needed. |
| The TV or phone cannot find the server | Check that the device is on the same Wi-Fi or network as the PC, then allow Movviz in the firewall (step 4). |
| Downloads stay stuck | Your router must let ports **55000** and **55001** (TCP and UDP) through to the PC. Look for "port forwarding" in your router's interface. |
| The PC goes to sleep and Movviz stops responding | **Settings → System → Power → Sleep: Never** (when the PC is plugged in). |

Logs are in `C:\ProgramData\Movviz\logs`.
