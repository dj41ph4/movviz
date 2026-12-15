# Installer Movviz sur Mac

Ce guide installe le serveur Movviz sur un Mac. Comptez 15 minutes. Vous allez taper trois commandes dans le Terminal : elles sont données ci-dessous, il suffit de les copier.

## Ce qu'il vous faut

- Un Mac sous **macOS 13 Ventura ou plus récent**, Apple Silicon (M1, M2…) ou Intel.
- Un compte **administrateur** sur ce Mac, avec son mot de passe.
- Être **devant l'écran du Mac** : l'installateur ouvre des fenêtres de Réglages Système.
- Le Mac doit rester allumé pour que Movviz fonctionne. Un Mac mini fait un très bon serveur.

## Étape 1 — Installer Homebrew (conseillé)

Homebrew fournit FFmpeg, l'outil qui adapte les vidéos à chaque écran. Sans lui, certaines vidéos ne pourront pas être lues.

1. Ouvrez [brew.sh](https://brew.sh).
2. Copiez la commande affichée sous **Install Homebrew**.
3. Ouvrez le **Terminal** (Launchpad → Autres → Terminal, ou **Cmd + Espace** puis tapez `Terminal`).
4. Collez la commande, appuyez sur **Entrée** et suivez les instructions. Votre mot de passe vous sera demandé : rien ne s'affiche pendant la saisie, c'est normal.

Si Homebrew est déjà installé, passez à l'étape 2.

## Étape 2 — Télécharger Movviz

1. Ouvrez la page de la [dernière version de Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Dans la partie **Assets**, cliquez sur **`movviz-macos.tar.gz`**.
3. Le fichier arrive dans votre dossier **Téléchargements**. Ne l'ouvrez pas : l'étape suivante s'en charge.

## Étape 3 — Lancer l'installateur

Dans le Terminal, copiez ces lignes une par une et appuyez sur **Entrée** après chacune :

```bash
cd ~/Downloads
tar -xzf movviz-macos.tar.gz
cd movviz
sudo ./packaging/macos/install.sh
```

Tapez votre mot de passe quand il est demandé. L'installateur explique chaque étape et demande confirmation.

## Étape 4 — Donner les autorisations macOS

L'installateur vérifie chaque autorisation et n'ouvre que celles qui manquent. Suivez ce qu'il affiche :

| Ce que macOS demande | Ce que vous faites |
| --- | --- |
| **Ouverture de session automatique** | Dans la fenêtre Réglages Système qui s'ouvre (Utilisateurs et groupes), choisissez votre compte. Movviz démarre avec votre session. |
| **Accès complet au disque** | La bonne page des Réglages s'ouvre, et le Finder montre un fichier `node`. Glissez `node` dans la liste et activez-le. Sans cela, macOS bloque les disques externes. |
| **Réseau local** (macOS 15 et plus) | La première fois, macOS affiche une demande : cliquez sur **Autoriser**. |

L'installateur règle seul la veille (le Mac ne s'endort plus, l'écran peut toujours s'éteindre) et le pare-feu.

> Si **FileVault** est activé, l'ouverture de session automatique est impossible. Après chaque redémarrage du Mac, ouvrez votre session une fois pour que Movviz démarre.

## Étape 5 — Premier démarrage

1. Ouvrez Safari ou Chrome sur **`http://localhost:9810`**.
2. L'assistant de configuration démarre. Créez votre **compte administrateur** (notez le nom et le mot de passe).
3. À l'étape **Téléchargements**, choisissez où ranger vos films et séries.

**Disque externe :** un disque formaté sous Windows (NTFS) est en lecture seule sur Mac. L'assistant le détecte et propose de **préparer le disque**, ce qui **efface tout son contenu**. Copiez vos fichiers ailleurs avant d'accepter.

## Étape 6 — Ouvrir Movviz depuis la TV ou le téléphone

1. Sur le Mac : **Réglages Système → Réseau**, cliquez sur votre connexion (Wi-Fi ou Ethernet) puis sur **Détails**. Notez l'**adresse IP**, par exemple `192.168.1.42`.
2. Sur les autres appareils, l'adresse de Movviz est **`http://192.168.1.42:9810`** (avec vos propres chiffres).

## Mettre à jour

Dans Movviz : **Réglages → Version et données → Version et sauvegarde → Rechercher une mise à jour**. Movviz se met à jour et redémarre tout seul, en gardant vos réglages et vos autorisations.

## Désinstaller

Dans le Terminal :

```bash
cd ~/Downloads/movviz
sudo ./packaging/macos/uninstall.sh
```

Vos réglages et vos films sont conservés dans `/Users/Shared/Movviz`.

## En cas de problème

| Problème | Solution |
| --- | --- |
| `http://localhost:9810` ne s'ouvre pas | Attendez une minute, puis relancez l'installateur et choisissez **Vérifier les autorisations macOS**. |
| Le disque externe n'apparaît pas | L'accès complet au disque manque : relancez l'installateur et choisissez **Vérifier les autorisations macOS**. |
| Movviz ne démarre pas après un redémarrage | Ouvrez votre session sur le Mac (obligatoire si FileVault est activé). |
| Les téléchargements restent bloqués | Votre box doit laisser passer les ports **55000** et **55001** (TCP et UDP) vers le Mac. |

Journal de Movviz : `~/Library/Logs/Movviz/movviz.log`. Pour aller plus loin (ports, service, vérification de l'archive) : [guide technique macOS](../../../packaging/macos/README-MACOS.md).
