# De Movviz-app installeren op Android TV, Google TV en Fire TV

Met deze gids installeer je de Movviz-app op je televisie of tv-box. Je vindt de app niet in de Play Store: je installeert hem met de gratis app **Downloader**. Reken op 10 minuten.

## Wat je nodig hebt

- Een **Android TV**-, **Google TV**- (Chromecast met Google TV, tv's van Sony, TCL, Philips…) of **Fire TV**-televisie of -box met Android 7 of nieuwer.
- Een **Movviz-server** die al is geïnstalleerd op een pc, een Mac of een NAS, en het adres ervan, bijvoorbeeld `http://192.168.1.42:9810`.
- De tv en de server op **hetzelfde netwerk** (dezelfde router).

## Stap 1 — Downloader installeren

- **Android TV / Google TV:** open de **Play Store**, zoek **Downloader** (oranje pictogram, uitgever *AFTVnews*) en installeer de app.
- **Fire TV:** zoek **Downloader** vanaf het startscherm (vergrootglas) en installeer de app.

## Stap 2 — Downloader toestemming geven om apps te installeren

**Google TV en recente Android TV:**

1. Open **Instellingen → Systeem → Info**.
2. Ga naar **Build van het Android TV-besturingssysteem** en druk er **7 keer** op met de middelste knop van de afstandsbediening. Het bericht **"Je bent nu ontwikkelaar"** verschijnt.
3. Ga terug en open **Instellingen → Apps → Beveiliging en beperkingen → Onbekende bronnen**.
4. Zet **Downloader** aan.

**Oudere Android TV:** **Instellingen → Beveiliging en beperkingen → Onbekende bronnen**, en zet dan **Downloader** aan.

**Fire TV:**

1. **Instellingen → Mijn Fire TV → Info**: druk **7 keer** op de naam van het apparaat om de **Ontwikkelaarsopties** te tonen.
2. **Instellingen → Mijn Fire TV → Ontwikkelaarsopties → Apps van onbekende bronnen installeren**: zet **Downloader** aan.

De exacte namen kunnen per tv-merk een beetje verschillen.

## Stap 3 — Movviz downloaden en installeren

1. Open **Downloader**. Sta toegang tot bestanden toe als erom wordt gevraagd.
2. Typ in het adresveld precies:

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Android-TV-client.apk
```

3. Kies **Go**. De download start.
4. Kies aan het eind **Installeren** en daarna **Openen**.
5. Downloader stelt voor het gedownloade bestand te verwijderen: kies **Verwijderen**, je hebt het niet meer nodig.

Toont Google Play Protect een waarschuwing, kies dan **Meer details → Toch installeren**. De app staat niet in de Play Store, vandaar deze melding.

## Stap 4 — Inloggen

1. Open **Movviz**. De app vraagt je om het adres van je server (de vraag staat in het Frans in de app).
2. Typ het adres van je server, bijvoorbeeld `http://192.168.1.42:9810`. De installatiegids van de server legt uit hoe je het vindt.
3. Log in:
   - met je **Movviz-gebruikersnaam en -wachtwoord**;
   - of met **Plex-verbinding**: de tv toont een **tv-code**. Open op je telefoon **plex.tv/link** (of scan de QR-code), typ de code, en de tv verbindt zichzelf.

## Bijwerken

De app controleert zelf op nieuwe versies en biedt aan ze te installeren. Je hoeft niets opnieuw te doen.

## Als er iets misgaat

| Probleem | Oplossing |
| --- | --- |
| "Installatie geblokkeerd" of er gebeurt niets | De toestemming uit stap 2 ontbreekt voor Downloader. |
| "App niet geïnstalleerd" | Er staat een oude, niet-compatibele versie op de tv: verwijder die (**Instellingen → Apps → Movviz → Verwijderen**) en begin opnieuw bij stap 3. |
| "Verbinding niet mogelijk" met de server | Controleer het adres (met `http://` en `:9810`), of de server aanstaat en of de tv op hetzelfde netwerk zit. Sta op een Windows-pc Movviz toe in de firewall (zie de [Windows-gids](windows.md)). |
