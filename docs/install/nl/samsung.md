# De Movviz-app installeren op een Samsung-tv

Samsung staat niet toe dat je een app buiten de eigen winkel installeert zonder de ontwikkelaarstools te gebruiken. Deze gids helpt je stap voor stap, van het installeren van de tools tot het **ondertekenen van de app met de sleutel van je tv**. Het is gratis, maar langer dan bij andere apparaten: reken op **45 minuten de eerste keer**, en daarna 5 minuten per update.

> De Samsung-app is in **bèta**. Hij speelt video's af in 1080p; 4K en HDR worden op Samsung nog niet ondersteund.

## Hoe het werkt

Een Samsung-tv installeert een app alleen als die is **ondertekend** met twee certificaten:

- een **auteurscertificaat**: het bewijst dat jij de app hebt ondertekend;
- een **distributeurscertificaat**: het bevat de **DUID** van je tv, zijn unieke identificatienummer. De tv controleert dat nummer en weigert elk pakket dat voor een andere tv is ondertekend.

Movviz publiceert de app daarom **niet ondertekend**, en jij ondertekent hem zelf voor jouw tv. De certificaten maak je gratis aan met een Samsung-account.

## Wat je nodig hebt

- Een **Samsung-tv uit 2021 of nieuwer** (Tizen 6 of hoger).
- Een **computer** met Windows, Mac of Linux, op **hetzelfde netwerk** als de tv.
- Een gratis **Samsung-account**. Maak er zo nodig een aan op [account.samsung.com](https://account.samsung.com).
- Een **Movviz-server** die al is geïnstalleerd, en het adres ervan, bijvoorbeeld `http://192.168.1.42:9810`.

---

## Deel 1 — De Samsung-tools op de computer installeren

### 1.1 Tizen Studio installeren

1. Open de downloadpagina van [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html).
2. Download het installatieprogramma **Tizen Studio with IDE** voor je systeem.
3. Start het, accepteer de licentie en behoud de voorgestelde map:
   - Windows: `C:\tizen-studio`
   - Mac en Linux: `tizen-studio` in je persoonlijke map
4. Laat aan het eind het vakje **Launch the Package Manager** aangevinkt en klik op **Finish**.

### 1.2 De tv-extensies toevoegen

De **Package Manager** opent.

1. Klik op het tabblad **Extension SDK**.
2. Klik op **install** naast **TV Extensions** (de nieuwste versie).
3. Klik op **install** naast **Samsung Certificate Extension**.
4. Accepteer de licenties met **Accept All** en wacht tot het klaar is.
5. Klik op het tabblad **Main SDK** en controleer of **Tizen SDK tools** is geïnstalleerd (zo niet, klik op **install**).

Sluit de Package Manager.

---

## Deel 2 — De tv voorbereiden

### 2.1 Het adres van de computer noteren

- **Windows:** druk op **Windows + R**, typ `cmd`, **Enter**, en dan `ipconfig`. Noteer het **IPv4-adres**, bijvoorbeeld `192.168.1.30`.
- **Mac:** **Systeeminstellingen → Netwerk → je verbinding → Details**. Noteer het IP-adres.
- **Linux:** typ `hostname -I` en noteer het eerste getal.

### 2.2 Het adres van de tv noteren

Op de tv: **Instellingen → Algemeen → Netwerk → Netwerkstatus → IP-instellingen**. Noteer het **IP-adres**, bijvoorbeeld `192.168.1.50`.

### 2.3 De ontwikkelaarsmodus van de tv aanzetten

1. Druk op de knop **Home** van de afstandsbediening en open **Apps**.
2. Typ op het scherm Apps **1 2 3 4 5** met de afstandsbediening. Heeft je afstandsbediening geen cijfers, gebruik dan het cijferblok op het scherm (knop **123** of de volume-/zenderknoppen, afhankelijk van het model).
3. Het venster **Developer mode** verschijnt. Zet **Developer mode** op **On**.
4. Vul bij **Host PC IP** het adres **van de computer** in dat je bij stap 2.1 hebt genoteerd (niet dat van de tv).
5. Bevestig met **OK**.
6. **Start de tv opnieuw op**: houd de aan/uit-knop van de afstandsbediening ingedrukt tot de tv uitgaat en weer aangaat.

Daarna staat bovenaan het scherm Apps de tekst **Develop mode**.

### 2.4 De tv verbinden met Tizen Studio

1. Open **Tizen Studio**.
2. Menu **Tools → Device Manager**.
3. Klik op **Remote Device Manager** en dan op **+**.
4. Vul in:
   - **Name**: `Woonkamer-tv` (de naam die je wilt);
   - **IP**: het adres van de tv (stap 2.2);
   - **Port**: `26101`.
5. Klik op **Add**.
6. Zet in de lijst **Connection** op **On**. De tv verschijnt in het venster van de Device Manager.

Mislukt de verbinding? Controleer of het adres van de computer dat je op de tv hebt ingevuld (stap 2.3) klopt en of de tv echt opnieuw is opgestart.

---

## Deel 3 — Je certificaten maken met de sleutel van de tv

Laat de tv verbonden (deel 2.4): Tizen Studio leest zijn DUID vanzelf uit.

1. Ga in Tizen Studio naar menu **Tools → Certificate Manager**.
2. Verschijnt het venster **Migration for Certificate Profile**, klik dan op **Cancel**.
3. Klik op **+** om een profiel te maken.
4. Kies **Samsung**, dan **TV**, en dan **Next**.
5. **Profielnaam**: typ `movviz` en klik op **Next**.

**Auteurscertificaat:**

6. Kies **Create a new author certificate** en klik op **Next**.
7. Vul **Author name** (je naam) en een **Password** (wachtwoord) in. **Noteer dit wachtwoord.**
8. Klik op **Next**. Er opent een Samsung-inlogvenster: log in met je **Samsung-account**.
9. Tizen Studio stelt een map voor de back-up voor: behoud die en noteer hem. **Bewaar deze back-up**: elke update moet met hetzelfde auteurscertificaat worden ondertekend.

**Distributeurscertificaat:**

10. Kies **Create a new distributor certificate** en klik op **Next**.
11. **Privilege**: kies **Partner** als die wordt aangeboden, anders **Public**.
12. **DUID**: klik op **+** naast de verbonden tv, of controleer of zijn DUID al in de lijst staat. Deze stap koppelt de ondertekening aan **jouw** tv.
13. Klik op **Next** en dan op **Finish**.

Het profiel **movviz** verschijnt in de Certificate Manager, gemarkeerd als actief profiel.

> De DUID vinden zonder Tizen Studio: op de tv, **Instellingen → Ondersteuning → Over deze tv** (of **Contact opnemen met Samsung**) → **Uniek apparaat-ID**.

### Installatie op de tv toestaan

1. Ga terug naar **Tools → Device Manager**.
2. Klik met de **rechtermuisknop** op je tv en kies **Permit to install applications**.

Deze stap kopieert je profiel naar de tv. Doe dit opnieuw als je ooit je certificaten opnieuw aanmaakt.

---

## Deel 4 — Movviz ondertekenen en installeren

### 4.1 De app downloaden

1. Open de [laatste versie van Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Download in **Assets** het bestand **`Movviz-Samsung-Tizen-client-unsigned.wgt`**.
3. Maak een eenvoudige map en zet het bestand daarin:
   - Windows: `C:\movviz-tv`
   - Mac en Linux: `movviz-tv` in je persoonlijke map

### 4.2 Een terminal openen in de Tizen-tools

**Windows:** **Start**, typ `cmd`, **Enter**, en dan:

```bat
cd C:\tizen-studio\tools\ide\bin
```

**Mac en Linux:** open Terminal en typ dan:

```bash
cd ~/tizen-studio/tools/ide/bin
```

### 4.3 De app ondertekenen voor je tv

**Windows:**

```bat
tizen package -t wgt -s movviz -- C:\movviz-tv\Movviz-Samsung-Tizen-client-unsigned.wgt
```

**Mac en Linux:**

```bash
./tizen package -t wgt -s movviz -- ~/movviz-tv/Movviz-Samsung-Tizen-client-unsigned.wgt
```

`movviz` is de naam van het profiel dat je in deel 3 hebt gemaakt. Het wachtwoord van het certificaat kan worden gevraagd. Open daarna de map `movviz-tv`: het **nieuwste `.wgt`-bestand** is de ondertekende app. Noteer de exacte naam.

### 4.4 De naam van de tv voor de installatie vinden

**Windows:**

```bat
..\..\sdb devices
```

**Mac en Linux:**

```bash
../../sdb devices
```

Het resultaat lijkt op:

```
192.168.1.50:26101    device    QE55Q80CAT
```

Het laatste woord (hier `QE55Q80CAT`) is de **naam van de tv**.

### 4.5 Op de tv installeren

Vervang `NOM_DE_LA_TV` door de naam uit stap 4.4, en de bestandsnaam door die uit stap 4.3.

**Windows:**

```bat
tizen install -t NOM_DE_LA_TV -n Movviz-Samsung-Tizen-client-unsigned.wgt -- C:\movviz-tv
```

**Mac en Linux:**

```bash
./tizen install -t NOM_DE_LA_TV -n Movviz-Samsung-Tizen-client-unsigned.wgt -- ~/movviz-tv
```

Het bericht **"Installed the package"** bevestigt de installatie. **Movviz** verschijnt op het scherm Apps van de tv.

---

## Deel 5 — Inloggen

1. Open **Movviz** op de tv.
2. Voer het adres van je server in, bijvoorbeeld `http://192.168.1.42:9810`.
3. Log in met je **Movviz-account**, of met **Plex**: de tv toont een code en een QR-code. Open op je telefoon **plex.tv/link**, typ de code, en de tv verbindt zichzelf.

---

## Bijwerken

Bij elke nieuwe versie van Movviz:

1. Download het nieuwe `.wgt` (deel 4.1).
2. Verbind de tv in de Device Manager (deel 2.4, **Connection** op **On**).
3. Doe de delen **4.3** tot **4.5** opnieuw, met **hetzelfde profiel `movviz`**.

Je instellingen in de app blijven behouden.

## Als er iets misgaat

| Probleem | Oplossing |
| --- | --- |
| Het venster **Developer mode** verschijnt niet | Typ 12345 vanaf het scherm **Apps**, niet vanaf het startscherm. |
| De tv maakt geen verbinding in de Device Manager | Het computeradres dat je op de tv hebt ingevuld klopt niet, of de tv is niet opnieuw opgestart: doe deel 2.3 opnieuw. Controleer of computer en tv op hetzelfde netwerk zitten. |
| Fout **1010** of "install fail" | Het certificaat past niet bij deze tv: controleer of zijn DUID in het distributeurscertificaat staat (deel 3, stap 12) en doe **Permit to install applications** opnieuw. |
| Fout waarin een **privilege** wordt genoemd | Het niveau van het distributeurscertificaat is onvoldoende: maak een nieuw profiel en kies **Partner** bij stap 11. |
| `tizen` wordt niet herkend | Je zit niet in de juiste map: doe deel 4.2 opnieuw. |
| De app weigert verbinding met de server | Controleer het adres (met `http://` en `:9810`) en of de server aanstaat. |

Verwijzingen van Samsung: [een tv verbinden](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html) · [certificaten maken](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html) · [opdrachtregel](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/command-line-interface.html).
