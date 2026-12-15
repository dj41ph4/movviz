# Installare Movviz su Linux

Questa guida installa il server Movviz su un PC o un server Linux. Conta circa 10 minuti. Tutti i comandi sono riportati: basta copiarli in un terminale.

## Cosa ti serve

- Un Linux **a 64 bit (x64)** con `systemd`: Ubuntu, Debian, Fedora, Linux Mint…
- Un account che può usare **`sudo`** (amministratore).
- **Node.js 22 o più recente**.
- Per un Raspberry Pi o qualsiasi altro dispositivo ARM, usa invece la [guida Docker](docker.md).

## Passo 1 — Installare Node.js 22

Controlla prima la tua versione, in un terminale:

```bash
node --version
```

Se il comando mostra `v22` o superiore, passa al passo 2. Altrimenti, installa Node.js 22.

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

Esegui di nuovo `node --version` per verificare.

## Passo 2 — Scaricare e installare Movviz

Copia queste righe una alla volta:

```bash
cd ~
curl -LO https://github.com/dj41ph4/movviz/releases/latest/download/movviz-linux-x64.tar.gz
tar -xzf movviz-linux-x64.tar.gz
cd movviz
sudo ./packaging/linux/install.sh
```

Il programma di installazione spiega cosa sta per fare e chiede conferma. Installa anche **FFmpeg**, lo strumento che adatta i video a ogni schermo.

Movviz viene installato come **servizio**: parte da solo a ogni avvio della macchina.

## Passo 3 — Primo avvio

1. Trova l'indirizzo della macchina:

```bash
hostname -I
```

Il primo numero mostrato è il suo indirizzo, per esempio `192.168.1.42`.

2. Da qualsiasi browser della rete, apri **`http://192.168.1.42:9810`** (con i tuoi numeri). Sulla macchina stessa: `http://localhost:9810`.
3. Parte la procedura guidata di configurazione. Crea il tuo **account amministratore** e scegli dove conservare i tuoi film e le tue serie.

## Passo 4 — Aprire il firewall (se la pagina non si apre da un altro dispositivo)

**Ubuntu, Debian, Linux Mint:**

```bash
sudo ufw allow 9810/tcp
```

**Fedora:**

```bash
sudo firewall-cmd --permanent --add-port=9810/tcp
sudo firewall-cmd --reload
```

## Aggiornare

In Movviz: **Impostazioni → Versione e dati → Versione e backup → Verifica aggiornamenti**. Puoi anche scaricare il nuovo archivio e ripetere il passo 2, poi scegliere la voce **1** (aggiornamento). I tuoi account, le impostazioni e i film vengono conservati.

## Disinstallare

```bash
cd ~/movviz
sudo ./packaging/linux/uninstall.sh
```

Aggiungi `--purge` alla fine per cancellare anche i dati (`/var/lib/movviz`).

## Se qualcosa non funziona

| Problema | Soluzione |
| --- | --- |
| La pagina non si apre | Controlla che il servizio sia attivo: `systemctl status movviz`. Apri il firewall (passo 4). |
| Vedere cosa succede | `journalctl -u movviz -f` (Ctrl + C per uscire) |
| Movviz non può scrivere sul tuo disco | Il servizio gira con l'utente `movviz`: deve avere il permesso di scrivere nella cartella scelta. Vedi la [guida tecnica Linux](../../../packaging/linux/README-LINUX.md). |
| I download restano bloccati | Il tuo router deve lasciar passare le porte **55000** e **55001** (TCP e UDP) verso la macchina. |

Per approfondire (porte, disco di rete, risoluzione completa dei problemi): [guida tecnica Linux](../../../packaging/linux/README-LINUX.md).
