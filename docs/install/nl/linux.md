# Movviz installeren op Linux

Met deze gids installeer je de Movviz-server op een Linux-pc of -server. Reken op 10 minuten. Alle opdrachten staan erin: je hoeft ze alleen in een terminal te kopiëren.

## Wat je nodig hebt

- Een **64-bits (x64)** Linux met `systemd`: Ubuntu, Debian, Fedora, Linux Mint…
- Een account dat **`sudo`** (beheerder) mag gebruiken.
- **Node.js 22 of nieuwer**.
- Gebruik voor een Raspberry Pi of ander ARM-apparaat liever de [Docker-gids](docker.md).

## Stap 1 — Node.js 22 installeren

Controleer eerst je versie, in een terminal:

```bash
node --version
```

Toont de opdracht `v22` of hoger, ga dan naar stap 2. Zo niet, installeer dan Node.js 22.

**Ubuntu, Debian, Linux Mint:**

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Fedora:**

```bash
curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
sudo dnf install -y nodejs
```

Voer `node --version` opnieuw uit om te controleren.

## Stap 2 — Movviz downloaden en installeren

Kopieer deze regels één voor één:

```bash
cd ~
curl -LO https://github.com/dj41ph4/movviz/releases/latest/download/movviz-linux-x64.tar.gz
tar -xzf movviz-linux-x64.tar.gz
cd movviz
sudo ./packaging/linux/install.sh
```

Het installatieprogramma legt uit wat het gaat doen en vraagt om bevestiging. Het installeert ook **FFmpeg**, het programma dat video's aanpast aan elk scherm.

Movviz wordt geïnstalleerd als **service**: hij start vanzelf bij elke start van de machine.

## Stap 3 — Eerste start

1. Zoek het adres van de machine:

```bash
hostname -I
```

Het eerste getal dat verschijnt, is het adres, bijvoorbeeld `192.168.1.42`.

2. Open vanuit een willekeurige browser op het netwerk **`http://192.168.1.42:9810`** (met je eigen cijfers). Op de machine zelf: `http://localhost:9810`.
3. De installatiewizard start. Maak je **beheerdersaccount** aan en kies waar je films en series komen te staan.

## Stap 4 — De firewall openen (als de pagina niet opent vanaf een ander apparaat)

**Ubuntu, Debian, Linux Mint:**

```bash
sudo ufw allow 9810/tcp
```

**Fedora:**

```bash
sudo firewall-cmd --permanent --add-port=9810/tcp
sudo firewall-cmd --reload
```

## Bijwerken

In Movviz: **Instellingen → Versie en gegevens → Versie en back-up → Controleren op updates**. Je kunt ook het nieuwe archief downloaden en stap 2 opnieuw uitvoeren, en dan **Bijwerken** kiezen. Je accounts, instellingen en films blijven behouden.

## Verwijderen

```bash
cd ~/movviz
sudo ./packaging/linux/uninstall.sh
```

Voeg `--purge` toe aan het eind om ook de gegevens (`/var/lib/movviz`) te wissen.

## Als er iets misgaat

| Probleem | Oplossing |
| --- | --- |
| De pagina gaat niet open | Controleer of de service draait: `systemctl status movviz`. Open de firewall (stap 4). |
| Zien wat er gebeurt | `journalctl -u movviz -f` (Ctrl + C om te stoppen) |
| Movviz kan niet naar je schijf schrijven | De service draait onder de gebruiker `movviz`: die moet in de gekozen map mogen schrijven. Zie de [technische gids voor Linux](../../../packaging/linux/README-LINUX.md). |
| Downloads blijven hangen | Je router moet de poorten **55000** en **55001** (TCP en UDP) doorlaten naar de machine. |

Wil je meer weten (poorten, netwerkschijf, uitgebreide probleemoplossing)? Zie de [technische gids voor Linux](../../../packaging/linux/README-LINUX.md).
