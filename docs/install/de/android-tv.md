# Die Movviz-App auf Android TV, Google TV und Fire TV installieren

Diese Anleitung installiert die Movviz-App auf Ihrem Fernseher oder Ihrer TV-Box. Sie ist nicht im Play Store zu finden: Man installiert sie mit der kostenlosen App **Downloader**. Rechnen Sie mit 10 Minuten.

## Was Sie brauchen

- Einen **Android-TV**-, **Google-TV**-Fernseher oder -Box (Chromecast mit Google TV, Fernseher von Sony, TCL, Philips …) oder **Fire TV** mit Android 7 oder neuer.
- Einen bereits auf einem PC, Mac oder NAS installierten **Movviz-Server** und seine Adresse, zum Beispiel `http://192.168.1.42:9810`.
- Fernseher und Server im **selben Netzwerk** (derselbe Router).

## Schritt 1 — Downloader installieren

- **Android TV / Google TV:** Öffnen Sie den **Play Store**, suchen Sie **Downloader** (orangefarbenes Symbol, Herausgeber *AFTVnews*) und installieren Sie ihn.
- **Fire TV:** Suchen Sie **Downloader** auf dem Startbildschirm (Lupe) und installieren Sie ihn.

## Schritt 2 — Downloader erlauben, Apps zu installieren

**Google TV und neuere Android-TV-Geräte:**

1. Öffnen Sie **Einstellungen → System → Info**.
2. Scrollen Sie zu **Build des Android-TV-Betriebssystems** und drücken Sie mit der mittleren Taste der Fernbedienung **7-mal** darauf. Die Meldung **„Sie sind jetzt Entwickler“** erscheint.
3. Gehen Sie zurück und öffnen Sie **Einstellungen → Apps → Sicherheit und Einschränkungen → Unbekannte Quellen**.
4. Aktivieren Sie **Downloader**.

**Ältere Android-TV-Geräte:** **Einstellungen → Sicherheit und Einschränkungen → Unbekannte Quellen**, und aktivieren Sie dann **Downloader**.

**Fire TV:**

1. **Einstellungen → Mein Fire TV → Info**: Drücken Sie **7-mal** auf den Gerätenamen, um die **Entwickleroptionen** anzuzeigen.
2. **Einstellungen → Mein Fire TV → Entwickleroptionen → Apps unbekannter Herkunft installieren**: Aktivieren Sie **Downloader**.

Die genauen Bezeichnungen können je nach Marke des Fernsehers leicht abweichen.

## Schritt 3 — Movviz herunterladen und installieren

1. Öffnen Sie **Downloader**. Erlauben Sie den Zugriff auf Dateien, falls danach gefragt wird.
2. Geben Sie im Adressfeld genau Folgendes ein:

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Android-TV-client.apk
```

3. Wählen Sie **Go**. Der Download startet.
4. Wählen Sie am Ende **Installieren** und dann **Öffnen**.
5. Downloader bietet an, die heruntergeladene Datei zu löschen: Wählen Sie **Löschen**, sie wird nicht mehr gebraucht.

Wenn Google Play Protect eine Warnung anzeigt, wählen Sie **Weitere Details → Trotzdem installieren**. Die App ist nicht im Play Store, daher diese Meldung.

## Schritt 4 — Anmelden

1. Öffnen Sie **Movviz**. Die App fragt (auf Französisch) nach der Adresse Ihres Servers.
2. Geben Sie die Adresse Ihres Servers ein, zum Beispiel `http://192.168.1.42:9810`. Die Installationsanleitung des Servers erklärt, wie Sie sie finden.
3. Melden Sie sich an:
   - mit Ihrem **Movviz-Benutzernamen und -Passwort**;
   - oder mit **Plex-Anmeldung**: Der Fernseher zeigt einen **TV-Code** an. Öffnen Sie auf Ihrem Smartphone **plex.tv/link** (oder scannen Sie den QR-Code), geben Sie den Code ein, und der Fernseher meldet sich von selbst an.

## Aktualisieren

Die App prüft selbst auf neue Versionen und bietet an, sie zu installieren. Sie müssen nichts erneut tun.

## Bei Problemen

| Problem | Lösung |
| --- | --- |
| „Installation blockiert“ oder nichts passiert | Die Erlaubnis aus Schritt 2 fehlt für Downloader. |
| „App nicht installiert“ | Eine alte, inkompatible Version ist vorhanden: Deinstallieren Sie sie (**Einstellungen → Apps → Movviz → Deinstallieren**) und wiederholen Sie dann Schritt 3. |
| „Verbindung nicht möglich“ zum Server | Prüfen Sie die Adresse (mit `http://` und `:9810`), ob der Server eingeschaltet ist und ob der Fernseher im selben Netzwerk ist. Erlauben Sie auf einem Windows-PC Movviz in der Firewall (siehe [Windows-Anleitung](windows.md)). |
