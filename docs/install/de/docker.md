# Movviz mit Docker installieren (NAS, Raspberry Pi, Server)

Diese Anleitung installiert Movviz in Docker. Sie passt zu den meisten NAS (QNAP, Unraid, TrueNAS, Asustor …), zu einem Raspberry Pi 4 oder 5 und zu jedem Linux-Server. Rechnen Sie mit 15 Minuten.

Sie haben ein **Synology** oder ein **UGREEN**? Nehmen Sie lieber deren eigene Anleitung: [Synology](synology.md) · [UGREEN](ugreen.md).

## Was Sie brauchen

- Ein **64-Bit-Gerät** (amd64 oder arm64), auf dem **Docker** und **Docker Compose** installiert sind. Auf einem NAS installieren Sie Docker über den App-Store des Geräts (oft *Container Station*, *Container Manager* oder *Docker* genannt).
- Zugriff per **Terminal** (SSH) auf das Gerät oder den „Compose / Stack“-Editor Ihres NAS.
- Einen Ordner für Ihre Filme und Serien.

## Schritt 1 — Zwei Ordner vorbereiten

Movviz braucht zwei Ordner:

| Ordner | Inhalt | Beispiel |
| --- | --- | --- |
| **config** | Einstellungen, Konten, Datenbank | `/volume1/docker/movviz/config` |
| **data** | Downloads **und** Bibliothek mit Filmen und Serien | `/volume1/data` |

Erstellen Sie sie mit dem Dateimanager Ihres NAS oder im Terminal:

```bash
mkdir -p /volume1/docker/movviz/config /volume1/data
```

> Behalten Sie Downloads und Bibliothek **im selben Ordner `data`**. Movviz legt dort selbst `torrents/` und `media/` an. So wird ein fertiger Film sofort verschoben, statt kopiert zu werden.

## Schritt 2 — Ihre Benutzerkennung finden (PUID und PGID)

Movviz muss mit **Ihrem** Konto in Ihre Ordner schreiben. Geben Sie im Terminal ein:

```bash
id
```

Das Ergebnis sieht so aus: `uid=1026(paul) gid=100(users)`. Notieren Sie die beiden Zahlen: Hier ist **PUID = 1026** und **PGID = 100**.

## Schritt 3 — Die Konfigurationsdatei erstellen

Erstellen Sie im Ordner `/volume1/docker/movviz` eine Datei namens **`docker-compose.yml`** mit diesem Inhalt. Ersetzen Sie die **drei markierten Werte** durch Ihre eigenen:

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
      PUID: "1026"          # ← Ihre PUID (Schritt 2)
      PGID: "100"           # ← Ihre PGID (Schritt 2)
      TZ: "Europe/Berlin"
    volumes:
      - ./config:/config
      - /volume1/data:/data # ← Ihr data-Ordner (Schritt 1)
```

Auf einem NAS mit „Compose“- oder „Stack“-Editor (Portainer, Container Manager, Container Station …) fügen Sie diesen Inhalt einfach in ein neues Projekt ein.

## Schritt 4 — Movviz starten

Im Terminal, im Ordner `/volume1/docker/movviz`:

```bash
cd /volume1/docker/movviz
docker compose up -d
```

Docker lädt Movviz herunter und startet es. Bei einem Compose-Editor klicken Sie auf **Bereitstellen** oder **Erstellen**.

## Schritt 5 — Erster Start

1. Finden Sie die Adresse Ihres NAS oder Servers heraus (sie wird in dessen Oberfläche angezeigt, oder im Terminal mit `hostname -I`), zum Beispiel `192.168.1.20`.
2. Öffnen Sie **`http://192.168.1.20:9810`** in einem Browser.
3. Der Einrichtungsassistent startet. Erstellen Sie Ihr **Administratorkonto**.

## Videobeschleunigung des NAS (optional)

Wenn Ihr NAS einen Intel-Prozessor mit Grafikchip hat, kann Movviz ihn nutzen, um Videos schneller umzuwandeln. Siehe [GPU-/iGPU-Konfiguration](../../../packaging/docker/GPU.md).

## Aktualisieren

```bash
cd /volume1/docker/movviz
docker compose pull
docker compose up -d
```

Bei einem Compose-Editor wählen Sie **Image aktualisieren** oder **Pull and redeploy**. Ihre Ordner `config` und `data` bleiben erhalten.

## Bei Problemen

| Problem | Lösung |
| --- | --- |
| `port is already allocated` bei 9810 | Ein anderes Programm benutzt diesen Port bereits. Ersetzen Sie `"9810:9810"` durch `"9811:9810"`, führen Sie `docker compose up -d` erneut aus und öffnen Sie dann `http://ADRESSE:9811`. |
| `port is already allocated` bei 55000 oder 55001 | Ein anderer BitTorrent-Client benutzt diese Ports. Folgen Sie [Einen BitTorrent-Portkonflikt vermeiden](../../../packaging/README.md#éviter-un-conflit-de-ports-bittorrent). |
| „/config n'est pas accessible en écriture“ in den Protokollen | PUID oder PGID ist falsch: Wiederholen Sie Schritt 2 und korrigieren Sie die Datei. |
| Die Downloads bleiben hängen | Ihr Router muss die Ports **55000** und **55001** (TCP und UDP) an das NAS weiterleiten. |
| Protokolle ansehen | `docker logs -f movviz` (Strg + C zum Beenden) |

Wiederherstellung nach einem Störfall: [Wiederherstellungsanleitung](../../../packaging/docker/RECOVERY.md).
