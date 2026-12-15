# Install the Movviz app on a Samsung TV

Samsung does not allow an app to be installed from outside its store unless you use its developer tools. This guide takes you step by step, from installing the tools to **signing the app with your TV's key**. It is free, but longer than for the other devices: allow **45 minutes the first time**, then 5 minutes for each update.

> The Samsung app is in **beta**. It plays videos in 1080p; 4K and HDR are not yet supported on Samsung.

## How it works

A Samsung TV only installs an app if it is **signed** with two certificates:

- an **author certificate**: it proves that you are the one who signed the app;
- a **distributor certificate**: it contains the **DUID** of your TV, its unique identification number. The TV checks this number and refuses any package signed for another TV.

So Movviz publishes the app **unsigned**, and you sign it yourself for your TV. The certificates are created for free with a Samsung account.

## What you need

- A **Samsung TV from 2021 or later** (Tizen 6 or later).
- A Windows, Mac or Linux **computer** on **the same network** as the TV.
- A free **Samsung account**. Create one at [account.samsung.com](https://account.samsung.com) if needed.
- A **Movviz server** already installed, and its address, for example `http://192.168.1.42:9810`.

---

## Part 1 — Install the Samsung tools on the computer

### 1.1 Install Tizen Studio

1. Open the [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html) download page.
2. Download the **Tizen Studio with IDE** installer for your system.
3. Run it, accept the license and keep the suggested folder:
   - Windows: `C:\tizen-studio`
   - Mac and Linux: `tizen-studio` in your home folder
4. At the end, leave the **Launch the Package Manager** box ticked, then click **Finish**.

### 1.2 Add the TV extensions

The **Package Manager** opens.

1. Click the **Extension SDK** tab.
2. Click **install** next to **TV Extensions** (the most recent version).
3. Click **install** next to **Samsung Certificate Extension**.
4. Accept the licenses with **Accept All** and wait for it to finish.
5. Click the **Main SDK** tab and check that **Tizen SDK tools** is installed (otherwise, click **install**).

Close the Package Manager.

---

## Part 2 — Prepare the TV

### 2.1 Write down the computer's address

- **Windows:** press **Windows + R**, type `cmd`, **Enter**, then `ipconfig`. Write down the **IPv4 Address**, for example `192.168.1.30`.
- **Mac:** **System Settings → Network → your connection → Details**. Write down the IP address.
- **Linux:** type `hostname -I` and write down the first number.

### 2.2 Write down the TV's address

On the TV: **Settings → General → Network → Network Status → IP Settings**. Write down the **IP address**, for example `192.168.1.50`.

### 2.3 Turn on the TV's developer mode

1. Press the **Home** button on the remote and open **Apps**.
2. On the Apps screen, type **1 2 3 4 5** with the remote. If your remote has no digits, use the on-screen number pad (**123** button or the volume/channel keys, depending on the model).
3. The **Developer mode** window appears. Set **Developer mode** to **On**.
4. In **Host PC IP**, enter the **computer's** address you wrote down in step 2.1 (not the TV's).
5. Confirm with **OK**.
6. **Restart the TV**: hold the remote's power button until it turns off and back on.

When it comes back, **Develop mode** is written at the top of the Apps screen.

### 2.4 Connect the TV to Tizen Studio

1. Open **Tizen Studio**.
2. Menu **Tools → Device Manager**.
3. Click **Remote Device Manager**, then **+**.
4. Fill in:
   - **Name**: `Living room TV` (any name you like);
   - **IP**: the TV's address (step 2.2);
   - **Port**: `26101`.
5. Click **Add**.
6. In the list, set **Connection** to **On**. The TV appears in the Device Manager window.

If the connection fails: check that the computer's address you entered on the TV (step 2.3) is the right one, and that the TV did restart.

---

## Part 3 — Create your certificates with the TV's key

Keep the TV connected (part 2.4): Tizen Studio will read its DUID by itself.

1. In Tizen Studio, menu **Tools → Certificate Manager**.
2. If a **Migration for Certificate Profile** window appears, click **Cancel**.
3. Click **+** to create a profile.
4. Choose **Samsung**, then **TV**, then **Next**.
5. **Profile name**: type `movviz`, then **Next**.

**Author certificate:**

6. Choose **Create a new author certificate**, then **Next**.
7. Fill in **Author name** (your name) and a **Password**. **Write this password down.**
8. Click **Next**. A Samsung sign-in window opens: sign in with your **Samsung account**.
9. Tizen Studio suggests a backup folder: keep it and write it down. **Keep this backup**: each update must be signed with the same author certificate.

**Distributor certificate:**

10. Choose **Create a new distributor certificate**, then **Next**.
11. **Privilege**: choose **Partner** if it is offered, otherwise **Public**.
12. **DUID**: click **+** next to the connected TV, or check that its DUID is already in the list. This step is what ties the signature to **your** TV.
13. Click **Next**, then **Finish**.

The **movviz** profile appears in the Certificate Manager, marked as the active profile.

> To find the DUID without Tizen Studio: on the TV, **Settings → Support → About This TV** (or **Contact Samsung**) → **Unique Device ID**.

### Allow installation on the TV

1. Go back to **Tools → Device Manager**.
2. **Right-click** your TV and choose **Permit to install applications**.

This step copies your profile to the TV. Redo it if you ever recreate your certificates.

---

## Part 4 — Sign and install Movviz

### 4.1 Download the app

1. Open the [latest Movviz release](https://github.com/dj41ph4/movviz/releases/latest).
2. In **Assets**, download **`Movviz-Samsung-Tizen-client-unsigned.wgt`**.
3. Create a simple folder and put the file in it:
   - Windows: `C:\movviz-tv`
   - Mac and Linux: `movviz-tv` in your home folder

### 4.2 Open a terminal in the Tizen tools

**Windows:** **Start**, type `cmd`, **Enter**, then:

```bat
cd C:\tizen-studio\tools\ide\bin
```

**Mac and Linux:** open Terminal, then:

```bash
cd ~/tizen-studio/tools/ide/bin
```

### 4.3 Sign the app for your TV

**Windows:**

```bat
tizen package -t wgt -s movviz -- C:\movviz-tv\Movviz-Samsung-Tizen-client-unsigned.wgt
```

**Mac and Linux:**

```bash
./tizen package -t wgt -s movviz -- ~/movviz-tv/Movviz-Samsung-Tizen-client-unsigned.wgt
```

`movviz` is the name of the profile created in part 3. You may be asked for the certificate password. At the end, open the `movviz-tv` folder: the **most recent `.wgt` file** is the signed app. Write down its exact name.

### 4.4 Find the TV's name for the installation

**Windows:**

```bat
..\..\sdb devices
```

**Mac and Linux:**

```bash
../../sdb devices
```

The result looks like:

```
192.168.1.50:26101    device    QE55Q80CAT
```

The last word (`QE55Q80CAT` here) is the **TV's name**.

### 4.5 Install on the TV

Replace `TV_NAME` with the name found in step 4.4, and the file name with the one you wrote down in step 4.3.

**Windows:**

```bat
tizen install -t TV_NAME -n Movviz-Samsung-Tizen-client-unsigned.wgt -- C:\movviz-tv
```

**Mac and Linux:**

```bash
./tizen install -t TV_NAME -n Movviz-Samsung-Tizen-client-unsigned.wgt -- ~/movviz-tv
```

The message **"Installed the package"** confirms the installation. **Movviz** appears on the TV's Apps screen.

---

## Part 5 — Sign in

1. Open **Movviz** on the TV.
2. Enter your server's address, for example `http://192.168.1.42:9810`.
3. Sign in with your **Movviz account**, or with **Plex**: the TV shows a code and a QR code. On your phone, open **plex.tv/link**, type the code, and the TV signs in by itself.

---

## Update

For each new version of Movviz:

1. Download the new `.wgt` (part 4.1).
2. Connect the TV in the Device Manager (part 2.4, **Connection** set to **On**).
3. Redo parts **4.3** to **4.5**, with the **same `movviz` profile**.

Your settings in the app are kept.

## If something goes wrong

| Problem | Solution |
| --- | --- |
| The **Developer mode** window does not appear | Type 12345 from the **Apps** screen, not from the home screen. |
| The TV does not connect in the Device Manager | The computer's address entered on the TV is wrong, or the TV did not restart: redo part 2.3. Check that the computer and TV are on the same network. |
| Error **1010** or "install fail" | The certificate does not match this TV: check that its DUID is in the distributor certificate (part 3, step 12), then redo **Permit to install applications**. |
| An error that mentions a **privilege** | The distributor certificate level is too low: recreate a profile and choose **Partner** at step 11. |
| `tizen` is not recognized | You are not in the right folder: redo part 4.2. |
| The app refuses the connection to the server | Check the address (with `http://` and `:9810`) and that the server is on. |

Samsung references: [connect a TV](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html) · [create certificates](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html) · [command line](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/command-line-interface.html).
