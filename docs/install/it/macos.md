# Installare Movviz su Mac

Questa guida installa il server Movviz su un Mac. Conta circa 15 minuti. Dovrai digitare tre comandi nel Terminale: sono riportati qui sotto, basta copiarli.

## Cosa ti serve

- Un Mac con **macOS 13 Ventura o più recente**, Apple Silicon (M1, M2…) o Intel.
- Un account **amministratore** su questo Mac, con la sua password.
- Essere **davanti allo schermo del Mac**: il programma di installazione apre alcune finestre di Impostazioni di Sistema.
- Il Mac deve restare acceso perché Movviz funzioni. Un Mac mini è un ottimo server.

## Passo 1 — Installare Homebrew (consigliato)

Homebrew fornisce FFmpeg, lo strumento che adatta i video a ogni schermo. Senza di esso, alcuni video non potranno essere riprodotti.

1. Apri [brew.sh](https://brew.sh).
2. Copia il comando mostrato sotto **Install Homebrew**.
3. Apri il **Terminale** (Launchpad → Altro → Terminale, oppure **Cmd + Spazio** e digita `Terminale`).
4. Incolla il comando, premi **Invio** e segui le istruzioni. Ti verrà chiesta la password: durante la digitazione non appare nulla, è normale.

Se Homebrew è già installato, passa al passo 2.

## Passo 2 — Scaricare Movviz

1. Apri la pagina dell'[ultima versione di Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Nella sezione **Assets**, clicca su **`movviz-macos.tar.gz`**.
3. Il file arriva nella cartella **Download**. Non aprirlo: ci pensa il passo successivo.

## Passo 3 — Avviare il programma di installazione

Nel Terminale, copia queste righe una alla volta e premi **Invio** dopo ognuna:

```bash
cd ~/Downloads
tar -xzf movviz-macos.tar.gz
cd movviz
sudo ./packaging/macos/install.sh
```

Digita la tua password quando viene richiesta. Il programma di installazione spiega ogni passo e chiede conferma.

## Passo 4 — Concedere le autorizzazioni di macOS

Il programma di installazione controlla ogni autorizzazione e apre solo quelle che mancano. Segui ciò che mostra:

| Cosa chiede macOS | Cosa fai tu |
| --- | --- |
| **Login automatico** | Nella finestra di Impostazioni di Sistema che si apre (Utenti e gruppi), scegli il tuo account. Movviz parte con la tua sessione. |
| **Accesso completo al disco** | Si apre la pagina giusta delle Impostazioni e il Finder mostra un file `node`. Trascina `node` nell'elenco e attivalo. Senza questo, macOS blocca i dischi esterni. |
| **Rete locale** (macOS 15 e successivi) | La prima volta macOS mostra una richiesta: clicca su **Consenti**. |

Il programma di installazione regola da solo la sospensione (il Mac non va più in stop, lo schermo può comunque spegnersi) e il firewall.

> Se **FileVault** è attivo, il login automatico non è possibile. Dopo ogni riavvio del Mac, accedi una volta alla tua sessione perché Movviz si avvii.

## Passo 5 — Primo avvio

1. Apri Safari o Chrome su **`http://localhost:9810`**.
2. Parte la procedura guidata di configurazione. Crea il tuo **account amministratore** (annota nome e password).
3. Al passo **Download**, scegli dove conservare i tuoi film e le tue serie.

**Disco esterno:** un disco formattato in Windows (NTFS) è in sola lettura su Mac. La procedura guidata lo rileva e propone di **preparare il disco**, operazione che **cancella tutto il suo contenuto**. Copia i tuoi file altrove prima di accettare.

## Passo 6 — Aprire Movviz dalla TV o dallo smartphone

1. Sul Mac: **Impostazioni di Sistema → Rete**, clicca sulla tua connessione (Wi-Fi o Ethernet), poi su **Dettagli**. Annota l'**indirizzo IP**, per esempio `192.168.1.42`.
2. Sugli altri dispositivi, l'indirizzo di Movviz è **`http://192.168.1.42:9810`** (con i tuoi numeri).

## Aggiornare

In Movviz: **Impostazioni → Versione e dati → Versione e backup → Verifica aggiornamenti**. Movviz si aggiorna e si riavvia da solo, mantenendo le tue impostazioni e le tue autorizzazioni.

## Disinstallare

Nel Terminale:

```bash
cd ~/Downloads/movviz
sudo ./packaging/macos/uninstall.sh
```

Le tue impostazioni e i tuoi film vengono conservati in `/Users/Shared/Movviz`.

## Se qualcosa non funziona

| Problema | Soluzione |
| --- | --- |
| `http://localhost:9810` non si apre | Aspetta un minuto, poi riavvia il programma di installazione e scegli la voce **3** (verifica delle autorizzazioni di macOS). |
| Il disco esterno non compare | Manca l'accesso completo al disco: riavvia il programma di installazione e scegli la voce **3** (verifica delle autorizzazioni di macOS). |
| Movviz non parte dopo un riavvio | Accedi alla tua sessione sul Mac (obbligatorio se FileVault è attivo). |
| I download restano bloccati | Il tuo router deve lasciar passare le porte **55000** e **55001** (TCP e UDP) verso il Mac. |

Log di Movviz: `~/Library/Logs/Movviz/movviz.log`. Per approfondire (porte, servizio, verifica dell'archivio): [guida tecnica macOS](../../../packaging/macos/README-MACOS.md).
