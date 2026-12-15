# Movviz installeren op een UGREEN NAS

Met deze gids installeer je Movviz vanuit het App Center van een UGREEN NAS. Reken op 10 minuten.

> Het UGREEN-pakket is nog **experimenteel**: het is nog niet op alle modellen getest. Loop je tegen een probleem aan, dan werkt de [Docker-gids](docker.md) ook op UGREEN.

## Wat je nodig hebt

- Een UGREEN NAS met **UGOS Pro**.
- De **Docker**-app van UGREEN, versie 1.7 of nieuwer, geïnstalleerd vanuit het App Center (Movviz gebruikt die).
- De **processor** van je NAS kennen: **`amd64`** voor een Intel-processor (de meeste DXP-modellen), **`arm64`** voor een ARM-processor. Twijfel je? Kijk in UGOS bij **Instellingen → Systeem** (of **Systeeminformatie**).

## Stap 1 — Twee mappen voorbereiden

Maak met de app **Bestanden** van UGOS twee mappen op je volume:

| Map | Inhoud | Voorbeeld |
| --- | --- | --- |
| **Configuratie** | instellingen, accounts, database | `docker/movviz/config` |
| **Media** | downloads **en** bibliotheek | `data` |

> Houd downloads en bibliotheek in **dezelfde Media-map**. Movviz maakt daar zelf `torrents/` en `media/` aan: een voltooide film wordt dan direct verplaatst in plaats van gekopieerd.

## Stap 2 — Je gebruikers-ID vinden (PUID en PGID)

Movviz moet in je mappen schrijven met **jouw** account.

1. Open in UGOS **Configuratiescherm → Terminal** en zet **SSH** aan.
2. Open op je computer een terminal (onder Windows: **Start**, typ `PowerShell`) en maak verbinding:

```bash
ssh jouw-naam@ADRES-VAN-DE-NAS
```

3. Typ:

```bash
id
```

4. Het resultaat lijkt op `uid=1000(paul) gid=10(admin)`. Noteer **PUID = 1000** en **PGID = 10** (jouw eigen getallen). Daarna kun je SSH weer uitzetten.

## Stap 3 — Movviz downloaden

1. Open de [laatste versie van Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Download in **Assets** het **`.upk`**-bestand dat bij je processor past (`amd64` of `arm64`).

## Stap 4 — Installeren

1. Open het **App Center**.
2. Kies handmatig installeren (instellingenpictogram of **Handmatig installeren**) en selecteer het `.upk`-bestand.
3. Het installatieprogramma vraagt om vier instellingen:

| Instelling | Wat je invult |
| --- | --- |
| **Configuratiemap** | de map Configuratie uit stap 1 |
| **Mediamap** | de map Media uit stap 1 |
| **Gebruikers-ID** | je PUID (stap 2) |
| **Groeps-ID** | je PGID (stap 2) |

4. Klik op **Activeren** en wacht tot de installatie klaar is.

## Stap 5 — Eerste start

1. Open **`http://ADRES-VAN-DE-NAS:9810`**, bijvoorbeeld `http://192.168.1.20:9810`.
2. De installatiewizard start. Vink aan dat je het privacybeleid accepteert en maak dan je **beheerdersaccount** aan.

## Bijwerken

Download het nieuwe `.upk` en doe **stap 4** opnieuw. De gekozen mappen blijven behouden.

## Als er iets misgaat

Foutmeldingen lees je in **Docker → Containers → movviz → Logboeken**.

| Melding of probleem | Oplossing |
| --- | --- |
| "Operation Failed" bij de installatie, met `address already in use` in de logboeken | Een ander programma gebruikt poort 9810, 55000 of 55001. Stop dat programma en installeer opnieuw. |
| `/config n'est pas accessible en écriture` | PUID of PGID klopt niet: doe stap 2 opnieuw en installeer opnieuw met de juiste getallen. |
| `/data n'est pas accessible en écriture` | Zelfde oplossing, voor de Media-map. |
| Geen logboek, geen container | Een van de twee mappen bestaat niet: doe stap 1 opnieuw. |
| Downloads blijven hangen | Je router moet de poorten **55000** en **55001** (TCP en UDP) doorlaten naar de NAS. |
