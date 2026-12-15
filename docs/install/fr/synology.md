# Installer Movviz sur un NAS Synology

Ce guide installe Movviz comme paquet natif Synology, sans Docker. Comptez 10 minutes, tout se fait depuis l'interface DSM.

> Le paquet Synology est encore **expérimental**. Si vous rencontrez un problème, le [guide Docker](docker.md) fonctionne aussi sur Synology (avec Container Manager).

## Ce qu'il vous faut

- Un NAS Synology sous **DSM 7.2 ou plus récent**.
- Un compte **administrateur** DSM.
- Connaître le **processeur** de votre NAS :
  1. Dans DSM, ouvrez **Panneau de configuration → Centre d'infos**.
  2. Regardez la ligne **Processeur** : un modèle Intel, AMD ou Celeron correspond à **`x86_64`** ; un modèle Realtek ou ARM correspond à **`armv8`**.
  3. En cas de doute, cherchez « *nom de votre modèle* + CPU » sur le site de Synology.

## Étape 1 — Installer Node.js

Movviz a besoin du paquet officiel **Node.js v22** de Synology.

1. Ouvrez le **Centre de paquets**.
2. Cherchez **Node.js v22**.
3. Cliquez sur **Installer**.

## Étape 2 — Télécharger Movviz

1. Sur votre ordinateur, ouvrez la [dernière version de Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Dans **Assets**, téléchargez le fichier qui correspond à votre processeur :
   - `movviz-x.y.z-synology-x86_64.spk` pour Intel / AMD ;
   - `movviz-x.y.z-synology-armv8.spk` pour ARM / Realtek.

## Étape 3 — Installer le paquet

1. Dans DSM, ouvrez le **Centre de paquets**.
2. Cliquez sur **Installation manuelle** (en haut à droite).
3. Cliquez sur **Parcourir** et choisissez le fichier `.spk` téléchargé, puis **Suivant**.
4. DSM prévient que le paquet ne vient pas de Synology : confirmez avec **Oui**.
5. Suivez l'assistant jusqu'à **Terminé**.

## Étape 4 — Autoriser Movviz à utiliser vos dossiers

Movviz tourne sous un compte système nommé **movviz**. Il faut lui donner accès au dossier partagé où vous rangez vos films et séries (par exemple `video` ou `data`).

1. Ouvrez **Panneau de configuration → Dossier partagé**.
2. Sélectionnez votre dossier, puis cliquez sur **Modifier**.
3. Ouvrez l'onglet **Permissions**.
4. En haut, dans la liste déroulante, choisissez **Utilisateur système interne**.
5. Trouvez **movviz**, cochez **Lecture/Écriture**, puis **Enregistrer**.

## Étape 5 — Premier démarrage

1. Ouvrez **`http://ADRESSE-DU-NAS:9810`**, par exemple `http://192.168.1.20:9810`. L'adresse du NAS est celle que vous utilisez pour ouvrir DSM, sans le `:5000`.
2. L'assistant de configuration démarre. Créez votre **compte administrateur**.
3. À l'étape **Téléchargements**, choisissez un dossier du partage autorisé à l'étape 4, par exemple `/volume1/data`.

## Mettre à jour

Téléchargez le nouveau `.spk` et refaites l'**étape 3** : DSM propose la mise à jour. Vos réglages et films sont conservés.

## En cas de problème

| Problème | Solution |
| --- | --- |
| « Ce paquet nécessite Node.js_v22 » | Faites l'étape 1, puis recommencez l'étape 3. |
| Movviz ne peut pas écrire dans votre dossier | Refaites l'étape 4 sur le bon dossier partagé. |
| La page ne s'ouvre pas | Vérifiez dans le Centre de paquets que Movviz est **En cours d'exécution**. Si le pare-feu DSM est activé, autorisez le port **9810** (**Panneau de configuration → Sécurité → Pare-feu**). |
| Les téléchargements restent bloqués | Votre box doit laisser passer les ports **55000** et **55001** (TCP et UDP) vers le NAS. |
