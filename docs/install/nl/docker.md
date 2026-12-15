# Movviz installeren met Docker (NAS, Raspberry Pi, server)

Met deze gids installeer je Movviz in Docker. Dit past bij de meeste NAS-apparaten (QNAP, Unraid, TrueNAS, Asustor…), een Raspberry Pi 4 of 5 en elke Linux-server. Reken op 15 minuten.

Heb je een **Synology** of een **UGREEN**? Gebruik dan liever hun eigen gids: [Synology](synology.md) · [UGREEN](ugreen.md).

## Wat je nodig hebt

- Een **64-bits** apparaat (amd64 of arm64) met **Docker** en **Docker Compose** geïnstalleerd. Op een NAS installeer je Docker via de app-winkel (vaak *Container Station*, *Container Manager* of *Docker* genoemd).
- Toegang tot het apparaat via een **terminal** (SSH), of de "Compose / Stack"-editor van je NAS.
- Een map voor je films en series.

## Stap 1 — Twee mappen voorbereiden

Movviz heeft twee mappen nodig:

| Map | Inhoud | Voorbeeld |
| --- | --- | --- |
| **config** | instellingen, accounts, database | `/volume1/docker/movviz/config` |
| **data** | downloads **en** bibliotheek met films en series | `/volume1/data` |

Maak ze aan met de bestandsbeheerder van je NAS, of in een terminal:

```bash
mkdir -p /volume1/docker/movviz/config /volume1/data
```

> Houd downloads en bibliotheek in **dezelfde map `data`**. Movviz maakt daar zelf `torrents/` en `media/` aan. Zo wordt een voltooide film direct verplaatst in plaats van gekopieerd.

## Stap 2 — Je gebruikers-ID vinden (PUID en PGID)

Movviz moet in je mappen schrijven met **jouw** account. Typ in de terminal:

```bash
id
```

Het resultaat lijkt op `uid=1026(paul) gid=100(users)`. Noteer de twee getallen: hier **PUID = 1026** en **PGID = 100**.

## Stap 3 — Het configuratiebestand maken

Maak in de map `/volume1/docker/movviz` een bestand met de naam **`docker-compose.yml`** met deze inhoud. Vervang de **drie gemarkeerde waarden** door je eigen waarden:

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
      PUID: "1026"          # ← je PUID (stap 2)
      PGID: "100"           # ← je PGID (stap 2)
      TZ: "Europe/Amsterdam"
    volumes:
      - ./config:/config
      - /volume1/data:/data # ← je data-map (stap 1)
```

Heeft je NAS een "Compose"- of "Stack"-editor (Portainer, Container Manager, Container Station…), plak deze inhoud dan gewoon in een nieuw project.

## Stap 4 — Movviz starten

In een terminal, in de map `/volume1/docker/movviz`:

```bash
cd /volume1/docker/movviz
docker compose up -d
```

Docker downloadt Movviz en start het. Klik in een Compose-editor op **Implementeren** of **Aanmaken**.

## Stap 5 — Eerste start

1. Zoek het adres van je NAS of server (te zien in de interface, of met `hostname -I` in een terminal), bijvoorbeeld `192.168.1.20`.
2. Open **`http://192.168.1.20:9810`** in een browser.
3. De installatiewizard start. Maak je **beheerdersaccount** aan.

## Videoversnelling van de NAS (optioneel)

Heeft je NAS een Intel-processor met geïntegreerde graphics, dan kan Movviz die gebruiken om video's sneller om te zetten. Zie [GPU- / iGPU-configuratie](../../../packaging/docker/GPU.md).

## Bijwerken

```bash
cd /volume1/docker/movviz
docker compose pull
docker compose up -d
```

In een Compose-editor kies je **Image bijwerken** of **Pull and redeploy**. Je mappen `config` en `data` blijven behouden.

## Als er iets misgaat

| Probleem | Oplossing |
| --- | --- |
| `port is already allocated` op 9810 | Een ander programma gebruikt die poort al. Vervang `"9810:9810"` door `"9811:9810"`, voer `docker compose up -d` opnieuw uit en open dan `http://ADRES:9811`. |
| `port is already allocated` op 55000 of 55001 | Een andere BitTorrent-client gebruikt deze poorten. Volg [Een poortconflict met BitTorrent vermijden](../../../packaging/README.md#éviter-un-conflit-de-ports-bittorrent). |
| "/config n'est pas accessible en écriture" in de logboeken | PUID of PGID klopt niet: doe stap 2 opnieuw en pas het bestand aan. |
| Downloads blijven hangen | Je router moet de poorten **55000** en **55001** (TCP en UDP) doorlaten naar de NAS. |
| De logboeken bekijken | `docker logs -f movviz` (Ctrl + C om te stoppen) |

Herstel na een storing: [herstelgids](../../../packaging/docker/RECOVERY.md).
