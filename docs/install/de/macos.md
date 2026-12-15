# Movviz auf dem Mac installieren

Diese Anleitung installiert den Movviz-Server auf einem Mac. Rechnen Sie mit 15 Minuten. Sie geben drei Befehle im Terminal ein: Sie stehen unten und müssen nur kopiert werden.

## Was Sie brauchen

- Einen Mac mit **macOS 13 Ventura oder neuer**, Apple Silicon (M1, M2 …) oder Intel.
- Ein **Administratorkonto** auf diesem Mac mit seinem Passwort.
- Sie müssen **vor dem Bildschirm des Macs** sitzen: Das Installationsprogramm öffnet Fenster der Systemeinstellungen.
- Der Mac muss eingeschaltet bleiben, damit Movviz funktioniert. Ein Mac mini ist ein sehr guter Server.

## Schritt 1 — Homebrew installieren (empfohlen)

Homebrew liefert FFmpeg, das Werkzeug, das die Videos an jeden Bildschirm anpasst. Ohne FFmpeg lassen sich manche Videos nicht abspielen.

1. Öffnen Sie [brew.sh](https://brew.sh).
2. Kopieren Sie den Befehl, der unter **Install Homebrew** angezeigt wird.
3. Öffnen Sie das **Terminal** (Launchpad → Andere → Terminal, oder **Cmd + Leertaste** und dann `Terminal` eingeben).
4. Fügen Sie den Befehl ein, drücken Sie die **Eingabetaste** und folgen Sie den Anweisungen. Ihr Passwort wird abgefragt: Bei der Eingabe wird nichts angezeigt, das ist normal.

Wenn Homebrew schon installiert ist, gehen Sie weiter zu Schritt 2.

## Schritt 2 — Movviz herunterladen

1. Öffnen Sie die Seite der [neuesten Movviz-Version](https://github.com/dj41ph4/movviz/releases/latest).
2. Klicken Sie im Bereich **Assets** auf **`movviz-macos.tar.gz`**.
3. Die Datei landet in Ihrem Ordner **Downloads**. Öffnen Sie sie nicht: Das erledigt der nächste Schritt.

## Schritt 3 — Das Installationsprogramm starten

Kopieren Sie im Terminal diese Zeilen einzeln und drücken Sie nach jeder die **Eingabetaste**:

```bash
cd ~/Downloads
tar -xzf movviz-macos.tar.gz
cd movviz
sudo ./packaging/macos/install.sh
```

Geben Sie Ihr Passwort ein, wenn danach gefragt wird. Das Installationsprogramm erklärt jeden Schritt und bittet um Bestätigung.

## Schritt 4 — macOS-Berechtigungen erteilen

Das Installationsprogramm prüft jede Berechtigung und öffnet nur die fehlenden. Folgen Sie dem, was es anzeigt:

| Was macOS verlangt | Was Sie tun |
| --- | --- |
| **Automatische Anmeldung** | Wählen Sie im Fenster der Systemeinstellungen, das sich öffnet (Benutzer:innen & Gruppen), Ihr Konto aus. Movviz startet mit Ihrer Sitzung. |
| **Vollständiger Festplattenzugriff** | Die richtige Seite der Systemeinstellungen öffnet sich, und der Finder zeigt eine Datei `node`. Ziehen Sie `node` in die Liste und aktivieren Sie sie. Ohne das blockiert macOS externe Festplatten. |
| **Lokales Netzwerk** (macOS 15 und neuer) | Beim ersten Mal zeigt macOS eine Anfrage an: Klicken Sie auf **Erlauben**. |

Das Installationsprogramm stellt den Ruhezustand (der Mac schläft nicht mehr ein, der Bildschirm darf sich weiterhin ausschalten) und die Firewall selbst ein.

> Wenn **FileVault** aktiviert ist, ist die automatische Anmeldung nicht möglich. Melden Sie sich nach jedem Neustart des Macs einmal an, damit Movviz startet.

## Schritt 5 — Erster Start

1. Öffnen Sie Safari oder Chrome und rufen Sie **`http://localhost:9810`** auf.
2. Der Einrichtungsassistent startet. Erstellen Sie Ihr **Administratorkonto** (Name und Passwort notieren).
3. Wählen Sie im Schritt **Downloads**, wo Ihre Filme und Serien gespeichert werden.

**Externe Festplatte:** Eine unter Windows formatierte Festplatte (NTFS) ist auf dem Mac nur lesbar. Der Assistent erkennt das und bietet an, die **Festplatte vorzubereiten**. Dabei wird **ihr gesamter Inhalt gelöscht**. Kopieren Sie Ihre Dateien vorher an einen anderen Ort.

## Schritt 6 — Movviz vom Fernseher oder Smartphone öffnen

1. Auf dem Mac: **Systemeinstellungen → Netzwerk**, klicken Sie auf Ihre Verbindung (WLAN oder Ethernet) und dann auf **Details**. Notieren Sie die **IP-Adresse**, zum Beispiel `192.168.1.42`.
2. Auf den anderen Geräten lautet die Adresse von Movviz **`http://192.168.1.42:9810`** (mit Ihren eigenen Zahlen).

## Aktualisieren

In Movviz: **Einstellungen → Version und Daten → Version und Sicherung → Auf Updates prüfen**. Movviz aktualisiert sich und startet von selbst neu. Ihre Einstellungen und Berechtigungen bleiben erhalten.

## Deinstallieren

Im Terminal:

```bash
cd ~/Downloads/movviz
sudo ./packaging/macos/uninstall.sh
```

Ihre Einstellungen und Ihre Filme bleiben in `/Users/Shared/Movviz` erhalten.

## Bei Problemen

| Problem | Lösung |
| --- | --- |
| `http://localhost:9810` öffnet sich nicht | Warten Sie eine Minute, starten Sie dann das Installationsprogramm erneut und wählen Sie **macOS-Berechtigungen prüfen**. |
| Die externe Festplatte erscheint nicht | Der vollständige Festplattenzugriff fehlt: Starten Sie das Installationsprogramm erneut und wählen Sie **macOS-Berechtigungen prüfen**. |
| Movviz startet nach einem Neustart nicht | Melden Sie sich am Mac an (Pflicht, wenn FileVault aktiviert ist). |
| Die Downloads bleiben hängen | Ihr Router muss die Ports **55000** und **55001** (TCP und UDP) an den Mac weiterleiten. |

Movviz-Protokoll: `~/Library/Logs/Movviz/movviz.log`. Für Weiterführendes (Ports, Dienst, Prüfung des Archivs): [Technische macOS-Anleitung](../../../packaging/macos/README-MACOS.md).
