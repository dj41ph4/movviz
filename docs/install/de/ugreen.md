# Movviz auf einem UGREEN-NAS installieren

Diese Anleitung installiert Movviz über das App Center eines UGREEN-NAS. Rechnen Sie mit 10 Minuten.

> Das UGREEN-Paket ist noch **experimentell**: Es wurde noch nicht auf allen Modellen getestet. Wenn ein Problem auftritt, funktioniert die [Docker-Anleitung](docker.md) auch auf UGREEN.

## Was Sie brauchen

- Ein UGREEN-NAS mit **UGOS Pro**.
- Die **Docker**-App von UGREEN, Version 1.7 oder neuer, aus dem App Center installiert (Movviz baut darauf auf).
- Den **Prozessor** Ihres NAS: **`amd64`** für einen Intel-Prozessor (die meisten DXP-Modelle), **`arm64`** für einen ARM-Prozessor. Im Zweifel sehen Sie in UGOS unter **Einstellungen → System** (oder **Systeminformationen**) nach.

## Schritt 1 — Zwei Ordner vorbereiten

Erstellen Sie mit der UGOS-App **Dateien** zwei Ordner auf Ihrem Volume:

| Ordner | Inhalt | Beispiel |
| --- | --- | --- |
| **Konfiguration** | Einstellungen, Konten, Datenbank | `docker/movviz/config` |
| **Medien** | Downloads **und** Bibliothek | `data` |

> Behalten Sie Downloads und Bibliothek **im selben Medien-Ordner**. Movviz legt dort selbst `torrents/` und `media/` an: Ein fertiger Film wird dann sofort verschoben, statt kopiert zu werden.

## Schritt 2 — Ihre Benutzerkennung finden (PUID und PGID)

Movviz muss mit **Ihrem** Konto in Ihre Ordner schreiben.

1. Öffnen Sie in UGOS **Systemsteuerung → Terminal** und aktivieren Sie **SSH**.
2. Öffnen Sie auf Ihrem Computer ein Terminal (unter Windows: **Start**, `PowerShell` eingeben) und verbinden Sie sich:

```bash
ssh votre-nom@ADRESSE-DU-NAS
```

3. Geben Sie ein:

```bash
id
```

4. Das Ergebnis sieht so aus: `uid=1000(paul) gid=10(admin)`. Notieren Sie **PUID = 1000** und **PGID = 10** (Ihre eigenen Zahlen). Danach können Sie SSH wieder deaktivieren.

## Schritt 3 — Movviz herunterladen

1. Öffnen Sie die [neueste Movviz-Version](https://github.com/dj41ph4/movviz/releases/latest).
2. Laden Sie unter **Assets** die **`.upk`**-Datei herunter, die zu Ihrem Prozessor passt (`amd64` oder `arm64`).

## Schritt 4 — Installieren

1. Öffnen Sie das **App Center**.
2. Wählen Sie die manuelle Installation (Einstellungssymbol oder **Manuell installieren**) und wählen Sie dann die `.upk`-Datei aus.
3. Das Installationsprogramm fragt vier Einstellungen ab:

| Einstellung | Was Sie angeben |
| --- | --- |
| **Konfigurationsordner** | der Konfigurations-Ordner aus Schritt 1 |
| **Medienordner** | der Medien-Ordner aus Schritt 1 |
| **Benutzer-ID** | Ihre PUID (Schritt 2) |
| **Gruppen-ID** | Ihre PGID (Schritt 2) |

4. Klicken Sie auf **Aktivieren** und warten Sie, bis die Installation abgeschlossen ist.

## Schritt 5 — Erster Start

1. Öffnen Sie **`http://ADRESSE-DES-NAS:9810`**, zum Beispiel `http://192.168.1.20:9810`.
2. Der Einrichtungsassistent startet. Setzen Sie das Häkchen bei der Zustimmung zur Datenschutzerklärung und erstellen Sie dann Ihr **Administratorkonto**.

## Aktualisieren

Laden Sie die neue `.upk` herunter und wiederholen Sie **Schritt 4**. Die gewählten Ordner bleiben erhalten.

## Bei Problemen

Fehlermeldungen finden Sie unter **Docker → Container → movviz → Protokolle**.

| Meldung oder Problem | Lösung |
| --- | --- |
| „Operation Failed“ bei der Installation, mit `address already in use` in den Protokollen | Ein anderes Programm benutzt den Port 9810, 55000 oder 55001. Beenden Sie es und installieren Sie dann neu. |
| `/config n'est pas accessible en écriture` | PUID oder PGID ist falsch: Wiederholen Sie Schritt 2 und installieren Sie dann mit den richtigen Zahlen neu. |
| `/data n'est pas accessible en écriture` | Gleiche Lösung, für den Medien-Ordner. |
| Kein Protokoll, kein Container | Einer der beiden Ordner existiert nicht: Wiederholen Sie Schritt 1. |
| Die Downloads bleiben hängen | Ihr Router muss die Ports **55000** und **55001** (TCP und UDP) an das NAS weiterleiten. |
