# Movviz installeren op een Synology NAS

Met deze gids installeer je Movviz als native Synology-pakket, zonder Docker. Reken op 10 minuten; alles gebeurt in de DSM-interface.

> Het Synology-pakket is nog **experimenteel**. Loop je tegen een probleem aan, dan werkt de [Docker-gids](docker.md) ook op Synology (met Container Manager).

## Wat je nodig hebt

- Een Synology NAS met **DSM 7.2 of nieuwer**.
- Een DSM-account met **beheerdersrechten**.
- De **processor** van je NAS kennen:
  1. Open in DSM **Configuratiescherm → Info Center**.
  2. Kijk naar de regel **Processor**: een Intel-, AMD- of Celeron-model hoort bij **`x86_64`**; een Realtek- of ARM-model hoort bij **`armv8`**.
  3. Twijfel je? Zoek op de site van Synology naar "*naam van je model* + CPU".

## Stap 1 — Node.js installeren

Movviz heeft het officiële **Node.js v22**-pakket van Synology nodig.

1. Open het **Package Center**.
2. Zoek **Node.js v22**.
3. Klik op **Installeren**.

## Stap 2 — Movviz downloaden

1. Open op je computer de [laatste versie van Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Download in **Assets** het bestand dat bij je processor past:
   - `movviz-x.y.z-synology-x86_64.spk` voor Intel / AMD;
   - `movviz-x.y.z-synology-armv8.spk` voor ARM / Realtek.

## Stap 3 — Het pakket installeren

1. Open in DSM het **Package Center**.
2. Klik op **Handmatige installatie** (rechtsboven).
3. Klik op **Bladeren**, kies het gedownloade `.spk`-bestand en klik op **Volgende**.
4. DSM waarschuwt dat het pakket niet van Synology komt: bevestig met **Ja**.
5. Volg de wizard tot **Gereed**.

## Stap 4 — Movviz toegang geven tot je mappen

Movviz draait onder een systeemaccount met de naam **movviz**. Je moet hem toegang geven tot de gedeelde map waarin je je films en series bewaart (bijvoorbeeld `video` of `data`).

1. Open **Configuratiescherm → Gedeelde map**.
2. Selecteer je map en klik op **Bewerken**.
3. Open het tabblad **Machtigingen**.
4. Kies bovenaan in de keuzelijst **Interne systeemgebruiker**.
5. Zoek **movviz**, vink **Lezen/schrijven** aan en klik op **Opslaan**.

## Stap 5 — Eerste start

1. Open **`http://ADRES-VAN-DE-NAS:9810`**, bijvoorbeeld `http://192.168.1.20:9810`. Het adres van de NAS is dat waarmee je DSM opent, zonder de `:5000`.
2. De installatiewizard start. Maak je **beheerdersaccount** aan.
3. Kies bij de stap **Downloads** een map van de gedeelde map die je in stap 4 hebt toegestaan, bijvoorbeeld `/volume1/data`.

## Bijwerken

Download het nieuwe `.spk` en doe **stap 3** opnieuw: DSM biedt de update aan. Je instellingen en films blijven behouden.

## Als er iets misgaat

| Probleem | Oplossing |
| --- | --- |
| "Dit pakket vereist Node.js_v22" | Doe stap 1 en daarna stap 3 opnieuw. |
| Movviz kan niet naar je map schrijven | Doe stap 4 opnieuw voor de juiste gedeelde map. |
| De pagina gaat niet open | Controleer in het Package Center of Movviz **Wordt uitgevoerd**. Staat de DSM-firewall aan, sta dan poort **9810** toe (**Configuratiescherm → Beveiliging → Firewall**). |
| Downloads blijven hangen | Je router moet de poorten **55000** en **55001** (TCP en UDP) doorlaten naar de NAS. |
