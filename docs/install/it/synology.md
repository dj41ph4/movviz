# Installare Movviz su un NAS Synology

Questa guida installa Movviz come pacchetto nativo Synology, senza Docker. Conta circa 10 minuti, tutto si fa dall'interfaccia DSM.

> Il pacchetto Synology è ancora **sperimentale**. Se incontri un problema, la [guida Docker](docker.md) funziona anche su Synology (con Container Manager).

## Cosa ti serve

- Un NAS Synology con **DSM 7.2 o più recente**.
- Un account **amministratore** DSM.
- Conoscere il **processore** del tuo NAS:
  1. In DSM, apri **Pannello di controllo → Centro informazioni**.
  2. Guarda la riga **CPU**: un modello Intel, AMD o Celeron corrisponde a **`x86_64`**; un modello Realtek o ARM corrisponde a **`armv8`**.
  3. In caso di dubbio, cerca «*nome del tuo modello* + CPU» sul sito di Synology.

## Passo 1 — Installare Node.js

Movviz ha bisogno del pacchetto ufficiale **Node.js v22** di Synology.

1. Apri il **Centro pacchetti**.
2. Cerca **Node.js v22**.
3. Clicca su **Installa**.

## Passo 2 — Scaricare Movviz

1. Sul tuo computer, apri l'[ultima versione di Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. In **Assets**, scarica il file che corrisponde al tuo processore:
   - `movviz-x.y.z-synology-x86_64.spk` per Intel / AMD;
   - `movviz-x.y.z-synology-armv8.spk` per ARM / Realtek.

## Passo 3 — Installare il pacchetto

1. In DSM, apri il **Centro pacchetti**.
2. Clicca su **Installazione manuale** (in alto a destra).
3. Clicca su **Sfoglia** e scegli il file `.spk` scaricato, poi **Avanti**.
4. DSM avverte che il pacchetto non proviene da Synology: conferma con **Sì**.
5. Segui la procedura guidata fino a **Fine**.

## Passo 4 — Autorizzare Movviz a usare le tue cartelle

Movviz gira con un account di sistema chiamato **movviz**. Bisogna dargli accesso alla cartella condivisa in cui conservi i tuoi film e le tue serie (per esempio `video` o `data`).

1. Apri **Pannello di controllo → Cartella condivisa**.
2. Seleziona la tua cartella, poi clicca su **Modifica**.
3. Apri la scheda **Permessi**.
4. In alto, nell'elenco a discesa, scegli **Utente di sistema interno**.
5. Trova **movviz**, seleziona **Lettura/scrittura**, poi **Salva**.

## Passo 5 — Primo avvio

1. Apri **`http://INDIRIZZO-DEL-NAS:9810`**, per esempio `http://192.168.1.20:9810`. L'indirizzo del NAS è quello che usi per aprire DSM, senza il `:5000`.
2. Parte la procedura guidata di configurazione. Crea il tuo **account amministratore**.
3. Al passo **Download**, scegli una cartella della condivisione autorizzata al passo 4, per esempio `/volume1/data`.

## Aggiornare

Scarica il nuovo `.spk` e ripeti il **passo 3**: DSM propone l'aggiornamento. Le tue impostazioni e i tuoi film vengono conservati.

## Se qualcosa non funziona

| Problema | Soluzione |
| --- | --- |
| «Questo pacchetto richiede Node.js_v22» | Esegui il passo 1, poi ripeti il passo 3. |
| Movviz non può scrivere nella tua cartella | Ripeti il passo 4 sulla cartella condivisa giusta. |
| La pagina non si apre | Controlla nel Centro pacchetti che Movviz sia **In esecuzione**. Se il firewall di DSM è attivo, autorizza la porta **9810** (**Pannello di controllo → Sicurezza → Firewall**). |
| I download restano bloccati | Il tuo router deve lasciar passare le porte **55000** e **55001** (TCP e UDP) verso il NAS. |
