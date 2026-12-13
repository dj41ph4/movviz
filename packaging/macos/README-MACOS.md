# Movviz pour macOS

Cette archive contient Movviz **déjà compilé**, son moteur de téléchargement,
l'installateur, le désinstallateur et le service. Elle fonctionne sur les Mac
Apple Silicon (M1 et suivants) comme sur les Mac Intel. Un Mac mini fait un
très bon serveur Movviz, silencieux et sobre.

## Installation en trois commandes

Dans le Terminal, **depuis l'écran du Mac** (pas en SSH : certaines étapes
ouvrent des fenêtres de Réglages Système) :

```bash
tar -xzf movviz-macos.tar.gz
cd movviz
sudo ./packaging/macos/install.sh
```

Puis ouvrez `http://localhost:9810` et suivez l'assistant de premier démarrage.

## Prérequis

- macOS 13 Ventura ou plus récent ;
- un compte administrateur (pour `sudo`) ;
- [Homebrew](https://brew.sh), conseillé : il fournit FFmpeg (transcodage) ;
- ports `9810`, `9820`, `55000` et `55001` libres.

L'installateur télécharge lui-même **Node.js officiel** depuis nodejs.org (empreinte
SHA-256 et signature Apple vérifiées) et installe **FFmpeg** (formule complète `ffmpeg-full`) via Homebrew. Le
FFmpeg de Homebrew inclut VideoToolbox : le transcodage se fait sur la puce du
Mac, sans charger le processeur.

## Les autorisations macOS

macOS protège beaucoup de choses par défaut. L'installateur vérifie chaque
point, et ne demande que ce qui manque. Pour tout revérifier plus tard :
relancez l'installateur et choisissez **Vérifier les autorisations macOS**.

| Autorisation | Pourquoi | Comment |
|---|---|---|
| Veille désactivée, redémarrage après coupure | un Mac endormi ne répond plus | appliqué par l'installateur, l'écran peut toujours s'éteindre |
| Ouverture de session automatique | Movviz démarre à l'ouverture de votre session | l'installateur ouvre Réglages Système → Utilisateurs et groupes |
| Accès complet au disque | sans lui, macOS bloque les disques externes, parfois sans message | l'installateur ouvre la bonne page et montre `node` dans le Finder : glissez-le dans la liste |
| Pare-feu | la TV et les téléphones doivent joindre Movviz | autorisé automatiquement si le pare-feu est actif |
| Réseau local (macOS 15+) | pour joindre Plex ou un NAS | macOS le demande lui-même la première fois : cliquez **Autoriser** |

### Pourquoi Movviz démarre avec votre session

Movviz tourne dans votre session (comme Plex ou Jellyfin sur Mac), pas comme
service système démarré avant toute session : macOS ne peut afficher aucune
demande d'autorisation à un service système, ne lui applique pas l'accès
complet au disque de façon fiable, et les disques externes ne sont montés
qu'à l'ouverture de session. D'où l'ouverture de session automatique.

**FileVault** interdit l'ouverture de session automatique. S'il est activé, il
faudra ouvrir la session une fois après chaque redémarrage du Mac pour que
Movviz démarre.

### Pourquoi Node.js officiel

macOS rattache chaque autorisation à l'identité du programme. Le Node.js de
nodejs.org est signé par ses éditeurs : l'accès complet au disque, accordé une
fois, reste valable après ses mises à jour. Celui de Homebrew n'a pas de
signature stable, et l'autorisation serait perdue à chaque mise à jour.

## Ce que l'installateur configure

| Élément | Valeur |
|---|---|
| Application | `/opt/movviz/.next/standalone` |
| Node.js officiel | `/opt/movviz/runtime/node` |
| Configuration et état | `/Users/Shared/Movviz` |
| Médias par défaut | `/Users/Shared/Movviz/data` |
| Service | `~/Library/LaunchAgents/com.movviz.server.plist` |
| Logs | `~/Library/Logs/Movviz/movviz.log` |
| Outil de préparation de disque | `/usr/local/libexec/movviz/prepare-disk` |
| Interface et API | port TCP `9810` |
| Moteur local | port TCP `9820` |
| Pairs BitTorrent — films | ports TCP/UDP `55000` |
| Pairs BitTorrent — séries | ports TCP/UDP `55001` |

## Utiliser un disque externe

| Format du disque | Sur un Mac |
|---|---|
| **NTFS** (formaté sous Windows) | lecture seule : Movviz ne peut rien y écrire |
| **exFAT** / FAT32 | utilisable, mais sans liens durs (imports copiés, plus lents) et fragile en cas de coupure |
| **Mac OS étendu (journalisé)** | conseillé pour un **disque dur** à plateaux |
| **APFS** | conseillé pour un **SSD** |

À l'étape **Téléchargements** de l'assistant, Movviz lit le format du disque
choisi. S'il ne convient pas, il propose de **préparer le disque** : il annonce
que **tout son contenu sera définitivement effacé**, liste ce qu'il contient,
et demande de retaper son nom pour confirmer. Il choisit seul le bon format
(Mac OS étendu pour un disque dur, APFS pour un SSD). Seuls les disques
**externes** sont proposés, jamais le disque de démarrage ni celui qui porte
Movviz.

> Un disque qui vient d'un PC Windows contient sans doute déjà votre
> bibliothèque : copiez-la ailleurs **avant** de le préparer.

## Mettre Movviz à jour

Comme sous Windows : **Paramètres → À propos → Mettre à jour**, en un clic, ou
automatiquement si la mise à jour automatique est activée. Movviz télécharge la
nouvelle version, la met en place et redémarre tout seul. La bibliothèque, les
réglages et les autorisations sont conservés.

## Administrer le service

```bash
launchctl print gui/$(id -u)/com.movviz.server         # état
launchctl kickstart -k gui/$(id -u)/com.movviz.server  # redémarrage
tail -f ~/Library/Logs/Movviz/movviz.log               # logs en direct
```

## Vérifier l'archive

```bash
shasum -a 256 -c movviz-macos.tar.gz.sha256
```

## Désinstaller

Conserver la configuration et les médias :

```bash
sudo ./packaging/macos/uninstall.sh
```

Supprimer également `/Users/Shared/Movviz` :

```bash
sudo ./packaging/macos/uninstall.sh --purge
```
