# Installer Movviz sur Linux

Ce guide installe le serveur Movviz sur un PC ou un serveur Linux. Comptez 10 minutes. Toutes les commandes sont données : il suffit de les copier dans un terminal.

## Ce qu'il vous faut

- Un Linux **64 bits (x64)** avec `systemd` : Ubuntu, Debian, Fedora, Linux Mint…
- Un compte qui peut utiliser **`sudo`** (administrateur).
- **Node.js 22 ou plus récent**.
- Pour un Raspberry Pi ou tout autre appareil ARM, utilisez plutôt le [guide Docker](docker.md).

## Étape 1 — Installer Node.js 22

Vérifiez d'abord votre version, dans un terminal :

```bash
node --version
```

Si la commande affiche `v22` ou plus, passez à l'étape 2. Sinon, installez Node.js 22.

**Ubuntu, Debian, Linux Mint :**

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Fedora :**

```bash
curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
sudo dnf install -y nodejs
```

Relancez `node --version` pour vérifier.

## Étape 2 — Télécharger et installer Movviz

Copiez ces lignes une par une :

```bash
cd ~
curl -LO https://github.com/dj41ph4/movviz/releases/latest/download/movviz-linux-x64.tar.gz
tar -xzf movviz-linux-x64.tar.gz
cd movviz
sudo ./packaging/linux/install.sh
```

L'installateur explique ce qu'il va faire et demande confirmation. Il installe aussi **FFmpeg**, l'outil qui adapte les vidéos à chaque écran.

Movviz est installé comme **service** : il démarre tout seul à chaque démarrage de la machine.

## Étape 3 — Premier démarrage

1. Trouvez l'adresse de la machine :

```bash
hostname -I
```

Le premier nombre affiché est son adresse, par exemple `192.168.1.42`.

2. Depuis n'importe quel navigateur du réseau, ouvrez **`http://192.168.1.42:9810`** (avec vos chiffres). Sur la machine elle-même : `http://localhost:9810`.
3. L'assistant de configuration démarre. Créez votre **compte administrateur** et choisissez où ranger vos films et séries.

## Étape 4 — Ouvrir le pare-feu (si la page ne s'ouvre pas depuis un autre appareil)

**Ubuntu, Debian, Linux Mint :**

```bash
sudo ufw allow 9810/tcp
```

**Fedora :**

```bash
sudo firewall-cmd --permanent --add-port=9810/tcp
sudo firewall-cmd --reload
```

## Mettre à jour

Dans Movviz : **Réglages → Version et données → Version et sauvegarde → Rechercher une mise à jour**. Vous pouvez aussi télécharger la nouvelle archive et relancer l'étape 2, puis choisir **Mettre à jour**. Vos comptes, réglages et films sont conservés.

## Désinstaller

```bash
cd ~/movviz
sudo ./packaging/linux/uninstall.sh
```

Ajoutez `--purge` à la fin pour effacer aussi les données (`/var/lib/movviz`).

## En cas de problème

| Problème | Solution |
| --- | --- |
| La page ne s'ouvre pas | Vérifiez que le service tourne : `systemctl status movviz`. Ouvrez le pare-feu (étape 4). |
| Voir ce qui se passe | `journalctl -u movviz -f` (Ctrl + C pour quitter) |
| Movviz ne peut pas écrire sur votre disque | Le service tourne sous l'utilisateur `movviz` : il doit avoir le droit d'écrire dans le dossier choisi. Voir le [guide technique Linux](../../../packaging/linux/README-LINUX.md). |
| Les téléchargements restent bloqués | Votre box doit laisser passer les ports **55000** et **55001** (TCP et UDP) vers la machine. |

Pour aller plus loin (ports, disque réseau, dépannage complet) : [guide technique Linux](../../../packaging/linux/README-LINUX.md).
