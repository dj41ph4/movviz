# Installare Movviz su Windows

Questa guida installa il server Movviz su un PC Windows. Conta circa 10 minuti. Non servono conoscenze tecniche.

## Cosa ti serve

- Un PC con **Windows 10 o 11, a 64 bit**.
- Un account Windows **amministratore** (quello che usi di solito lo è quasi sempre).
- Spazio su un disco per i tuoi film e le tue serie.
- Il PC deve restare acceso perché Movviz funzioni: è lui che trasmette i video ai tuoi schermi.

## Passo 1 — Scaricare il programma di installazione

1. Apri la pagina dell'[ultima versione di Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Scorri fino alla sezione **Assets**.
3. Clicca su **`Movviz-Setup-x.y.z.exe`** (i numeri cambiano a ogni versione).
4. Il file arriva nella cartella **Download**.

## Passo 2 — Avviare il programma di installazione

1. Fai doppio clic su `Movviz-Setup-x.y.z.exe`.
2. Se Windows mostra **«Windows ha protetto il PC»**: clicca su **Ulteriori informazioni**, poi su **Esegui comunque**. Questo messaggio compare perché il programma di installazione non è firmato da un editore commerciale. Non significa che il file sia pericoloso.
3. Windows chiede **«Consentire a questa app di apportare modifiche al dispositivo?»**: clicca su **Sì**.
4. Scegli la lingua, poi clicca su **Avanti** a ogni schermata. Le impostazioni proposte vanno bene.
5. Seleziona **Crea un'icona sul desktop** se vuoi un collegamento.
6. Clicca su **Installa**, poi su **Fine**.

Movviz viene installato come **servizio di Windows**: parte da solo a ogni avvio del PC, anche senza aprire una sessione.

## Passo 3 — Primo avvio

1. Alla fine dell'installazione si apre il browser su Movviz. Se non succede, apri **`http://localhost:9810`**.
2. Parte la procedura guidata di configurazione. Crea il tuo **account amministratore** (nome e password: annotali).
3. Segui i passi della procedura guidata. Al passo **Download**, scegli il disco e la cartella dove conservare i tuoi film e le tue serie.

Per impostazione predefinita, Movviz salva tutto in `C:\ProgramData\Movviz\data`. Se hai un secondo disco più grande, sceglilo in questo passo.

## Passo 4 — Aprire Movviz dalla TV, dallo smartphone o da un altro PC

Gli altri dispositivi devono conoscere **l'indirizzo del PC** sulla tua rete.

1. Sul PC, premi **Windows + R**, digita `cmd` e premi **Invio**.
2. Digita `ipconfig` e premi **Invio**.
3. Trova la riga **Indirizzo IPv4**, per esempio `192.168.1.42`.
4. Sugli altri dispositivi, l'indirizzo di Movviz è: **`http://192.168.1.42:9810`** (con i tuoi numeri).

Dalla versione 1.29.69, il programma di installazione e ogni aggiornamento aprono da soli le porte di Movviz nel firewall di Windows (9810, 55000 e 55001).

**Se gli altri dispositivi non riescono ancora a collegarsi**, aggiorna Movviz oppure autorizzalo a mano:

1. Clicca su **Start** e digita `PowerShell`.
2. Fai clic con il pulsante destro su **Windows PowerShell** e scegli **Esegui come amministratore**.
3. Copia questa riga, incollala e premi **Invio**:

```powershell
New-NetFirewallRule -DisplayName "Movviz" -Direction Inbound -Protocol TCP -LocalPort 9810 -Action Allow -Profile Private,Domain
```

La tua rete deve essere impostata come **rete privata**: **Impostazioni → Rete e Internet → Wi-Fi o Ethernet → Tipo di profilo di rete → Rete privata**.

> Consiglio: perché l'indirizzo non cambi, chiedi al tuo router di assegnare sempre lo stesso indirizzo IP al PC (l'opzione si chiama spesso «prenotazione DHCP» o «IP fisso» nell'interfaccia del router).

## Aggiornare

In Movviz: **Impostazioni → Versione e dati → Versione e backup → Verifica aggiornamenti**. Movviz scarica la nuova versione, la installa e si riavvia da solo. Puoi anche attivare l'**aggiornamento automatico** nello stesso punto. I tuoi film, le impostazioni e gli account vengono conservati.

## Disinstallare

**Impostazioni di Windows → App → App installate → Movviz → Disinstalla.**

Alla fine, Windows chiede se **eliminare anche i tuoi dati** (libreria, cronologia, impostazioni). La risposta predefinita è **No**: i tuoi dati restano in `C:\ProgramData\Movviz` e una nuova installazione li ritrova.

## Se qualcosa non funziona

| Problema | Soluzione |
| --- | --- |
| `http://localhost:9810` non si apre | Aspetta un minuto dopo l'installazione, poi riprova. Se serve, riavvia il PC. |
| La TV o lo smartphone non trova il server | Controlla che il dispositivo sia sulla stessa rete Wi-Fi o cablata del PC, poi autorizza Movviz nel firewall (passo 4). |
| I download restano bloccati | Il tuo router deve lasciar passare le porte **55000** e **55001** (TCP e UDP) verso il PC. Cerca «inoltro delle porte» (port forwarding) nell'interfaccia del router. |
| Il PC va in stop e Movviz non risponde più | **Impostazioni → Sistema → Alimentazione → Sospensione: Mai** (quando il PC è collegato alla corrente). |

I log si trovano in `C:\ProgramData\Movviz\logs`.
