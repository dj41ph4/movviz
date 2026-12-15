# Installare l'app Movviz su Android TV, Google TV e Fire TV

Questa guida installa l'app Movviz sul tuo televisore o sul tuo box TV. Non si trova sul Play Store: si installa con l'app gratuita **Downloader**. Conta circa 10 minuti.

## Cosa ti serve

- Un televisore o box **Android TV**, **Google TV** (Chromecast con Google TV, TV Sony, TCL, Philips…) o **Fire TV**, con Android 7 o più recente.
- Un **server Movviz** già installato su un PC, un Mac o un NAS, e il suo indirizzo, per esempio `http://192.168.1.42:9810`.
- La TV e il server sulla **stessa rete** (stesso router).

## Passo 1 — Installare Downloader

- **Android TV / Google TV:** apri il **Play Store**, cerca **Downloader** (icona arancione, editore *AFTVnews*) e installalo.
- **Fire TV:** cerca **Downloader** dalla schermata iniziale (lente di ingrandimento) e installalo.

## Passo 2 — Autorizzare Downloader a installare app

**Google TV e Android TV recenti:**

1. Apri **Impostazioni → Sistema → Informazioni**.
2. Scorri fino a **Build del sistema operativo Android TV** e premi **7 volte** su di esso con il pulsante centrale del telecomando. Compare il messaggio che ti dice che ora sei uno sviluppatore.
3. Torna indietro e apri **Impostazioni → App → Sicurezza e restrizioni → Origini sconosciute**.
4. Attiva **Downloader**.

**Android TV meno recente:** **Impostazioni → Sicurezza e restrizioni → Origini sconosciute**, poi attiva **Downloader**.

**Fire TV:**

1. **Impostazioni → My Fire TV → Informazioni**: premi **7 volte** sul nome del dispositivo per far comparire le **Opzioni sviluppatore**.
2. **Impostazioni → My Fire TV → Opzioni sviluppatore → Installa app sconosciute**: attiva **Downloader**.

I nomi esatti possono variare leggermente a seconda della marca della TV.

## Passo 3 — Scaricare e installare Movviz

1. Apri **Downloader**. Accetta l'accesso ai file se lo chiede.
2. Nel campo dell'indirizzo, digita esattamente:

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Android-TV-client.apk
```

3. Scegli **Go**. Il download parte.
4. Alla fine, scegli **Installa**, poi **Apri**.
5. Downloader propone di eliminare il file scaricato: scegli **Elimina**, non serve più.

Se Google Play Protect mostra un avviso, scegli **Altri dettagli → Installa comunque**. L'app non è sul Play Store, da qui il messaggio.

## Passo 4 — Accedere

1. Apri **Movviz**. Compare la richiesta dell'indirizzo del tuo server (in francese: «À quelle adresse se trouve ton serveur ?»).
2. Digita l'indirizzo del tuo server, per esempio `http://192.168.1.42:9810`. La guida di installazione del server spiega come trovarlo.
3. Accedi:
   - con il tuo **nome utente e la tua password Movviz**;
   - oppure con **Accesso con Plex**: la TV mostra un **codice TV**. Sul tuo smartphone, apri **plex.tv/link** (oppure inquadra il codice QR), digita il codice, e la TV si collega da sola.

## Aggiornare

L'app controlla da sola le nuove versioni e propone di installarle. Non c'è nulla da rifare.

## Se qualcosa non funziona

| Problema | Soluzione |
| --- | --- |
| «Installazione bloccata» o non succede nulla | Manca l'autorizzazione del passo 2 per Downloader. |
| «App non installata» | È presente una vecchia versione incompatibile: disinstallala (**Impostazioni → App → Movviz → Disinstalla**), poi ripeti il passo 3. |
| «Connessione impossibile» al server | Controlla l'indirizzo (con `http://` e `:9810`), che il server sia acceso e che la TV sia sulla stessa rete. Su un PC Windows, autorizza Movviz nel firewall (vedi la [guida Windows](windows.md)). |
