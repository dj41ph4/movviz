# Installare l'app Movviz su una TV Samsung

Samsung non permette di installare un'app al di fuori del proprio store senza passare dai suoi strumenti per sviluppatori. Questa guida ti accompagna passo dopo passo, dall'installazione degli strumenti fino alla **firma dell'app con la chiave della tua TV**. È gratuito, ma più lungo che per gli altri dispositivi: conta **45 minuti la prima volta**, poi 5 minuti per ogni aggiornamento.

> L'app Samsung è in **beta**. Riproduce i video in 1080p; il 4K e l'HDR non sono ancora supportati su Samsung.

## Come funziona

Una TV Samsung installa un'app solo se è **firmata** da due certificati:

- un **certificato dell'autore**: dimostra che sei tu ad aver firmato l'app;
- un **certificato del distributore**: contiene il **DUID** della tua TV, il suo numero di identificazione univoco. La TV controlla questo numero e rifiuta qualsiasi pacchetto firmato per un'altra TV.

Movviz pubblica quindi l'app **non firmata**, e la firmi tu stesso per la tua TV. I certificati si creano gratuitamente con un account Samsung.

## Cosa ti serve

- Una **TV Samsung del 2021 o più recente** (Tizen 6 o superiore).
- Un **computer** Windows, Mac o Linux, sulla **stessa rete** della TV.
- Un **account Samsung** gratuito. Se serve, crealo su [account.samsung.com](https://account.samsung.com).
- Un **server Movviz** già installato, e il suo indirizzo, per esempio `http://192.168.1.42:9810`.

---

## Parte 1 — Installare gli strumenti Samsung sul computer

### 1.1 Installare Tizen Studio

1. Apri la pagina di download di [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html).
2. Scarica il programma di installazione **Tizen Studio with IDE** per il tuo sistema.
3. Avvialo, accetta la licenza e mantieni la cartella proposta:
   - Windows: `C:\tizen-studio`
   - Mac e Linux: `tizen-studio` nella tua cartella personale
4. Alla fine, lascia selezionata la casella **Launch the Package Manager**, poi clicca su **Finish**.

### 1.2 Aggiungere le estensioni TV

Si apre il **Package Manager**.

1. Clicca sulla scheda **Extension SDK**.
2. Clicca su **install** accanto a **TV Extensions** (la versione più recente).
3. Clicca su **install** accanto a **Samsung Certificate Extension**.
4. Accetta le licenze con **Accept All** e aspetta la fine.
5. Clicca sulla scheda **Main SDK** e controlla che **Tizen SDK tools** sia installato (altrimenti, clicca su **install**).

Chiudi il Package Manager.

---

## Parte 2 — Preparare la TV

### 2.1 Annotare l'indirizzo del computer

- **Windows:** premi **Windows + R**, digita `cmd`, **Invio**, poi `ipconfig`. Annota l'**Indirizzo IPv4**, per esempio `192.168.1.30`.
- **Mac:** **Impostazioni di Sistema → Rete → la tua connessione → Dettagli**. Annota l'indirizzo IP.
- **Linux:** digita `hostname -I` e annota il primo numero.

### 2.2 Annotare l'indirizzo della TV

Sulla TV: **Impostazioni → Generali → Rete → Stato della rete → Impostazioni IP**. Annota l'**indirizzo IP**, per esempio `192.168.1.50`.

### 2.3 Attivare la modalità sviluppatore della TV

1. Premi il pulsante **Home** del telecomando e apri **App**.
2. Nella schermata App, digita **1 2 3 4 5** con il telecomando. Se il tuo telecomando non ha i numeri, usa il tastierino numerico mostrato a schermo (pulsante **123** oppure i tasti volume/canali a seconda del modello).
3. Compare la finestra **Developer mode**. Imposta **Developer mode** su **On**.
4. In **Host PC IP**, inserisci l'indirizzo **del computer** annotato al passo 2.1 (non quello della TV).
5. Conferma con **OK**.
6. **Riavvia la TV**: tieni premuto il pulsante di accensione del telecomando finché non si spegne e poi si riaccende.

Al ritorno, **Develop mode** è scritto in alto nella schermata App.

### 2.4 Collegare la TV a Tizen Studio

1. Apri **Tizen Studio**.
2. Menu **Tools → Device Manager**.
3. Clicca su **Remote Device Manager**, poi su **+**.
4. Compila:
   - **Name**: `TV salotto` (il nome che vuoi);
   - **IP**: l'indirizzo della TV (passo 2.2);
   - **Port**: `26101`.
5. Clicca su **Add**.
6. Nell'elenco, imposta **Connection** su **On**. La TV compare nella finestra Device Manager.

Se la connessione fallisce: controlla che l'indirizzo del computer inserito sulla TV (passo 2.3) sia quello giusto e che la TV si sia riavviata davvero.

---

## Parte 3 — Creare i tuoi certificati con la chiave della TV

Lascia la TV collegata (parte 2.4): Tizen Studio leggerà da solo il suo DUID.

1. In Tizen Studio, menu **Tools → Certificate Manager**.
2. Se compare una finestra **Migration for Certificate Profile**, clicca su **Cancel**.
3. Clicca su **+** per creare un profilo.
4. Scegli **Samsung**, poi **TV**, poi **Next**.
5. **Nome del profilo**: digita `movviz`, poi **Next**.

**Certificato dell'autore:**

6. Scegli **Create a new author certificate**, poi **Next**.
7. Compila **Author name** (il tuo nome) e una **Password**. **Annota questa password.**
8. Clicca su **Next**. Si apre una finestra di accesso Samsung: accedi con il tuo **account Samsung**.
9. Tizen Studio propone una cartella di backup: mantienila e annotala. **Conserva questo backup**: ogni aggiornamento dovrà essere firmato con lo stesso certificato dell'autore.

**Certificato del distributore:**

10. Scegli **Create a new distributor certificate**, poi **Next**.
11. **Privilege**: scegli **Partner** se è proposto, altrimenti **Public**.
12. **DUID**: clicca su **+** accanto alla TV collegata, oppure controlla che il suo DUID sia già nell'elenco. È questo passo che lega la firma alla **tua** TV.
13. Clicca su **Next**, poi su **Finish**.

Il profilo **movviz** compare nel Certificate Manager, contrassegnato come profilo attivo.

> Per ritrovare il DUID senza Tizen Studio: sulla TV, **Impostazioni → Assistenza → Informazioni su questo televisore** (oppure **Contatta Samsung**) → **ID univoco del dispositivo**.

### Autorizzare l'installazione sulla TV

1. Torna in **Tools → Device Manager**.
2. Fai **clic con il pulsante destro** sulla tua TV e scegli **Permit to install applications**.

Questo passo copia il tuo profilo sulla TV. Da rifare se un giorno ricrei i tuoi certificati.

---

## Parte 4 — Firmare e installare Movviz

### 4.1 Scaricare l'app

1. Apri l'[ultima versione di Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. In **Assets**, scarica **`Movviz-Samsung-Tizen-client-unsigned.wgt`**.
3. Crea una cartella semplice e mettici il file:
   - Windows: `C:\movviz-tv`
   - Mac e Linux: `movviz-tv` nella tua cartella personale

### 4.2 Aprire un terminale negli strumenti Tizen

**Windows:** **Start**, digita `cmd`, **Invio**, poi:

```bat
cd C:\tizen-studio\tools\ide\bin
```

**Mac e Linux:** apri il Terminale, poi:

```bash
cd ~/tizen-studio/tools/ide/bin
```

### 4.3 Firmare l'app per la tua TV

**Windows:**

```bat
tizen package -t wgt -s movviz -- C:\movviz-tv\Movviz-Samsung-Tizen-client-unsigned.wgt
```

**Mac e Linux:**

```bash
./tizen package -t wgt -s movviz -- ~/movviz-tv/Movviz-Samsung-Tizen-client-unsigned.wgt
```

`movviz` è il nome del profilo creato nella parte 3. Può esserti chiesta la password del certificato. Alla fine, apri la cartella `movviz-tv`: il file **`.wgt` più recente** è l'app firmata. Annota il suo nome esatto.

### 4.4 Trovare il nome della TV per l'installazione

**Windows:**

```bat
..\..\sdb devices
```

**Mac e Linux:**

```bash
../../sdb devices
```

Il risultato assomiglia a:

```
192.168.1.50:26101    device    QE55Q80CAT
```

L'ultima parola (qui `QE55Q80CAT`) è il **nome della TV**.

### 4.5 Installare sulla TV

Sostituisci `NOM_DE_LA_TV` con il nome trovato al passo 4.4, e il nome del file con quello annotato al passo 4.3.

**Windows:**

```bat
tizen install -t NOM_DE_LA_TV -n Movviz-Samsung-Tizen-client-unsigned.wgt -- C:\movviz-tv
```

**Mac e Linux:**

```bash
./tizen install -t NOM_DE_LA_TV -n Movviz-Samsung-Tizen-client-unsigned.wgt -- ~/movviz-tv
```

Il messaggio **«Installed the package»** conferma l'installazione. **Movviz** compare nella schermata App della TV.

---

## Parte 5 — Accedere

1. Apri **Movviz** sulla TV.
2. Inserisci l'indirizzo del tuo server, per esempio `http://192.168.1.42:9810`.
3. Accedi con il tuo **account Movviz**, oppure con **Plex**: la TV mostra un codice e un codice QR. Sul tuo smartphone, apri **plex.tv/link**, digita il codice, e la TV si collega da sola.

---

## Aggiornare

A ogni nuova versione di Movviz:

1. Scarica il nuovo `.wgt` (parte 4.1).
2. Collega la TV nel Device Manager (parte 2.4, **Connection** su **On**).
3. Ripeti le parti da **4.3** a **4.5**, con lo **stesso profilo `movviz`**.

Le tue impostazioni nell'app vengono conservate.

## Se qualcosa non funziona

| Problema | Soluzione |
| --- | --- |
| La finestra **Developer mode** non compare | Digita 12345 dalla schermata **App**, non dalla schermata iniziale. |
| La TV non si collega nel Device Manager | L'indirizzo del computer inserito sulla TV è sbagliato, oppure la TV non si è riavviata: rifai la parte 2.3. Controlla che computer e TV siano sulla stessa rete. |
| Errore **1010** o «install fail» | Il certificato non corrisponde a questa TV: controlla che il suo DUID sia nel certificato del distributore (parte 3, passo 12), poi rifai **Permit to install applications**. |
| Errore che menziona un **privilege** | Il livello del certificato del distributore è insufficiente: ricrea un profilo scegliendo **Partner** al passo 11. |
| `tizen` non viene riconosciuto | Non sei nella cartella giusta: rifai la parte 4.2. |
| L'app rifiuta la connessione al server | Controlla l'indirizzo (con `http://` e `:9810`) e che il server sia acceso. |

Riferimenti Samsung: [collegare una TV](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html) · [creare i certificati](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html) · [riga di comando](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/command-line-interface.html).
