# Movviz installeren op Mac

Met deze gids installeer je de Movviz-server op een Mac. Reken op 15 minuten. Je typt drie opdrachten in Terminal: ze staan hieronder, je hoeft ze alleen te kopiëren.

## Wat je nodig hebt

- Een Mac met **macOS 13 Ventura of nieuwer**, Apple Silicon (M1, M2…) of Intel.
- Een **beheerdersaccount** op deze Mac, met het bijbehorende wachtwoord.
- Je moet **voor het scherm van de Mac zitten**: het installatieprogramma opent vensters van Systeeminstellingen.
- De Mac moet aan blijven staan zodat Movviz werkt. Een Mac mini is een heel goede server.

## Stap 1 — Homebrew installeren (aanbevolen)

Homebrew levert FFmpeg, het programma dat video's aanpast aan elk scherm. Zonder FFmpeg kunnen sommige video's niet worden afgespeeld.

1. Open [brew.sh](https://brew.sh).
2. Kopieer de opdracht die onder **Install Homebrew** staat.
3. Open **Terminal** (Launchpad → Overig → Terminal, of **Cmd + spatiebalk** en typ `Terminal`).
4. Plak de opdracht, druk op **Enter** en volg de instructies. Je wordt om je wachtwoord gevraagd: tijdens het typen verschijnt er niets op het scherm, dat is normaal.

Is Homebrew al geïnstalleerd, ga dan naar stap 2.

## Stap 2 — Movviz downloaden

1. Open de pagina met de [laatste versie van Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Klik in het onderdeel **Assets** op **`movviz-macos.tar.gz`**.
3. Het bestand komt in je map **Downloads** terecht. Open het niet: de volgende stap doet dat.

## Stap 3 — Het installatieprogramma starten

Kopieer in Terminal deze regels één voor één en druk na elke regel op **Enter**:

```bash
cd ~/Downloads
tar -xzf movviz-macos.tar.gz
cd movviz
sudo ./packaging/macos/install.sh
```

Typ je wachtwoord als erom wordt gevraagd. Het installatieprogramma legt elke stap uit en vraagt om bevestiging.

## Stap 4 — De macOS-toestemmingen geven

Het installatieprogramma controleert elke toestemming en opent alleen de ontbrekende. Volg wat het toont:

| Wat macOS vraagt | Wat je doet |
| --- | --- |
| **Automatisch inloggen** | Kies in het venster van Systeeminstellingen dat opent (Gebruikers en groepen) je account. Movviz start met je sessie. |
| **Volledige schijftoegang** | De juiste pagina van Systeeminstellingen opent en de Finder toont een bestand `node`. Sleep `node` naar de lijst en zet het aan. Zonder dit blokkeert macOS externe schijven. |
| **Lokaal netwerk** (macOS 15 en nieuwer) | De eerste keer toont macOS een vraag: klik op **Sta toe**. |

Het installatieprogramma regelt zelf de slaapstand (de Mac gaat niet meer slapen, het scherm mag wel uitgaan) en de firewall.

> Als **FileVault** aanstaat, kan Automatisch inloggen niet. Log na elke herstart van de Mac één keer in, zodat Movviz start.

## Stap 5 — Eerste start

1. Open Safari of Chrome op **`http://localhost:9810`**.
2. De installatiewizard start. Maak je **beheerdersaccount** aan (schrijf de naam en het wachtwoord op).
3. Kies bij de stap **Downloads** waar je films en series komen te staan.

**Externe schijf:** een schijf die onder Windows is geformatteerd (NTFS) is op een Mac alleen-lezen. De wizard detecteert dat en stelt voor om **de schijf voor te bereiden**, waarbij **alle inhoud wordt gewist**. Kopieer je bestanden eerst ergens anders naartoe voordat je akkoord gaat.

## Stap 6 — Movviz openen vanaf de tv of je telefoon

1. Ga op de Mac naar **Systeeminstellingen → Netwerk**, klik op je verbinding (wifi of Ethernet) en dan op **Details**. Noteer het **IP-adres**, bijvoorbeeld `192.168.1.42`.
2. Op je andere apparaten is het adres van Movviz **`http://192.168.1.42:9810`** (met je eigen cijfers).

## Bijwerken

In Movviz: **Instellingen → Versie en gegevens → Versie en back-up → Controleren op updates**. Movviz werkt zichzelf bij en start vanzelf opnieuw op, met behoud van je instellingen en toestemmingen.

## Verwijderen

In Terminal:

```bash
cd ~/Downloads/movviz
sudo ./packaging/macos/uninstall.sh
```

Je instellingen en films blijven bewaard in `/Users/Shared/Movviz`.

## Als er iets misgaat

| Probleem | Oplossing |
| --- | --- |
| `http://localhost:9810` gaat niet open | Wacht een minuut, start het installatieprogramma opnieuw en kies **Vérifier les autorisations macOS** (de macOS-toestemmingen controleren). |
| De externe schijf verschijnt niet | De volledige schijftoegang ontbreekt: start het installatieprogramma opnieuw en kies **Vérifier les autorisations macOS** (de macOS-toestemmingen controleren). |
| Movviz start niet na een herstart | Log in op de Mac (verplicht als FileVault aanstaat). |
| Downloads blijven hangen | Je router moet de poorten **55000** en **55001** (TCP en UDP) doorlaten naar de Mac. |

Logbestand van Movviz: `~/Library/Logs/Movviz/movviz.log`. Wil je meer weten (poorten, service, controle van het archief)? Zie de [technische gids voor macOS](../../../packaging/macos/README-MACOS.md).
