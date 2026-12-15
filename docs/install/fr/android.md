# Installer l'application Movviz sur un téléphone ou une tablette Android

Ce guide installe l'application Movviz sur un smartphone, une tablette ou un pliable Android. Elle ne se trouve pas dans le Play Store : on la télécharge directement. Comptez 5 minutes.

Sur **iPhone ou iPad**, rien à installer : ouvrez simplement l'adresse de votre serveur dans Safari.

## Ce qu'il vous faut

- Un appareil sous **Android 7 ou plus récent**.
- Un **serveur Movviz** déjà installé, et son adresse, par exemple `http://192.168.1.42:9810`.

## Étape 1 — Télécharger l'application

1. Sur le téléphone, ouvrez **Chrome** et allez sur :

```
https://github.com/dj41ph4/movviz/releases/latest/download/Movviz-NX-Mobile-client.apk
```

2. Chrome prévient que ce type de fichier peut être dangereux : choisissez **Télécharger quand même**.

## Étape 2 — Installer

1. Quand le téléchargement est terminé, touchez **Ouvrir** (ou ouvrez le fichier depuis l'application **Fichiers**, dossier **Téléchargements**).
2. Android indique que **Chrome n'est pas autorisé à installer des applications inconnues** : touchez **Paramètres**, activez **Autoriser cette source**, puis revenez en arrière.
3. Touchez **Installer**.
4. Si **Google Play Protect** affiche un avertissement, touchez **Plus de détails → Installer quand même**. L'application n'est pas sur le Play Store, d'où ce message.
5. Touchez **Ouvrir**.

## Étape 3 — Se connecter

1. Indiquez l'adresse de votre serveur, par exemple `http://192.168.1.42:9810`. Le guide d'installation du serveur explique comment la trouver.
2. Connectez-vous avec votre **nom d'utilisateur et mot de passe Movviz**, ou avec **Plex**.

Hors de chez vous, l'adresse locale `192.168.…` ne fonctionne pas : il faut une adresse accessible depuis Internet, en **HTTPS**, mise en place par l'administrateur du serveur.

## Mettre à jour

L'application vérifie elle-même les nouvelles versions et propose de les installer.

## En cas de problème

| Problème | Solution |
| --- | --- |
| Le bouton **Installer** est grisé ou absent | Autorisez l'installation depuis Chrome (étape 2.2). |
| « Application non installée » | Désinstallez l'ancienne version de Movviz, puis recommencez. |
| « Connexion impossible » | Vérifiez l'adresse (avec `http://` et `:9810`) et que le téléphone est sur le même Wi-Fi que le serveur. |
