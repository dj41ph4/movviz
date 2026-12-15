# Install Movviz with Docker (NAS, Raspberry Pi, server)

This guide installs Movviz in Docker. It suits most NAS devices (QNAP, Unraid, TrueNAS, Asustor…), a Raspberry Pi 4 or 5, and any Linux server. It takes about 15 minutes.

Do you have a **Synology** or a **UGREEN**? Use their dedicated guide instead: [Synology](synology.md) · [UGREEN](ugreen.md).

## What you need

- A **64-bit** device (amd64 or arm64) with **Docker** and **Docker Compose** installed. On a NAS, Docker is installed from its app store (often called *Container Station*, *Container Manager* or *Docker*).
- **Terminal** access (SSH) to the device, or your NAS's "Compose / Stack" editor.
- A folder for your movies and shows.

## Step 1 — Prepare two folders

Movviz needs two folders:

| Folder | Content | Example |
| --- | --- | --- |
| **config** | settings, accounts, database | `/volume1/docker/movviz/config` |
| **data** | downloads **and** your movie and show library | `/volume1/data` |

Create them with your NAS's file explorer, or in a terminal:

```bash
mkdir -p /volume1/docker/movviz/config /volume1/data
```

> Keep downloads and library under **the same `data` folder**. Movviz creates `torrents/` and `media/` there by itself. This way, a finished movie is moved instantly instead of being copied.

## Step 2 — Find your user ID (PUID and PGID)

Movviz must write to your folders with **your** account. In the terminal, type:

```bash
id
```

The result looks like `uid=1026(paul) gid=100(users)`. Write down the two numbers: here **PUID = 1026** and **PGID = 100**.

## Step 3 — Create the configuration file

In the `/volume1/docker/movviz` folder, create a file named **`docker-compose.yml`** with this content. Replace the **three highlighted values** with your own:

```yaml
services:
  movviz:
    container_name: movviz
    image: dj41ph4/movviz:latest
    restart: unless-stopped
    ports:
      - "9810:9810"
      - "55000:55000/tcp"
      - "55000:55000/udp"
      - "55001:55001/tcp"
      - "55001:55001/udp"
    environment:
      PUID: "1026"          # ← your PUID (step 2)
      PGID: "100"           # ← your PGID (step 2)
      TZ: "Europe/London"
    volumes:
      - ./config:/config
      - /volume1/data:/data # ← your data folder (step 1)
```

On a NAS with a "Compose" or "Stack" editor (Portainer, Container Manager, Container Station…), simply paste this content into a new project.

## Step 4 — Start Movviz

In a terminal, in the `/volume1/docker/movviz` folder:

```bash
cd /volume1/docker/movviz
docker compose up -d
```

Docker downloads Movviz, then starts it. With a Compose editor, click **Deploy** or **Create**.

## Step 5 — First start

1. Find the address of your NAS or server (shown in its interface, or with `hostname -I` in a terminal), for example `192.168.1.20`.
2. Open **`http://192.168.1.20:9810`** in a browser.
3. The setup wizard starts. Create your **administrator account**.

## NAS video acceleration (optional)

If your NAS has an Intel processor with integrated graphics, Movviz can use it to convert videos faster. See [GPU / iGPU configuration](../../../packaging/docker/GPU.md).

## Update

```bash
cd /volume1/docker/movviz
docker compose pull
docker compose up -d
```

With a Compose editor: choose **Update image** or **Pull and redeploy**. Your `config` and `data` folders are kept.

## If something goes wrong

| Problem | Solution |
| --- | --- |
| `port is already allocated` on 9810 | Another program already uses this port. Replace `"9810:9810"` with `"9811:9810"`, run `docker compose up -d` again, then open `http://ADDRESS:9811`. |
| `port is already allocated` on 55000 or 55001 | Another BitTorrent client uses these ports. Follow [Avoid a BitTorrent port conflict](../../../packaging/README.md#éviter-un-conflit-de-ports-bittorrent). |
| "/config is not writable" in the logs | Wrong PUID or PGID: redo step 2 and fix the file. |
| Downloads stay stuck | Your router must let ports **55000** and **55001** (TCP and UDP) through to the NAS. |
| See the logs | `docker logs -f movviz` (Ctrl + C to quit) |

Recovery after an incident: [recovery guide](../../../packaging/docker/RECOVERY.md).
