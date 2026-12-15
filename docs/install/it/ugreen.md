# Installare Movviz su un NAS UGREEN

Questa guida installa Movviz dall'App Center di un NAS UGREEN. Conta circa 10 minuti.

> Il pacchetto UGREEN è ancora **sperimentale**: non è ancora stato testato su tutti i modelli. Se incontri un problema, la [guida Docker](docker.md) funziona anche su UGREEN.

## Cosa ti serve

- Un NAS UGREEN con **UGOS Pro**.
- L'app **Docker** di UGREEN, versione 1.7 o più recente, installata dall'App Center (Movviz si appoggia a essa).
- Conoscere il **processore** del tuo NAS: **`amd64`** per un processore Intel (la maggior parte dei modelli DXP), **`arm64`** per un processore ARM. In caso di dubbio, guarda **Impostazioni → Sistema** (oppure **Informazioni di sistema**) in UGOS.

## Passo 1 — Preparare due cartelle

Con l'app **File** di UGOS, crea due cartelle sul tuo volume:

| Cartella | Contenuto | Esempio |
| --- | --- | --- |
| **Configurazione** | impostazioni, account, database | `docker/movviz/config` |
| **Multimediale** | download **e** libreria | `data` |

> Tieni download e libreria **nella stessa cartella Multimediale**. Movviz vi crea da sé `torrents/` e `media/`: così un film completato viene spostato all'istante invece di essere copiato.

## Passo 2 — Trovare il tuo identificativo utente (PUID e PGID)

Movviz deve scrivere nelle tue cartelle con **il tuo** account.

1. In UGOS, apri **Pannello di controllo → Terminale** e attiva **SSH**.
2. Sul tuo computer, apri un terminale (in Windows: **Start**, digita `PowerShell`) e collegati. Sostituisci `votre-nom` con il tuo nome utente e `ADRESSE-DU-NAS` con l'indirizzo del NAS:

```bash
ssh votre-nom@ADRESSE-DU-NAS
```

3. Digita:

```bash
id
```

4. Il risultato assomiglia a `uid=1000(paul) gid=10(admin)`. Annota **PUID = 1000** e **PGID = 10** (i tuoi numeri). Puoi poi disattivare SSH.

## Passo 3 — Scaricare Movviz

1. Apri l'[ultima versione di Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. In **Assets**, scarica il file **`.upk`** che corrisponde al tuo processore (`amd64` o `arm64`).

## Passo 4 — Installare

1. Apri l'**App Center**.
2. Scegli l'installazione manuale (icona delle impostazioni oppure **Installa manualmente**), poi seleziona il file `.upk`.
3. Il programma di installazione chiede quattro impostazioni:

| Impostazione | Cosa indichi |
| --- | --- |
| **Cartella di configurazione** | la cartella Configurazione del passo 1 |
| **Cartella multimediale** | la cartella Multimediale del passo 1 |
| **ID utente** | il tuo PUID (passo 2) |
| **ID gruppo** | il tuo PGID (passo 2) |

4. Clicca su **Attiva** e aspetta la fine dell'installazione.

## Passo 5 — Primo avvio

1. Apri **`http://INDIRIZZO-DEL-NAS:9810`**, per esempio `http://192.168.1.20:9810`.
2. Parte la procedura guidata di configurazione. Seleziona l'accettazione dell'informativa sulla privacy, poi crea il tuo **account amministratore**.

## Aggiornare

Scarica il nuovo `.upk` e ripeti il **passo 4**. Le cartelle scelte vengono conservate.

## Se qualcosa non funziona

I messaggi di errore si leggono in **Docker → Container → movviz → Log**.

| Messaggio o problema | Soluzione |
| --- | --- |
| «Operation Failed» durante l'installazione, con `address already in use` nei log | Un altro programma usa la porta 9810, 55000 o 55001. Fermalo, poi reinstalla. |
| Messaggio che dice che `/config` non è scrivibile (in francese: `/config n'est pas accessible en écriture`) | PUID o PGID errato: rifai il passo 2, poi reinstalla con i numeri giusti. |
| Messaggio che dice che `/data` non è scrivibile (in francese: `/data n'est pas accessible en écriture`) | Stessa soluzione, per la cartella Multimediale. |
| Nessun log, nessun container | Una delle due cartelle non esiste: rifai il passo 1. |
| I download restano bloccati | Il tuo router deve lasciar passare le porte **55000** e **55001** (TCP e UDP) verso il NAS. |
