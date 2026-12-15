# Installer Movviz sur un NAS UGREEN

Ce guide installe Movviz depuis l'App Center d'un NAS UGREEN. Comptez 10 minutes.

> Le paquet UGREEN est encore **expérimental** : il n'a pas encore été testé sur tous les modèles. Si vous rencontrez un problème, le [guide Docker](docker.md) fonctionne aussi sur UGREEN.

## Ce qu'il vous faut

- Un NAS UGREEN sous **UGOS Pro**.
- L'application **Docker** de UGREEN, version 1.7 ou plus récente, installée depuis l'App Center (Movviz s'appuie dessus).
- Connaître le **processeur** de votre NAS : **`amd64`** pour un processeur Intel (la plupart des modèles DXP), **`arm64`** pour un processeur ARM. En cas de doute, regardez **Paramètres → Système** (ou **Informations système**) dans UGOS.

## Étape 1 — Préparer deux dossiers

Avec l'application **Fichiers** de UGOS, créez deux dossiers sur votre volume :

| Dossier | Contenu | Exemple |
| --- | --- | --- |
| **Configuration** | réglages, comptes, base de données | `docker/movviz/config` |
| **Multimédia** | téléchargements **et** bibliothèque | `data` |

> Gardez téléchargements et bibliothèque dans **le même dossier Multimédia**. Movviz y range lui-même `torrents/` et `media/` : un film terminé est alors déplacé instantanément au lieu d'être recopié.

## Étape 2 — Trouver votre identifiant utilisateur (PUID et PGID)

Movviz doit écrire dans vos dossiers avec **votre** compte.

1. Dans UGOS, ouvrez **Panneau de configuration → Terminal** et activez **SSH**.
2. Sur votre ordinateur, ouvrez un terminal (sous Windows : **Démarrer**, tapez `PowerShell`) et connectez-vous :

```bash
ssh votre-nom@ADRESSE-DU-NAS
```

3. Tapez :

```bash
id
```

4. Le résultat ressemble à `uid=1000(paul) gid=10(admin)`. Notez **PUID = 1000** et **PGID = 10** (vos propres nombres). Vous pouvez ensuite désactiver SSH.

## Étape 3 — Télécharger Movviz

1. Ouvrez la [dernière version de Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Dans **Assets**, téléchargez le fichier **`.upk`** qui correspond à votre processeur (`amd64` ou `arm64`).

## Étape 4 — Installer

1. Ouvrez l'**App Center**.
2. Choisissez l'installation manuelle (icône de réglages ou **Installer manuellement**), puis sélectionnez le fichier `.upk`.
3. L'installateur demande quatre réglages :

| Réglage | Ce que vous indiquez |
| --- | --- |
| **Dossier de configuration** | le dossier Configuration de l'étape 1 |
| **Dossier multimédia** | le dossier Multimédia de l'étape 1 |
| **ID utilisateur** | votre PUID (étape 2) |
| **ID groupe** | votre PGID (étape 2) |

4. Cliquez sur **Activer** et attendez la fin de l'installation.

## Étape 5 — Premier démarrage

1. Ouvrez **`http://ADRESSE-DU-NAS:9810`**, par exemple `http://192.168.1.20:9810`.
2. L'assistant de configuration démarre. Cochez l'acceptation de la politique de confidentialité, puis créez votre **compte administrateur**.

## Mettre à jour

Téléchargez le nouveau `.upk` et refaites l'**étape 4**. Les dossiers choisis sont conservés.

## En cas de problème

Les messages d'erreur se lisent dans **Docker → Conteneurs → movviz → Journaux**.

| Message ou problème | Solution |
| --- | --- |
| « Operation Failed » à l'installation, avec `address already in use` dans les journaux | Un autre programme utilise le port 9810, 55000 ou 55001. Arrêtez-le, puis réinstallez. |
| `/config n'est pas accessible en écriture` | PUID ou PGID incorrect : refaites l'étape 2, puis réinstallez avec les bons nombres. |
| `/data n'est pas accessible en écriture` | Même solution, pour le dossier Multimédia. |
| Aucun journal, pas de conteneur | Un des deux dossiers n'existe pas : refaites l'étape 1. |
| Les téléchargements restent bloqués | Votre box doit laisser passer les ports **55000** et **55001** (TCP et UDP) vers le NAS. |
