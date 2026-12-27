# Movviz auf Windows installieren

Diese Anleitung installiert den Movviz-Server auf einem Windows-PC. Rechnen Sie mit 10 Minuten. Technische Kenntnisse sind nicht nötig.

## Was Sie brauchen

- Einen PC mit **Windows 10 oder 11, 64 Bit**.
- Ein Windows-Konto mit **Administratorrechten** (das Konto, das Sie normalerweise benutzen, hat sie fast immer).
- Platz auf einer Festplatte für Ihre Filme und Serien.
- Der PC muss eingeschaltet bleiben, damit Movviz funktioniert: Er liefert die Videos an Ihre Bildschirme.

## Schritt 1 — Das Installationsprogramm herunterladen

1. Öffnen Sie die Seite der [neuesten Movviz-Version](https://github.com/dj41ph4/movviz/releases/latest).
2. Scrollen Sie nach unten bis zum Bereich **Assets**.
3. Klicken Sie auf **`Movviz-Setup-x.y.z.exe`** (die Zahlen ändern sich mit jeder Version).
4. Die Datei landet in Ihrem Ordner **Downloads**.

## Schritt 2 — Das Installationsprogramm starten

1. Doppelklicken Sie auf `Movviz-Setup-x.y.z.exe`.
2. Wenn Windows **„Der Computer wurde durch Windows geschützt“** anzeigt: Klicken Sie auf **Weitere Informationen** und dann auf **Trotzdem ausführen**. Diese Meldung erscheint, weil das Installationsprogramm nicht von einem kommerziellen Herausgeber signiert ist. Sie bedeutet nicht, dass die Datei gefährlich ist.
3. Windows fragt **„Möchten Sie zulassen, dass durch diese App Änderungen an Ihrem Gerät vorgenommen werden?“**: Klicken Sie auf **Ja**.
4. Wählen Sie die Sprache und klicken Sie dann bei jedem Bildschirm auf **Weiter**. Die vorgeschlagenen Einstellungen passen.
5. Setzen Sie ein Häkchen bei **Desktopsymbol erstellen**, wenn Sie eine Verknüpfung möchten.
6. Klicken Sie auf **Installieren** und dann auf **Fertigstellen**.

Movviz wird als **Windows-Dienst** installiert: Es startet bei jedem Start des PCs von selbst, auch ohne dass sich jemand anmeldet.

## Schritt 3 — Erster Start

1. Am Ende der Installation öffnet sich Ihr Browser mit Movviz. Falls nicht, öffnen Sie **`http://localhost:9810`**.
2. Der Einrichtungsassistent startet. Erstellen Sie Ihr **Administratorkonto** (Name und Passwort: bitte notieren).
3. Folgen Sie den Schritten des Assistenten. Wählen Sie im Schritt **Downloads** das Laufwerk und den Ordner, in dem Ihre Filme und Serien gespeichert werden.

Standardmäßig legt Movviz alles in `C:\ProgramData\Movviz\data` ab. Wenn Sie eine zweite, größere Festplatte haben, wählen Sie sie in diesem Schritt aus.

## Schritt 4 — Movviz vom Fernseher, Smartphone oder einem anderen PC öffnen

Ihre anderen Geräte müssen **die Adresse des PCs** in Ihrem Netzwerk kennen.

1. Drücken Sie auf dem PC **Windows + R**, geben Sie `cmd` ein und drücken Sie die **Eingabetaste**.
2. Geben Sie `ipconfig` ein und drücken Sie die **Eingabetaste**.
3. Suchen Sie die Zeile **IPv4-Adresse**, zum Beispiel `192.168.1.42`.
4. Auf den anderen Geräten lautet die Adresse von Movviz: **`http://192.168.1.42:9810`** (mit Ihren eigenen Zahlen).

Seit Version 1.29.69 öffnen das Installationsprogramm und jedes Update die Ports von Movviz in der Windows-Firewall selbst (9810, 55000 und 55001).

**Wenn sich die anderen Geräte weiterhin nicht verbinden können**, aktualisieren Sie Movviz oder erlauben Sie es von Hand:

1. Klicken Sie auf **Start** und geben Sie `PowerShell` ein.
2. Klicken Sie mit der rechten Maustaste auf **Windows PowerShell** und wählen Sie **Als Administrator ausführen**.
3. Kopieren Sie diese Zeile, fügen Sie sie ein und drücken Sie die **Eingabetaste**:

```powershell
New-NetFirewallRule -DisplayName "Movviz" -Direction Inbound -Protocol TCP -LocalPort 9810 -Action Allow -Profile Private,Domain
```

Ihr Netzwerk muss als **privates Netzwerk** eingestellt sein: **Einstellungen → Netzwerk und Internet → WLAN oder Ethernet → Netzwerkprofiltyp → Privat**.

> Tipp: Damit sich die Adresse nicht ändert, stellen Sie Ihren Router so ein, dass er dem PC immer dieselbe IP-Adresse gibt (diese Option heißt in der Oberfläche des Routers oft „statische DHCP-Zuweisung“ oder „feste IP“).

## Aktualisieren

In Movviz: **Einstellungen → Version und Daten → Version und Sicherung → Auf Updates prüfen**. Movviz lädt die neue Version herunter, installiert sie und startet von selbst neu. Am selben Ort können Sie auch das **automatische Update** aktivieren. Ihre Filme, Einstellungen und Konten bleiben erhalten.

## Deinstallieren

**Windows-Einstellungen → Apps → Installierte Apps → Movviz → Deinstallieren.**

Am Ende fragt Windows, ob **auch Ihre Daten gelöscht** werden sollen (Bibliothek, Verlauf, Einstellungen). Die Standardantwort ist **Nein**: Ihre Daten bleiben in `C:\ProgramData\Movviz`, und eine Neuinstallation findet sie wieder.

## Bei Problemen

| Problem | Lösung |
| --- | --- |
| `http://localhost:9810` öffnet sich nicht | Warten Sie nach der Installation eine Minute und versuchen Sie es dann erneut. Starten Sie den PC bei Bedarf neu. |
| Der Fernseher oder das Smartphone findet den Server nicht | Prüfen Sie, ob das Gerät im selben WLAN oder Netzwerk wie der PC ist, und erlauben Sie Movviz in der Firewall (Schritt 4). |
| Die Downloads bleiben hängen | Ihr Router muss die Ports **55000** und **55001** (TCP und UDP) an den PC weiterleiten. Suchen Sie in der Oberfläche Ihres Routers nach „Portweiterleitung“. |
| Der PC geht in den Ruhezustand und Movviz antwortet nicht mehr | **Einstellungen → System → Netzbetrieb und Akku → Energiesparmodus: Nie** (wenn der PC am Strom hängt). |

Die Protokolle (Logs) finden Sie in `C:\ProgramData\Movviz\logs`.
