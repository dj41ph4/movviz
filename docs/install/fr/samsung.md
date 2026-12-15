# Installer l'application Movviz sur une TV Samsung

Samsung n'autorise pas l'installation d'une application hors de sa boutique sans passer par ses outils pour développeurs. Ce guide vous accompagne pas à pas, de l'installation des outils jusqu'à la **signature de l'application avec la clé de votre TV**. C'est gratuit, mais plus long que pour les autres appareils : comptez **45 minutes la première fois**, puis 5 minutes pour chaque mise à jour.

> L'application Samsung est en **bêta**. Elle lit les vidéos en 1080p ; la 4K et le HDR ne sont pas encore pris en charge sur Samsung.

## Comment ça marche

Une TV Samsung n'installe une application que si elle est **signée** par deux certificats :

- un **certificat d'auteur** : il prouve que c'est vous qui avez signé l'application ;
- un **certificat de distributeur** : il contient le **DUID** de votre TV, son numéro d'identification unique. La TV vérifie ce numéro et refuse tout paquet signé pour une autre TV.

Movviz publie donc l'application **non signée**, et vous la signez vous-même pour votre TV. Les certificats se créent gratuitement avec un compte Samsung.

## Ce qu'il vous faut

- Une **TV Samsung de 2021 ou plus récente** (Tizen 6 ou plus).
- Un **ordinateur** Windows, Mac ou Linux, sur **le même réseau** que la TV.
- Un **compte Samsung** gratuit. Créez-le sur [account.samsung.com](https://account.samsung.com) si besoin.
- Un **serveur Movviz** déjà installé, et son adresse, par exemple `http://192.168.1.42:9810`.

---

## Partie 1 — Installer les outils Samsung sur l'ordinateur

### 1.1 Installer Tizen Studio

1. Ouvrez la page de téléchargement de [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html).
2. Téléchargez l'installateur **Tizen Studio with IDE** pour votre système.
3. Lancez-le, acceptez la licence et gardez le dossier proposé :
   - Windows : `C:\tizen-studio`
   - Mac et Linux : `tizen-studio` dans votre dossier personnel
4. À la fin, laissez cochée la case **Launch the Package Manager**, puis cliquez sur **Finish**.

### 1.2 Ajouter les extensions TV

Le **Package Manager** s'ouvre.

1. Cliquez sur l'onglet **Extension SDK**.
2. Cliquez sur **install** à côté de **TV Extensions** (la version la plus récente).
3. Cliquez sur **install** à côté de **Samsung Certificate Extension**.
4. Acceptez les licences avec **Accept All** et attendez la fin.
5. Cliquez sur l'onglet **Main SDK** et vérifiez que **Tizen SDK tools** est installé (sinon, cliquez sur **install**).

Fermez le Package Manager.

---

## Partie 2 — Préparer la TV

### 2.1 Noter l'adresse de l'ordinateur

- **Windows :** appuyez sur **Windows + R**, tapez `cmd`, **Entrée**, puis `ipconfig`. Notez l'**Adresse IPv4**, par exemple `192.168.1.30`.
- **Mac :** **Réglages Système → Réseau → votre connexion → Détails**. Notez l'adresse IP.
- **Linux :** tapez `hostname -I` et notez le premier nombre.

### 2.2 Noter l'adresse de la TV

Sur la TV : **Paramètres → Général → Réseau → État du réseau → Paramètres IP**. Notez l'**adresse IP**, par exemple `192.168.1.50`.

### 2.3 Activer le mode développeur de la TV

1. Appuyez sur le bouton **Accueil** de la télécommande et ouvrez **Applications**.
2. Sur l'écran Applications, tapez **1 2 3 4 5** avec la télécommande. Si votre télécommande n'a pas de chiffres, utilisez le pavé numérique affiché à l'écran (bouton **123** ou touches de volume/chaînes selon le modèle).
3. La fenêtre **Developer mode** apparaît. Passez **Developer mode** sur **On**.
4. Dans **Host PC IP**, entrez l'adresse **de l'ordinateur** notée à l'étape 2.1 (pas celle de la TV).
5. Validez avec **OK**.
6. **Redémarrez la TV** : maintenez le bouton marche/arrêt de la télécommande appuyé jusqu'à ce qu'elle s'éteigne puis se rallume.

Au retour, **Develop mode** est écrit en haut de l'écran Applications.

### 2.4 Connecter la TV à Tizen Studio

1. Ouvrez **Tizen Studio**.
2. Menu **Tools → Device Manager**.
3. Cliquez sur **Remote Device Manager**, puis sur **+**.
4. Remplissez :
   - **Name** : `TV salon` (le nom que vous voulez) ;
   - **IP** : l'adresse de la TV (étape 2.2) ;
   - **Port** : `26101`.
5. Cliquez sur **Add**.
6. Dans la liste, passez **Connection** sur **On**. La TV apparaît dans la fenêtre Device Manager.

Si la connexion échoue : vérifiez que l'adresse de l'ordinateur saisie sur la TV (étape 2.3) est la bonne, et que la TV a bien redémarré.

---

## Partie 3 — Créer vos certificats avec la clé de la TV

Laissez la TV connectée (partie 2.4) : Tizen Studio va lire son DUID tout seul.

1. Dans Tizen Studio, menu **Tools → Certificate Manager**.
2. Si une fenêtre **Migration for Certificate Profile** apparaît, cliquez sur **Cancel**.
3. Cliquez sur **+** pour créer un profil.
4. Choisissez **Samsung**, puis **TV**, puis **Next**.
5. **Nom du profil** : tapez `movviz`, puis **Next**.

**Certificat d'auteur :**

6. Choisissez **Create a new author certificate**, puis **Next**.
7. Remplissez **Author name** (votre nom) et un **Password** (mot de passe). **Notez ce mot de passe.**
8. Cliquez sur **Next**. Une fenêtre de connexion Samsung s'ouvre : connectez-vous avec votre **compte Samsung**.
9. Tizen Studio propose un dossier de sauvegarde : gardez-le et notez-le. **Conservez cette sauvegarde** : chaque mise à jour devra être signée avec le même certificat d'auteur.

**Certificat de distributeur :**

10. Choisissez **Create a new distributor certificate**, puis **Next**.
11. **Privilege** : choisissez **Partner** s'il est proposé, sinon **Public**.
12. **DUID** : cliquez sur **+** à côté de la TV connectée, ou vérifiez que son DUID est déjà dans la liste. C'est cette étape qui lie la signature à **votre** TV.
13. Cliquez sur **Next**, puis sur **Finish**.

Le profil **movviz** apparaît dans le Certificate Manager, marqué comme profil actif.

> Pour retrouver le DUID sans Tizen Studio : sur la TV, **Paramètres → Assistance → À propos de ce téléviseur** (ou **Contacter Samsung**) → **ID unique de l'appareil**.

### Autoriser l'installation sur la TV

1. Revenez dans **Tools → Device Manager**.
2. Faites un **clic droit** sur votre TV et choisissez **Permit to install applications**.

Cette étape copie votre profil sur la TV. À refaire si vous recréez un jour vos certificats.

---

## Partie 4 — Signer et installer Movviz

### 4.1 Télécharger l'application

1. Ouvrez la [dernière version de Movviz](https://github.com/dj41ph4/movviz/releases/latest).
2. Dans **Assets**, téléchargez **`Movviz-Samsung-Tizen-client-unsigned.wgt`**.
3. Créez un dossier simple et placez-y le fichier :
   - Windows : `C:\movviz-tv`
   - Mac et Linux : `movviz-tv` dans votre dossier personnel

### 4.2 Ouvrir un terminal dans les outils Tizen

**Windows :** **Démarrer**, tapez `cmd`, **Entrée**, puis :

```bat
cd C:\tizen-studio\tools\ide\bin
```

**Mac et Linux :** ouvrez le Terminal, puis :

```bash
cd ~/tizen-studio/tools/ide/bin
```

### 4.3 Signer l'application pour votre TV

**Windows :**

```bat
tizen package -t wgt -s movviz -- C:\movviz-tv\Movviz-Samsung-Tizen-client-unsigned.wgt
```

**Mac et Linux :**

```bash
./tizen package -t wgt -s movviz -- ~/movviz-tv/Movviz-Samsung-Tizen-client-unsigned.wgt
```

`movviz` est le nom du profil créé en partie 3. Le mot de passe du certificat peut être demandé. À la fin, ouvrez le dossier `movviz-tv` : le fichier **`.wgt` le plus récent** est l'application signée. Notez son nom exact.

### 4.4 Trouver le nom de la TV pour l'installation

**Windows :**

```bat
..\..\sdb devices
```

**Mac et Linux :**

```bash
../../sdb devices
```

Le résultat ressemble à :

```
192.168.1.50:26101    device    QE55Q80CAT
```

Le dernier mot (`QE55Q80CAT` ici) est le **nom de la TV**.

### 4.5 Installer sur la TV

Remplacez `NOM_DE_LA_TV` par le nom trouvé à l'étape 4.4, et le nom du fichier par celui noté à l'étape 4.3.

**Windows :**

```bat
tizen install -t NOM_DE_LA_TV -n Movviz-Samsung-Tizen-client-unsigned.wgt -- C:\movviz-tv
```

**Mac et Linux :**

```bash
./tizen install -t NOM_DE_LA_TV -n Movviz-Samsung-Tizen-client-unsigned.wgt -- ~/movviz-tv
```

Le message **« Installed the package »** confirme l'installation. **Movviz** apparaît dans l'écran Applications de la TV.

---

## Partie 5 — Se connecter

1. Ouvrez **Movviz** sur la TV.
2. Entrez l'adresse de votre serveur, par exemple `http://192.168.1.42:9810`.
3. Connectez-vous avec votre **compte Movviz**, ou avec **Plex** : la TV affiche un code et un QR code. Sur votre téléphone, ouvrez **plex.tv/link**, tapez le code, et la TV se connecte toute seule.

---

## Mettre à jour

À chaque nouvelle version de Movviz :

1. Téléchargez le nouveau `.wgt` (partie 4.1).
2. Connectez la TV dans le Device Manager (partie 2.4, **Connection** sur **On**).
3. Refaites les parties **4.3** à **4.5**, avec le **même profil `movviz`**.

Vos réglages dans l'application sont conservés.

## En cas de problème

| Problème | Solution |
| --- | --- |
| La fenêtre **Developer mode** n'apparaît pas | Tapez 12345 depuis l'écran **Applications**, pas depuis l'accueil. |
| La TV ne se connecte pas dans le Device Manager | L'adresse de l'ordinateur saisie sur la TV est fausse, ou la TV n'a pas redémarré : refaites la partie 2.3. Vérifiez qu'ordinateur et TV sont sur le même réseau. |
| Erreur **1010** ou « install fail » | Le certificat ne correspond pas à cette TV : vérifiez que son DUID figure dans le certificat de distributeur (partie 3, étape 12), puis refaites **Permit to install applications**. |
| Erreur qui mentionne un **privilege** | Le niveau du certificat de distributeur est insuffisant : recréez un profil en choisissant **Partner** à l'étape 11. |
| `tizen` n'est pas reconnu | Vous n'êtes pas dans le bon dossier : refaites la partie 4.2. |
| L'application refuse la connexion au serveur | Vérifiez l'adresse (avec `http://` et `:9810`) et que le serveur est allumé. |

Références Samsung : [connecter une TV](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html) · [créer des certificats](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html) · [ligne de commande](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/command-line-interface.html).
