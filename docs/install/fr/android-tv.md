# Installer l'application Movviz sur Android TV, Google TV et Fire TV

Ce guide installe l'application Movviz sur votre téléviseur ou votre boîtier TV. Elle ne se trouve pas dans le Play Store : on l'installe avec l'application gratuite **Downloader**. Comptez 10 minutes.

## Ce qu'il vous faut

- Un téléviseur ou boîtier **Android TV**, **Google TV** (Chromecast avec Google TV, TV Sony, TCL, Philips…) ou **Fire TV**, sous Android 7 ou plus récent.
- Un **serveur Movviz** déjà installé sur un PC, un Mac ou un NAS, et son adresse, par exemple `http://192.168.1.42:9810`.
- La TV et le serveur sur **le même réseau** (même box).

## Étape 1 — Installer Downloader

- **Android TV / Google TV :** ouvrez le **Play Store**, cherchez **Downloader** (icône orange, éditeur *AFTVnews*) et installez-le.
- **Fire TV :** cherchez **Downloader** depuis l'accueil (loupe) et installez-le.

## Étape 2 — Autoriser Downloader à installer des applications

**Google TV et Android TV récents :**

1. Ouvrez **Paramètres → Système → À propos**.
2. Descendez sur **Build du système d'exploitation Android TV** et appuyez **7 fois** dessus avec le bouton central de la télécommande. Le message **« Vous êtes désormais développeur »** apparaît.
3. Revenez en arrière et ouvrez **Paramètres → Applications → Sécurité et restrictions → Sources inconnues**.
4. Activez **Downloader**.

**Android TV plus ancien :** **Paramètres → Sécurité et restrictions → Sources inconnues**, puis activez **Downloader**.

**Fire TV :**

1. **Paramètres → Ma Fire TV → À propos** : appuyez **7 fois** sur le nom de l'appareil pour afficher les **Options pour les développeurs**.
2. **Paramètres → Ma Fire TV → Options pour les développeurs → Installer des applis inconnues** : activez **Downloader**.

Les noms exacts peuvent varier légèrement selon la marque de la TV.

## Étape 3 — Télécharger et installer Movviz

1. Ouvrez **Downloader**. Acceptez l'accès aux fichiers s'il le demande.
2. Dans le champ d'adresse, tapez exactement :

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Android-TV-client.apk
```

3. Choisissez **Go**. Le téléchargement démarre.
4. À la fin, choisissez **Installer**, puis **Ouvrir**.
5. Downloader propose de supprimer le fichier téléchargé : choisissez **Supprimer**, il n'est plus utile.

Si Google Play Protect affiche un avertissement, choisissez **Plus de détails → Installer quand même**. L'application n'est pas sur le Play Store, d'où ce message.

## Étape 4 — Se connecter

1. Ouvrez **Movviz**. La question **« À quelle adresse se trouve ton serveur ? »** apparaît.
2. Tapez l'adresse de votre serveur, par exemple `http://192.168.1.42:9810`. Le guide d'installation du serveur explique comment la trouver.
3. Connectez-vous :
   - avec votre **nom d'utilisateur et mot de passe Movviz** ;
   - ou avec **Connexion Plex** : la TV affiche un **code TV**. Sur votre téléphone, ouvrez **plex.tv/link** (ou scannez le QR code), tapez le code, et la TV se connecte toute seule.

## Mettre à jour

L'application vérifie elle-même les nouvelles versions et propose de les installer. Rien à refaire.

## En cas de problème

| Problème | Solution |
| --- | --- |
| « Installation bloquée » ou rien ne se passe | L'autorisation de l'étape 2 manque pour Downloader. |
| « Application non installée » | Une ancienne version incompatible est présente : désinstallez-la (**Paramètres → Applications → Movviz → Désinstaller**), puis recommencez l'étape 3. |
| « Connexion impossible » au serveur | Vérifiez l'adresse (avec `http://` et `:9810`), que le serveur est allumé, et que la TV est sur le même réseau. Sur un PC Windows, autorisez Movviz dans le pare-feu (voir le [guide Windows](windows.md)). |
