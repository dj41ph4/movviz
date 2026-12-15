# Installare l'app Movviz su uno smartphone o un tablet Android

Questa guida installa l'app Movviz su uno smartphone, un tablet o un pieghevole Android. Non si trova sul Play Store: si scarica direttamente. Conta circa 5 minuti.

Su **iPhone o iPad** non c'è nulla da installare: apri semplicemente l'indirizzo del tuo server in Safari.

## Cosa ti serve

- Un dispositivo con **Android 7 o più recente**.
- Un **server Movviz** già installato, e il suo indirizzo, per esempio `http://192.168.1.42:9810`.

## Passo 1 — Scaricare l'app

1. Sullo smartphone, apri **Chrome** e vai su:

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Mobile-client.apk
```

2. Chrome avverte che questo tipo di file può essere pericoloso: scegli **Scarica comunque**.

## Passo 2 — Installare

1. Quando il download è finito, tocca **Apri** (oppure apri il file dall'app **File**, cartella **Download**).
2. Android indica che **Chrome non è autorizzato a installare app sconosciute**: tocca **Impostazioni**, attiva **Consenti da questa origine**, poi torna indietro.
3. Tocca **Installa**.
4. Se **Google Play Protect** mostra un avviso, tocca **Altri dettagli → Installa comunque**. L'app non è sul Play Store, da qui il messaggio.
5. Tocca **Apri**.

## Passo 3 — Accedere

1. Indica l'indirizzo del tuo server, per esempio `http://192.168.1.42:9810`. La guida di installazione del server spiega come trovarlo.
2. Accedi con il tuo **nome utente e la tua password Movviz**, oppure con **Plex**.

Fuori casa, l'indirizzo locale `192.168.…` non funziona: serve un indirizzo raggiungibile da Internet, in **HTTPS**, predisposto dall'amministratore del server.

## Aggiornare

L'app controlla da sola le nuove versioni e propone di installarle.

## Se qualcosa non funziona

| Problema | Soluzione |
| --- | --- |
| Il pulsante **Installa** è disattivato o assente | Autorizza l'installazione da Chrome (passo 2.2). |
| «App non installata» | Disinstalla la vecchia versione di Movviz, poi ricomincia. |
| «Connessione impossibile» | Controlla l'indirizzo (con `http://` e `:9810`) e che lo smartphone sia sulla stessa rete Wi-Fi del server. |
