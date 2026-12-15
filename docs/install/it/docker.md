# Installare Movviz con Docker (NAS, Raspberry Pi, server)

Questa guida installa Movviz in Docker. Va bene per la maggior parte dei NAS (QNAP, Unraid, TrueNAS, Asustor…), per un Raspberry Pi 4 o 5 e per qualsiasi server Linux. Conta circa 15 minuti.

Hai un **Synology** o un **UGREEN**? Usa invece la loro guida dedicata: [Synology](synology.md) · [UGREEN](ugreen.md).

## Cosa ti serve

- Un dispositivo **a 64 bit** (amd64 o arm64) con **Docker** e **Docker Compose** installati. Su un NAS, Docker si installa dal suo negozio di app (spesso chiamato *Container Station*, *Container Manager* o *Docker*).
- Un accesso al **terminale** (SSH) del dispositivo, oppure l'editor «Compose / Stack» del tuo NAS.
- Una cartella per i tuoi film e le tue serie.

## Passo 1 — Preparare due cartelle

Movviz ha bisogno di due cartelle:

| Cartella | Contenuto | Esempio |
| --- | --- | --- |
| **config** | impostazioni, account, database | `/volume1/docker/movviz/config` |
| **data** | download **e** libreria di film e serie | `/volume1/data` |

Creale con il gestore file del tuo NAS, oppure da terminale:

```bash
mkdir -p /volume1/docker/movviz/config /volume1/data
```

> Tieni download e libreria **nella stessa cartella `data`**. Movviz vi crea da sé `torrents/` e `media/`. In questo modo, un film completato viene spostato all'istante invece di essere copiato.

## Passo 2 — Trovare il tuo identificativo utente (PUID e PGID)

Movviz deve scrivere nelle tue cartelle con **il tuo** account. Nel terminale, digita:

```bash
id
```

Il risultato assomiglia a `uid=1026(paul) gid=100(users)`. Annota i due numeri: qui **PUID = 1026** e **PGID = 100**.

## Passo 3 — Creare il file di configurazione

Nella cartella `/volume1/docker/movviz`, crea un file chiamato **`docker-compose.yml`** con questo contenuto. Sostituisci i **tre valori indicati** con i tuoi:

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
      PUID: "1026"          # ← il tuo PUID (passo 2)
      PGID: "100"           # ← il tuo PGID (passo 2)
      TZ: "Europe/Rome"
    volumes:
      - ./config:/config
      - /volume1/data:/data # ← la tua cartella data (passo 1)
```

Su un NAS con editor «Compose» o «Stack» (Portainer, Container Manager, Container Station…), incolla semplicemente questo contenuto in un nuovo progetto.

## Passo 4 — Avviare Movviz

Da terminale, nella cartella `/volume1/docker/movviz`:

```bash
cd /volume1/docker/movviz
docker compose up -d
```

Docker scarica Movviz e poi lo avvia. Con un editor Compose, clicca su **Deploy** o **Crea**.

## Passo 5 — Primo avvio

1. Trova l'indirizzo del tuo NAS o server (mostrato nella sua interfaccia, oppure con `hostname -I` da terminale), per esempio `192.168.1.20`.
2. Apri **`http://192.168.1.20:9810`** in un browser.
3. Parte la procedura guidata di configurazione. Crea il tuo **account amministratore**.

## Accelerazione video del NAS (facoltativa)

Se il tuo NAS ha un processore Intel con scheda grafica integrata, Movviz può usarla per convertire i video più in fretta. Vedi [Configurazione GPU / iGPU](../../../packaging/docker/GPU.md).

## Aggiornare

```bash
cd /volume1/docker/movviz
docker compose pull
docker compose up -d
```

Con un editor Compose: scegli **Aggiorna l'immagine** o **Pull and redeploy**. Le tue cartelle `config` e `data` vengono conservate.

## Se qualcosa non funziona

| Problema | Soluzione |
| --- | --- |
| `port is already allocated` sulla 9810 | Un altro programma usa già questa porta. Sostituisci `"9810:9810"` con `"9811:9810"`, riesegui `docker compose up -d`, poi apri `http://INDIRIZZO:9811`. |
| `port is already allocated` sulla 55000 o 55001 | Un altro client BitTorrent usa queste porte. Segui [Evitare un conflitto di porte BitTorrent](../../../packaging/README.md#éviter-un-conflit-de-ports-bittorrent). |
| Nei log compare un messaggio che dice che `/config` non è scrivibile (in francese: «/config n'est pas accessible en écriture») | PUID o PGID errato: rifai il passo 2 e correggi il file. |
| I download restano bloccati | Il tuo router deve lasciar passare le porte **55000** e **55001** (TCP e UDP) verso il NAS. |
| Vedere i log | `docker logs -f movviz` (Ctrl + C per uscire) |

Ripristino dopo un incidente: [guida al ripristino](../../../packaging/docker/RECOVERY.md).
