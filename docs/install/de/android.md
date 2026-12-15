# Die Movviz-App auf einem Android-Smartphone oder -Tablet installieren

Diese Anleitung installiert die Movviz-App auf einem Android-Smartphone, -Tablet oder faltbaren Gerät. Sie ist nicht im Play Store zu finden: Man lädt sie direkt herunter. Rechnen Sie mit 5 Minuten.

Auf einem **iPhone oder iPad** ist nichts zu installieren: Öffnen Sie einfach die Adresse Ihres Servers in Safari.

## Was Sie brauchen

- Ein Gerät mit **Android 7 oder neuer**.
- Einen bereits installierten **Movviz-Server** und seine Adresse, zum Beispiel `http://192.168.1.42:9810`.

## Schritt 1 — Die App herunterladen

1. Öffnen Sie auf dem Smartphone **Chrome** und rufen Sie auf:

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Mobile-client.apk
```

2. Chrome warnt, dass diese Art von Datei gefährlich sein kann: Wählen Sie **Trotzdem herunterladen**.

## Schritt 2 — Installieren

1. Tippen Sie nach dem Download auf **Öffnen** (oder öffnen Sie die Datei in der App **Dateien**, Ordner **Downloads**).
2. Android meldet, dass **Chrome keine unbekannten Apps installieren darf**: Tippen Sie auf **Einstellungen**, aktivieren Sie **Aus dieser Quelle zulassen** und gehen Sie dann zurück.
3. Tippen Sie auf **Installieren**.
4. Wenn **Google Play Protect** eine Warnung anzeigt, tippen Sie auf **Weitere Details → Trotzdem installieren**. Die App ist nicht im Play Store, daher diese Meldung.
5. Tippen Sie auf **Öffnen**.

## Schritt 3 — Anmelden

1. Geben Sie die Adresse Ihres Servers an, zum Beispiel `http://192.168.1.42:9810`. Die Installationsanleitung des Servers erklärt, wie Sie sie finden.
2. Melden Sie sich mit Ihrem **Movviz-Benutzernamen und -Passwort** oder mit **Plex** an.

Außerhalb Ihres Zuhauses funktioniert die lokale Adresse `192.168.…` nicht: Sie brauchen eine aus dem Internet erreichbare Adresse mit **HTTPS**, die der Administrator des Servers einrichtet.

## Aktualisieren

Die App prüft selbst auf neue Versionen und bietet an, sie zu installieren.

## Bei Problemen

| Problem | Lösung |
| --- | --- |
| Die Schaltfläche **Installieren** ist ausgegraut oder fehlt | Erlauben Sie die Installation aus Chrome (Schritt 2.2). |
| „App nicht installiert“ | Deinstallieren Sie die alte Movviz-Version und wiederholen Sie den Vorgang. |
| „Verbindung nicht möglich“ | Prüfen Sie die Adresse (mit `http://` und `:9810`) und ob das Smartphone im selben WLAN wie der Server ist. |
