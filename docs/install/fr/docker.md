# Installer Movviz avec Docker (NAS, Raspberry Pi, serveur)

Ce guide installe Movviz dans Docker. Il convient à la plupart des NAS (QNAP, Unraid, TrueNAS, Asustor…), à un Raspberry Pi 4 ou 5, et à tout serveur Linux. Comptez 15 minutes.

Vous avez un **Synology** ou un **UGREEN** ? Prenez plutôt leur guide dédié : [Synology](synology.md) · [UGREEN](ugreen.md).

## Ce qu'il vous faut

- Un appareil **64 bits** (amd64 ou arm64) avec **Docker** et **Docker Compose** installés. Sur un NAS, Docker s'installe depuis son magasin d'applications (souvent appelé *Container Station*, *Container Manager* ou *Docker*).
- Un accès en **terminal** (SSH) à l'appareil, ou l'éditeur « Compose / Stack » de votre NAS.
- Un dossier pour vos films et séries.

## Étape 1 — Préparer deux dossiers

Movviz a besoin de deux dossiers :

| Dossier | Contenu | Exemple |
| --- | --- | --- |
| **config** | réglages, comptes, base de données | `/volume1/docker/movviz/config` |
| **data** | téléchargements **et** bibliothèque de films et séries | `/volume1/data` |

Créez-les avec l'explorateur de fichiers de votre NAS, ou en terminal :

```bash
mkdir -p /volume1/docker/movviz/config /volume1/data
```

> Gardez téléchargements et bibliothèque sous **le même dossier `data`**. Movviz y range lui-même `torrents/` et `media/`. Ainsi, un film terminé est déplacé instantanément au lieu d'être recopié.

## Étape 2 — Trouver votre identifiant utilisateur (PUID et PGID)

Movviz doit écrire dans vos dossiers avec **votre** compte. Dans le terminal, tapez :

```bash
id
```

Le résultat ressemble à `uid=1026(paul) gid=100(users)`. Notez les deux nombres : ici **PUID = 1026** et **PGID = 100**.

## Étape 3 — Créer le fichier de configuration

Dans le dossier `/volume1/docker/movviz`, créez un fichier nommé **`docker-compose.yml`** avec ce contenu. Remplacez les **trois valeurs signalées** par les vôtres :

```yaml
services:
  movviz:
    container_name: movviz
    image: dj41ph4/movviz:latest
    restart: unless-stopped
    ports:
      - "9810:9810"
      - "55000:55000/tcp"
      - "55000:55000/udp"
      - "55001:55001/tcp"
      - "55001:55001/udp"
    environment:
      PUID: "1026"          # ← votre PUID (étape 2)
      PGID: "100"           # ← votre PGID (étape 2)
      TZ: "Europe/Paris"
    volumes:
      - ./config:/config
      - /volume1/data:/data # ← votre dossier data (étape 1)
```

Sur un NAS avec éditeur « Compose » ou « Stack » (Portainer, Container Manager, Container Station…), collez simplement ce contenu dans un nouveau projet.

## Étape 4 — Démarrer Movviz

En terminal, dans le dossier `/volume1/docker/movviz` :

```bash
cd /volume1/docker/movviz
docker compose up -d
```

Docker télécharge Movviz puis le démarre. Avec un éditeur Compose, cliquez sur **Déployer** ou **Créer**.

## Étape 5 — Premier démarrage

1. Trouvez l'adresse de votre NAS ou serveur (affichée dans son interface, ou avec `hostname -I` en terminal), par exemple `192.168.1.20`.
2. Ouvrez **`http://192.168.1.20:9810`** dans un navigateur.
3. L'assistant de configuration démarre. Créez votre **compte administrateur**.

## Accélération vidéo du NAS (facultatif)

Si votre NAS a un processeur Intel avec puce graphique, Movviz peut l'utiliser pour convertir les vidéos plus vite. Voir [Configuration GPU / iGPU](../../../packaging/docker/GPU.md).

## Mettre à jour

```bash
cd /volume1/docker/movviz
docker compose pull
docker compose up -d
```

Avec un éditeur Compose : choisissez **Mettre à jour l'image** ou **Pull and redeploy**. Vos dossiers `config` et `data` sont conservés.

## En cas de problème

| Problème | Solution |
| --- | --- |
| `port is already allocated` sur 9810 | Un autre programme utilise déjà ce port. Remplacez `"9810:9810"` par `"9811:9810"`, relancez `docker compose up -d`, puis ouvrez `http://ADRESSE:9811`. |
| `port is already allocated` sur 55000 ou 55001 | Un autre client BitTorrent utilise ces ports. Suivez [Éviter un conflit de ports BitTorrent](../../../packaging/README.md#éviter-un-conflit-de-ports-bittorrent). |
| « /config n'est pas accessible en écriture » dans les journaux | PUID ou PGID incorrect : refaites l'étape 2 et corrigez le fichier. |
| Les téléchargements restent bloqués | Votre box doit laisser passer les ports **55000** et **55001** (TCP et UDP) vers le NAS. |
| Voir les journaux | `docker logs -f movviz` (Ctrl + C pour quitter) |

Récupération après incident : [guide de récupération](../../../packaging/docker/RECOVERY.md).
