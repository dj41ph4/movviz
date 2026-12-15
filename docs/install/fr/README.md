# Installer Movviz

Movviz se compose de deux parties :

1. **Le serveur** : il télécharge, range et diffuse vos films et séries. On l'installe **une seule fois**, sur un appareil qui reste allumé.
2. **Les applications** : elles affichent Movviz sur la TV, le téléphone ou la tablette. Un simple navigateur suffit aussi.

## 1. Installer le serveur

Choisissez l'appareil qui fera office de serveur :

| Appareil | Guide |
| --- | --- |
| 🪟 PC Windows | [Installer sur Windows](windows.md) |
| 🍎 Mac | [Installer sur Mac](macos.md) |
| 🐧 PC ou serveur Linux | [Installer sur Linux](linux.md) |
| 🟦 NAS Synology | [Installer sur Synology](synology.md) |
| 🟩 NAS UGREEN | [Installer sur UGREEN](ugreen.md) |
| 🐳 Autre NAS (QNAP, Unraid, TrueNAS…), Raspberry Pi | [Installer avec Docker](docker.md) |

## 2. Installer les applications

| Écran | Guide |
| --- | --- |
| 📺 Android TV, Google TV, Fire TV | [Installer sur Android TV](android-tv.md) |
| 📱 Téléphone ou tablette Android | [Installer sur Android](android.md) |
| 📺 TV Samsung | [Installer sur Samsung](samsung.md) |
| 🍏 iPhone, iPad, ordinateur | Rien à installer : ouvrez l'adresse du serveur dans le navigateur |

## L'adresse du serveur

Tous les appareils se connectent au serveur avec une adresse de la forme **`http://192.168.1.42:9810`** : l'adresse IP de l'appareil serveur, suivie de `:9810`. Chaque guide de serveur explique comment la trouver.
