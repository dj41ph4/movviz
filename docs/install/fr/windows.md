# Installer Movviz sur Windows

Ce guide installe le serveur Movviz sur un PC Windows. Comptez 10 minutes. Aucune connaissance technique n'est nécessaire.

## Ce qu'il vous faut

- Un PC sous **Windows 10 ou 11, 64 bits**.
- Un compte Windows **administrateur** (celui que vous utilisez d'habitude l'est presque toujours).
- De la place sur un disque pour vos films et séries.
- Le PC doit rester allumé pour que Movviz fonctionne : c'est lui qui sert les vidéos à vos écrans.

## Étape 1 — Télécharger l'installateur

1. Ouvrez la page de la [dernière version de Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Descendez jusqu'à la partie **Assets**.
3. Cliquez sur **`Movviz-Setup-x.y.z.exe`** (les chiffres changent à chaque version).
4. Le fichier arrive dans votre dossier **Téléchargements**.

## Étape 2 — Lancer l'installateur

1. Double-cliquez sur `Movviz-Setup-x.y.z.exe`.
2. Si Windows affiche **« Windows a protégé votre ordinateur »** : cliquez sur **Informations complémentaires**, puis sur **Exécuter quand même**. Ce message apparaît parce que l'installateur n'est pas signé par un éditeur commercial ; il ne signifie pas que le fichier est dangereux.
3. Windows demande **« Voulez-vous autoriser cette application à apporter des modifications ? »** : cliquez sur **Oui**.
4. Choisissez la langue, puis cliquez sur **Suivant** à chaque écran. Les réglages proposés conviennent.
5. Cochez **Créer une icône sur le bureau** si vous voulez un raccourci.
6. Cliquez sur **Installer**, puis sur **Terminer**.

Movviz est installé comme **service Windows** : il démarre tout seul à chaque démarrage du PC, même sans ouvrir de session.

## Étape 3 — Premier démarrage

1. À la fin de l'installation, votre navigateur s'ouvre sur Movviz. Sinon, ouvrez **`http://localhost:9810`**.
2. L'assistant de configuration démarre. Créez votre **compte administrateur** (nom et mot de passe : notez-les).
3. Suivez les étapes de l'assistant. À l'étape **Téléchargements**, choisissez le disque et le dossier où ranger vos films et séries.

Par défaut, Movviz range tout dans `C:\ProgramData\Movviz\data`. Si vous avez un second disque plus grand, choisissez-le à cette étape.

## Étape 4 — Ouvrir Movviz depuis la TV, le téléphone ou un autre PC

Vos autres appareils doivent connaître **l'adresse du PC** sur votre réseau.

1. Sur le PC, appuyez sur **Windows + R**, tapez `cmd` et appuyez sur **Entrée**.
2. Tapez `ipconfig` et appuyez sur **Entrée**.
3. Repérez la ligne **Adresse IPv4**, par exemple `192.168.1.42`.
4. Sur les autres appareils, l'adresse de Movviz est : **`http://192.168.1.42:9810`** (avec vos propres chiffres).

Depuis la version 1.29.69, l'installateur et chaque mise à jour ouvrent eux-mêmes les ports de Movviz dans le pare-feu Windows (9810, 55000 et 55001).

**Si les autres appareils n'arrivent toujours pas à se connecter**, mettez Movviz à jour, ou autorisez-le à la main :

1. Cliquez sur **Démarrer**, tapez `PowerShell`.
2. Faites un clic droit sur **Windows PowerShell** et choisissez **Exécuter en tant qu'administrateur**.
3. Copiez cette ligne, collez-la et appuyez sur **Entrée** :

```powershell
New-NetFirewallRule -DisplayName "Movviz" -Direction Inbound -Protocol TCP -LocalPort 9810 -Action Allow -Profile Private,Domain
```

Votre réseau doit être réglé en **réseau privé** : **Paramètres → Réseau et Internet → Wi-Fi ou Ethernet → Profil réseau → Privé**.

> Conseil : pour que l'adresse ne change pas, demandez à votre box de toujours donner la même adresse IP au PC (option souvent appelée « bail DHCP statique » ou « IP fixe » dans l'interface de la box).

## Mettre à jour

Dans Movviz : **Réglages → Version et données → Version et sauvegarde → Rechercher une mise à jour**. Movviz télécharge la nouvelle version, l'installe et redémarre tout seul. Vous pouvez aussi activer la **mise à jour automatique** au même endroit. Vos films, réglages et comptes sont conservés.

## Désinstaller

**Paramètres Windows → Applications → Applications installées → Movviz → Désinstaller.**

À la fin, Windows demande s'il faut **supprimer aussi vos données** (bibliothèque, historique, réglages). La réponse par défaut est **Non** : vos données restent dans `C:\ProgramData\Movviz` et une réinstallation les retrouve.

## En cas de problème

| Problème | Solution |
| --- | --- |
| `http://localhost:9810` ne s'ouvre pas | Attendez une minute après l'installation, puis réessayez. Redémarrez le PC si besoin. |
| La TV ou le téléphone ne trouve pas le serveur | Vérifiez que l'appareil est sur le même Wi-Fi ou réseau que le PC, puis autorisez Movviz dans le pare-feu (étape 4). |
| Les téléchargements restent bloqués | Votre box doit laisser passer les ports **55000** et **55001** (TCP et UDP) vers le PC. Cherchez « redirection de ports » dans l'interface de votre box. |
| Le PC s'endort et Movviz ne répond plus | **Paramètres → Système → Alimentation → Mise en veille : Jamais** (quand le PC est branché). |

Les journaux se trouvent dans `C:\ProgramData\Movviz\logs`.
