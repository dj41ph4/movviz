# Install Movviz on Linux

This guide installs the Movviz server on a Linux PC or server. It takes about 10 minutes. All the commands are given: you just copy them into a terminal.

## What you need

- A **64-bit (x64)** Linux with `systemd`: Ubuntu, Debian, Fedora, Linux Mint…
- An account that can use **`sudo`** (administrator).
- **Node.js 22 or later**.
- For a Raspberry Pi or any other ARM device, use the [Docker guide](docker.md) instead.

## Step 1 — Install Node.js 22

First check your version, in a terminal:

```bash
node --version
```

If the command shows `v22` or higher, go to step 2. Otherwise, install Node.js 22.

**Ubuntu, Debian, Linux Mint:**

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Fedora:**

```bash
curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
sudo dnf install -y nodejs
```

Run `node --version` again to check.

## Step 2 — Download and install Movviz

Copy these lines one by one:

```bash
cd ~
curl -LO https://github.com/dj41ph4/movviz/releases/latest/download/movviz-linux-x64.tar.gz
tar -xzf movviz-linux-x64.tar.gz
cd movviz
sudo ./packaging/linux/install.sh
```

The installer explains what it is going to do and asks for confirmation. It also installs **FFmpeg**, the tool that adapts videos to each screen.

Movviz is installed as a **service**: it starts by itself every time the machine starts.

## Step 3 — First start

1. Find the machine's address:

```bash
hostname -I
```

The first number shown is its address, for example `192.168.1.42`.

2. From any browser on the network, open **`http://192.168.1.42:9810`** (with your numbers). On the machine itself: `http://localhost:9810`.
3. The setup wizard starts. Create your **administrator account** and choose where your movies and shows will be stored.

## Step 4 — Open the firewall (if the page does not open from another device)

**Ubuntu, Debian, Linux Mint:**

```bash
sudo ufw allow 9810/tcp
```

**Fedora:**

```bash
sudo firewall-cmd --permanent --add-port=9810/tcp
sudo firewall-cmd --reload
```

## Update

In Movviz: **Settings → Version and data → Version and backup → Check for updates**. You can also download the new archive and run step 2 again, then choose **Update**. Your accounts, settings and movies are kept.

## Uninstall

```bash
cd ~/movviz
sudo ./packaging/linux/uninstall.sh
```

Add `--purge` at the end to also erase the data (`/var/lib/movviz`).

## If something goes wrong

| Problem | Solution |
| --- | --- |
| The page does not open | Check that the service is running: `systemctl status movviz`. Open the firewall (step 4). |
| See what is happening | `journalctl -u movviz -f` (Ctrl + C to quit) |
| Movviz cannot write to your drive | The service runs as the `movviz` user: it must have permission to write to the folder you chose. See the [Linux technical guide](../../../packaging/linux/README-LINUX.md). |
| Downloads stay stuck | Your router must let ports **55000** and **55001** (TCP and UDP) through to the machine. |

To go further (ports, network drive, full troubleshooting): [Linux technical guide](../../../packaging/linux/README-LINUX.md).
