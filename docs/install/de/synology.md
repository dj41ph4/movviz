# Movviz auf einem Synology-NAS installieren

Diese Anleitung installiert Movviz als natives Synology-Paket, ohne Docker. Rechnen Sie mit 10 Minuten, alles geschieht in der DSM-Oberfläche.

> Das Synology-Paket ist noch **experimentell**. Wenn ein Problem auftritt, funktioniert die [Docker-Anleitung](docker.md) auch auf Synology (mit Container Manager).

## Was Sie brauchen

- Ein Synology-NAS mit **DSM 7.2 oder neuer**.
- Ein **Administratorkonto** für DSM.
- Den **Prozessor** Ihres NAS:
  1. Öffnen Sie in DSM **Systemsteuerung → Info-Center**.
  2. Sehen Sie in der Zeile **CPU** nach: Ein Intel-, AMD- oder Celeron-Modell entspricht **`x86_64`**; ein Realtek- oder ARM-Modell entspricht **`armv8`**.
  3. Im Zweifel suchen Sie auf der Synology-Website nach „*Name Ihres Modells* + CPU“.

## Schritt 1 — Node.js installieren

Movviz braucht das offizielle Synology-Paket **Node.js v22**.

1. Öffnen Sie das **Paket-Zentrum**.
2. Suchen Sie **Node.js v22**.
3. Klicken Sie auf **Installieren**.

## Schritt 2 — Movviz herunterladen

1. Öffnen Sie auf Ihrem Computer die [neueste Movviz-Version](https://github.com/dj41ph4/movviz/releases/latest).
2. Laden Sie unter **Assets** die Datei herunter, die zu Ihrem Prozessor passt:
   - `movviz-x.y.z-synology-x86_64.spk` für Intel / AMD;
   - `movviz-x.y.z-synology-armv8.spk` für ARM / Realtek.

## Schritt 3 — Das Paket installieren

1. Öffnen Sie in DSM das **Paket-Zentrum**.
2. Klicken Sie auf **Manuelle Installation** (oben rechts).
3. Klicken Sie auf **Durchsuchen**, wählen Sie die heruntergeladene `.spk`-Datei und dann **Weiter**.
4. DSM warnt, dass das Paket nicht von Synology stammt: Bestätigen Sie mit **Ja**.
5. Folgen Sie dem Assistenten bis **Fertig**.

## Schritt 4 — Movviz die Nutzung Ihrer Ordner erlauben

Movviz läuft unter einem Systemkonto namens **movviz**. Sie müssen ihm Zugriff auf den freigegebenen Ordner geben, in dem Sie Ihre Filme und Serien ablegen (zum Beispiel `video` oder `data`).

1. Öffnen Sie **Systemsteuerung → Freigegebener Ordner**.
2. Wählen Sie Ihren Ordner aus und klicken Sie dann auf **Bearbeiten**.
3. Öffnen Sie die Registerkarte **Berechtigungen**.
4. Wählen Sie oben in der Dropdown-Liste **Interner Systembenutzer**.
5. Suchen Sie **movviz**, setzen Sie das Häkchen bei **Lesen/Schreiben** und klicken Sie auf **Speichern**.

## Schritt 5 — Erster Start

1. Öffnen Sie **`http://ADRESSE-DES-NAS:9810`**, zum Beispiel `http://192.168.1.20:9810`. Die Adresse des NAS ist die, mit der Sie DSM öffnen, ohne das `:5000`.
2. Der Einrichtungsassistent startet. Erstellen Sie Ihr **Administratorkonto**.
3. Wählen Sie im Schritt **Downloads** einen Ordner der in Schritt 4 freigegebenen Freigabe, zum Beispiel `/volume1/data`.

## Aktualisieren

Laden Sie die neue `.spk` herunter und wiederholen Sie **Schritt 3**: DSM bietet das Update an. Ihre Einstellungen und Filme bleiben erhalten.

## Bei Problemen

| Problem | Lösung |
| --- | --- |
| „Dieses Paket benötigt Node.js_v22“ | Führen Sie Schritt 1 aus und wiederholen Sie dann Schritt 3. |
| Movviz kann nicht in Ihren Ordner schreiben | Wiederholen Sie Schritt 4 für den richtigen freigegebenen Ordner. |
| Die Seite öffnet sich nicht | Prüfen Sie im Paket-Zentrum, ob Movviz **Wird ausgeführt**. Wenn die DSM-Firewall aktiviert ist, erlauben Sie den Port **9810** (**Systemsteuerung → Sicherheit → Firewall**). |
| Die Downloads bleiben hängen | Ihr Router muss die Ports **55000** und **55001** (TCP und UDP) an das NAS weiterleiten. |
