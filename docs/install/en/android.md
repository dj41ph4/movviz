# Install the Movviz app on an Android phone or tablet

This guide installs the Movviz app on an Android smartphone, tablet or foldable. It is not on the Play Store: you download it directly. It takes about 5 minutes.

On an **iPhone or iPad**, there is nothing to install: simply open your server's address in Safari.

## What you need

- A device running **Android 7 or later**.
- A **Movviz server** already installed, and its address, for example `http://192.168.1.42:9810`.

## Step 1 — Download the app

1. On the phone, open **Chrome** and go to:

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Mobile-client.apk
```

2. Chrome warns that this type of file can be harmful: choose **Download anyway**.

## Step 2 — Install

1. When the download is finished, tap **Open** (or open the file from the **Files** app, **Downloads** folder).
2. Android says that **Chrome is not allowed to install unknown apps**: tap **Settings**, turn on **Allow from this source**, then go back.
3. Tap **Install**.
4. If **Google Play Protect** shows a warning, tap **More details → Install anyway**. The app is not on the Play Store, which is why you see this message.
5. Tap **Open**.

## Step 3 — Sign in

1. Enter your server's address, for example `http://192.168.1.42:9810`. The server's installation guide explains how to find it.
2. Sign in with your **Movviz username and password**, or with **Plex**.

Away from home, the local address `192.168.…` does not work: you need an address reachable from the Internet, over **HTTPS**, set up by the server's administrator.

## Update

The app checks for new versions by itself and offers to install them.

## If something goes wrong

| Problem | Solution |
| --- | --- |
| The **Install** button is greyed out or missing | Allow installation from Chrome (step 2.2). |
| "App not installed" | Uninstall the old version of Movviz, then start again. |
| "Unable to connect" | Check the address (with `http://` and `:9810`) and that the phone is on the same Wi-Fi as the server. |
