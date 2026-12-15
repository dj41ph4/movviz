# De Movviz-app installeren op een Android-telefoon of -tablet

Met deze gids installeer je de Movviz-app op een Android-smartphone, -tablet of opvouwbaar toestel. Je vindt de app niet in de Play Store: je downloadt hem rechtstreeks. Reken op 5 minuten.

Op een **iPhone of iPad** hoef je niets te installeren: open gewoon het adres van je server in Safari.

## Wat je nodig hebt

- Een toestel met **Android 7 of nieuwer**.
- Een **Movviz-server** die al is geïnstalleerd, en het adres ervan, bijvoorbeeld `http://192.168.1.42:9810`.

## Stap 1 — De app downloaden

1. Open op je telefoon **Chrome** en ga naar:

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Mobile-client.apk
```

2. Chrome waarschuwt dat dit type bestand gevaarlijk kan zijn: kies **Toch downloaden**.

## Stap 2 — Installeren

1. Tik als de download klaar is op **Openen** (of open het bestand vanuit de app **Bestanden**, map **Downloads**).
2. Android meldt dat **Chrome geen onbekende apps mag installeren**: tik op **Instellingen**, zet **Toestaan vanuit deze bron** aan en ga terug.
3. Tik op **Installeren**.
4. Toont **Google Play Protect** een waarschuwing, tik dan op **Meer details → Toch installeren**. De app staat niet in de Play Store, vandaar deze melding.
5. Tik op **Openen**.

## Stap 3 — Inloggen

1. Vul het adres van je server in, bijvoorbeeld `http://192.168.1.42:9810`. De installatiegids van de server legt uit hoe je het vindt.
2. Log in met je **Movviz-gebruikersnaam en -wachtwoord**, of met **Plex**.

Buiten je huis werkt het lokale adres `192.168.…` niet: je hebt dan een adres nodig dat via internet bereikbaar is, met **HTTPS**, ingesteld door de beheerder van de server.

## Bijwerken

De app controleert zelf op nieuwe versies en biedt aan ze te installeren.

## Als er iets misgaat

| Probleem | Oplossing |
| --- | --- |
| De knop **Installeren** is grijs of ontbreekt | Sta installatie vanuit Chrome toe (stap 2.2). |
| "App niet geïnstalleerd" | Verwijder de oude versie van Movviz en begin opnieuw. |
| "Verbinding niet mogelijk" | Controleer het adres (met `http://` en `:9810`) en of de telefoon op hetzelfde wifi zit als de server. |
