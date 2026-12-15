# Install Movviz on a Synology NAS

This guide installs Movviz as a native Synology package, without Docker. It takes about 10 minutes, and everything is done from the DSM interface.

> The Synology package is still **experimental**. If you run into a problem, the [Docker guide](docker.md) also works on Synology (with Container Manager).

## What you need

- A Synology NAS running **DSM 7.2 or later**.
- A DSM **administrator** account.
- To know your NAS's **processor**:
  1. In DSM, open **Control Panel → Info Center**.
  2. Look at the **CPU** line: an Intel, AMD or Celeron model means **`x86_64`**; a Realtek or ARM model means **`armv8`**.
  3. If in doubt, search for "*your model name* + CPU" on Synology's website.

## Step 1 — Install Node.js

Movviz needs Synology's official **Node.js v22** package.

1. Open **Package Center**.
2. Search for **Node.js v22**.
3. Click **Install**.

## Step 2 — Download Movviz

1. On your computer, open the [latest Movviz release](https://github.com/dj41ph4/movviz/releases/latest).
2. In **Assets**, download the file that matches your processor:
   - `movviz-x.y.z-synology-x86_64.spk` for Intel / AMD;
   - `movviz-x.y.z-synology-armv8.spk` for ARM / Realtek.

## Step 3 — Install the package

1. In DSM, open **Package Center**.
2. Click **Manual Install** (top right).
3. Click **Browse** and choose the `.spk` file you downloaded, then **Next**.
4. DSM warns that the package does not come from Synology: confirm with **Yes**.
5. Follow the wizard until **Done**.

## Step 4 — Allow Movviz to use your folders

Movviz runs under a system account named **movviz**. You must give it access to the shared folder where you store your movies and shows (for example `video` or `data`).

1. Open **Control Panel → Shared Folder**.
2. Select your folder, then click **Edit**.
3. Open the **Permissions** tab.
4. At the top, in the drop-down list, choose **System internal user**.
5. Find **movviz**, tick **Read/Write**, then **Save**.

## Step 5 — First start

1. Open **`http://NAS-ADDRESS:9810`**, for example `http://192.168.1.20:9810`. The NAS address is the one you use to open DSM, without the `:5000`.
2. The setup wizard starts. Create your **administrator account**.
3. At the **Downloads** step, choose a folder inside the share you allowed in step 4, for example `/volume1/data`.

## Update

Download the new `.spk` and redo **step 3**: DSM offers the update. Your settings and movies are kept.

## If something goes wrong

| Problem | Solution |
| --- | --- |
| "This package requires Node.js_v22" | Do step 1, then redo step 3. |
| Movviz cannot write to your folder | Redo step 4 on the right shared folder. |
| The page does not open | In Package Center, check that Movviz is **Running**. If the DSM firewall is on, allow port **9810** (**Control Panel → Security → Firewall**). |
| Downloads stay stuck | Your router must let ports **55000** and **55001** (TCP and UDP) through to the NAS. |
