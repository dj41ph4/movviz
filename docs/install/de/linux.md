# Movviz auf Linux installieren

Diese Anleitung installiert den Movviz-Server auf einem Linux-PC oder -Server. Rechnen Sie mit 10 Minuten. Alle Befehle stehen hier: Sie müssen sie nur in ein Terminal kopieren.

## Was Sie brauchen

- Ein **64-Bit-Linux (x64)** mit `systemd`: Ubuntu, Debian, Fedora, Linux Mint …
- Ein Konto, das **`sudo`** benutzen darf (Administrator).
- **Node.js 22 oder neuer**.
- Für einen Raspberry Pi oder ein anderes ARM-Gerät nehmen Sie stattdessen die [Docker-Anleitung](docker.md).

## Schritt 1 — Node.js 22 installieren

Prüfen Sie zuerst Ihre Version in einem Terminal:

```bash
node --version
```

Wenn der Befehl `v22` oder höher anzeigt, gehen Sie weiter zu Schritt 2. Andernfalls installieren Sie Node.js 22.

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

Führen Sie `node --version` zur Kontrolle erneut aus.

## Schritt 2 — Movviz herunterladen und installieren

Kopieren Sie diese Zeilen einzeln:

```bash
cd ~
curl -LO https://github.com/dj41ph4/movviz/releases/latest/download/movviz-linux-x64.tar.gz
tar -xzf movviz-linux-x64.tar.gz
cd movviz
sudo ./packaging/linux/install.sh
```

Das Installationsprogramm erklärt, was es tun wird, und bittet um Bestätigung. Es installiert auch **FFmpeg**, das Werkzeug, das die Videos an jeden Bildschirm anpasst.

Movviz wird als **Dienst** installiert: Es startet bei jedem Start des Rechners von selbst.

## Schritt 3 — Erster Start

1. Finden Sie die Adresse des Rechners heraus:

```bash
hostname -I
```

Die erste angezeigte Zahl ist seine Adresse, zum Beispiel `192.168.1.42`.

2. Öffnen Sie von einem beliebigen Browser im Netzwerk aus **`http://192.168.1.42:9810`** (mit Ihren Zahlen). Auf dem Rechner selbst: `http://localhost:9810`.
3. Der Einrichtungsassistent startet. Erstellen Sie Ihr **Administratorkonto** und wählen Sie, wo Ihre Filme und Serien gespeichert werden.

## Schritt 4 — Die Firewall öffnen (wenn sich die Seite von einem anderen Gerät nicht öffnet)

**Ubuntu, Debian, Linux Mint:**

```bash
sudo ufw allow 9810/tcp
```

**Fedora:**

```bash
sudo firewall-cmd --permanent --add-port=9810/tcp
sudo firewall-cmd --reload
```

## Aktualisieren

In Movviz: **Einstellungen → Version und Daten → Version und Sicherung → Auf Updates prüfen**. Sie können auch das neue Archiv herunterladen und Schritt 2 erneut ausführen und dann **Aktualisieren** wählen. Ihre Konten, Einstellungen und Filme bleiben erhalten.

## Deinstallieren

```bash
cd ~/movviz
sudo ./packaging/linux/uninstall.sh
```

Hängen Sie am Ende `--purge` an, um auch die Daten zu löschen (`/var/lib/movviz`).

## Bei Problemen

| Problem | Lösung |
| --- | --- |
| Die Seite öffnet sich nicht | Prüfen Sie, ob der Dienst läuft: `systemctl status movviz`. Öffnen Sie die Firewall (Schritt 4). |
| Sehen, was passiert | `journalctl -u movviz -f` (Strg + C zum Beenden) |
| Movviz kann nicht auf Ihre Festplatte schreiben | Der Dienst läuft unter dem Benutzer `movviz`: Er muss in den gewählten Ordner schreiben dürfen. Siehe die [technische Linux-Anleitung](../../../packaging/linux/README-LINUX.md). |
| Die Downloads bleiben hängen | Ihr Router muss die Ports **55000** und **55001** (TCP und UDP) an den Rechner weiterleiten. |

Für Weiterführendes (Ports, Netzlaufwerk, vollständige Fehlerbehebung): [technische Linux-Anleitung](../../../packaging/linux/README-LINUX.md).
