# Die Movviz-App auf einem Samsung-Fernseher installieren

Samsung erlaubt die Installation einer App außerhalb seines Stores nur über seine Entwicklerwerkzeuge. Diese Anleitung führt Sie Schritt für Schritt von der Installation der Werkzeuge bis zur **Signierung der App mit dem Schlüssel Ihres Fernsehers**. Das ist kostenlos, dauert aber länger als bei den anderen Geräten: Rechnen Sie beim ersten Mal mit **45 Minuten**, danach mit 5 Minuten für jedes Update.

> Die Samsung-App ist in der **Beta**. Sie spielt Videos in 1080p ab; 4K und HDR werden auf Samsung noch nicht unterstützt.

## So funktioniert es

Ein Samsung-Fernseher installiert eine App nur, wenn sie mit zwei Zertifikaten **signiert** ist:

- einem **Autorenzertifikat**: Es beweist, dass Sie die App signiert haben;
- einem **Distributorzertifikat**: Es enthält die **DUID** Ihres Fernsehers, seine eindeutige Kennnummer. Der Fernseher prüft diese Nummer und lehnt jedes Paket ab, das für einen anderen Fernseher signiert wurde.

Movviz veröffentlicht die App deshalb **unsigniert**, und Sie signieren sie selbst für Ihren Fernseher. Die Zertifikate erstellen Sie kostenlos mit einem Samsung-Konto.

## Was Sie brauchen

- Einen **Samsung-Fernseher von 2021 oder neuer** (Tizen 6 oder höher).
- Einen **Computer** mit Windows, Mac oder Linux, im **selben Netzwerk** wie der Fernseher.
- Ein kostenloses **Samsung-Konto**. Erstellen Sie es bei Bedarf auf [account.samsung.com](https://account.samsung.com).
- Einen bereits installierten **Movviz-Server** und seine Adresse, zum Beispiel `http://192.168.1.42:9810`.

---

## Teil 1 — Die Samsung-Werkzeuge auf dem Computer installieren

### 1.1 Tizen Studio installieren

1. Öffnen Sie die Download-Seite von [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html).
2. Laden Sie das Installationsprogramm **Tizen Studio with IDE** für Ihr System herunter.
3. Starten Sie es, akzeptieren Sie die Lizenz und behalten Sie den vorgeschlagenen Ordner:
   - Windows: `C:\tizen-studio`
   - Mac und Linux: `tizen-studio` in Ihrem Benutzerordner
4. Lassen Sie am Ende das Kästchen **Launch the Package Manager** angekreuzt und klicken Sie auf **Finish**.

### 1.2 Die TV-Erweiterungen hinzufügen

Der **Package Manager** öffnet sich.

1. Klicken Sie auf die Registerkarte **Extension SDK**.
2. Klicken Sie neben **TV Extensions** auf **install** (die neueste Version).
3. Klicken Sie neben **Samsung Certificate Extension** auf **install**.
4. Akzeptieren Sie die Lizenzen mit **Accept All** und warten Sie bis zum Ende.
5. Klicken Sie auf die Registerkarte **Main SDK** und prüfen Sie, ob **Tizen SDK tools** installiert ist (andernfalls klicken Sie auf **install**).

Schließen Sie den Package Manager.

---

## Teil 2 — Den Fernseher vorbereiten

### 2.1 Die Adresse des Computers notieren

- **Windows:** Drücken Sie **Windows + R**, geben Sie `cmd` ein, **Eingabetaste**, dann `ipconfig`. Notieren Sie die **IPv4-Adresse**, zum Beispiel `192.168.1.30`.
- **Mac:** **Systemeinstellungen → Netzwerk → Ihre Verbindung → Details**. Notieren Sie die IP-Adresse.
- **Linux:** Geben Sie `hostname -I` ein und notieren Sie die erste Zahl.

### 2.2 Die Adresse des Fernsehers notieren

Am Fernseher: **Einstellungen → Allgemein → Netzwerk → Netzwerkstatus → IP-Einstellungen**. Notieren Sie die **IP-Adresse**, zum Beispiel `192.168.1.50`.

### 2.3 Den Entwicklermodus des Fernsehers aktivieren

1. Drücken Sie die Taste **Home** der Fernbedienung und öffnen Sie **Apps**.
2. Geben Sie auf dem Apps-Bildschirm mit der Fernbedienung **1 2 3 4 5** ein. Wenn Ihre Fernbedienung keine Zifferntasten hat, benutzen Sie die Zifferntastatur auf dem Bildschirm (Taste **123** oder Lautstärke-/Programmtasten, je nach Modell).
3. Das Fenster **Developer mode** erscheint. Stellen Sie **Developer mode** auf **On**.
4. Geben Sie bei **Host PC IP** die Adresse **des Computers** ein, die Sie in Schritt 2.1 notiert haben (nicht die des Fernsehers).
5. Bestätigen Sie mit **OK**.
6. **Starten Sie den Fernseher neu**: Halten Sie die Ein-/Aus-Taste der Fernbedienung gedrückt, bis er sich ausschaltet und wieder einschaltet.

Nach dem Neustart steht oben auf dem Apps-Bildschirm **Develop mode**.

### 2.4 Den Fernseher mit Tizen Studio verbinden

1. Öffnen Sie **Tizen Studio**.
2. Menü **Tools → Device Manager**.
3. Klicken Sie auf **Remote Device Manager** und dann auf **+**.
4. Füllen Sie aus:
   - **Name**: `TV salon` (ein beliebiger Name);
   - **IP**: die Adresse des Fernsehers (Schritt 2.2);
   - **Port**: `26101`.
5. Klicken Sie auf **Add**.
6. Stellen Sie in der Liste **Connection** auf **On**. Der Fernseher erscheint im Fenster Device Manager.

Wenn die Verbindung fehlschlägt: Prüfen Sie, ob die am Fernseher eingegebene Adresse des Computers (Schritt 2.3) stimmt und ob der Fernseher wirklich neu gestartet wurde.

---

## Teil 3 — Ihre Zertifikate mit dem Schlüssel des Fernsehers erstellen

Lassen Sie den Fernseher verbunden (Teil 2.4): Tizen Studio liest seine DUID selbst aus.

1. Wählen Sie in Tizen Studio das Menü **Tools → Certificate Manager**.
2. Wenn ein Fenster **Migration for Certificate Profile** erscheint, klicken Sie auf **Cancel**.
3. Klicken Sie auf **+**, um ein Profil zu erstellen.
4. Wählen Sie **Samsung**, dann **TV**, dann **Next**.
5. **Profilname**: Geben Sie `movviz` ein, dann **Next**.

**Autorenzertifikat:**

6. Wählen Sie **Create a new author certificate**, dann **Next**.
7. Füllen Sie **Author name** (Ihr Name) und ein **Password** (Passwort) aus. **Notieren Sie dieses Passwort.**
8. Klicken Sie auf **Next**. Ein Samsung-Anmeldefenster öffnet sich: Melden Sie sich mit Ihrem **Samsung-Konto** an.
9. Tizen Studio schlägt einen Sicherungsordner vor: Behalten Sie ihn und notieren Sie ihn. **Bewahren Sie diese Sicherung auf**: Jedes Update muss mit demselben Autorenzertifikat signiert werden.

**Distributorzertifikat:**

10. Wählen Sie **Create a new distributor certificate**, dann **Next**.
11. **Privilege**: Wählen Sie **Partner**, falls angeboten, sonst **Public**.
12. **DUID**: Klicken Sie neben dem verbundenen Fernseher auf **+**, oder prüfen Sie, ob seine DUID schon in der Liste steht. Dieser Schritt bindet die Signatur an **Ihren** Fernseher.
13. Klicken Sie auf **Next** und dann auf **Finish**.

Das Profil **movviz** erscheint im Certificate Manager, als aktives Profil markiert.

> Um die DUID ohne Tizen Studio zu finden: Am Fernseher **Einstellungen → Support → Info zu diesem Fernseher** (oder **Samsung kontaktieren**) → **Eindeutige Gerätekennung**.

### Die Installation auf dem Fernseher erlauben

1. Gehen Sie zurück zu **Tools → Device Manager**.
2. Klicken Sie mit der **rechten Maustaste** auf Ihren Fernseher und wählen Sie **Permit to install applications**.

Dieser Schritt kopiert Ihr Profil auf den Fernseher. Wiederholen Sie ihn, falls Sie Ihre Zertifikate einmal neu erstellen.

---

## Teil 4 — Movviz signieren und installieren

### 4.1 Die App herunterladen

1. Öffnen Sie die [neueste Movviz-Version](https://github.com/dj41ph4/movviz/releases/latest).
2. Laden Sie unter **Assets** **`Movviz-Samsung-Tizen-client-unsigned.wgt`** herunter.
3. Erstellen Sie einen einfachen Ordner und legen Sie die Datei dort ab:
   - Windows: `C:\movviz-tv`
   - Mac und Linux: `movviz-tv` in Ihrem Benutzerordner

### 4.2 Ein Terminal in den Tizen-Werkzeugen öffnen

**Windows:** **Start**, geben Sie `cmd` ein, **Eingabetaste**, dann:

```bat
cd C:\tizen-studio\tools\ide\bin
```

**Mac und Linux:** Öffnen Sie das Terminal, dann:

```bash
cd ~/tizen-studio/tools/ide/bin
```

### 4.3 Die App für Ihren Fernseher signieren

**Windows:**

```bat
tizen package -t wgt -s movviz -- C:\movviz-tv\Movviz-Samsung-Tizen-client-unsigned.wgt
```

**Mac und Linux:**

```bash
./tizen package -t wgt -s movviz -- ~/movviz-tv/Movviz-Samsung-Tizen-client-unsigned.wgt
```

`movviz` ist der Name des in Teil 3 erstellten Profils. Möglicherweise wird das Passwort des Zertifikats abgefragt. Öffnen Sie am Ende den Ordner `movviz-tv`: Die **neueste `.wgt`-Datei** ist die signierte App. Notieren Sie ihren genauen Namen.

### 4.4 Den Namen des Fernsehers für die Installation finden

**Windows:**

```bat
..\..\sdb devices
```

**Mac und Linux:**

```bash
../../sdb devices
```

Das Ergebnis sieht so aus:

```
192.168.1.50:26101    device    QE55Q80CAT
```

Das letzte Wort (hier `QE55Q80CAT`) ist der **Name des Fernsehers**.

### 4.5 Auf dem Fernseher installieren

Ersetzen Sie `NOM_DE_LA_TV` durch den in Schritt 4.4 gefundenen Namen und den Dateinamen durch den in Schritt 4.3 notierten.

**Windows:**

```bat
tizen install -t NOM_DE_LA_TV -n Movviz-Samsung-Tizen-client-unsigned.wgt -- C:\movviz-tv
```

**Mac und Linux:**

```bash
./tizen install -t NOM_DE_LA_TV -n Movviz-Samsung-Tizen-client-unsigned.wgt -- ~/movviz-tv
```

Die Meldung **„Installed the package“** bestätigt die Installation. **Movviz** erscheint auf dem Apps-Bildschirm des Fernsehers.

---

## Teil 5 — Anmelden

1. Öffnen Sie **Movviz** am Fernseher.
2. Geben Sie die Adresse Ihres Servers ein, zum Beispiel `http://192.168.1.42:9810`.
3. Melden Sie sich mit Ihrem **Movviz-Konto** oder mit **Plex** an: Der Fernseher zeigt einen Code und einen QR-Code an. Öffnen Sie auf Ihrem Smartphone **plex.tv/link**, geben Sie den Code ein, und der Fernseher meldet sich von selbst an.

---

## Aktualisieren

Bei jeder neuen Movviz-Version:

1. Laden Sie die neue `.wgt` herunter (Teil 4.1).
2. Verbinden Sie den Fernseher im Device Manager (Teil 2.4, **Connection** auf **On**).
3. Wiederholen Sie die Teile **4.3** bis **4.5**, mit **demselben Profil `movviz`**.

Ihre Einstellungen in der App bleiben erhalten.

## Bei Problemen

| Problem | Lösung |
| --- | --- |
| Das Fenster **Developer mode** erscheint nicht | Geben Sie 12345 auf dem Bildschirm **Apps** ein, nicht auf dem Startbildschirm. |
| Der Fernseher verbindet sich nicht im Device Manager | Die am Fernseher eingegebene Adresse des Computers ist falsch, oder der Fernseher wurde nicht neu gestartet: Wiederholen Sie Teil 2.3. Prüfen Sie, ob Computer und Fernseher im selben Netzwerk sind. |
| Fehler **1010** oder „install fail“ | Das Zertifikat passt nicht zu diesem Fernseher: Prüfen Sie, ob seine DUID im Distributorzertifikat steht (Teil 3, Schritt 12), und wiederholen Sie dann **Permit to install applications**. |
| Fehler, der ein **privilege** erwähnt | Die Stufe des Distributorzertifikats reicht nicht aus: Erstellen Sie ein neues Profil und wählen Sie in Schritt 11 **Partner**. |
| `tizen` wird nicht erkannt | Sie sind nicht im richtigen Ordner: Wiederholen Sie Teil 4.2. |
| Die App verweigert die Verbindung zum Server | Prüfen Sie die Adresse (mit `http://` und `:9810`) und ob der Server eingeschaltet ist. |

Samsung-Referenzen: [einen Fernseher verbinden](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html) · [Zertifikate erstellen](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html) · [Befehlszeile](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/command-line-interface.html).
