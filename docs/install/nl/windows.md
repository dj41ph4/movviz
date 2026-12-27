# Movviz installeren op Windows

Met deze gids installeer je de Movviz-server op een Windows-pc. Reken op 10 minuten. Je hebt geen technische kennis nodig.

## Wat je nodig hebt

- Een pc met **Windows 10 of 11, 64-bits**.
- Een Windows-account met **beheerdersrechten** (het account dat je dagelijks gebruikt, is dat bijna altijd).
- Ruimte op een schijf voor je films en series.
- De pc moet aan blijven staan zodat Movviz werkt: hij levert de video's aan je schermen.

## Stap 1 — Het installatieprogramma downloaden

1. Open de pagina met de [laatste versie van Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Scrol naar het onderdeel **Assets**.
3. Klik op **`Movviz-Setup-x.y.z.exe`** (de cijfers veranderen bij elke versie).
4. Het bestand komt in je map **Downloads** terecht.

## Stap 2 — Het installatieprogramma starten

1. Dubbelklik op `Movviz-Setup-x.y.z.exe`.
2. Als Windows **"Uw pc is beveiligd door Windows"** toont: klik op **Meer informatie** en dan op **Toch uitvoeren**. Dit bericht verschijnt omdat het installatieprogramma niet is ondertekend door een commerciële uitgever. Het betekent niet dat het bestand gevaarlijk is.
3. Windows vraagt of je wilt toestaan dat deze app wijzigingen aanbrengt aan je apparaat: klik op **Ja**.
4. Kies de taal en klik bij elk scherm op **Volgende**. De voorgestelde instellingen zijn goed.
5. Vink **Een pictogram op het bureaublad maken** aan als je een snelkoppeling wilt.
6. Klik op **Installeren** en daarna op **Voltooien**.

Movviz wordt geïnstalleerd als **Windows-service**: hij start vanzelf bij elke start van de pc, ook zonder dat je inlogt.

## Stap 3 — Eerste start

1. Aan het einde van de installatie opent je browser op Movviz. Gebeurt dat niet, open dan **`http://localhost:9810`**.
2. De installatiewizard start. Maak je **beheerdersaccount** aan (naam en wachtwoord: schrijf ze op).
3. Volg de stappen van de wizard. Kies bij de stap **Downloads** de schijf en de map waar je films en series komen te staan.

Standaard slaat Movviz alles op in `C:\ProgramData\Movviz\data`. Heb je een tweede, grotere schijf, kies die dan bij deze stap.

## Stap 4 — Movviz openen vanaf de tv, je telefoon of een andere pc

Je andere apparaten moeten **het adres van de pc** op je netwerk kennen.

1. Druk op de pc op **Windows + R**, typ `cmd` en druk op **Enter**.
2. Typ `ipconfig` en druk op **Enter**.
3. Zoek de regel **IPv4-adres**, bijvoorbeeld `192.168.1.42`.
4. Op je andere apparaten is het adres van Movviz: **`http://192.168.1.42:9810`** (met je eigen cijfers).

Sinds versie 1.29.69 openen het installatieprogramma en elke update zelf de poorten van Movviz in de Windows-firewall (9810, 55000 en 55001).

**Kunnen je andere apparaten nog steeds geen verbinding maken?** Werk Movviz bij of sta het handmatig toe:

1. Klik op **Start** en typ `PowerShell`.
2. Klik met de rechtermuisknop op **Windows PowerShell** en kies **Als administrator uitvoeren**.
3. Kopieer deze regel, plak hem en druk op **Enter**:

```powershell
New-NetFirewallRule -DisplayName "Movviz" -Direction Inbound -Protocol TCP -LocalPort 9810 -Action Allow -Profile Private,Domain
```

Je netwerk moet als **privénetwerk** zijn ingesteld: **Instellingen → Netwerk en internet → Wi-Fi of Ethernet → Netwerkprofiel → Privé**.

> Tip: laat je router de pc altijd hetzelfde IP-adres geven, zodat het adres niet verandert (vaak "statische DHCP-lease" of "vast IP-adres" genoemd in de router).

## Bijwerken

In Movviz: **Instellingen → Versie en gegevens → Versie en back-up → Controleren op updates**. Movviz downloadt de nieuwe versie, installeert hem en start vanzelf opnieuw op. Op dezelfde plek kun je ook **automatisch bijwerken** aanzetten. Je films, instellingen en accounts blijven behouden.

## Verwijderen

**Windows Instellingen → Apps → Geïnstalleerde apps → Movviz → Verwijderen.**

Aan het eind vraagt Windows of **ook je gegevens moeten worden verwijderd** (bibliotheek, geschiedenis, instellingen). Het standaardantwoord is **Nee**: je gegevens blijven in `C:\ProgramData\Movviz` staan en een nieuwe installatie vindt ze terug.

## Als er iets misgaat

| Probleem | Oplossing |
| --- | --- |
| `http://localhost:9810` gaat niet open | Wacht een minuut na de installatie en probeer het opnieuw. Start zo nodig de pc opnieuw op. |
| De tv of telefoon vindt de server niet | Controleer of het apparaat op hetzelfde wifi of netwerk zit als de pc, en sta Movviz toe in de firewall (stap 4). |
| Downloads blijven hangen | Je router moet de poorten **55000** en **55001** (TCP en UDP) doorlaten naar de pc. Zoek naar "poortdoorsturing" (port forwarding) in de router. |
| De pc gaat slapen en Movviz reageert niet meer | **Instellingen → Systeem → Energie → Slaapstand: Nooit** (als de pc is aangesloten op het stopcontact). |

De logbestanden staan in `C:\ProgramData\Movviz\logs`.
