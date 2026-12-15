# Install the Movviz app on Android TV, Google TV and Fire TV

This guide installs the Movviz app on your TV or TV box. It is not on the Play Store: you install it with the free **Downloader** app. It takes about 10 minutes.

## What you need

- An **Android TV**, **Google TV** (Chromecast with Google TV, Sony, TCL, Philips TVs…) or **Fire TV** television or box, running Android 7 or later.
- A **Movviz server** already installed on a PC, a Mac or a NAS, and its address, for example `http://192.168.1.42:9810`.
- The TV and the server on **the same network** (same router).

## Step 1 — Install Downloader

- **Android TV / Google TV:** open the **Play Store**, search for **Downloader** (orange icon, publisher *AFTVnews*) and install it.
- **Fire TV:** search for **Downloader** from the home screen (magnifying glass) and install it.

## Step 2 — Allow Downloader to install apps

**Google TV and recent Android TV:**

1. Open **Settings → System → About**.
2. Scroll to **Android TV OS build** and press it **7 times** with the center button of the remote. The message **"You are now a developer"** appears.
3. Go back and open **Settings → Apps → Security & restrictions → Unknown sources**.
4. Turn on **Downloader**.

**Older Android TV:** **Settings → Security & restrictions → Unknown sources**, then turn on **Downloader**.

**Fire TV:**

1. **Settings → My Fire TV → About**: press the device name **7 times** to show the **Developer options**.
2. **Settings → My Fire TV → Developer options → Install unknown apps**: turn on **Downloader**.

The exact names may vary slightly depending on the TV brand.

## Step 3 — Download and install Movviz

1. Open **Downloader**. Accept file access if it asks.
2. In the address field, type exactly:

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Android-TV-client.apk
```

3. Choose **Go**. The download starts.
4. When it ends, choose **Install**, then **Open**.
5. Downloader offers to delete the downloaded file: choose **Delete**, you no longer need it.

If Google Play Protect shows a warning, choose **More details → Install anyway**. The app is not on the Play Store, which is why you see this message.

## Step 4 — Sign in

1. Open **Movviz**. The app asks for your server's address.
2. Type your server's address, for example `http://192.168.1.42:9810`. The server's installation guide explains how to find it.
3. Sign in:
   - with your **Movviz username and password**;
   - or with **Plex connection**: the TV shows a **TV code**. On your phone, open **plex.tv/link** (or scan the QR code), type the code, and the TV signs in by itself.

## Update

The app checks for new versions by itself and offers to install them. There is nothing to redo.

## If something goes wrong

| Problem | Solution |
| --- | --- |
| "Install blocked" or nothing happens | The permission from step 2 is missing for Downloader. |
| "App not installed" | An older, incompatible version is present: uninstall it (**Settings → Apps → Movviz → Uninstall**), then redo step 3. |
| "Unable to connect" to the server | Check the address (with `http://` and `:9810`), that the server is on, and that the TV is on the same network. On a Windows PC, allow Movviz in the firewall (see the [Windows guide](windows.md)). |
