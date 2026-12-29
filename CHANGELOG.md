## v1.29.70 — 29 décembre 2026

### Android TV et Android mobile

- Un film ou un épisode remplacé se lit tout de suite avec le nouveau fichier. L'application mélangeait des morceaux de l'ancien, gardés sur l'appareil, avec le nouveau : la lecture s'arrêtait sur l'erreur 2008, même après un nouveau téléchargement. Il n'est plus nécessaire de vider le cache.
- Si le fichier est remplacé pendant la lecture, celle-ci reprend toute seule au même endroit.

## v1.29.69 — 27 décembre 2026

### Windows

- L’installateur ouvre lui-même les ports de Movviz dans le pare-feu Windows : 9810 pour les téléphones, tablettes et téléviseurs, 55000 et 55001 pour les téléchargements. Avant, Windows bloquait les autres appareils sans rien afficher.
- Chaque mise à jour refait cette ouverture : les installations existantes sont corrigées en passant à cette version. La désinstallation retire ces règles.
- Sur un réseau déclaré « public » dans Windows, la page de Movviz n’est ouverte qu’aux appareils du même réseau.

### Android TV, Android mobile et Samsung

- L’adresse du serveur s’écrit sans « http:// » : `192.168.0.2:9810`, ou même `192.168.0.2`. Sur le réseau local, Movviz essaie HTTP puis HTTPS.
- Une adresse Internet saisie sans protocole utilise toujours HTTPS : le mot de passe ne part pas en clair.

## v1.29.68 — 27 décembre 2026

### Android mobile

- Quand un téléphone ou une tablette ne peut pas lire une vidéo 4K, HDR ou Dolby Vision, le serveur la convertit avec le ffmpeg de Movviz, en 720p et avec les réglages les plus rapides. Mesuré sur un film 4K, cela demande environ moitié moins de calcul qu'avant. Plex ne sert plus qu'en tout dernier recours.
- La lecture directe ne change pas pour les appareils compatibles. Un appareil nettement trop lent est reconnu plus tôt, et l'essai n'est plus refait aux films 4K suivants.
- La vidéo convertie démarre plus vite, y compris après un saut dans le film.
- Une coupure de réseau pendant cette conversion ne fait plus changer de méthode : « Réessayer » reprend au même endroit.

### Serveur

- Dolby Vision profil 5 est maintenant converti par le ffmpeg de Movviz, avec des couleurs proches de l'original.
- Cette conversion allégée s'active sur les serveurs sans puce vidéo dont le ffmpeg contient libx264, comme l'image Docker. Les autres serveurs ne changent pas.

## v1.29.67 — 26 décembre 2026

### Windows

- La mise à jour en un clic aboutit même si un fichier de Movviz est encore utilisé un court instant, si une lecture est en cours ou si la fenêtre « Services » de Windows est ouverte. Dans ces cas, elle pouvait tourner sans fin et laisser le PC sans Movviz.
- Movviz continue de fonctionner pendant la copie des nouveaux fichiers. Il ne s'arrête qu'au moment de changer de version.
- Si la nouvelle version ne peut pas s'installer ou ne démarre pas, la version précédente est remise en place et relancée automatiquement, même après une coupure de courant.
- La page affiche le pourcentage du téléchargement et l'étape en cours. En cas d'échec, elle donne la raison et propose de réessayer. L'état est retrouvé après un rechargement de la page.
- Un téléchargement interrompu est retenté automatiquement.
- Un port modifié à la main dans le service Movviz est conservé lors des mises à jour.
- Si Movviz a disparu du PC après une ancienne mise à jour ratée, relancer l'installateur une fois suffit à le réparer. Le compte et les réglages sont conservés.

## v1.29.66 — 25 décembre 2026

### Android mobile

- Les vidéos x265 10 bits en 4K et en HDR sont maintenant décodées par l'appareil quand sa puce vidéo les refuse, au lieu de passer d'office par le transcodage du serveur. Le HDR est affiché tel quel : l'image peut être plus terne.
- Dolby Vision profils 7 et 8 : l'image de base est lue de la même façon. Le profil 5 reste confié au serveur et ne donne plus d'écran noir.
- Le décodeur est désormais intégré à l'application et optimisé pour les processeurs ARM : la 4K demande nettement moins de calcul, et l'application est environ un tiers plus légère.
- Quand l'appareil est un peu juste, l'image devient moins fluide au lieu de s'interrompre, puis revient à la normale dès que possible.
- Sans HDR, les couleurs des vidéos HD et 4K décodées par l'appareil sont maintenant justes. Les dernières images d'un film ne sont plus coupées.
- Si l'appareil ne tient pas la 4K, la lecture continue au même endroit avec la version 1080p du titre quand Plex en a une dans la même langue. Le transcodage ne vient qu'en dernier.
- Quand seul le son pose problème, la vidéo n'est plus transcodée inutilement.
- Diagnostics : la vitesse de décodage de l'appareil (images affichées et perdues par seconde) est enregistrée avec les mesures de lecture, sans le titre lu.

## v1.29.65 — 25 décembre 2026

### Android mobile

- Les vidéos x265 en 10 bits jusqu'en 1080p se lisent en direct sur les tablettes et téléphones dont la puce vidéo refuse ce format, comme la Galaxy Tab A8. L'appareil les décode lui-même au lieu de demander un transcodage au serveur.
- La puce vidéo reste toujours essayée en premier. Si l'appareil n'arrive pas à suivre, la lecture repasse au serveur toute seule, au même endroit.
- Sur ces appareils, les vidéos x265 10 bits en 4K ou en HDR passent encore par le serveur.

## v1.29.64 — 22 décembre 2026

### Lire sur…

- L'écran joue la même langue que l'appareil qui envoie. Il recevait toujours la première piste audio du fichier, souvent l'anglais.
- La piste choisie est celle de la langue audio du compte, à défaut celle du profil. Une piste choisie à la main dans le lecteur du site ou de l'app Android passe avant tout.
- Téléviseurs DLNA (LG, Samsung…) : le téléviseur ne voit plus que la bonne piste et ne peut plus en choisir une autre. La qualité d'origine et les sauts sont conservés, et le fichier n'est pas modifié.

## v1.29.63 — 22 décembre 2026

### Lire sur…

- Google TV et Chromecast : le son et l'image restent synchronisés quand un film reprend en cours de route ou après un saut. Le son pouvait partir plusieurs secondes trop tôt.
- Google TV et Chromecast : les deux pistes partent maintenant du même repère, dès la première image, et les trous de la piste audio sont comblés par du silence quand le son est converti.
- Google TV : les films en Dolby Digital envoyés sans conversion du son démarrent, au lieu d'échouer aussitôt.
- Téléviseurs DLNA : la vidéo convertie profite de la même synchronisation.

## v1.29.62 — 22 décembre 2026

### Lire sur…

- Android : un film envoyé sur un téléviseur DLNA (LG, Samsung…) reprend là où tu en étais, au lieu de repartir du début. L'app vérifie que le téléviseur est arrivé au bon endroit et insiste s'il charge encore.
- Android : si le téléviseur ignore le saut, le serveur lui envoie une vidéo qui commence directement à la bonne position. Cette vidéo de secours n'a pas de sous-titres et utilise la première piste audio.
- Android : avancer et reculer depuis le téléphone profite de la même vérification.
- Navigateur : la reprise sur un téléviseur DLNA est redemandée tant que le téléviseur ne l'a pas suivie, cinq fois au plus.

## v1.29.61 — 22 décembre 2026

### Accueil

- Android TV et Android : « Hors ligne · contenu enregistré » ne s'affiche plus pour une seule requête ratée ou trop lente. L'app vérifie d'abord si le serveur répond, trois fois de suite, et jamais en arrière-plan.
- Android TV et Android : le message disparaît dès que le serveur répond, et l'accueil resté sur le contenu enregistré se recharge tout seul.
- Android TV et Android : le message s'affiche en bas au centre, au lieu de recouvrir la grande affiche de l'accueil.

## v1.29.60 — 22 décembre 2026

### Lire sur…

- Android : l'envoi vers un téléviseur LG (webOS) en DLNA passe maintenant en HTTP, car ces téléviseurs refusent l'adresse HTTPS du serveur. Chez soi, le téléviseur lit directement sur l'adresse locale du serveur ; ailleurs, le téléphone lui transmet la vidéo, même écran verrouillé, tant qu'il reste sur le même Wi-Fi.
- LG : si le téléviseur refuse le fichier d'origine, la vidéo convertie lui est envoyée en MPEG-TS. Les autres téléviseurs DLNA essaient aussi le HTTP en dernier recours.
- Android : un téléviseur DLNA trouvé à la fois par le serveur et par le téléphone n'affiche « Lecture envoyée » que lorsque la vidéo a vraiment démarré.
- Un téléphone ou un navigateur éloigné ne peut plus lancer une vidéo sur un écran situé ailleurs : les téléviseurs avec l'app Movviz restés à la maison ne sont plus proposés, et le serveur refuse l'ordre. Une lecture déjà en cours reste pilotable.

## v1.29.59 — 16 décembre 2026

### Lecture

- Le format exact de chaque piste audio est affiché dans le menu des pistes, sur le web, Android et Samsung : DTS-HD MA, DTS:X, TrueHD Atmos, E-AC-3 Atmos… au lieu de seulement « DTS » ou « TrueHD ». Pour un titre déjà analysé auparavant, le format exact apparaît à partir de sa deuxième lecture.

- Android TV : le badge audio du lecteur affiche aussi ce format exact (Dolby Atmos, DTS:X, DTS-HD MA) quand c'est bien la piste d'origine qui est jouée.

- Android TV et Android : sous la piste en cours, le menu indique si le son est envoyé tel quel à l'ampli, décodé par l'appareil ou converti par le serveur.

## v1.29.58 — 16 décembre 2026

### Lecture

- Android TV et Android : nouveau réglage « Son direct vers l’ampli » dans Paramètres → Lecture. Activé par défaut, il envoie le DTS et le Dolby tels quels à l’ampli ou à la TV branché en HDMI. Désactivé, le son est toujours décodé par l’appareil. Le réglage est propre à chaque appareil.

## v1.29.57 — 16 décembre 2026

### Lecture

- iPhone : le lecteur ne se ferme plus tout seul en revenant à l’accueil, ni au passage en plein écran. Le flux vidéo ne passe plus par le service worker de l’application, qui faisait grossir la mémoire de la page jusqu’à ce que Safari la recharge.
- Android TV et Android : un film en DTS n’est plus converti quand l’ampli branché en HDMI accepte le DTS, même si le boîtier ne sait pas le décoder lui-même (Chromecast avec Google TV, par exemple). Le son part tel quel vers l’ampli.

## v1.29.56 — 15 décembre 2026

### Réglages

- Une nouvelle installation démarre avec des réglages optimisés.
- Les mises à niveau automatiques de qualité sont désactivées par défaut. Elles relancent régulièrement des recherches sur toute la bibliothèque et peuvent télécharger de nouveau des fichiers volumineux : elles sollicitent fortement le processeur, le disque, le réseau et les indexeurs, au risque de ralentir le serveur et la lecture. Selon la puissance de votre configuration, vous pouvez les essayer puis les garder ou les couper :
  - Réglages → Téléchargements → Qualité : « Mise à niveau automatique » et « Suggestions de mise à niveau sur le tableau de bord » ;
  - Réglages → Tâches automatiques : « Recherche de versions de meilleure qualité des titres déjà présents », « Repérage des remplacements possibles par une meilleure version (ne télécharge rien) » et « Remplacement automatique des fichiers par de meilleures versions ».
- Réactiver la tâche de recherche de meilleures versions suffit désormais à la relancer.
- Les sous-titres automatiques sont activés pour chaque nouveau profil.
- L’épisode suivant automatique est proposé dans l’assistant de configuration.

## v1.29.55 — 15 décembre 2026

### Réglages

- Optimisation des réglages.
- Optimisation des réglages de lecture.

## v1.29.51 — 14 décembre 2026

### Lecture sur iPhone et iPad

- Corrige la vidéo qui revenait au début (générique en boucle) sur iPhone et iPad depuis la v1.29.46 : le réglage du tampon profond désactivé faisait lire le flux sans MediaSource, chemin que Safari ne sait pas suivre. Sur iPhone et iPad, ce chemin reste désormais toujours actif ; rien ne change sur ordinateur. L’aide du réglage dans Réglages → Lecteur le précise.

## v1.29.50 — 14 décembre 2026

### Mac Apple Silicon : transcodage sur la puce

- Le transcodage vidéo utilise enfin l’encodeur de la puce Apple (VideoToolbox) au lieu du processeur : décodage, mise à l’échelle et encodage restent sur la puce quand rien n’exige le processeur, et la 4K n’est plus réduite.
- La conversion HDR → SDR et l’incrustation des sous-titres fonctionnent sur Mac : l’installateur installe désormais la version complète de FFmpeg (`ffmpeg-full`), et vérifie qu’elle contient tout le nécessaire.
- Au démarrage, Movviz vérifie réellement chaque étape matérielle avant de s’en servir et garde le chemin logiciel pour ce qui manque.

### Mac : disques et fichiers

- Un disque externe monté quelques secondes après l’ouverture de session ne bloque plus les téléchargements, et la file d’attente n’est plus perdue : ils reprennent tout seuls dès que le disque est là.
- Les noms accentués (« Amélie », « Léon ») ne sont plus pris pour des fichiers inconnus ou des doublons à importer, et les comparaisons de chemins ignorent la casse comme le disque du Mac.
- Les fichiers cachés `._…` que macOS crée sur les disques exFAT ne sont plus pris pour des vidéos.
- Les noms de fichiers évitent les caractères refusés par les disques exFAT (`:`, `?`, `*`…), un renommage qui ne change que les majuscules aboutit, et sur un disque sans liens symboliques le fichier de partage n’est plus supprimé.
- Le sélecteur de dossiers explique quand macOS refuse l’accès à un disque, au lieu d’afficher un dossier vide.

### Mise à jour et installation

- La mise à jour en un clic remplace les fichiers sans jamais laisser une installation incomplète en cas d’échec, et redémarre aussi le moteur de téléchargement sur la nouvelle version.
- L’installateur Mac choisit la dernière version qui propose l’archive Mac, signale clairement un service qui ne démarre pas, et la désinstallation retire aussi la règle du pare-feu.

### Tous les serveurs

- Les sous-titres incrustés fonctionnent pour les titres dont le chemin contient une apostrophe (« L’Odyssée »).
- Le panneau Benchmark affiche le nom de l’accélération matérielle détectée.

## v1.29.49 — 13 décembre 2026

### Ajouts récents

- Un film déjà présent ne remonte plus dans « Ajouts récents » quand Plex recrée sa fiche sans que le fichier ait changé : seule une vraie arrivée de fichier compte.
- Les films déjà remontés à tort retrouvent leur date d’ajout réelle, une fois au démarrage puis chaque jour.

## v1.29.48 — 13 décembre 2026

### Recherche de torrents

- Une recherche recharge les capacités des indexeurs (recherche par saison, par épisode, catégories) quand leur dernière vérification date de plus d’une heure, au lieu d’attendre la vérification toutes les 6 h.
- Un test d’indexeur raté garde ses dernières capacités connues, au lieu de lui retirer la recherche par saison et ses catégories jusqu’au test suivant.

## v1.29.47 — 13 décembre 2026

### Lecture web : pauses, volume et diagnostic

- Après une pause de plus d’une minute, la lecture ne recharge plus au bout de quelques secondes en pleine scène : le serveur coupait la connexion restée inactive. Sans tampon profond, le lecteur repart tout de suite à la position de la pause ; avec le tampon profond, la connexion reste ouverte pendant la pause et la reprise est immédiate.
- Le volume et la coupure du son sont gardés d’un épisode à l’autre sur l’appareil, au lieu de revenir à 100 %.
- Chaque coupure de lecture remonte désormais le navigateur et l’état du tampon dans Diagnostic, pour trouver la cause des micro-coupures restantes.

## v1.29.46 — 11 décembre 2026

### Tampon profond du lecteur web

- Les admins peuvent activer le tampon profond pour tous les profils dans Réglages → Lecteur. Après la mise à jour, l’option est désactivée et le lecteur utilise le tampon du navigateur.

## v1.29.45 — 11 décembre 2026

### Validation GitHub et build macOS

- Edge sous Windows repasse en mode audio Normal après la mise à jour, y compris pour les profils qui avaient activé AAC forcé. Le réglage reste disponible dans le lecteur.
- Le test du journal des verrous passe sous Node.js 22, ce qui débloque la validation Playback sur GitHub.
- Le build macOS peut être relancé sur un second runner Apple Silicon quand le runner habituel est indisponible.

## v1.29.44 — 11 décembre 2026

### Démarrage du lecteur et réglage audio Edge

- La lecture d’un fichier local démarre avec les pistes détectées par Movviz, même si Plex tarde à répondre.
- Sur Edge pour Windows, le mode AAC forcé reste activé par défaut pour le Dolby Digital Plus. Dans les réglages du lecteur, choisissez Normal pour rétablir la sélection automatique du codec.

## v1.29.43 — 11 décembre 2026

### Audio compatible sur Edge sous Windows

- Pour contourner des microcoupures sur Edge sous Windows, le lecteur convertit les pistes Dolby Digital Plus en AAC stéréo et conserve la vidéo d’origine quand Edge sait la décoder.

## v1.29.42 — 11 décembre 2026

### Sous-titres et curseur du lecteur web

- Les sous-titres texte restent synchronisés quand on reprend une vidéo ou qu’on avance dans la lecture, y compris dans l’application web Edge.
- En plein écran, le curseur se masque avec les commandes après quelques secondes d’inactivité et réapparaît dès que la souris bouge.

## v1.29.41 — 9 décembre 2026

### Un téléchargement terminé s'importe toujours

- Des épisodes pouvaient rester « bloqués à 100 % » avec « Aucune source active », comme Les Sisters : la récupération automatique des téléchargements prenait le moteur de vitesse et déplaçait les fichiers dans la bibliothèque juste avant son propre import ; le moteur, privé de sa source, abandonnait après cinq essais. La récupération laisse désormais au moteur dix minutes pour importer lui-même, et le moteur n'abandonne plus jamais : il réessaie de plus en plus espacé et, si la bibliothèque a déjà les fichiers du torrent, il le reconnaît comme importé. Les cartes déjà bloquées passent d'elles-mêmes en « Terminés ».
- Une saison importée puis regroupée en épisodes doubles (Les Sisters saison 2 : 26 fichiers pour 52 segments) n'est plus réimportée en boucle : un import déjà appliqué est reconnu tel quel.
- Quand un import attend un nouvel essai, la carte affiche « Import en attente », la raison exacte et l'heure du prochain essai, au lieu de « Aucune source active ». La raison est aussi gardée dans l'historique.

## v1.29.40 — 9 décembre 2026

### Quitter au générique marque le film vu, même sans repère

- Un film récent n'a souvent aucun repère de générique, ni dans Plex ni sur TheIntroDB : Movviz ne le marquait vu que dans les 90 dernières secondes, alors qu'un générique de film dure 5 à 15 minutes. Quitter au début du générique laissait le film « non vu », comme Clayface. Movviz repère maintenant lui-même le début du générique dans le fichier (le défilé de texte sur fond noir), en arrière-plan et sans gêner la lecture, et s'en sert comme limite du « vu ». Valable pour les films et les épisodes sans repère, sur le web, Android TV, Android mobile et Samsung.
- Les lectures déjà arrêtées dans un générique au cours des 90 derniers jours sont rattrapées automatiquement, à la date de la lecture ; un « non vu » demandé depuis reste prioritaire.

## v1.29.36 — 8 décembre 2026

### Télécharger ce que tu as déjà importé de Netflix

- Dans Profil › Historique, un encadré mis en avant liste les titres de ton historique Netflix importé qui ne sont pas encore dans Movviz, avec leurs affiches. Tu décoches ce que tu ne veux pas et tu demandes le reste en un clic : un admin ou un compte en acceptation automatique lance le téléchargement, les autres envoient des demandes à valider. Ça marche aussi pour un import fait il y a longtemps, et ce que la bibliothèque a déjà, qui est bloqué ou déjà demandé, n'est jamais reproposé.
- Un admin peut choisir un profil dans cet encadré et lancer ces titres en son nom : les demandes sont à son nom et approuvées directement.
- Un admin peut donner un pseudo et un mot de passe à n'importe quel compte, y compris un compte lié à Plex, depuis Utilisateurs › le compte › Connexion locale. C'est ce que la personne pourrait faire dans son profil : même compte, mêmes données, la connexion Plex reste possible.

## v1.29.35 — 8 décembre 2026

### Les vignettes d'épisodes reviennent sur les animés

- Jujutsu Kaisen, Blue Lock, Dr. STONE, Dragon Ball et une cinquantaine d'autres séries suivies dans la numérotation TVDB n'affichaient plus aucune vignette ni aucun résumé d'épisode, sur le web, Android TV, Android mobile et Samsung. Ces épisodes n'avaient jamais été reliés à leur équivalent TMDb. Chacun retrouve désormais le sien par sa date de diffusion, seulement quand cette date désigne un seul épisode de chaque côté : aucun numéro n'est jamais deviné.
- Le README est refait dans les cinq langues, et les notes de travail internes ne sont plus publiées dans le dépôt.

## v1.29.34 — 8 décembre 2026

### Chaque clé API a désormais un usage précis

- Une clé API (Profil › Jetons API) se crée maintenant pour un usage : Extension, LifeHub, Lecture seule, Assistant IA, Complet, ou Administration (réservé aux administrateurs, avec expiration obligatoire). Chaque usage ouvre une liste fermée de routes, toute autre route est refusée à la clé, et une clé ne dépasse jamais les droits de son compte. Aucune clé ne peut créer de clé, changer un mot de passe ni réinitialiser le serveur.
- Les clés fonctionnent enfin sans cookie, depuis un script ou une IA. Jusqu'ici, seule l'extension navigateur pouvait s'en servir : l'export LifeHub, pourtant prévu pour une clé, était refusé.
- Les clés déjà créées gardent l'extension et ouvrent désormais LifeHub, rien de plus.
- Une IA peut piloter Movviz avec une clé « Assistant IA » : lire, demander un titre, relancer une recherche, marquer vu, gérer ta liste. Jamais les réglages, l'administration ni les suppressions pour l'instant ; les suppressions arriveront avec une confirmation de ta part. Le bouton « Copier pour une IA » prépare des consignes prêtes à coller.
- La page Profil affiche l'usage, l'expiration et la dernière utilisation de chaque clé, ainsi que la documentation des routes de chaque usage, téléchargeable au format OpenAPI.
- Navigateur, applications Android, Samsung et extension : rien ne change.

## v1.29.33 — 8 décembre 2026

### Movviz s'installe sur Mac

- Un Mac (Apple Silicon ou Intel), par exemple un Mac mini, peut désormais servir de serveur Movviz. L'archive `movviz-macos.tar.gz` et son installateur `sudo ./packaging/macos/install.sh` installent Node.js officiel et FFmpeg (transcodage sur la puce du Mac grâce à VideoToolbox), puis guident chaque autorisation que demande macOS : accès complet au disque, ouverture de session automatique, veille et redémarrage après une coupure de courant, pare-feu, réseau local. Seules celles qui manquent sont demandées, et l'installateur peut tout revérifier plus tard. La mise à jour se fait en un clic, ou automatiquement, comme sous Windows.
- Sur Mac, l'assistant de premier démarrage lit le format du disque choisi pour les médias. Un disque NTFS, que macOS ne sait pas écrire, ou exFAT peut être préparé pour le Mac en un geste : Movviz annonce que tout son contenu sera définitivement effacé, liste ce qu'il contient et fait retaper son nom avant d'agir. Il choisit Mac OS étendu pour un disque dur et APFS pour un SSD, et ne propose jamais le disque de démarrage ni un disque interne.
- Une installation Linux native peut aussi se mettre à jour en un clic depuis Paramètres → À propos, et la page se recharge seule une fois la nouvelle version démarrée.

## v1.29.32 — 6 décembre 2026

### Les MKV mal assemblés se lisent en direct, comme dans Plex

- Certaines sorties (dont « Le Meilleur Pâtissier », saison 15) écrivent la liste des pistes à la fin du fichier, après l’image et le son. Plex sait les lire, mais Android TV et Android mobile n’y trouvaient aucune piste. Movviz passait donc par un flux de compatibilité, sans index, plus fragile et sans vrai retour en arrière. Le serveur sert désormais ces fichiers avec la liste des pistes à sa place normale, dans l’espace que le fichier lui réserve déjà. Aucun octet de l’image ni du son ne bouge, rien n’est converti, et la lecture redevient une vraie lecture directe, sauts compris. Le correctif vaut aussi pour la TV déjà installée, sans mise à jour.
- Quand le flux de compatibilité reste nécessaire et que le son AAC ou MP3 est recopié tel quel, le badge du lecteur affiche « Remux » au lieu de « Transcodage audio ».

## v1.29.31 — 6 décembre 2026

### Android TV : un épisode ne repart plus du début tout seul en pleine lecture

- Un épisode lu par le flux de compatibilité du serveur (fichier MKV que la TV ne peut pas lire tel quel, comme « Le Meilleur Pâtissier ») repartait du début à la moindre coupure réseau. Le lecteur prenait ce flux sans durée pour un direct, et il le rechargeait depuis le début sans rien signaler. Une coupure relance désormais le flux à l’endroit exact où vous en étiez. Un flux qui s’arrête avant la fin de l’épisode reprend lui aussi à ce même endroit : il ne passe plus à l’épisode suivant et ne marque plus l’épisode comme vu. Une coupure isolée ne fait plus non plus apparaître d’écran d’erreur après une longue lecture. Même correctif sur Android mobile ; l’app Samsung n’utilise pas ce flux.

## v1.29.30 — 4 décembre 2026

### Un épisode ne cesse plus d’être surveillé sans que vous l’ayez choisi

- Les épisodes 1 à 6 de « L’impératrice remariée » affichaient « manquant » mais n’étaient plus surveillés : leurs fichiers avaient disparu le 29 novembre, et deux réparations automatiques (fichier disparu du disque, fichier rendu à une autre série) retiraient la surveillance en plus du fichier. La recherche les ignorait donc, et « Compléter la saison », sur TV comme sur le web, ne lançait rien. Seule une suppression que vous demandez retire désormais la surveillance ; dans tous les autres cas, l’épisode redevient un manquant surveillé et recherché. « Compléter la saison » remet aussi sous surveillance les manquants de la saison qu’il demande.

### Un pack sur une saison entamée : remplacer ou compléter, c’est vous qui choisissez

- Sur le web, choisir à la main un pack de saison (ou d’intégrale) alors que des épisodes sont déjà là demande désormais s’il faut seulement compléter les manquants ou remplacer les épisodes présents. Jusqu’ici, le pack remplaçait tout sans rien demander. Sur Android TV, « Compléter la saison » ne télécharge que les manquants et ne touche jamais aux épisodes déjà là.

### Une série ne perd plus ses fichiers au profit d’un homonyme

- « L’Impératrice » et « L’impératrice remariée » se ressemblent assez pour qu’une série puisse emporter les fichiers de l’autre : les épisodes 1 à 6 de la seconde ont perdu leurs fichiers deux fois, les 29 et 30 novembre, alors qu’ils étaient toujours sur le disque. Un fichier rangé dans le dossier qui porte le nom d’une série lui appartient désormais : il ne lui est jamais retiré, et Plex ne le relie plus à une autre série. Les réparations automatiques revérifient la bibliothèque au moment d’agir, sous verrou, et la synchro Plex comme l’import d’un téléchargement n’écrivent plus une copie de la série lue avant d’attendre le réseau ou le disque : ce qui a changé entre-temps (un import, un lien, une surveillance) n’est plus effacé. Un téléchargement récupéré est rattaché à la série dont le titre correspond le mieux, plus à la première dont le titre est contenu dans le sien. Chaque perte de fichier ou de surveillance est maintenant enregistrée avec la tâche et le code qui l’ont faite.

### Un remplacement bloqué laisse à la lecture le temps de finir

- Quand un nouveau fichier ne peut pas encore remplacer l’ancien (fichier utilisé, nom occupé…), les nouvelles tentatives ont lieu 10 min, 1 h puis 3 h après le refus précédent, au lieu de trois essais à 10 min d’intervalle : une lecture en cours a ainsi plus de 4 h pour se terminer avant que le nouveau fichier soit écarté. La file de téléchargement affiche l’heure exacte de la prochaine tentative.

## v1.29.29 — 4 décembre 2026

### Les épisodes diffusés deviennent recherchables

- La synchronisation reclasse un épisode « À venir » en « Manquant » dès que sa date de diffusion est passée, même si TMDb renvoie la même date. Les épisodes encore à venir et les téléchargements en cours gardent leur statut.

## v1.29.27 — 30 novembre 2026

### Plus aucun chemin automatique ne mélange les séries Dragon Ball

- Un audit indépendant a trouvé quatre portes encore ouvertes. Un titre qui commence par une autre série de la famille, suivi d'autres mots (« Dragon Ball Z Remastered », « Dragon Ball Z Kai The Final Chapters », « Super Dragon Ball Heroes Ultra God Mission »), est désormais refusé pour Dragon Ball ou Dragon Ball Z, y compris par la recherche d'intégrale et le remplacement par une meilleure version. Dans un pack, un fichier rangé sous une autre série de la famille n'est jamais placé. La synchro Plex ne relie plus un épisode, sur son seul numéro, à un élément Plex rangé dans le dossier d'une autre série. Une recherche infructueuse ne remet plus en « manquant » un épisode passé en téléchargement entre-temps. « Fusions » est refusé comme « FUSION », et les parties des versions fan, qui couvrent volontairement plusieurs épisodes, ne sont jamais prises pour des compilations.

## v1.29.26 — 30 novembre 2026

### Une sortie d'une autre série Dragon Ball n'est plus prise pour la vôtre

- Le 8 septembre, une saison de « Dragon Ball Super » avait été téléchargée pour Dragon Ball, dont le titre est contenu dans le sien : 13 épisodes de Dragon Ball Super occupaient la saison 2 de Dragon Ball. La protection ajoutée depuis ne jouait que si l'autre série était aussi dans la bibliothèque. Dragon Ball, Z, GT, Super, Kaï, DAIMA, Heroes et Super : Beerus sont désormais reconnues comme des séries distinctes dans tous les cas : une sortie qui porte exactement le nom de l'une n'est jamais prise pour une autre. « Dragon Ball Kai » reste un nom de Kaï.

## v1.29.25 — 30 novembre 2026

### Un épisode rangé selon l'ancienne numérotation retrouve sa place

- Le dossier « Dragon Ball/Saison 1 » contenait S01E14 à S01E26, alors que la saison 1 de TMDb s'arrête à 13 épisodes : ce sont les épisodes 14 à 26, c'est-à-dire S02E01 à S02E13 dans la numérotation de TMDb. Ces fichiers n'étaient rattachés à rien. Un fichier qui prolonge ainsi une saison complète, dans son propre dossier et sans trou dans la numérotation, est désormais rattaché à l'épisode suivant dans l'ordre absolu, s'il est manquant et si aucune autre fiche ne tient ce fichier.

## v1.29.24 — 30 novembre 2026

### Une longue recherche n'efface plus un téléchargement lancé pendant qu'elle tourne

- Une intégrale envoyée pendant la recherche « Intégrale » d'une grande série perdait ses 291 épisodes « en téléchargement » : la recherche réécrivait toute la série depuis la copie lue à son début, ce qui pouvait aussi effacer un import terminé entre-temps. Chaque mise à jour de statut relit désormais la série enregistrée, un épisode déjà en téléchargement n'est plus repassé en recherche ni recherché une seconde fois, et la tâche « Intégrale » s'arrête vraiment quand on l'annule.

## v1.29.23 — 30 novembre 2026

### Les compilations de plusieurs épisodes ne sont plus prises pour un épisode

- La recherche automatique avait pris pour Dragon Ball Z quatre packs « FUSION » (41 Go), où chaque fichier regroupe cinq ou six épisodes à la suite. L'un d'eux, les épisodes 254 à 258, avait été rangé en S09E10 : le « 10 » de « 10bits » avait été lu comme un numéro d'épisode. Les sorties FUSION sont désormais refusées par la recherche automatique des séries ; un fichier qui couvre trois épisodes ou plus n'est plus placé sur un seul épisode, et les mentions techniques d'un nom (résolution, codec, profondeur, audio, année) ne sont plus lues comme un numéro. Un fichier de ce genre déjà importé est retiré tout seul, mis à la corbeille, et l'épisode est de nouveau recherché.

## v1.29.22 — 30 novembre 2026

### Un épisode rangé dans le dossier d'une autre série lui est rendu

- Dragon Ball Z affichait comme disponibles 13 épisodes qui étaient en réalité des fichiers du dossier « Dragon Ball » ; même chose pour Dark Matter (fichiers de « Dark »), Ben 10: Ultimate Alien (« Ben 10 »), Old Rookie (« The Rookie »), Bonne Chance Charlie (« Chance ») et Beauty in Black (« black-ish »). Un épisode lâche désormais seul un fichier rangé dans le dossier qui porte exactement le nom d'une autre série, quand rien ne prouve qu'il est le sien (ni importé par Movviz pour cette fiche, ni rattaché par Plex), sans lancer de téléchargement. Les anthologies (Monster) ne sont pas concernées.

## v1.29.21 — 30 novembre 2026

### Renommer une série d'une seule saison ne l'imbrique plus dans son ancien dossier

- Pour une série dont tous les épisodes sont dans une seule saison, le renommage prenait le dossier « Saison 1 » pour celui de la série et créait le nouveau dossier à l'intérieur de l'ancien : Plex continuait de lire l'ancien nom. Le dossier est désormais remplacé au bon niveau, et un dossier déjà imbriqué de cette façon revient à sa place au renommage suivant.

## v1.29.20 — 30 novembre 2026

### Renommer une version fan la sépare aussi dans Plex

- Le renommage de la bibliothèque donne désormais au dossier d'une version fan son identifiant (« Dragon Ball GT FAN-CUT {tmdb-…} »), comme le fait déjà un nouveau téléchargement : Plex ne la confond plus avec la série officielle. Les dossiers des séries officielles ne changent pas, pour que Plex garde leur historique de visionnage.

## v1.29.19 — 29 novembre 2026

### Paquets Synology et Windows de nouveau publiés

- Les versions 1.29.17 et 1.29.18 n'avaient ni paquet Synology ni installateur Windows : le fournisseur de FFmpeg a remplacé sa version 9.0 par la 9.1 et changé d'adresse, et le nom de fichier écrit en dur n'existait plus. Les deux builds cherchent désormais eux-mêmes la dernière FFmpeg 9.x disponible.

## v1.29.18 — 29 novembre 2026

### Fichier réécrit : la vraie copie sur le disque décide

- Quand deux fiches homonymes avaient importé le même chemin (Dragon Ball Z Kaï Fan-Kai puis officiel), la date d'arrivée désignait la mauvaise : une réécriture garde la date du premier fichier. La fiche gardée est désormais celle dont la taille enregistrée est celle du fichier réellement présent sur le disque.

## v1.29.17 — 29 novembre 2026

### Un fichier n'appartient plus qu'à une seule série

- Plex avait pris le dossier « Dragon Ball GT FAN-CUT » pour le vrai Dragon Ball GT : les 5 épisodes de la version fan apparaissaient comme disponibles sur la fiche officielle. 384 fichiers étaient ainsi comptés par deux fiches à la fois (Spider-Noir et Spider-Man, Dark et Dark Matter, Doctor Who…). Chaque fichier revient désormais tout seul à sa vraie série — celle où Movviz l'a importé, sinon celle que Plex reconnaît — après chaque import, chaque synchro Plex et chaque mise à jour quotidienne, y compris sans Plex ; l'autre fiche le lâche sans lancer de téléchargement. Plex ne peut plus rattacher un fichier importé pour une autre série. Les nouveaux dossiers d'une version fan et de deux séries homonymes portent leur identifiant (« Dragon Ball GT FAN-CUT {tmdb-…} », « Titre (2009) {tmdb-61709} ») : Plex ne les confond plus, et deux homonymes n'écrivent plus dans le même dossier.

## v1.29.16 — 29 novembre 2026

### Plus d'épisode fantôme « manquant »

- Une entrée qu'aucune source ne connaît (« Épisode 98 » en saison 1 de Dragon Ball Z Kai, après 26 épisodes) restait affichée comme manquante et empêchait toute mise à jour de la série. La mise à jour quotidienne des épisodes retire désormais seule ces entrées quand TMDb ne les connaît pas, qu'elles n'ont ni date ni vrai titre et aucun fichier ; une entrée qui porte un fichier n'est jamais retirée.

## v1.29.15 — 29 novembre 2026

### Packs partiels : plus d'épisode bloqué à 99 % ni importé tronqué

- Quand seuls certains fichiers d'un pack sont voulus, écarter un fichier retirait aussi la pièce qu'il partage avec son voisin voulu : l'épisode restait bloqué à 99 %, puis était importé avec sa fin manquante (9 épisodes de l'intégrale Dragon Ball Z Kai). Les fichiers écartés sont désormais retirés avant de sélectionner les voulus, et un fichier presque complet n'est plus accepté qu'après avoir tenté de récupérer les pièces manquantes depuis tout le pack.

## v1.29.14 — 29 novembre 2026

### Intégrales à titres : chaque épisode trouve sa place

- Dans un pack dont les fichiers portent le titre entre guillemets (« Dragon Ball Z Kaï 159 VF ''Tiens Bon Kakarot !…'' … BluRay1080p ! 2015 »), le nom de la série, le numéro et la fin technique cachaient le titre : le moteur se rabattait sur les nombres du nom et rangeait « Le Combat Contre C-18 » en S1E18, et la plupart des fichiers n'étaient même pas téléchargés. Seul le titre entre guillemets est désormais comparé, et les épisodes présents dans une seule version (167 fichiers japonais pour 159 épisodes TMDb) ne décalent plus leurs voisins : sur l'intégrale Dragon Ball Z Kai, les 158 épisodes de la fiche sont remplis dans l'ordre, les 9 épisodes en plus restent de côté.

## v1.29.13 — 29 novembre 2026

### Dragon Ball Z Kai : l'intégrale officielle reste sur sa fiche

- Une release choisie depuis la fiche d'une série officielle qui porte le même nom qu'une version Fan-Kai (« Dragon Ball Z Kai », Toei 2009) était rattachée d'office à la fiche de la version fan : l'intégrale Blu-ray de 159 épisodes partait vers une version de 3 parties. Choisie depuis la fiche officielle, elle y reste ; une vraie version fan garde son rattachement.

## v1.29.12 — 29 novembre 2026

### Android : plus d'écran noir sur les MKV aux pistes écrites en fin de fichier

- Certains MKV (ex. « Le Meilleur Pâtissier » S15E01, muxé par ffmpeg) déclarent leurs pistes à la toute fin du fichier, après la vidéo. Plex et le navigateur les retrouvent ; le lecteur Android ne les voyait pas et avançait sur un écran noir sans son. Le serveur repère désormais ces fichiers en lisant leur début, et les apps Android TV et mobile les lisent par le remux local, sans ré-encoder ni la vidéo ni un son compatible. Si un autre titre arrive sans aucune piste lisible, le lecteur bascule de lui-même sur ce même remux au lieu de rester noir.

## v1.29.10 — 28 novembre 2026

### Séries : un épisode daté dans son nom n'est plus écarté

- Une release qui porte sa date de diffusion (« Le.Meilleur.Patissier.S15E01.26.11.2026… ») était lue comme une série de 2026 et rejetée par le filtre « année » pour une émission commencée en 2012. La date n'est plus prise pour l'année ; une vraie année dans le nom reste vérifiée comme avant.

## v1.29.9 — 26 novembre 2026

### Lire sur… : envoi animé dans le navigateur, écrans retrouvés en passant au Wi-Fi

- Navigateur : comme sur Android, l'écran choisi affiche son étape en direct (« Envoi à… », « Préparation de la vidéo… », « En attente de la lecture… 4 s ») avec une animation ; l'envoi continue si l'on ferme le panneau, et « Lecture lancée » n'apparaît que lorsque l'écran lit vraiment.
- Android : en passant de la 4G au Wi-Fi, les écrans de la maison apparaissent sans redémarrer l'app. La connexion ouverte en 4G resservait en Wi-Fi et le serveur croyait l'appareil hors de chez lui.
- Android : panneau ouvert, la recherche des écrans Google Cast et DLNA repart toutes les 10 secondes.

## v1.29.8 — 25 novembre 2026

### Lire sur… : téléviseurs Samsung et DLNA, Smart View et transfert depuis le lecteur

- Android : le téléphone trouve les téléviseurs DLNA de son Wi-Fi (Samsung, LG, Sony, Philips… sans Google Cast ni app Movviz), même chez un ami. Le téléviseur lit le film directement depuis le serveur, le téléphone ne sert ensuite que de télécommande. S'il refuse le fichier (ancien modèle, 4K/HDR), Movviz bascule tout seul sur une version H.264 1080p ; hors de chez soi, un fichier trop lourd part d'emblée dans cette version.
- Android : Smart View / Miracast : la ligne ouvre la connexion du téléphone ; une fois l'écran connecté, le film s'y affiche en plein écran et le téléphone garde les commandes.
- Android : bouton Caster dans le lecteur : la TV reprend exactement à la position en cours, le téléphone s'arrête et devient la télécommande.
- Android : chaque envoi montre son étape en direct avec une animation, continue même si l'on ferme le panneau, et la recherche des écrans est signalée.
- Google Cast : récepteur aux couleurs de Movviz possible (logo au lancement) avec MOVVIZ_CAST_APP_ID et MOVVIZ_CAST_APP_PUBLISHED=1 ; sans réglage, rien ne change.

## v1.29.7 — 25 novembre 2026

### Lire sur… : hors de chez soi, les écrans proches du téléphone

- L'icône Caster ne propose plus les écrans du salon (Chromecast, téléviseurs DLNA trouvés par le serveur) quand le téléphone ou l'ordinateur est ailleurs : on y voit les écrans proches de l'appareil. À la maison, rien ne change, même en passant par l'adresse publique : le serveur reconnaît l'adresse de la box en la lui demandant directement. Un écran qui lit déjà reste pilotable de partout.

## v1.29.6 — 25 novembre 2026

### Lire sur… : films 4K plus fluides sur un serveur sans carte graphique

- Pour un écran Google Cast qui ne lit pas la 4K (Nest Hub, Chromecast classique), le serveur allège le décodage de la source 4K et encode au plus rapide : c'est le décodage HEVC 4K qui limitait un NAS sans carte graphique, pas l'encodage. L'image envoyée étant réduite, la différence ne se voit pas.

## v1.29.5 — 25 novembre 2026

### Lire sur… : la conversion HDR → SDR suit le réglage du lecteur

- Un film HDR envoyé à un écran Google Cast qui ne lit pas le HDR (Nest Hub, Chromecast classique) n'est plus converti en SDR quand la conversion est désactivée, ou quand le serveur n'est pas assez puissant (même règle que le lecteur : réglage activé et banc d'essai d'au moins 3× le temps réel). Il passe simplement en H.264 8 bits : couleurs un peu plus ternes, mais lecture fluide. Vérifié sur un vrai Nest Hub, où la conversion forcée faisait tourner le NAS à moitié du temps réel.

## v1.29.4 — 25 novembre 2026

### Lire sur… : les écrans Google Cast lisent vraiment vos films

- Un Google Nest Hub refusait tout film 4K (« impossible d'envoyer ») : il ne décode ni le HEVC ni le son E-AC3, et la vidéo lui était envoyée telle quelle. Vérifié sur un vrai Nest Hub. La vidéo est désormais adaptée au modèle de l'écran : copiée telle quelle quand il sait la lire (Chromecast avec Google TV), sinon recodée en H.264 à la bonne taille, avec conversion HDR vers SDR si nécessaire, et le son passe en AAC.
- Un écran qui abandonne la lecture ne marque plus le film « Vu » : la fin n'est retenue que près de la vraie fin.

### Lire sur… : même loin du serveur

- Chez un ami, à l'hôtel, en partage de connexion : le téléphone Android et Chrome (ordinateur et Android) trouvent les Chromecast et écrans Google Cast du réseau où vous êtes, par le SDK Google Cast officiel. Le serveur fournit un lien de lecture sécurisé à son adresse publique et l'écran vient chercher la vidéo lui-même, avec Reprendre et « Vu » enregistrés.
- L'icône « Lire sur un autre appareil » est désormais présente partout : en-tête du navigateur sur téléphone, en-têtes de l'app Android mobile (portrait, paysage), fiche et lecteur.

## v1.29.3 — 25 novembre 2026

### Lire sur… : les écrans du réseau, Chromecast et téléviseurs DLNA

- Le serveur trouve tout seul les Chromecast, Google TV, écrans Nest et téléviseurs compatibles Google Cast, ainsi que les téléviseurs et lecteurs DLNA du réseau local. Ils apparaissent dans la même liste que les apps Movviz, sans rien installer sur l'écran. Une enceinte sans écran n'est pas proposée.
- L'écran va chercher lui-même la vidéo par un lien de lecture à usage unique, valable quelques heures et limité à ce seul fichier. Le DLNA reçoit le fichier tel quel ; le Chromecast reçoit un MP4 remuxé, sans recompression de l'image, avec le son converti seulement s'il ne sait pas le lire.
- La même télécommande pilote ces écrans (pause, reprendre, aller à, arrêter) et la position s'affiche en direct. L'avancement et « Vu » sont enregistrés comme pour une lecture Movviz.
- Les écrans réseau lisent les fichiers de la bibliothèque Movviz ; un titre présent uniquement sur Plex se lance depuis une app Movviz. Le serveur doit être sur le même réseau que les écrans (Docker : réseau « host », sinon il ne voit pas leurs annonces ; recherche désactivable avec MOVVIZ_CONNECT_DISCOVERY=0).

### Lire sur… : plus fiable et conforme

- Nouvelle icône propre à Movviz (écran et lecture) et libellé « Lire sur… » : le logo Cast et le nom AirPlay restent réservés aux commandes de Google et d'Apple. L'icône s'allume seulement pour l'appareil piloté depuis cet écran et clignote pendant l'envoi.
- Android mobile : le bouton est toujours visible sur la fiche, y compris en paysage, sous la barre de navigation. Sans appareil, le panneau explique comment en faire apparaître un.
- Transfert depuis le lecteur : la lecture locale ne se ferme qu'une fois la lecture réellement partie sur l'autre appareil ; sinon elle reprend ici, avec un message.
- Un seul onglet d'un même navigateur reçoit les lectures (plus de double lecture), et fermer un autre onglet ne retire plus l'appareil de la liste. Le lecteur garde ses commandes affichées pendant le choix de l'appareil, et le panneau ne sort plus de l'écran sur téléphone.
- État rapporté exact : un navigateur qui bloque la lecture automatique n'affiche plus « en lecture », et la position ne dérive plus quand l'horloge du serveur est décalée. Une reprise à 0 démarre au début sans demander « reprendre ? ». L'appareil piloté est retrouvé après un rechargement.
- Android TV : la TV n'est proposée que si elle peut vraiment démarrer la lecture (app ouverte, ou ouverture à distance autorisée). Le service d'écoute ne se relance plus tout seul sans l'option, le profil actif est conservé pour une lecture lancée app fermée, et le réglage indique la commande adb sur les boîtiers sans écran « Afficher par-dessus ».
- TV Samsung : un ordre envoyé juste après un redémarrage du serveur n'est plus perdu, la reprise se fait directement à la bonne position, l'état « chargement » s'affiche sur la télécommande, la TV quitte la liste à la déconnexion ou au changement de profil, et elle affiche son vrai modèle.
- Les échanges de Lire sur… ne comptent plus comme de l'activité de l'utilisateur : les tâches de fond (RSS, recherches) ne sont plus retardées par une TV en attente.

## v1.29.2 — 25 novembre 2026

### Caster : lire sur la TV depuis n'importe quel appareil

- Une seule icône Caster, sur le site (ordinateur et navigateur mobile, iPhone compris), dans le lecteur, sur la fiche titre et dans l'app Android mobile. Elle liste tout seul les appareils Movviz du compte prêts à recevoir : app Android TV, TV Samsung, ou un navigateur réglé sur « Recevoir sur cet appareil ».
- Un appui lance le film, ou l'épisode en cours d'une série, sur l'appareil choisi : la TV trouve le fichier, reprend où vous en étiez et enchaîne les épisodes suivants. Le téléphone n'est plus nécessaire ensuite.
- Depuis le lecteur, « Transférer la lecture » continue sur la TV à la seconde près et ferme le lecteur local.
- Le panneau sert de télécommande : barre de progression cliquable, reculer et avancer de 10 secondes, pause, reprendre, arrêter, et ce qui se lit sur chaque appareil, à jour en direct.
- Dans le lecteur web, AirPlay (Safari) et les écrans proposés par le navigateur (Chromecast…) apparaissent dans la même liste quand ils sont disponibles.
- Android TV : nouvelle option « Ouverture à distance » dans les réglages. Movviz reste à l'écoute app fermée, redémarre avec le boîtier et s'ouvre toute seule quand une lecture est envoyée. Android demande pour cela l'autorisation « Afficher par-dessus les autres applications », que la page de réglage ouvre directement.

### Recherche d'intégrale : Dragon Ball Kai et les séries officielles finissant par « Kai »

- Une release comme « Dragon.Ball.Kai.INTEGRALE.MULTi.1080p » était prise pour une version fan Fan-Kai à cause du mot « Kai », rangée d'office en saison 1, puis écartée de la recherche d'intégrale comme simple pack de saison. Le nom d'une intégrale ne reçoit plus de saison qu'il n'indique pas, et seul un vrai numéro de saison dans le nom fait d'une release un pack de saison. Même correction pour Higurashi Kai et les autres titres officiels concernés ; les versions Fan-Kai restent reconnues comme avant.

## v1.29.1 — 24 novembre 2026

### Version UGREEN : le paquet se construit de nouveau

- Le paquet UGREEN (UPK) ne se construisait plus depuis la v1.28.100 : l’outil officiel refuse un numéro de correctif à trois chiffres (« version is invalid »). La nouvelle numérotation 1.29.x repasse sous la limite, et le script garde de plus un garde-fou : au-delà de 99, le vrai numéro passe dans le numéro de build du paquet, qui reste croissant. Aucun changement dans l’application.

## v1.28.179 — 24 novembre 2026

### iPhone : le saut dans le film ne reste plus bloqué

- Après un saut, le flux redémarre avec l’audio quelques instants avant la première image (par exemple un tampon qui commence à 1,4 s alors que la lecture est à 0). Safari sur iPhone et iPad ne franchit pas ce petit trou et restait sur « mise en mémoire tampon » pendant 20 secondes ou plus. Le lecteur franchit maintenant ces petits trous du tampon, au démarrage et pendant la lecture, comme le font hls.js et Shaka Player. Réservé à iPhone et iPad : aucun changement sur les autres navigateurs.

## v1.28.178 — 24 novembre 2026

### Diagnostic iPhone : blocage au saut

- Sur iPhone et iPad, le lecteur garde la trace de ses dernières étapes (saut, chargement, ouverture du flux, premier ajout) et l’envoie à la télémétrie dès qu’une coupure dure plus de 4 secondes, sans attendre sa fin. Cela permet de voir où le saut se bloque. Réservé à Safari : aucun changement sur les autres navigateurs.

## v1.28.177 — 24 novembre 2026

### iPhone : saut dans le film

- Sur iPhone et iPad, quand le film repartait d’une autre position (saut, reprise), le nouveau flux était posé sur la balise vidéo sans détacher l’ancien et Safari restait bloqué. L’ancien flux est maintenant détaché d’abord. Réservé à Safari (ManagedMediaSource) : aucun changement sur les autres navigateurs.
- Diagnostic iPhone : à chaque coupure, la télémétrie enregistre les plages de tampon, l’erreur de la vidéo et son état.

## v1.28.176 — 24 novembre 2026

### iPhone : Dolby Vision reconnu

- Sur iPhone et iPad, Safari lit le Dolby Vision mais Movviz le déclarait non pris en charge et l’affichait comme raison de conversion, alors que la vidéo est seulement copiée dans un conteneur lisible (le MKV n’est pas lu nativement par Safari). Le Dolby Vision est maintenant déclaré quand Safari le confirme.

## v1.28.175 — 24 novembre 2026

### Diagnostic : raison du mode de lecture

- Chaque démarrage de flux serveur enregistre maintenant les raisons du plan de lecture (codec vidéo ou audio non pris en charge, résolution, etc.), dans la télémétrie de `/api/perf` et dans le journal serveur. Cela permet de voir exactement pourquoi un appareil, par exemple un iPhone, demande un transcodage.

## v1.28.174 — 24 novembre 2026

### Lecture : tampon qui ne ralentit plus quand la fenêtre est cachée

- Quand la fenêtre du film est cachée (jeu en plein écran sur l’autre écran, onglet en arrière-plan), le navigateur ralentit les minuteries de la page et le remplissage du tampon pouvait prendre du retard. Les attentes du tampon profond passent désormais par un Web Worker, que le navigateur ne ralentit pas.
- Le lecteur tient en plus un verrou Web Locks pendant la lecture, ce qui empêche le navigateur de geler la page en arrière-plan. Sans effet sur les navigateurs qui ne les gèrent pas.

## v1.28.173 — 23 novembre 2026

### Android : « Vu » enfin transmis au serveur

- Android TV et mobile envoient désormais réellement l’arrêt, la fin d’épisode et les sauts de lecture au serveur : jusqu’ici ces requêtes étaient rejetées par l’application avant de partir, ce qui laissait épisodes et films non vus en quittant le lecteur ou en passant à l’épisode suivant.
- Les échecs d’envoi sont désormais journalisés côté Android TV pour être diagnostiqués.

## v1.28.172 — 22 novembre 2026

### Vu : le seuil de fin suffit

- Un épisode ou un film est marqué vu dès que la lecture atteint son seuil de fin (générique ou dernières secondes), même après avoir avancé dans la barre : la part réellement regardée n’est plus comptée.
- Android TV et mobile ouvrent la session de lecture à la volée si elle manque encore en quittant ou en passant à l’épisode suivant.
- Les lectures déjà arrêtées au-delà du seuil, restées non vues à cause de l’ancienne condition, sont rattrapées une seule fois, avec des garde-fous.

## v1.28.171 — 22 novembre 2026

### Épisodes marqués comme vus

- Passer à l’épisode suivant marque désormais toujours l’épisode quitté comme vu, sur le web comme sur Android TV, même en enchaînant très vite ou juste avant la fin.

## v1.28.170 — 18 novembre 2026

### Navigateur mobile et lecture sur iPhone

- Les fiches s’ouvrent en plein écran en portrait, avec un bouton Retour, une action principale plus large et les jaquettes des saisons. La navigation tient compte des marges de sécurité de l’écran.
- Dans Découverte, le titre de la vedette s’affiche dès le départ et les cartes de plateforme évitent de répéter l’année.
- Sur iPhone, le lecteur essaie ManagedMediaSource pour les flux FFmpeg compatibles. AirPlay est indisponible pendant ce mode de lecture.

## v1.28.169 — 18 novembre 2026

### Lecture sur iPhone et iPad

- Movviz vérifie la prise en charge du HEVC et utilise le marquage MP4 hvc1 pour copier la vidéo compatible. Le moteur peut convertir le flux en H.264 lorsque le profil HEVC est incompatible.

## v1.28.168 — 18 novembre 2026

### Navigateur tactile

- L’accueil défile à nouveau librement après avoir atteint le bas de page. Le raccourci de personnalisation reste accessible sur téléphone et tablette.

## v1.28.167 — 18 novembre 2026

### Navigateur tactile et Android mobile

- L’accueil, Découverte, Mon espace, Téléchargements et le profil rapprochent le navigateur tactile de Movviz Android, avec les logos de plateformes et des fonds sombres.
- Sur navigateur tactile et Android NX Mobile, les saisons s’ouvrent depuis leurs jaquettes. La watchlist affiche davantage de colonnes sur tablette.
- Image dans l’image via les contrôles Safari compatibles, avec une indication lorsque l’app web iOS installée la bloque.

## v1.28.166 — 17 novembre 2026

### Versions fan d’animés (Fan-Kai)

- Relancer le même torrent après un import partiel permet de récupérer les parties manquantes présentes dans le pack tout en conservant les fichiers déjà importés.

### Navigateur mobile et tablette

- Le téléphone affiche le dock Android à quatre onglets et la tablette utilise un rail latéral. « Mon espace » réunit Ma liste, l’historique de lecture et les collections. La recherche propose un onglet Personnes.
- La vedette de l’accueil se balaie au doigt. La file affiche la progression globale, le débit et le temps restant estimé.
- Le favicon mobile et les icônes d’installation PWA reprennent le pictogramme Movviz Android.

## v1.28.165 — 17 novembre 2026

### Versions fan d'animés (Fan-Kai)

- Packs intégrale Fan-Kai : tous les films sont désormais téléchargés et rangés. Ces packs classent les films par saga dans des dossiers « Saison 1 », « Saison 2 »… tout en les numérotant à la suite (Bleach Yabaï : 01 à 04 dans « Saison 1 », 05 à 11 dans « Saison 2 »…) ; le moteur prenait le dossier pour la saison et ne gardait que les films du premier (4 sur 28 pour Bleach Yabai, 7 sur 36 pour Naruto Shippuden Yabai). Le numéro du fichier est maintenant le numéro du film, pour les seules fiches Fan-Kai : les autres séries sont lues comme avant.
- « Yabaï » (avec tréma) est reconnu comme « Yabai » dans les noms de torrents et de fichiers.

## v1.28.164 — 17 novembre 2026

### Versions fan d'animés (Fan-Kai)

- Les fiches Fan-Kai ont leur logo de titre, tiré du pack de métadonnées officiel de Fan-Kai (86 versions sur 101), sur le site, Android TV, Android mobile et Samsung. Un logo dessiné en noir (Death Note Kaï) est affiché en blanc pour rester lisible sur fond sombre ; les logos en couleur restent tels quels. Une version absente du pack garde son titre en texte.

## v1.28.163 — 17 novembre 2026

### Versions fan d'animés (Fan-Kai)

- Android TV et Android mobile affichent les affiches et vignettes Fan-Kai (fiche, liste des films, recherche, propositions, chaîne Movviz de l'écran d'accueil Android TV), comme le site et Samsung.
- Recherche dans les indexeurs : une version fan est cherchée sous le nom de ses torrents, sans le kaieur ni numéro de saison (« Naruto Yabai » et non « Naruto Yabai (Triggerforce) S01 », qui ne trouvait rien), et l'année de l'animé d'origine que porte le torrent (« Naruto.Yabai.2002.INTEGRALE… ») ne l'écarte plus. Quand deux versions ont le même nom, le tag du kaieur (« [Roro] ») range le torrent dans la bonne.

## v1.28.162 — 17 novembre 2026

### Versions fan d'animés (Fan-Kai)

- Les versions fan d'animés du projet Fan-Kai — des montages sans épisodes de remplissage (« Kaï », « Henshū », « Yabai », « FAN-CUT ») — ont désormais leur propre fiche : titre, synopsis, affiches et liste des films, lus sur le wiki Fan-Kai. Elles apparaissent dans la recherche et dans les propositions (en tête des titres similaires de la série d'origine). La série d'origine leur prête son image de fond, ses genres, sa distribution et sa note.
- Un torrent ou un fichier Fan-Kai (« [Odji-san] Death Note Kaï - 03 - Second Kira ») est reconnu, et chaque film est rangé à sa place dans la fiche de la version fan. Un torrent pris dans n'importe quelle recherche d'indexeur, y compris celle de la série d'origine, est lié à la fiche de la version fan, ajoutée à la bibliothèque si besoin. Une version fan et sa série d'origine ne se prennent plus leurs fichiers.
- Le wiki est relu au plus une fois par semaine, en arrière-plan ; TMDb reste la source de toutes les autres fiches.
- Samsung affiche les affiches Fan-Kai ; sur Android TV et Android mobile, les fiches Fan-Kai ont leurs titres et synopsis mais pas encore leurs affiches.

## v1.28.161 — 16 novembre 2026

### Accueil

- « Ajouts récents » ne montre plus que les nouveaux titres : un film à l'arrivée de son fichier, une série à l'arrivée de son premier épisode, même s'ils étaient déjà dans la bibliothèque comme manquants. Un nouvel épisode d'une série déjà présente ne la fait plus entrer ni remonter dans cette rangée : il n'apparaît que dans « Épisodes récemment ajoutés ». Star Academy figurait dans les deux rangées pour un seul épisode arrivé.
- Même règle partout : site (accueil et rangées des pages Films et Séries), Android TV — dont la rangée « Récemment ajouté dans Séries TV », qui commençait par les séries ayant reçu un épisode —, Android mobile et Samsung.

## v1.28.160 — 16 novembre 2026

### Bibliothèque

- Import des packs : quand les fichiers d'un pack ne portent pas de numéro d'épisode, le moteur reprenait la plage du nom du torrent (« S01E10-E19 ») pour chacun d'eux, et Movviz liait alors le premier fichier à tous les épisodes de la plage. Ces épisodes paraissaient disponibles sans l'être et n'étaient jamais recherchés. Seule la saison est désormais reprise du nom du torrent, un fichier numéroté exactement comme l'épisode passe avant une plage, et une plage portée par plusieurs fichiers est ignorée.
- Réparation automatique au démarrage : les épisodes liés au fichier d'un autre épisode de cette façon (51 sur 5 séries) repassent en « manquant ». Aucun fichier n'est supprimé, seuls ces faux liens sont retirés ; l'état d'avant est sauvegardé. Les liens établis par Plex, les vrais doubles épisodes et les fichiers sans numéro ne sont pas touchés.
- Diagnostic des fichiers d'une série : nombre de fichiers distincts derrière les épisodes liés, pour repérer les faux liens.

## v1.28.159 — 16 novembre 2026

### Diagnostic

- Nouvel outil d'administration en lecture seule pour savoir où sont passés les fichiers d'une série : liens actuels, copies enregistrées avant chaque resynchronisation, dossiers sur le disque, corbeille, changements de statut des épisodes et contenu de la fiche Plex.

## v1.28.158 — 16 novembre 2026

### Bibliothèque

- Synchronisation Plex : un épisode absent de la fiche Plex en cours de traitement n'est plus détaché de son fichier tant que Plex connaît toujours cet épisode. Une série présente dans Plex sous deux fiches (une seconde créée pour des fichiers renommés ou retéléchargés) perdait les fichiers de tous les épisodes que la petite fiche ne contenait pas : Naruto Shippuden était passé de 482 fichiers liés à 18, ses épisodes redevenant « manquants ».
- Réparation automatique au démarrage : les fichiers ainsi détachés sont reliés à leur série d'après la copie enregistrée avant chaque resynchronisation — fichiers présents sur le disque, ou épisodes que Plex confirme toujours détenir. L'état remplacé est lui-même sauvegardé.
- Resynchronisation des animés : dernier garde-fou — une resynchronisation qui détacherait un fichier de la série (hors doublon mis de côté ou fichier laissé à la série qui le possède) est refusée, sans rien modifier.

## v1.28.157 — 16 novembre 2026

### Tâches planifiées

- Une tâche planifiée qui ne rend plus la main ne retient plus toutes les tâches lourdes derrière elle. Deux tâches légères restées figées laissaient la réconciliation Plex, l'analyse du disque et sept autres tâches en file d'attente indéfiniment, jusqu'au redémarrage du serveur ; passé 10 minutes sans signe de vie, la file ne les attend plus.
- Diagnostic : quand une opération attend plus d'une minute le verrou d'une série ou d'un film, le journal indique laquelle le retient et depuis quand.

## v1.28.156 — 16 novembre 2026

### Plex

- Ordre des épisodes : quand Plex a recréé une série sous une autre clé (après un renommage de ses fichiers), Movviz la retrouve par ses épisodes, met sa clé à jour et applique l'ordre demandé. 28 séries restaient bloquées sur une clé que Plex ne connaissait plus.

### Bibliothèque

- Resynchronisation des animés : un téléchargement terminé depuis longtemps, encore rattaché à des épisodes déjà disponibles, n'est plus pris pour un téléchargement en cours. Naruto Shippuden et Pokémon, refusés à chaque passage, restaient bloqués à 500 épisodes ; seuls les vrais téléchargements en cours font encore attendre la resynchronisation.

## v1.28.155 — 16 novembre 2026

### Plex

- Ordre des épisodes : une série que Plex refusait de basculer ne bloque plus toutes les suivantes (78 séries restaient en attente) ; celles qui attendent depuis le plus longtemps passent en premier.
- Chaque bascule d'ordre refusée par Plex est désormais expliquée dans le journal de diagnostic (série absente de Plex, ordre non proposé, écriture refusée…), une seule fois par série et par raison.
- « Forcer TMDb » indique précisément ce que Plex a répondu pour la série, y compris quand Plex ne propose pas l'ordre TMDb.

## v1.28.154 — 16 novembre 2026

### Bibliothèque

- Fiche d'un animé : nouveau bouton « Forcer TMDb » (administrateur). La série repasse en numérotation TMDb, ses fichiers sont renommés en conséquence, les « Vu » suivent, et Plex bascule en ordre TMDb pour cette série — tout de suite s'il est joignable, à sa prochaine synchronisation sinon. Le bouton « Resynchroniser avec TVDB » disparaît et plus aucune synchronisation TVDB automatique ne s'applique à la série (passage de nuit, synchronisation des épisodes, resynchronisation de tous les animés). Un second clic lève le choix.
- La saison 0 porte le même nom partout (« Épisodes spéciaux ») au lieu de « Saison 0 » sur certaines séries.

### Performances

- Synchronisation Plex : elle n'interroge plus le disque pour chaque épisode de chaque série rapportée par Plex (serveur figé par à-coups après un renommage massif) ; seuls les épisodes qui en ont réellement besoin sont vérifiés.

## v1.28.153 — 15 novembre 2026

### Bibliothèque

- Synchronisation TVDB des animés : les noms de saisons ne s'affichent plus en japonais. Quand TVDB n'a pas traduit un nom d'arc en français, c'est le nom anglais qui est pris, sinon « Saison N » ; un nom en japonais déjà enregistré est remplacé à l'affichage tout de suite, sur toutes les plateformes, et corrigé dans la bibliothèque à la resynchronisation suivante.

## v1.28.152 — 15 novembre 2026

### Bibliothèque

- Resynchronisation des animés : une copie non liée d'un épisode qui occupait le nom qu'un fichier devait prendre s'écarte sous « … (doublon) », sans être supprimée, au lieu de laisser ce fichier et tous ceux qui le suivaient sous leur ancien numéro (Saint Seiya : 7 fichiers restés mal nommés).
- Un clic sur la resynchronisation termine aussi les renommages qu'un passage précédent avait dû laisser ; un fichier contenant plusieurs épisodes n'est jamais renommé.
- Plex n'est plus jamais basculé sur un ordre d'épisodes que les noms de fichiers ne suivent pas : l'ordre demandé est retiré tant que le renommage est incomplet, et c'est toujours l'ordre réel de la série qui est demandé.

## v1.28.151 — 15 novembre 2026

### Performances

- Serveur figé par à-coups de 1 à 4 s pendant les tâches de fond : quand deux modifications de la bibliothèque se suivaient de près, le fichier des séries (25 Mo) était relu et redécodé en entier au lieu d'être servi depuis la mémoire. La bibliothèque n'est plus jamais relue du disque à cause de ses propres écritures.
- Analyse des fichiers (ffprobe) : plus aucune lecture disque bloquante sur les fichiers vidéo, recherche instantanée dans les analyses déjà faites, une seule écriture de bibliothèque par série, et les analyses sont enregistrées par lots au lieu d'une réécriture complète à chaque fichier.
- Resynchronisation des animés : un fichier renommé ou renuméroté garde son analyse ffprobe, il n'est plus ré-analysé au passage suivant.
- Diagnostic : /api/perf indique désormais la taille des structures gardées en mémoire, relevée toutes les 30 minutes, pour repérer ce qui grossit avec le temps.

## v1.28.150 — 15 novembre 2026

### Bibliothèque

- Resynchronisation des animés : la numérotation TVDB n'est retenue que si elle peut accueillir tous les fichiers. Quand TVDB et TMDb se contredisent sur une série (Saint Seiya : TVDB tasse 41 épisodes dans l'année 1988 là où TMDb les étale jusqu'en avril 1989, et 11 épisodes de l'arc Poséidon restaient hors catalogue), la série garde ou retrouve la numérotation TMDb, ses fichiers sont renommés en conséquence et Plex rebascule en ordre TMDb.

## v1.28.149 — 15 novembre 2026

### Bibliothèque

- Animés : la saison 0 (épisodes spéciaux) retirée par la resynchronisation de la v1.28.147 quand les spéciaux sont désactivés est remise en place automatiquement au démarrage, telle qu'elle était, fichiers compris ; un fichier de saison 0 n'est plus jamais laissé de côté.
- Resynchronisation : un fichier qu'une autre série de la bibliothèque possède et qui porte un autre titre n'est plus rattaché à la série (Saint Seiya prenait les 39 fichiers de The Lost Canvas pour les siens) ; ses propres fichiers reprennent leur place, sans rien mettre à la corbeille.

### Interface

- Fiche série sur téléphone (375 px) : les titres d'épisodes s'affichent en entier sur deux lignes au lieu d'être coupés après quelques lettres, et les boutons d'une saison tiennent sur une ligne sans déborder.

## v1.28.148 — 15 novembre 2026

### Bibliothèque

- Animés en numérotation TVDB : les fiches (web, Android TV, Android mobile et Samsung) affichent désormais les saisons et épisodes de la bibliothèque — noms d'arcs TVDB, bon nombre d'épisodes — au lieu de ceux de TMDb ; vignettes, résumés et durées sont ceux de l'épisode TMDb diffusé le même jour, jamais d'un autre épisode portant le même numéro. Même correspondance pour les vignettes de « Continuer à regarder » et pour les « Vu » importés de Netflix, de LifeHub ou dictés à l'assistant.
- La réparation manuelle des saisons TMDb rend la série à la numérotation TMDb et y rebascule l'ordre Plex.
- Resynchronisation avec les épisodes spéciaux désactivés : une saison 0 déjà présente est conservée telle quelle au lieu d'être retirée.
- Resynchronisation : les « Vu » de chaque profil suivent leur épisode quand il change de numéro (date d'origine conservée), y compris ceux restés sur l'ancienne numérotation TMDb après une resynchronisation précédente ; sans Plex et sans jamais écraser un choix fait à la main.

## v1.28.147 — 15 novembre 2026

### Bibliothèque

- Animés — « Resynchroniser avec TVDB » réécrit. Chaque fichier est désormais placé sur l'épisode qu'il est vraiment : son numéro est lu dans les deux numérotations (TMDb et TVDB) et converti par date de diffusion. Les séries où les deux numérotations s'étaient mélangées (Blood+, Dragon Ball GT et Super, Yu-Gi-Oh! GX, Jujutsu Kaisen, Tokyo Revengers, Re:ZERO…) ne listent plus chaque épisode deux fois ; la copie en double d'un même épisode part dans la corbeille séries, seulement quand les deux placements sont prouvés.
- Resynchronisation : plus rien n'est perdu au passage — liens Plex, épisodes non suivis, fichiers et saisons annoncées par TMDb restent ; une série saine n'est plus jamais réorganisée, seuls ses titres sont rafraîchis. Un instantané de la série est enregistré avant chaque écriture.
- TVDB : les épisodes au-delà du 500ᵉ sont enfin lus (Pokémon s'arrêtait à la saison 8, Naruto Shippuden perdait ses derniers épisodes).
- TVDB : une série sans identifiant TVDB n'hérite plus de la structure d'une autre (Saint Seiya – The Lost Canvas recevait les 12 saisons de toute la franchise, New Panty & Stocking celles de la série de 2010), et les saisons de franchise que TMDb sépare (Hadès, Omega, Shaman King Flowers…) ne sont plus ajoutées à la série d'origine.
- Après la resync, seuls les fichiers replacés sont renommés d'après leur nouveau numéro, dans le dossier de saison déjà existant (sous-titres compris, jamais d'écrasement, aucun fichier sans numéro touché). Marquée en numérotation TVDB, la série n'est plus jamais recassée par la synchro quotidienne TMDb : la synchro quotidienne fait elle-même le travail du bouton (nouveaux épisodes, fichiers replacés et renommés quand TVDB renumérote, bascule de l'ordre Plex) ; seule une série contenant des copies en double attend un clic, qui seul les met à la corbeille. TVDB injoignable : rien n'est modifié.
- Plex (facultatif) : les épisodes Plex sont rattachés par fichier et non plus par numéro, les liens suivent donc l'épisode après une resync. L'ordre des épisodes de la série est ensuite basculé sur TVDB (ou TMDb) dans Plex, avec les seules valeurs que le serveur déclare, et vérifié après coup ; Plex hors ligne, c'est appliqué à la synchro suivante.
- Animés déjà dans la bibliothèque : nouvelle tâche planifiée « Alignement des animés sur TVDB (fichiers et ordre Plex) », chaque nuit entre 3 h et 6 h — chaque anime passe en numérotation TVDB, ses fichiers sont replacés et renommés, puis l'ordre Plex est basculé (sans jamais rien mettre à la corbeille). Le bouton Réglages › Plex, métadonnées et imports › Anime › « Resynchroniser tous les animes » fait la même chose à la demande, doublons compris, applique aussitôt l'ordre Plex et explique en clair chaque série laissée de côté.

## v1.28.146 — 14 novembre 2026

### Affichage

- Refuser la proposition d'alléger les effets ne la reporte plus que de 24 heures, au lieu de 30 jours. Les refus déjà enregistrés suivent la même règle.

## v1.28.145 — 14 novembre 2026

### Affichage

- Le « Mode fluide » devient « Effets visuels », avec trois niveaux par appareil : Complet, Équilibré et Fluide. Équilibré garde les bandes-annonces (Hero, fiche, survol des cartes) et la rotation du Hero, mais coupe les animations et le halo lumineux.
- Quand un appareil peine, Movviz propose d'abord le niveau Équilibré, puis le niveau Fluide seulement si cela ne suffit pas.
- La fenêtre « Quoi de neuf » se ferme avec la touche Échap.

## v1.28.144 — 13 novembre 2026

### Première installation

- Assistant repensé : logo Movviz, progression lisible (« Étape 2 sur 8 », nom de l'étape, barre), étapes déjà passées cliquables, et chaque étape s'ouvre en haut de page.
- Un seul bouton pour avancer : « Passer » et « Suivant » faisaient la même chose. Les étapes facultatives sont signalées.
- Nouvelle étape « Matériel principal » : un clic règle le format et la taille des fichiers dès le premier téléchargement.
- Dossiers de téléchargement : « Suivant » enregistre lui-même les dossiers modifiés au lieu de bloquer.
- Compte : règles de l'identifiant et du mot de passe affichées d'emblée, mot de passe affichable, champs étiquetés.
- Indexeurs : une phrase en clair explique à quoi ils servent.
- Écran final : état réel de l'installation (indexeurs, moteur de téléchargement, Plex) et raccourcis vers les réglages à personnaliser ensuite.

## v1.28.143 — 13 novembre 2026

### Bibliothèque

- Le saut à une lettre de l'index A-Z est immédiat, même vers la fin de l'alphabet : la page ne crée plus que les cartes proches de l'écran, au lieu de toutes celles qui précèdent la lettre visée.
- Page beaucoup plus légère sur les grandes bibliothèques (environ cinq fois moins d'éléments), et qui ne s'alourdit plus à mesure qu'on défile.
- Index A-Z avec loupe : les lettres proches du pointeur se soulèvent et une goutte affiche en grand la lettre visée. Le clic valide cette lettre où que soit la souris dans la zone — barre, lettre soulevée ou goutte.

## v1.28.142 — 13 novembre 2026

### Android TV

- Au lancement, la page d'accueil a toujours un élément sélectionné (« Voir la fiche ») : le focus restait caché sur une rangée plus bas et le premier appui partait de là.
- Un titre sans liaison Plex que l'appareil ne sait pas décoder est maintenant converti par le serveur (H.264 1080p) au lieu de finir sur une erreur.
- Page d'une saison : un épisode entamé est proposé en premier (« Reprendre l'épisode 5 »), avant le premier épisode non vu.
- Après « Retirer de la reprise », le focus passe à la carte qui prend la place de celle retirée.
- Rangée « Play Next » de Google TV : plus de carte en double, et la carte d'un épisode ouvre bien la fiche de sa série.
- Connexion Plex : Retour ferme le panneau du code au lieu de quitter l'application ; « Annuler » arrête vraiment l'attente (le bouton restait inerte jusqu'à 2 minutes) ; un échec ne reste plus caché derrière le panneau ; boutons lisibles au focus.
- Page de profil : le focus revient après « Réessayer », et un profil sans activité reste accessible depuis la barre latérale.

### Lecture

- « Continuer à regarder » : un même épisode lu depuis deux applications n'apparaît plus qu'une fois, avec sa position la plus récente — la fiche et la page de saison annonçaient deux temps de reprise différents.

### Android mobile

- Une série ne disparaît plus un instant de « Récemment ajouté » quand on ouvre sa fiche.

## v1.28.141 — 12 novembre 2026

### Android TV

- Retour d'une fiche : on revient sur la carte d'où l'on venait — accueil (toutes les rangées, « Continuer à regarder » comprise), Bibliothèque, Découverte et page d'une plateforme. Le focus retombait sur une autre rangée ou sur le premier bouton de l'écran.
- Une série ne disparaît plus un instant de « Récemment ajouté dans Séries TV » quand on ouvre sa fiche.
- « Continuer à regarder » : le menu « Retirer de la reprise » (appui long sur OK) reste ouvert quand on relâche la touche, et le premier OK après « Annuler » ouvre de nouveau la fiche.
- Lecteur : Gauche/Droite reculent/avancent de 10 s même barre masquée ; la barre reste affichée en pause ; l'heure de fin s'affiche sous l'horloge ; les boutons sont lisibles au focus (blanc, icône noire) ; le menu audio/sous-titres garde le focus et le rend au bouton qui l'a ouvert ; les touches Sous-titres, Langue audio et Saut de la télécommande sont prises en charge ; une touche Suivant ou Lecture maintenue n'agit plus en boucle.
- Lecteur, écran d'erreur : bouton lisible, Retour quitte au premier appui, et message exact quand le serveur ne peut pas convertir une vidéo que l'appareil ne décode pas.
- Carte « Téléchargements en cours » lisible au focus ; champ d'adresse du serveur visible au-dessus du clavier à la première connexion.

## v1.28.140 — 12 novembre 2026

### Gestion

- Statistiques : les vues Plex viennent maintenant de l'historique de tout le serveur Plex, comme Tautulli. Les comptes Plex qui ne sont liés à aucun utilisateur Movviz (invités, profils) apparaissent désormais avec leur nom, dans les totaux, le classement des utilisateurs et le filtre. Si Plex est injoignable, la page retombe sur le journal local.

## v1.28.139 — 12 novembre 2026

### Gestion

- Nouvelle page « Statistiques » dans Gestion (administrateurs) : sessions en direct Plex et Movviz côte à côte, puis lectures par jour, jour de semaine et heure, temps de visionnage, films, séries et utilisateurs les plus actifs, plateformes, modes de lecture et dernières lectures — filtrables par période, source et utilisateur. Une vue Plex qui reprend une lecture Movviz n'est comptée qu'une fois. Les lectures Movviz enregistrent désormais l'appareil, le mode de lecture et la durée réellement vue (l'historique Plex ne fournit pas ces détails).

## v1.28.138 — 12 novembre 2026

### Interface

- Découverte › Tout : films et séries s'affichent en même temps et alternent une carte sur deux dans les carrousels et dans « Voir tout » (les séries ne finissent plus au fond de la rangée). Aucune attente de plus : la page n'attend que la première réponse des deux types, déjà préparés en arrière-plan par le serveur.

## v1.28.137 — 12 novembre 2026

### Interface

- Bibliothèque : les 10 premières rangées s'affichent en priorité à l'ouverture de la page, le reste du premier lot se charge ensuite par petits paliers en arrière-plan — plus d'attente avant de voir les affiches.

## v1.28.136 — 12 novembre 2026

### Téléchargements

- Nettoyage des doublons : la fusion garde désormais le fichier le plus récent sous le nom propre et supprime le moins récent, puis la bibliothèque est repointée sur ce qui reste. Un fichier récent ne bloque plus ni la suppression ni la fusion.
- Nettoyage des doublons : nouveau bouton « Lier » — un fichier « (n) » seul, que personne n'utilise, prend son nom propre et est rattaché au film ou à l'épisode correspondant qui n'a pas de fichier (aucune correspondance sûre : le fichier n'est pas touché).
- Nettoyage des doublons : nouveau bouton « Tout résoudre » — à la fin il ne reste plus aucun « (n) ». Un « (n) » utilisé sans original reprend le nom propre et la bibliothèque suit ; un fichier seul sans film ni épisode correspondant reprend au moins son nom propre.

## v1.28.135 — 12 novembre 2026

### Téléchargements

- Nettoyage des doublons : nouveau bouton « Fusionner » pour un fichier « (n) » utilisé par la bibliothèque dont l'original existe aussi — le « (n) » prend le nom propre, l'ancien fichier est supprimé et la bibliothèque est mise à jour (l'original est d'abord mis de côté, remis en place en cas d'échec ; refusé si l'original est plus récent ou si un import est peut-être en cours).
- Nettoyage des doublons : une année de film « (2026) » n'est plus prise pour un compteur « (2) » — seuls les suffixes de 1 à 3 chiffres sont des doublons.

## v1.28.132 — 12 novembre 2026

### Téléchargements

- Un fichier téléchargé dont le nom final est déjà pris n'est plus déposé en « Nom (2).mkv » à côté de l'ancien dans le dossier de la série : il attend dans un dossier d'attente caché (`.movviz-incoming`), hors de la vue de Plex, puis la bibliothèque l'installe sous le bon nom une fois l'ancien remplacé. Version supplémentaire et placement Bleach inchangés.
- Plus de « fichier incomplet » à 100 % : l'intégrité du téléchargement est déjà garantie par les empreintes des morceaux du torrent, la taille annoncée n'est plus un motif de refus. La taille réellement posée sur le disque fait foi.
- Purge planifiée du dossier d'attente (au démarrage puis toutes les 6 h) : les fichiers sans destination, abandonnés ou orphelins sont supprimés après 24 h ; un import encore attendu est gardé jusqu'à 30 jours. Rien n'est jamais supprimé en dehors de ce dossier.
- Un épisode dont le nouveau fichier est abandonné revient à « manquant » au lieu de rester bloqué en téléchargement, et la carte du torrent écarté disparaît. Le message de refus indique désormais les deux tailles (disque et attendue).
- Nouveau nettoyage des doublons dans Réglages > Fichiers > Maintenance : recherche des fichiers « (2) », « (3) »… laissés sur le disque, avec suppression sûre (jamais un fichier utilisé ou récent).

## v1.28.131 — 11 novembre 2026

### Diagnostic

- Nouvelle route admin `/api/diagnostic/cpu-profile?seconds=20` : profil du processeur du serveur web sur 5 à 60 secondes, avec les fonctions qui occupent le plus de temps. Sert à trouver ce qui sature le serveur, sans le redémarrer.

## v1.28.130 — 11 novembre 2026

### Lecture

- Sous-titres : quand les contrôles du lecteur sont affichés (souris, pause, menu ouvert), les sous-titres remontent au-dessus de la barre au lieu de passer dessous, puis redescendent quand les contrôles disparaissent.

## v1.28.129 — 11 novembre 2026

### Lecture

- Revenir en arrière longtemps après le début de la lecture n'affiche plus « Ton navigateur ne sait pas décoder le codec » : la session de lecture expirait au bout de 5 minutes quand ffmpeg avait déjà fini le fichier, et le saut recevait un 404. Elle reste maintenant ouverte, et si elle a malgré tout disparu, la lecture est relancée à l'endroit cliqué.
- Ce message ne s'affiche plus que si le fichier n'a jamais pu être lu à l'écran.

## v1.28.128 — 11 novembre 2026

### Lecture

- Barre de progression : après un clic, le curseur reste sur l'endroit cliqué pendant le rechargement au lieu de revenir à l'ancienne position, et la barre grise du tampon ne saute plus.
- Une coupure de l'ancien flux provoquée par un clic ne relance plus la lecture à l'ancienne position : le dernier clic gagne toujours.
- Tampon : 60 secondes gardées derrière la lecture au lieu de 20, pour que les petits retours en arrière soient instantanés.

## v1.28.127 — 11 novembre 2026

### Téléchargements

- Bouton « télécharger sans restriction » réservé aux admins, sous forme d'icône seule (flèche et cadenas ouvert), sur les fiches film, série et épisode d'Android TV, Android mobile et Samsung : il relance la recherche en ignorant les mots interdits (une VOSTFR par exemple).
- Le fichier ainsi téléchargé n'est plus rejeté à l'import pour un mot interdit, et les recherches automatiques continuent d'appliquer la règle.

### Lecture

- Statut « Vu » : la part du contenu réellement lue exigée passe de 85 % à 40 %. Un épisode dont le récap et l'intro sont passés, regardé jusqu'à son générique, restait « non vu ». Les épisodes déjà dans ce cas sont repris une fois au démarrage.

## v1.28.126 — 11 novembre 2026

### Correctif

- Retour au code de la 1.28.124 (fiabilisation du statut « Vu »), republié sous le numéro 1.28.126 ; le bouton « Sans restriction » ajouté par la 1.28.125 est retiré.

## v1.28.124 — 11 novembre 2026

### Lecture

- Statut « Vu » plus fiable : le seuil fixe (80 % pour un épisode, 5 minutes avant la fin pour un film) est remplacé. Un contenu passe vu au début de son générique de fin quand un marqueur existe (Plex ou TheIntroDB), y compris pour les épisodes ; sinon lorsqu'il reste au plus 3 % de la durée (entre 30 et 90 secondes) et qu'au moins 85 % du contenu a réellement été lu.
- « Épisode suivant » et « Passer le générique » marquent immédiatement le contenu comme vu, films compris (web, Android TV, Android mobile, Samsung).
- Sans marqueur, un épisode peut reprendre la durée de générique sur laquelle les autres épisodes de sa saison s'accordent.
- Se déplacer dans la barre de progression jusqu'à la fin ne marque plus un contenu comme vu.
- Un contenu vu reste vu : relecture, remise à zéro de la progression ou arrivée tardive de marqueurs ne retirent plus le statut. Seuls « Marquer comme non vu » dans Movviz ou le même geste dans Plex le retirent ; une simple divergence avec Plex ne l'efface plus.

## v1.28.123 — 11 novembre 2026

### Performances

- Premier chargement après une longue pause : l'accueil ne reste plus bloqué pendant que les affiches arrivent. Les images récemment affichées sont gardées en mémoire (96 Mo au plus) au lieu d'être relues sur le disque à chaque fois, et une image déjà présente ne coûte plus qu'une seule lecture.
- L'accueil et les rangées ne sont recompressés que lorsque leur contenu a changé ; sinon les mêmes octets sont renvoyés tels quels.
- Les lectures disque, la compression et la résolution de noms disposent de 16 fils d'exécution au lieu de 4 (Docker, Linux, Synology natif), pour qu'une rafale d'images ne retarde plus les autres appels.

## v1.28.122 — 10 novembre 2026

### Sécurité

- Connexion : après plusieurs échecs répétés, les nouvelles tentatives sont bloquées quelques minutes (par pseudo et par adresse). Une connexion réussie du premier coup n'est jamais ralentie.
- Le cookie de session n'est plus envoyé qu'en HTTPS quand Movviz est joint en HTTPS.
- Droits des comptes : un utilisateur peut demander un titre ; un utilisateur dont les demandes sont acceptées automatiquement peut en plus relancer la recherche d'un film, d'une saison ou d'un épisode manquant. Remplacer un fichier existant, choisir une release à la main, optimiser ou gérer les versions est réservé aux administrateurs. Les boutons correspondants ne s'affichent plus pour les comptes qui n'y ont pas droit, sur le web, Android TV, Android mobile et Samsung.
- Les identifiants d'un indexeur ne sont plus envoyés que vers le site de cet indexeur lors d'un téléchargement manuel.
- Les fiches personne, collection, saison, les genres, les tendances et le catalogue d'indexeurs exigent désormais une session valide.
- Le résolveur Cloudflare n'écoute plus que sur la machine elle-même (`MOVVIZ_RESOLVER_HOST` permet de rouvrir l'écoute).
- Inscriptions limitées à 20 par heure et par adresse.

## v1.28.121 — 10 novembre 2026

### Lecteur

- Aperçus de la barre de progression : planches de 5×5 vignettes (4 min de film) au lieu de 10×10. La première planche est prête beaucoup plus vite et la zone survolée est reprise toutes les 25 vignettes au lieu de 100, ce qui évitait d'attendre plusieurs minutes sur un serveur chargé.
- Priorité disque de la préparation : « au mieux, le plus bas » au lieu de « inactif », qu'un flux de lecture continu sur le même disque affamait complètement.
- L'adresse des planches porte désormais leur grille (révision) : une planche refaite avec une autre taille n'est plus confondue avec l'ancienne dans le cache du navigateur. Les préparations partielles en 10×10 repartent de zéro, les complètes restent valables.
- La durée moyenne d'extraction d'une vignette est mesurée et conservée avec les planches, pour pouvoir diagnostiquer un serveur lent.

## v1.28.120 — 10 novembre 2026

### Lecteur

- Aperçus de la barre de progression : plus besoin d'attendre la fin de la préparation. Chaque planche de 100 vignettes est publiée dès qu'elle est prête et sert tout de suite au survol ; le reste s'ajoute au fil de l'eau.
- La préparation commence par la zone regardée (reprise de lecture, ou endroit survolé) puis continue avec le reste du film, et suit les sauts du spectateur.
- Une préparation interrompue (transcodage qui démarre, redémarrage du serveur) reprend là où elle s'est arrêtée : les planches déjà prêtes ne sont pas refaites. Un fichier remplacé repart de zéro.

## v1.28.119 — 10 novembre 2026

### Profil

- Photo de profil : la taille maximale passe de 2 à 6 Mo, et une fenêtre de recadrage rond (glisser, pincer, molette ou curseur de zoom) s'ouvre avant l'envoi, sur le web et dans l'application Android mobile. L'image envoyée est un carré 512×512 léger ; un GIF animé est envoyé tel quel.

## v1.28.118 — 10 novembre 2026

### Lecteur

- Aperçus de la barre de progression : la préparation n'est plus bloquée par n'importe quelle lecture mais seulement par un transcodage vidéo (la charge qui coupe la lecture). Pendant une lecture en copie de la vidéo elle tourne en priorité minimale avec de longues pauses, ce qui permet d'avoir l'aperçu du film regardé ; elle s'arrête dès qu'un transcodage démarre.
- La préparation démarre dès l'ouverture du lecteur quand Plex n'a pas d'aperçu pour le fichier (au lieu du premier survol).
- Tâche « Aperçus de la barre de progression » : toutes les 30 min, de 2 h à 7 h par défaut (modifiable dans Réglages → Tâches planifiées).

## v1.28.117 — 10 novembre 2026

### Plex

- Réglages : l'état de Plex affiche « Injoignable » quand le serveur ne répond pas, au lieu de « Connecté » (qui voulait seulement dire qu'une liaison existe) ; le test de connexion ne bloque plus au-delà de 6 secondes.
- Reprendre : un film jamais vu par Plex (sans clé Plex) apparaît bien dans la rangée « Reprendre » après une lecture, comme les épisodes.

## v1.28.116 — 10 novembre 2026

### Lecteur

- La lecture passe toujours avant la préparation des aperçus de la barre de progression : plus aucune génération tant qu'une lecture est en cours (même demandée par un survol), arrêt immédiat de ffmpeg dès qu'une lecture démarre, priorité disque minimale sous Linux. L'aperçu se prépare quand le serveur est au repos.

## v1.28.115 — 10 novembre 2026

### Lecteur

- Aperçus de la barre de progression : pour un fichier lié à Plex dont le chemin enregistré est celui que Plex voit (invisible depuis le conteneur), la génération échouait aussitôt et l'aperçu restait « en préparation ». Elle utilise maintenant la même résolution de fichier que la lecture (correspondances de chemins Plex → Movviz, version principale du film).

## v1.28.114 — 10 novembre 2026

### Lecteur

- Aperçus de la barre de progression : plus de rond qui tourne sans fin quand Plex est arrêté. Les planches de Movviz passent en premier et Plex n'est plus qu'un appoint ; après 2 échecs de Plex (404 ou erreur serveur) le lecteur prépare les planches lui-même, avec le message « Aperçu en préparation… ». Au plus 2 générations en même temps, un échec est mémorisé 30 min avec sa raison.

## v1.28.113 — 10 novembre 2026

### Lecteur

- Aperçu au survol de la barre de progression pour les films et épisodes sans lien Plex (ou pour lesquels Plex n'a pas préparé d'aperçu) : Movviz génère lui-même des planches de vignettes avec ffmpeg, un fichier à la fois, un seul thread, priorité minimale, en pause pendant une lecture. Tâche planifiée « Aperçus de la barre de progression » et interrupteur dans Réglages > Analyse technique.

## v1.28.112 — 10 novembre 2026

### Interface

- Les petits logos sur les cartes sont maintenant agrandis comme prévu (la mesure était bloquée par le CDN TMDb), sans que les grands logos ne prennent plus de place : la hauteur est plafonnée à environ 36 % de la carte.
- Les logos qui manquaient au premier chargement (ex. rangée « L'ambiance de Noël ») ne sont plus mémorisés comme « sans logo » quand TMDb ne répond pas : ils réapparaissent sans devoir actualiser.

### Téléchargements

- « Relancer le torrent » ne fait plus disparaître un téléchargement en cours : il est remis en file avec sa série ou son film, sa priorité et son épisode visé.
- Le moteur journalise désormais les erreurs de tracker et les « aucun pair » (une fois par torrent et par 30 min) pour diagnostiquer les torrents bloqués à 0 pair.

## v1.28.111 — 10 novembre 2026

### Bibliothèque

- Séries : un 4e bouton (cloche barrée) sur chaque saison permet à un admin de ne plus la suivre, pour qu'elle ne se télécharge plus automatiquement. La saison passe en « Non suivie » (nom grisé, bouton ambre) et la cloche pleine la ré-active. Les épisodes déjà téléchargés restent intacts.

## v1.28.110 — 10 novembre 2026

### Lecteur

- Android mobile : dans la fenêtre flottante, l'image n'est plus zoomée, et en revenant en plein écran elle ne reste plus toute petite au centre. La vidéo reprend sa taille dès que la fenêtre change.

## v1.28.109 — 10 novembre 2026

### Lecteur

- Android mobile : quitter l'application en pleine lecture (bouton Accueil) laisse désormais la vidéo dans une fenêtre flottante au-dessus du launcher, avec un bouton Pause/Lecture. Toucher la fenêtre rouvre le lecteur à la même seconde ; la fermer met en pause et enregistre la position.

## v1.28.108 — 9 novembre 2026

### Performances

- Le serveur ne se fige plus toutes les 30 minutes environ : la synchronisation Plex ne relit plus à chaque passage le cache TMDb de 700 Mo (13 à 28 s de calcul et autant de mémoire sur le NAS), ce qui bloquait l'application jusqu'à plusieurs dizaines de secondes.

## v1.28.107 — 9 novembre 2026

### Lecteur

- Android mobile : quand le son n'est pas décodable par le téléphone (DTS…), le déplacement de 10 s ne ramène plus au début du film. Position, durée, reprise et barre de progression suivent désormais le flux ffmpeg, comme sur Android TV.
- Android mobile et TV : un film non lié à Plex n'est plus lu sans son. La sonde ffprobe du serveur fournit les codecs et la durée, et le remux ffmpeg lit le fichier local, avec le son ré-encodé quand le téléphone ne le décode pas.

## v1.28.106 — 9 novembre 2026

### Téléchargements

- Un pack (saison, intégrale) n'est plus bloqué en « Import en attente · fichier incomplet » à cause d'un seul fichier : si l'un d'eux a été remplacé depuis son import (autre release choisie à la main), il est écarté et les autres épisodes du pack sont importés. Le message exact de chaque refus de remplacement est désormais conservé pour le diagnostic.

## v1.28.105 — 9 novembre 2026

### Lecteur

- L'épisode suivant démarre au début : lancé après « Reprendre », il héritait du point de reprise de l'épisode précédent (4:25 devenait 4:31 sur l'épisode suivant) et sautait donc son intro. La demande de lecture de l'épisode suivant ne reprend plus ce point, et le lecteur ignore un point de reprise explicite quand on lui demande de commencer au début.

## v1.28.104 — 9 novembre 2026

### Lecteur

- Trois réglages de profil, désactivés par défaut et communs à toutes les plateformes (bureau, Android TV, Android mobile, Samsung) : « Passer l'intro automatiquement », « Passer le générique automatiquement » (s'il dure jusqu'à la fin, l'épisode suivant démarre, comme le bouton) et « Épisode suivant automatiquement ». Chaque marqueur n'est sauté qu'une fois, un retour arrière à la main ne le fait pas resauter.
- Changement de comportement : l'épisode suivant ne démarre plus seul à la fin d'un épisode tant que le réglage n'est pas activé. Le lecteur reste sur la fin avec le bouton « Épisode suivant » (bureau, Android) ; sur Samsung il se ferme comme après le dernier épisode.

## v1.28.103 — 9 novembre 2026

### Bibliothèque

- Fenêtre « Intégrale » de la fiche série, sans bouton de plus : « Télécharger la meilleure » en haut (la première release de la liste, triée par score), la liste complète dessous pour choisir à la main, et une case « Remplacer aussi les épisodes déjà présents », cochée par défaut. Décochée, seuls les épisodes manquants sont visés.
- Une série déjà complète (par exemple remplie de mauvais fichiers) propose maintenant des intégrales : en mode remplacement, la couverture est jugée sur tous les épisodes suivis, spéciales exclues, et non plus seulement sur ceux qui manquent.

## v1.28.102 — 9 novembre 2026

### Bibliothèque

- Une release choisie à la main remplace maintenant ce qui existe déjà : saison ou intégrale, tous les épisodes concernés sont visés (et plus seulement ceux qui manquent), l'ancien fichier est supprimé et le nouveau reprend le nom final, sans « (2) » à côté. Cause constatée avec l'intégrale de Batman : la recherche manuelle visait par défaut la saison 0 (un épisode spécial manquant), le pack de 24,7 Go a été rangé dans cette seule saison et un seul fichier a été importé.
- Une intégrale choisie depuis une saison est traitée comme la série entière (Activité affiche « Intégrale — N épisodes »), et « Intégral » est reconnu comme marqueur d'intégrale. La recherche manuelle ne vise plus les épisodes spéciaux par défaut.
- Les packs dont les fichiers n'ont ni saison ni épisode (« 002 Le Chat et La Souris (2e partie).mkv ») sont appariés par titre et non par numéro, qui ne suit pas TMDb : sur l'intégrale de Batman, les 85 épisodes retrouvent le bon fichier, parties 1 et 2 comprises.
- « Mr Bean The Animated Series » n'est plus pris pour « Batman : La Série animée » : deux titres qui partagent un suffixe mais dont un mot diffère ne correspondent plus.

### Tests

- Les 5 échecs existants de la suite sont corrigés (index de recherche des Réglages, ordre des rangées du tableau de bord, mémoire de grille Android TV, profil de qualité simulé, données isolées des rangées recommandées).

## v1.28.101 — 8 novembre 2026

### Performances

- Cause du ralentissement des pages : après chaque synchronisation Plex d'un compte, le rattrapage de l'historique relisait le fichier bibliothèque et validait chaque titre vu séparément (7 500 titres ≈ 1,2 s de gel du serveur, toutes les ~30 s pour le propriétaire). Les titres sont maintenant résolus une seule fois, le rattrapage tient dans une seule transaction et l'état canonique est lu en une requête : ≈ 0,13 s mesuré sur le même volume, résultat identique.

### Lecteur

- « Épisode suivant » n'apparaît plus quand il n'y a rien à lancer (dernier épisode disponible, ou suivant absent de la bibliothèque, comme Cyberpunk: Edgerunners 2x1 dont le 2x2 manque) : l'épisode suivant est recherché dès l'ouverture de l'épisode, le bouton n'existe que s'il y en a un et son clic est instantané, sans dépendre du serveur. Si le serveur ne répond pas, la recherche est refaite une fois puis au clic.

## v1.28.100 — 8 novembre 2026

### Lecteur

- Le générique de TheIntroDB remplace celui de Plex quand il existe (réglage Métadonnées sur « Tout ») ; Plex reste le repli quand TheIntroDB n'en a pas. Les autres repères (intro, récap, aperçu) ne changent pas.

## v1.28.99 — 8 novembre 2026

### Lecteur

- Le bouton « Épisode suivant » ne reste plus sans réaction : la recherche de l'épisode suivant est limitée à 10 s, et un message s'affiche si l'épisode suivant est introuvable ou si le serveur ne répond pas (avant, le clic était ignoré en silence).
- « Passer le générique » et « Épisode suivant » ne se superposent plus : pendant un générique suivi d'une scène post-générique, seul « Passer le générique » s'affiche ; « Épisode suivant » réapparaît ensuite pendant la scène post-générique. Quand le générique va jusqu'à la fin du fichier, il n'y a rien à sauter et seul « Épisode suivant » s'affiche, dès le début du générique.

## v1.28.98 — 8 novembre 2026

### Performances

- Les suggestions (« Suggestions pour vous ») ne figent plus le serveur : leur recalcul traitait des dizaines de milliers de candidats d'une traite et bloquait toute l'application plus d'une seconde à chaque fois, ce qui ralentissait le chargement des pages. Le calcul est maintenant découpé en tranches de 20 ms ; le classement obtenu est identique.

## v1.28.97 — 8 novembre 2026

### Lecteur

- La lecture ne démarre plus à 0 s de tampon : le lecteur web attend 12 s de film chargées (20 s au plus) avant de lancer la lecture, avec le rond de chargement affiché. Les coupures des premières secondes disparaissent. Le même délai s'applique après un saut qui relance le flux.
- Un saut vers une partie déjà reçue ne relance plus tout : au-delà des ~90 s confiées au navigateur, le film reçu reste en réserve en mémoire (jusqu'à 10 min) et le lecteur coupait ffmpeg pour repartir de zéro. Il réutilise maintenant cette réserve ; si la position ne s'y retrouve pas, il relance le flux comme avant.

## v1.28.96 — 8 novembre 2026

### Diagnostic

- `/api/cache?breakdown=<nom du cache>` (administrateur) donne le poids d'un cache par type de réponse (nombre d'entrées, taille totale, moyenne, maximum, part en %), par exemple pour savoir quelles réponses TMDb occupent les 700 Mo du cache. La mesure se fait par lots : répéter l'appel jusqu'à ce que `unmeasuredEntries` tombe à 0.

## v1.28.95 — 8 novembre 2026

### Performances

- Correction : le rapprochement complet de la bibliothèque Plex (tâche quotidienne) pouvait figer tout le serveur jusqu'à 50 s (51 gels pour 127 s cumulées relevés le 8 novembre). Quand personne n'utilisait l'application, la boucle sur les films puis sur les séries s'exécutait d'une traite sans jamais laisser le serveur traiter autre chose. Elle rend maintenant la main toutes les 20 ms de travail.

## v1.28.94 — 8 novembre 2026

### Téléchargements

- Correction : un téléchargement lancé à la main pouvait quand même être supprimé après coup pour « terme interdit » (ex. VOSTFR). Le moteur rappelle parfois l'import d'un même torrent une seconde fois ; la marque « lancé à la main » avait été effacée au premier import réussi, donc le second le traitait comme automatique et supprimait les fichiers. La marque reste maintenant valable 30 minutes après l'import et est conservée sur disque (elle survit à un redémarrage du serveur).

## v1.28.93 — 8 novembre 2026

### Lecteur

- Diagnostic : chaque flux ffmpeg lancé par le serveur mesure désormais la durée d'analyse du fichier, le délai avant la première donnée et le débit de lecture des 3 premières minutes (vitesse, Mo produits). Les mesures sont conservées 72 h avec le nom de l'utilisateur et visibles dans `/api/perf` (champ `playback.startups`), pour comprendre les attentes au démarrage d'un film.

## v1.28.92 — 8 novembre 2026

### Lecteur

- Sessions actives : quand le serveur a perdu la session de lecture d'un navigateur (redémarrage en cours de film), la carte affiche quand même la résolution et le mode de lecture (flux direct, transcodage…) déclarés par le lecteur, au lieu de ne rien montrer.

## v1.28.91 — 8 novembre 2026

### Lecteur

- Les coupures de lecture et les réserves de tampon remontées par les lecteurs sont désormais conservées sur disque pendant 72 h maximum (elles disparaissaient à chaque redémarrage du serveur) et rattachées à l'utilisateur. `/api/perf?user=<nom>` affiche celles d'une seule personne.

## v1.28.90 — 8 novembre 2026

### Événements du moment

- Mots-clés de Noël élargis après analyse de 664 films et séries de Noël : 16 nouveaux mots-clés (elfes, rennes, pôle Nord, bonhomme de neige, calendrier de l'Avent, « sauver Noël », horreur de Noël, spécial fêtes…) et « réveillon du Nouvel An » pour le Nouvel An. Le catalogue TMDb retrouvé passe de 3 693 à 4 466 films et de 154 à 264 séries.
- Rangée d'accueil : jusqu'à 160 films et plus de séries (seuils de votes abaissés pour les séries), sans doublon.

## v1.28.89 — 8 novembre 2026

### Événements du moment

- Correction : la rangée d'événement d'une plateforme au catalogue de séries très réduit (Disney+) s'arrêtait après une dizaine de titres, dès que ses séries étaient épuisées. Elle affiche maintenant tous les films de la fête (Disney+ : de 11 à 47 titres).

## v1.28.88 — 8 novembre 2026

### Événements du moment

- Les rangées d'événement des plateformes sont bien plus fournies (Netflix : plus de 80 titres dès la première page, puis la suite en « Voir tout ») : davantage de mots-clés de fête reconnus et plus de pages lues avant le tri thématique.

## v1.28.87 — 7 novembre 2026

### Événements du moment

- Les pages de plateforme (Netflix, Disney+, Prime Video…) ont aussi leur rangée d'événement en tête (« L'ambiance de Noël »…), limitée aux titres de cette plateforme, sur le site, Android TV, mobile Android et Samsung.

## v1.28.86 — 7 novembre 2026

### Événements du moment

- Les rangées d'événement affichent jusqu'à 120 titres (80 et plus pour Noël), et « Tout afficher » remplit toute la largeur sans trou à droite ni ligne incomplète.
- Les classiques de chaque fête sont toujours proposés en tête, et un même film peut figurer dans plusieurs fêtes : L'Étrange Noël de monsieur Jack à Halloween et à Noël, Les Cinq Légendes à Noël, Pâques et Halloween, Gremlins, Edward aux mains d'argent, Love Actually, Maman j'ai raté l'avion, etc.
- Les titres sans rapport avec la fête (une série catastrophe étiquetée « Noël » par erreur) sont écartés, et Noël n'affiche plus de productions asiatiques ou africaines.

## v1.28.85 — 7 novembre 2026

### Événements du moment

- Les rangées d'événement sont bien plus fournies (jusqu'à 60 films et autant de séries), sans doublon, avec uniquement des titres de 1980 ou plus, classiques de fête compris (Maman, j'ai raté l'avion, L'Étrange Noël de monsieur Jack, Silent Night…).
- « Tout afficher » ne laisse plus de dernière ligne à moitié vide : la grille se coupe à des lignes complètes, jusqu'à 48 cartes.

## v1.28.84 — 7 novembre 2026

### Événements du moment

- Réglages → Expérience : on peut choisir les dates de chaque événement (Halloween, Noël, Nouvel An, Saint-Valentin, été, et les jours avant/après Pâques). Les dates par défaut restent celles de la v1.28.83, avec un bouton pour les rétablir. Le choix s'applique à l'accueil, à Découverte et aux apps Android TV, mobile et Samsung.
- Chaque rangée d'événement mêle les sorties les plus récentes, les mieux notés et les tendances (« Voir tout » compris).

## v1.28.83 — 7 novembre 2026

### Événements du moment

- Une rangée s'ajoute automatiquement selon la date, sans aucune action : Halloween (28 sept. → 2 nov.), Noël (dès le 3 nov. → 26 déc.), Nouvel An, Saint-Valentin, Pâques (2 semaines avant) et été. Elle apparaît dans le tableau de bord et dans Découverte (« Voir tout » compris), et disparaît dès l'événement passé.
- Même rangée sur Android TV, mobile Android et Samsung Tizen. Réglages → Tableau de bord → « Événements du moment » permet de la masquer.

## v1.28.82 — 7 novembre 2026

### Tâches planifiées

- Un bouton ⏻ sur chaque tâche planifiée (Réglages → Tâches planifiées) permet de la désactiver ou de la réactiver : désactivée, elle ne démarre plus toute seule et ne se lance plus à la main, avec un badge « Désactivée ».
- Quand le remplacement automatique des versions est désactivé, la tâche « Repérage des remplacements possibles par une meilleure version » et la tâche « Remplacement automatique » sont mises en pause et ne font plus aucune recherche chez les indexeurs.

## v1.28.81 — 7 novembre 2026

### Android

- Android TV : la carte de version de la barre latérale affiche « Mise à jour v{version} » quand une mise à jour existe, sous la forme d'un bouton plein au dégradé de marque avec une icône de téléchargement, comme sur le desktop.
- Android TV : un petit « À jour » vert apparaît sous la carte de version quand l'appli est à jour, et une pastille lavande s'ajoute à l'entrée Paramètres quand une mise à jour est disponible.

## v1.28.80 — 7 novembre 2026

### Android

- Android TV : la barre latérale reprend les icônes fines du desktop, une carte de profil avec le rôle, une carte de version et une police plus petite ; les logos de la barre sont nets à toutes les tailles.
- Android TV : les plateformes se placent juste sous le hero, sans titre, les huit tuiles tiennent sur la largeur, et la touche Haut depuis elles ramène sur « Voir la fiche ».
- Android TV : boutons plus arrondis et en gras, cartes plus fines (rayon et filet du desktop).
- Android TV : le contour de focus est plus fin et lavande au lieu du blanc épais.

## v1.28.79 — 6 novembre 2026

### Android

- Android TV : le logo de la barre latérale repliée est 15 % plus petit et ne touche plus les bords du panneau.

## v1.28.78 — 6 novembre 2026

### Repères de saut

- TheIntroDB : la tâche de nuit affiche désormais l'avancement sur toute la bibliothèque (titres déjà à jour sur le total) au lieu de repartir de 0 sur le plafond de 3 000 du passage. Le travail reprenait déjà où il s'était arrêté ; seul le compteur était trompeur.

## v1.28.77 — 6 novembre 2026

### Android

- Android TV : la barre latérale devient un panneau flottant arrondi, aux couleurs du desktop (violet de marque, onglet actif en dégradé violet avec barre latérale, boutons et textes alignés sur les valeurs mesurées du desktop).
- Android TV : la note ★ s'affiche en haut à gauche des affiches, en pilule comme sur le desktop.
- Android TV : le chargement d'une fiche affiche le logo Movviz animé en grand, comme sur smartphone ; l'anneau de focus d'une tuile sans affiche passe du blanc épais à un lavande doux.
- Android TV : l'écran « Qui regarde ? » occupe toute la largeur : six profils et « Ajouter » tiennent sans rien rogner, la rangée défile au-delà.
- Android TV : l'animation de chargement ne recompose plus l'écran à chaque image, ce qui réduit le travail du processeur.

## v1.28.76 — 6 novembre 2026

### Movviz AI

- Optimisation de Movviz AI : le contexte appris sur toi tient compte des titres déjà vus puis revus (films revus, série vue en entier puis revue), des séries entamées puis laissées, des avis écrits laissés avec tes notes et des dates des derniers visionnages. L'assistant connaît aussi tes revisionnages quand il te répond.
- « Créer mon contexte » annonce une saturation des serveurs quand le quota du fournisseur est atteint, au lieu d'un échec de construction.

## v1.28.75 — 6 novembre 2026

### Movviz AI

- Optimisation de Movviz AI.

## v1.28.74 — 6 novembre 2026

### Réglages

- La barre de défilement du menu de gauche reprend le style de celle du menu principal, rentrée pour ne pas toucher les coins arrondis (la version précédente affichait la barre native du navigateur, collée au bord).

## v1.28.73 — 6 novembre 2026

### Plex

- Repères d'intro et de générique : la synchronisation complète ne pouvait jamais se terminer (« Dernière complète » restait vide) à cause d'un bug de comptage. Elle se termine maintenant, même si quelques médias échouent (l'incrémentale les reprend), et reprend où elle s'était arrêtée après un redémarrage au lieu de repartir de zéro. Ensuite tout est incrémental : la complète n'est plus relancée que sur demande.

### Tâches de fond

- Le délai de garde de la file ne déclare plus « échouée » une tâche longue qui avance : seule une tâche sans aucun avancement depuis 10 minutes est libérée.

### Réglages

- Le menu de gauche ne défile plus de quelques millimètres quand tout est visible ; une barre fine n'apparaît que s'il dépasse vraiment.

## v1.28.72 — 6 novembre 2026

### Réglages

- Réglages réorganisés : 10 onglets réservés aux administrateurs au lieu de 24, regroupés en 4 parcours. Les panneaux d'un même sujet sont des sections d'un même onglet (Téléchargements : Moteur, Sources, Qualité ; Plex, métadonnées et imports ; Fichiers et entretien ; Diagnostic et performance ; Version et données). Les anciens liens continuent de fonctionner.
- Les réglages personnels (accueil, affichage, import d'historique Netflix et LifeHub) passent dans Profil > Préférences. Un utilisateur non administrateur n'a plus d'entrée Réglages dans le menu.

### Bibliothèque

- Un épisode qui devient disponible — téléchargé par Movviz, déposé dans le dossier ou importé de Plex — recharge aussitôt son titre et son synopsis depuis TMDb, sans attendre la synchronisation quotidienne. Une nouvelle tâche légère repasse toutes les 3 heures sur les épisodes récents encore sans titre.
- Quand TMDb n'a pas encore la traduction d'un épisode, son titre et son synopsis anglais s'affichent à la place d'un titre vide ou « Épisode N » ; le titre français les remplace dès qu'il existe.

### Tâches de fond

- Détection des nouveaux épisodes : le détail d'une saison n'est rechargé que si le nombre d'épisodes diffère ou si un épisode est à venir, sans titre ou sans date ; vérification complète environ une fois par mois par série, étalée. Une série terminée et complète n'est revue que tous les 3 jours.
- Mise à jour des fiches TMDb selon l'âge du titre : quotidienne pour un titre à venir, récent ou en cours, hebdomadaire jusqu'à 2 ans, mensuelle au-delà.
- Le test de puissance du serveur ne repart plus à chaque nouvelle version, seulement si ffmpeg, la machine ou l'accélération matérielle change (et tous les 30 jours).
- Les recherches de remplacement sans résultat ne sont plus refaites avant 3 jours (le budget de recherches avance au lieu de retomber sur les mêmes titres), et l'état de la recherche de meilleures versions survit au redémarrage.
- La récupération des téléchargements restés dans le dossier ne relit tout le dossier que si les torrents du moteur ont changé, ou toutes les 3 heures.

### Nettoyage

- Mode fluide propre à chaque appareil, réinitialisation complète en un seul endroit, interrupteur du lecteur Movviz uniquement dans le profil, espace disque affiché une seule fois, textes d'aide corrigés, options HDR traduites et anciennes clés de traduction supprimées.

## v1.28.71 — 5 novembre 2026

### Réglages

- Le mode fluide est propre à chaque appareil : l'activer sur une vieille TV ne l'impose plus à tes autres appareils, et la proposition automatique est mémorisée par appareil.
- La réinitialisation complète n'existe plus qu'à un endroit (Réinitialisation et suppressions), avec une confirmation par mot à taper.
- L'interrupteur « Movviz player » est uniquement dans Profil > Préférences ; Réglages > Lecteur y renvoie et devient réservé aux administrateurs.
- Les réglages d'épisodes spéciaux (suivi côté serveur, affichage personnel) se renvoient l'un à l'autre pour lever la confusion.
- L'espace disque n'est plus affiché deux fois (il reste dans Diagnostic).
- Textes d'aide corrigés (Accueil, Expérience, Métadonnées, Notifications, Cache) et option HDR → SDR traduite dans toutes les langues ; anciennes clés de traduction et préférences inutilisées supprimées.

## v1.28.70 — 5 novembre 2026

### Bibliothèque

- Quand Plex désigne un autre fichier pour un épisode déjà présent (une autre version du même épisode), il ne remonte plus dans « Ajouts récents » : sa date d'ajout d'origine est conservée.
- Une réparation unique, 3 minutes après le démarrage, rétablit les dates d'ajout faussées le 5 novembre (d'après la date du fichier sur le disque) : seuls les vrais téléchargements récents restent dans « Ajouts récents ».
- La migration automatique vers « 720p minimum » est retirée : les séries gardent leur profil de qualité. Quand aucune release n'existe dans les résolutions du profil, la recherche prend la meilleure disponible (réglable dans Réglages > Qualité).

## v1.28.68 — 5 novembre 2026

### Application smartphone

- « Créer un compte » existe maintenant sur l'écran de connexion, comme sur le site : nom d'utilisateur et mot de passe, puis un administrateur approuve la demande avant la première connexion. Il remplace la phrase « Pas encore de compte ? », qui ne faisait rien.
- Une mise à jour de l'application peut s'installer depuis l'écran de connexion, sans être connecté : une pastille « Mise à jour disponible » s'affiche en haut.

## v1.28.67 — 5 novembre 2026

### Téléchargements

- Le profil de qualité par défaut est réglable (Réglages > Qualité) et vaut « Any » : une release en 720p n'est plus refusée parce qu'elle n'est pas en 1080p. Un bouton applique ce profil à toute la bibliothèque.
- Si aucune release n'existe dans les résolutions du profil, la recherche directe prend la meilleure résolution disponible au lieu de bloquer. Désactivable dans Réglages > Qualité (« Accepter une résolution inférieure si besoin »).
- Une fois, au démarrage après cette mise à jour, toute la bibliothèque passe en « HD-720p » (720p minimum).
- L'historique des échecs nomme maintenant la release écartée et la règle en cause.

### Sessions actives

- Le navigateur utilisé (Chrome, Firefox, Edge…) est affiché à côté de l'appareil, pour les lectures lancées après cette mise à jour.
- Un transcodage est maintenant précisé : « Transcodage audio », « Transcodage vidéo » ou « audio + vidéo », avec la raison au survol (par exemple codec audio non pris en charge par le lecteur).

## v1.28.64 — 5 novembre 2026

### Extension navigateur

- Movviz Companion existe maintenant pour Firefox, en plus de Chrome et Edge.
- Nouveau thème : couleurs, icônes et logo de Movviz.
- Sur Netflix, un petit bouton rond Movviz s'ajoute à côté de « Ma liste » : un clic ouvre le titre dans Movviz, ou le demande s'il n'y est pas.

## v1.28.63 — 5 novembre 2026

### Publication

- Correctif de la version 1.28.62 : un fichier manquait et empêchait de la construire. Cette version la remplace avec les mêmes améliorations de Ma liste (titres déjà en bibliothèque, boutons des cartes).

## v1.28.62 — 5 novembre 2026

### Profil

- Ma liste : un titre déjà dans la bibliothèque affiche « Dans la bibliothèque » avec une pastille verte, au lieu de proposer « Ajouter à la bibliothèque ».
- Les boutons des cartes ne débordent plus ; après un ajout, la carte change aussitôt, et un échec est signalé. Les boutons apparaissent aussi quand la carte a le focus au clavier.

## v1.28.61 — 5 novembre 2026

### Profil

- Le profil est rangé en trois onglets : Activité (reprises, liste, historique, notes), Préférences et Compte. Un bandeau coloré, vos statistiques et des textes plus grands le rendent plus lisible, comme les pages de Gestion.
- Sur Android, le profil place le menu (Paramètres, Changer de profil…) juste après vos statistiques et garde Effacer la lecture et Se déconnecter tout en bas ; les icônes Paramètres et Déconnexion sont corrigées et les cartes plus petites.

### Connexion

- Nouveau pseudo local : un compte, même créé avec Plex, peut choisir un pseudo et un mot de passe pour se connecter sans Plex. C'est le même profil, avec les mêmes reprises, la même liste, les mêmes notes et les mêmes réglages, et le lien Plex reste actif.
- Un compte local peut maintenant se lier à un compte Plex, sans créer de nouveau profil. Un compte Plex déjà utilisé par un autre profil est refusé.

### Réglages

- L'index de la recherche des Réglages est de nouveau à jour.

## v1.28.60 — 5 novembre 2026

### Export

- Movviz peut maintenant alimenter LifeHub : la route GET /api/lifehub/export renvoie l’historique vu de l’utilisateur (films, séries terminées ou en cours avec le prochain épisode) au même format que l’export LifeHub. Elle s’authentifie avec une clé API personnelle (Profil › clés API) : chacun ne synchronise que ses propres vus. Paramètre facultatif « since » pour ne récupérer que les changements. Contrat complet dans docs/LIFEHUB_API_CONTRAT.md.

## v1.28.59 — 5 novembre 2026

### Import

- Nouvel import LifeHub dans Réglages › Netflix : dépose ton export .json LifeHub et tes films et séries vus sont marqués vus sur ton compte (et sur ton compte Plex s’il est lié). Chaque utilisateur importe pour lui seul, en tâche de fond, comme l’import Netflix.
- Une série « terminée » est marquée vue en entier ; pour une série « en cours », les épisodes avant celui où tu en es sont marqués vus.

## v1.28.58 — 5 novembre 2026

### Lecteur web

- Le tampon devient vraiment long : en plus de la mémoire du lecteur vidéo, le navigateur garde jusqu’à 10 minutes d’avance (1 Go au maximum sur PC, 256 Mo sur téléphone). Avant, un fichier à 10 Mbps plafonnait à environ 40 s.
- Une coupure du réseau ou du serveur n’interrompt plus la lecture : tout ce qui est déjà reçu est joué, puis le flux repart à la bonne position.
- La barre de lecture affiche toute l’avance reçue, réserve comprise.
- Les fichiers .mp4 profitent aussi de ce long tampon dans les navigateurs : ils passent par le même flux, vidéo et audio copiés sans perte. Safari sur iPhone, sans ce mécanisme, reste en lecture directe.
- Les « Sessions actives » n’affichent plus « Lecture directe » par erreur pour un navigateur dont la session a été perdue au redémarrage du serveur.

## v1.28.57 — 5 novembre 2026

### Lecteur web

- La lecture directe des fichiers .mkv ajoutée en 1.28.56 est retirée : sur certains fichiers elle donnait une lecture sans son. Les .mkv repassent par la conversion du serveur comme avant, avec le tampon profond (jusqu’à 90 s d’avance).

## v1.28.56 — 5 novembre 2026

### Lecteur web

- Le tampon profond de la v1.28.55 ne s’activait pas sur les fichiers contenant des chapitres : une piste de données ajoutée par la conversion le faisait refuser. Il est maintenant actif sur ces flux.
- Chrome et Edge lisent désormais directement les fichiers .mkv (H.264, H.265, AV1) quand leur audio est compatible, comme le font les applications Android : plus de conversion par le serveur, un tampon normal et des sauts instantanés. Si le navigateur échoue sur un fichier, la lecture repasse automatiquement par la conversion à la même position.
- Les « Sessions actives » nomment mieux les modes : « Lecture directe », « Conversion serveur » et « Transcodage », avec une infobulle qui explique chacun.

## v1.28.55 — 5 novembre 2026

### Lecteur web

- Les films et épisodes convertis à la volée (remux, transcodage) sont désormais lus avec un tampon profond : jusqu’à 90 s d’avance au lieu de 2,5 s environ. Une petite pause du serveur ou du réseau ne provoque plus un « chargement du tampon ».
- Un saut dans la partie déjà reçue est instantané, sans relancer la conversion.
- En cas de codec non pris en charge ou d’erreur, la lecture repasse automatiquement sur l’ancien mode. Les applications Android et Samsung ne sont pas concernées.

## v1.28.54 — 5 novembre 2026

### Diagnostic

- Le lecteur remonte désormais ses coupures de lecture (« chargement du tampon ») : durée, tampon restant au moment de la coupure, mode de lecture (direct, remux, transcodage), appareil et type de réseau.
- Les mesures apparaissent dans les diagnostics du serveur, regroupées par appareil et par mode, pour savoir si un tampon sur téléphone ou TV vient du serveur ou du réseau.
- Aucun changement de comportement : le lecteur écoute seulement les événements de la vidéo ; rien ne change pour la TV ni le smartphone.

## v1.28.53 — 5 novembre 2026

### Android

- L’application mobile reprend les couleurs du site : fond noir neutre, violet plus doux, textes crème, bordures discrètes.
- Les sélections actives (Films/Séries, filtres, puces) passent au violet plein et les boutons d’action au lilas pâle, comme sur le site.
- Les tuiles des plateformes sont en verre sombre avec le logo du site ; les titres de rangées et les liens « Tout voir » sont alignés.
- L’icône et la page Movviz AI reprennent le style du site, et l’onglet actif de la barre du bas devient une pilule violette.
- Connexion refaite : vraies icônes, textes plus grands, carte centrée sur tablette et Z Fold déplié.

## v1.28.52 — 5 novembre 2026

### Gestion

- Nouvelle présentation des pages Demandes, Historique, Recherche, Problèmes, Exclusions, Torrents bloqués, Utilisateurs et Corbeille : bandeau à la couleur de la page, cartes plus lisibles.
- Historique : les filtres Films et Séries ne tombent plus en erreur, et les lignes vides « history.undefined » disparaissent.
- Sur téléphone, les noms de la page Utilisateurs ne sont plus écrasés et les filtres de l’Historique restent dans l’écran.

### Accessibilité

- Texte agrandi : la barre latérale, ses icônes et le menu des Réglages grandissent avec le texte, et la pastille ne colle plus au mot.
- Tous les interrupteurs et boutons à icône sont nommés pour les lecteurs d’écran.

## v1.28.51 — 4 novembre 2026

### Réglages

- Nouvelle présentation : centre de contrôle et parcours en couleur, bandeau de page à la couleur du parcours, cartes plus lisibles et menu complet qui tient à l’écran. Une seule recherche sur ordinateur.
- Les textes décrivent ce que fait chaque réglage, et les blocs sans aucun choix (chargement de l’interface, moteur torrent, moteur de lecture) disparaissent.
- Textes et boutons trop pâles rendus lisibles, barre de défilement inutile retirée, lueur du bouton actif de la barre latérale plus nette.

## v1.28.50 — 4 novembre 2026

### Interface

- Le thème sollicite moins le processeur et la carte graphique : le reflet du logo ne fait plus travailler la page entre deux passages, l’icône d’activité s’anime plus légèrement, et les flous qui ne se voyaient pas sont retirés de la barre latérale, de la barre du haut, du calendrier, des menus et du lecteur.

## v1.28.49 — 4 novembre 2026

### Lecteur

- En « API uniquement », et quand Plex n’est pas lié, les repères que Plex avait déjà fournis servent de repli derrière TheIntroDB, pour les titres qu’il ne connaît pas. Plex n’est toujours pas interrogé.

### Réglages

- Les 15 curseurs « points de priorité » disparaissent : l’ordre de passage des tâches planifiées est fixe, avec les mêmes valeurs qu’avant. Ils ne servaient qu’à départager des tâches déjà autorisées à démarrer, la protection du serveur venant des tâches lourdes une par une et de l’attente pendant l’usage et la lecture.
- Un seul réglage reste, « Ralentir les tâches de fond pendant un téléchargement », activé par défaut. Une installation qui avait baissé l’ancien curseur « Téléchargements » sous 50 garde son choix.
- Les tâches planifiées longues affichent leur avancement, « n sur total », au lieu de « 0/1 » : mise à jour des fiches TMDb, nouveaux épisodes, langue audio, analyse des fichiers, recherche de meilleures versions, remplacement automatique, relance des manquants, visuels TMDb, contrôle des fichiers de la bibliothèque, détection des nouveaux fichiers, test des indexeurs, synchronisation Plex (bibliothèque et vus), repères Plex et repères TheIntroDB.
- La passe de nuit TheIntroDB devient une tâche lourde : elle n’est plus marquée en échec au bout de 10 minutes et attend que personne ne regarde ni ne lise avant de démarrer. Si tu l’arrêtes, elle reprend à la relance là où elle s’était arrêtée, sans repartir du début.

## v1.28.48 — 4 novembre 2026

### Lecteur

- Les boutons de saut gèrent quatre types de repères : récap, intro, générique et aperçu. Chaque type a son libellé (« Passer le récap », « Passer l’intro », « Passer le générique », « Passer l’aperçu »). Si plusieurs repères se chevauchent, un seul bouton s’affiche : le générique passe avant l’aperçu. Lecteur web, Android TV et Android mobile.
- TheIntroDB devient une source de repères, en plus de Plex : elle comble les trous de Plex, apporte le récap et l’aperçu que Plex n’a pas, et fonctionne aussi sans Plex lié. Les repères de Plex gardent la priorité quand ils existent. Un titre jamais interrogé est demandé à la lecture, avec 1,2 seconde d’attente au plus.

### Android

- Android TV et mobile : mêmes libellés par type et même priorité en cas de chevauchement pour les quatre types de repères.

### Samsung

- Le lecteur Samsung affiche enfin un bouton « Passer… » (récap, intro, générique, aperçu). Sur le générique d’une série qui a une suite, il enchaîne sur l’épisode suivant.

### Réglages

- Réglages → Métadonnées → Repères de saut : trois boutons, « Tout », « Plex uniquement » et « API uniquement ». « Plex uniquement » (le choix par défaut quand Plex est lié) n’envoie rien à un service tiers. Sans Plex lié, « API uniquement » s’applique d’office. Avec « API uniquement », la tâche Plex des repères est en pause et un badge « En pause » l’indique.
- Deux tâches planifiées TheIntroDB : une passe de nuit (3 h à 6 h) qui remplit toute la bibliothèque, plafonnée à 3 000 titres par nuit pour ménager le quota de l’API et reprise la nuit suivante, et une tâche toutes les 5 minutes qui récupère les repères d’un film ou d’un épisode tout juste ajouté. Aucune analyse de fichier : le NAS n’est pas sollicité.
- Les noms de toutes les tâches planifiées sont réécrits pour dire ce qu’elles font, dans les cinq langues. L’allemand, l’italien et le néerlandais en gardaient une vingtaine en anglais, et l’analyse des fichiers n’avait aucun nom.
- Politique de confidentialité mise à jour : TheIntroDB, qui ne reçoit que l’identifiant TMDb du titre, la saison et l’épisode, figure parmi les services tiers. Sur le paquet UGREEN, le consentement est redemandé une fois.

## v1.28.47 — 4 novembre 2026

### Android

- Android TV et mobile : au démarrage, Reprendre et les derniers ajouts s’affichent d’abord. La bibliothèque complète, le hero et les rangées éditoriales suivent sans les retarder, même juste après un redémarrage du serveur.
- Android TV : si tu étais sur la première carte d’une rangée quand une nouveauté arrive, tu restes sur la nouvelle première carte, sans revenir à gauche. Plus loin dans la rangée, tu gardes ta carte.
- Android mobile : une rangée au début revient sur sa nouvelle première carte quand une nouveauté arrive, en portrait, en paysage et déplié. Une rangée déjà glissée ne bouge pas.
- Android mobile : le volet « En cours / Terminés » disparaît de l’accueil déplié à plat, le contenu prend toute la largeur. Les téléchargements restent accessibles depuis la barre latérale.
- Android mobile : RETOUR ferme d’abord la recherche, ramène à l’Accueil depuis un autre onglet, puis demande un second appui dans les 2 secondes avant de quitter Movviz.
- Une mise à jour de Reprendre reçue pendant le chargement de l’accueil n’est plus annulée.

### Samsung

- Le hero ne retient plus les rangées de l’accueil : s’il tarde, il s’ajoute au-dessus sans déplacer la sélection.

## v1.28.46 — 4 novembre 2026

### Téléchargements

- Le compteur à côté de Téléchargements se met à jour tout seul : il suit la fin et le début d’un téléchargement sans recharger la page, et se recale après une coupure de connexion ou au retour sur l’onglet.

## v1.28.45 — 3 novembre 2026

### Android

- Une nouvelle version n’est annoncée qu’une fois ses applications publiées : Android TV et mobile ne se disent plus « à jour » pendant sa compilation. Ils prennent la version la plus récente qui contient leur application, et signalent une vérification impossible au lieu d’annoncer « à jour ».

## v1.28.44 — 3 novembre 2026

### Séries

- Kaamelott : les fichiers longs du Livre V déjà importés sous un numéro de scène rejoignent leur épisode, et re-télécharger un épisode ne reprend que son fichier.

### Android

- Android TV et mobile : le téléchargement d’une mise à jour n’est plus interrompu au bout de 20 secondes sur une connexion lente.

## v1.28.43 — 3 novembre 2026

### Séries

- Kaamelott : les packs Blu-ray du Livre V, dont les fichiers portent les numéros des scènes (S05E07E08…E12), s’importent comme les épisodes 1 à 8. Un téléchargement déjà en cours passe lui aussi sur les 8 épisodes.

## v1.28.42 — 3 novembre 2026

### Séries

- Kaamelott : le Livre V compte désormais ses 8 épisodes longs, au lieu des 50 épisodes courts de la diffusion M6, avec leurs vrais titres et un résumé pour chacun. Une fois les 8 fichiers téléchargés, la saison s’affiche complète et n’est plus recherchée.

## v1.28.41 — 3 novembre 2026

### Interface

- Sur les cartes de téléchargement desktop, le débit et son libellé tiennent entièrement dans leur pastille, dans toutes les langues. Sur les fenêtres étroites, les pastilles passent sur leur propre ligne pour laisser la place au titre.

## v1.28.40 — 3 novembre 2026

### Interface

- Bibliothèque, Films et Séries n’affichent plus de bloc plus clair derrière les cartes en apparence Bêta sur desktop : elles reposent directement sur le fond de la page.

## v1.28.39 — 3 novembre 2026

### Interface

- Le mode fluide garde les couleurs du thème : les cartes et les barres ne virent plus au gris, et seules les surfaces au-dessus du contenu deviennent opaques.
- La bibliothèque ne monte plus toutes ses cartes en arrière-plan : seules celles à l'approche de l'écran sont créées, et seules les cases d'attente visibles pulsent. Découverte et Collections n'ont plus de calque graphique permanent par carte, et la barre du haut ne floute plus sous son fond déjà couvrant.

## v1.28.38 — 3 novembre 2026

### Android

- Sur Android TV et mobile, une carte « Reprendre » ouvre toujours l’épisode annoncé : juste après une autre série, elle pouvait ouvrir le même numéro d’épisode dans une saison plus ancienne.

## v1.28.37 — 3 novembre 2026

### Lecteur Android

- Sur Android TV et mobile, le menu audio affiche toutes les langues du fichier, comme sur desktop, quel que soit le mode de lecture. Choisir une langue absente du flux en cours relance la lecture avec elle, à la même position, et la langue du profil est aussi respectée en mode compatibilité.

## v1.28.36 — 3 novembre 2026

### Interface

- Le réglage « Sans animation » devient « Mode fluide », un nom sans double négation. Il reste désactivé par défaut, dans Réglages → Expérience.
- Nouvelle proposition : si un appareil peine à suivre les effets visuels de façon durable, Movviz propose d’activer le mode fluide. Elle n’apparaît jamais pendant la lecture, et un refus la fait taire pendant 30 jours.
- Le mode fluide suit bien chaque compte : un compte qui n’a rien choisi n’hérite plus du choix du compte précédent sur le même navigateur, et le réglage est appliqué dès la connexion, sans recharger la page.

## v1.28.35 — 3 novembre 2026

### Interface

- L’icône du moniteur dans la barre du haut ne s’anime plus que lorsque quelqu’un regarde sur Movviz ou sur Plex. Le reste du temps, ses barres sont immobiles. Elle ne suit plus le débit des téléchargements.
- Nouveau réglage « Sans animation » dans Réglages → Expérience, désactivé par défaut : il coupe les animations, les transitions, la rotation automatique, les vidéos d’arrière-plan et les aperçus vidéo, le halo du Hero et les flous. Les bandes-annonces lancées à la main et la lecture ne changent pas. Il remplace l’onglet expert « Animations » et conserve le choix déjà enregistré.

## v1.28.34 — 3 novembre 2026

### Tableau de bord

- Les fines lignes verticales à gauche et à droite du halo du héros disparaissent. Les deux masques de fondu (horizontal et vertical) étaient combinés sur l'élément flouté : le masque du dessus ne s'applique que dans son propre rectangle, et la traîne du flou qui en dépasse restait visible. Chaque masque a maintenant son propre élément.

## v1.28.33 — 3 novembre 2026

### Tableau de bord

- Le fondu des bords du halo suit une courbe douce : il naît progressivement, sans début marqué.

## v1.28.32 — 3 novembre 2026

### Tableau de bord

- Le halo animé derrière le héros déborde maintenant de la même distance sur les quatre côtés : il est étiré séparément en largeur et en hauteur (la déformation disparaît sous le flou) au lieu d'être agrandi uniformément, ce qui le rendait très fin en haut et en bas.

## v1.28.31 — 3 novembre 2026

### Recherche

- Les recherches de remplacement et de mise à niveau des séries (langue, codec, remplacement suggéré) interrogent maintenant l'indexeur par identifiants de la série, comme la recherche automatique : les versions récentes d'un titre à longue histoire ne sont plus perdues au-delà des 100 premiers résultats.
- Ces remplacements vérifient l'année de la release quand la bibliothèque contient un homonyme (une série animée et sa version live action, par exemple), pour ne jamais installer la mauvaise. Sans homonyme, l'année n'écarte aucune release.

## v1.28.30 — 3 novembre 2026

### Recherche

- Les releases récentes d'un titre à longue histoire (Chicago Fire S14E13 à E15, visibles sur C411) n'étaient jamais trouvées : la recherche manuelle ne lisait que les 100 premiers résultats de l'indexeur. Elle lit maintenant jusqu'à 3 pages et interroge aussi l'indexeur sur la saison et l'épisode précis (recherche par identifiant), comme Jackett.
- Le repli de recherche automatique lit lui aussi jusqu'à 2 pages quand la première est pleine.

## v1.28.29 — 2 novembre 2026

### Performance

- L'analyse technique des fichiers de la bibliothèque ne gèle plus le serveur : sa boucle rend la main aux autres requêtes à chaque fichier et elle passe dans la file des tâches lourdes. Après un redémarrage, elle provoquait des gels de 2 à 15 s qui rendaient les pages quasi inutilisables pendant plusieurs minutes.

## v1.28.28 — 2 novembre 2026

### Téléchargements

- Quand le nom final d'un épisode importé est déjà pris par un autre fichier, le nouveau le remplace (l'occupant est mis de côté puis supprimé, et restauré si l'installation échoue) au lieu de bloquer l'import.
- Un téléchargement terminé dont l'import est en attente s'affiche « Import en attente » avec la raison, et non plus « Aucune source active : la release est peut-être morte ».

## v1.28.27 — 2 novembre 2026

### Performance

- Le halo animé derrière le héros du tableau de bord utilise maintenant un lecteur miroir de petite taille (agrandi puis flouté) : même effet, beaucoup moins de décodage vidéo.
- Les pastilles de note et de badge des cartes n'utilisent plus de flou d'arrière-plan (leur fond est presque opaque, le rendu est identique) et les logos et titres de cartes remplacent l'ombre portée filtrée par un voile dégradé ou une ombre de texte : le défilement du tableau de bord et de Découverte redevient fluide.

## v1.28.26 — 2 novembre 2026

### Téléchargements

- File d’attente repensée : trois tuiles (débit en direct, file active, espace libre), onglets soulignés, capsule collante avec filtres à compteurs, recherche instantanée, réglages rapides et menu d’actions groupées. « File actuelle » et « En cours » fusionnent en « En cours ».
- Débit en direct fluide : 2 mesures par seconde tant que ça transfère (une toutes les 4 s au repos), un seul sondage partagé par toute l’application, graphe lissé qui glisse par animation CSS. L’icône du moniteur dans la barre du haut suit désormais le débit réel.
- Cartes de téléchargement : état lisible, barre de progression, bloc débit / reste / sources. Un téléchargement sans source est signalé avec « Relancer » et « Remplacer ».
- Le nom du fichier (release) est visible sur chaque carte avec un bouton Copier ; au clic, les détails montrent le dossier, le hash, les fichiers avec leur avancement, les octets transférés, la priorité et les actions avancées (bloquer, supprimer avec les données).
- Le titre « Téléchargements » n’apparaît plus en double en haut de page.

## v1.28.25 — 2 novembre 2026

### Tableau de bord

- Barre de raccourcis collante : un clic saute à une rangée (dans l’ordre de ton affichage), le bouton de la rangée courante s’allume, et « Personnaliser » en fait partie, en pilule, et reste visible en mode édition.
- Bouton « Tout afficher » sur les rangées : elles passent en grille (24 premiers titres) au lieu du défilement horizontal. Absent de « Tendances Movviz », qui garde son défilement.
- La barre de défilement verticale parasite à droite des rangées disparaît.

### Interface

- Sidebar flottante en verre (design sombre) : sans séparateurs, entrée active lumineuse, mode réduit sur une seule ligne avec info-bulle soignée.
- Boutons du haut (moniteur Plex, notifications, profil) en pilules ; la photo de profil remplace les initiales.
- Les barres collantes du calendrier, de la bibliothèque et du tableau de bord se calent maintenant sous la vraie hauteur de la barre du haut : plus de première ligne coupée.
- Bibliothèque : écart uniforme de 16 px entre les affiches.

## v1.28.24 — 2 novembre 2026

### Bibliothèque

- Sur grand écran, une capsule collante unique regroupe le type, les filtres 4K / HDR / Dans ma liste, le compteur, le statut, le genre, le tri et un menu « ⋯ » pour les actions d’administration. Le tri n’apparaît plus en double.
- Sur mobile, les contrôles tiennent sur trois rangées compactes avec des boutons de 44 px, et 4K / HDR / Dans ma liste deviennent accessibles.

### Collections

- Recherche d’une saga, filtres Toutes / Incomplètes / Complètes et tri « Plus de manquants » ou « Presque finies ».
- Titres sur deux lignes sans le suffixe « - Saga », barre de progression plus épaisse (verte quand la saga est complète).

### Recherchés

- Recherche instantanée et filtre Tout / Films / Séries ; « Relancer la sélection » agit sur les titres affichés, avec confirmation au-delà de 50 recherches.
- Les lignes se chargent au fil du défilement au lieu d’en monter des milliers d’un coup.

### Découverte

- Fin contour sombre autour du logo de la plateforme sélectionnée (bannière et onglet actif) pour mieux le lire sur le halo coloré.

## v1.28.23 — 2 novembre 2026

### Calendrier

- Correction du décalage d’un jour : sous un fuseau à l’est de UTC (Bruxelles, Paris…), le jour affiché « aujourd’hui » et le titre du panneau d’un jour pouvaient tomber la veille. Les dates sont désormais calculées en heure locale.
- Filtres mémorisés (type, statuts, vue semaine ou mois) et nouveau préréglage « À traiter » (Manquant, Recherche, Téléchargement) avec compteurs sur chaque statut.
- Barre de navigation collante dont le libellé suit la semaine visible, et rangée des 7 jours pour sauter directement à un jour.
- Jours vides réduits à une ligne, sorties en deux colonnes sur grand écran, barre de couleur du statut sur chaque carte ; le texte « Centre de pilotage » est retiré.
- La loupe de recherche n’apparaît plus sur les sorties à venir, et Échap ferme la fenêtre de recherche et le panneau d’un jour.
- Mobile : en-tête compact et boutons de 44 px.

## v1.28.22 — 2 novembre 2026

### Découverte

- Nouvelle barre de contrôles sur grand écran : une capsule vitrée regroupe le sélecteur Tout / Films / Séries, les plateformes, « Filtres », le tri et « Personnaliser » (la grande bande qui n’hébergeait que ce bouton disparaît). Les logos sont grisés au repos et reprennent leurs couleurs, avec un halo de la marque, au survol et pour la plateforme active ; sous 1500 px, les logos passent sur une seconde ligne de la capsule.
- Quand une plateforme est sélectionnée, une bannière affiche son grand logo, un halo aux couleurs de la marque et un bouton « Quitter la plateforme ».
- Le mobile et la tablette ne changent pas.

## v1.28.21 — 2 novembre 2026

### Bibliothèque

- Découvrir : une série complète n’affiche plus la pastille « en téléchargement » à cause d’un ancien lien vers un torrent resté sur ses épisodes déjà présents (105 séries étaient touchées alors qu’un seul torrent était actif).

### Corbeille

- Nouveau bouton « Purger les fichiers », toujours visible pour les administrateurs sur la page Corbeille, même quand la liste est vide : il supprime définitivement du disque les fichiers déplacés dans les dossiers de corbeille (le compteur de Maintenance les comptait, mais aucun écran ne les montrait). Confirmation obligatoire ; un fichier hors des dossiers de corbeille n’est jamais supprimé.

### Réglages

- Le bouton actif Essentiel / Expert suit maintenant l’arrondi du contour.

## v1.28.20 — 2 novembre 2026

### Stabilité

- Mémoire : le cache TMDB ne garde plus que l’abonnement (par pays) pour « disponible sur » et que les titres et pays d’origine pour les filtres de Découvrir, au lieu des réponses complètes. Le filtre par plateforme remplissait le tas de plus de 1,5 Go en quelques minutes et figeait le serveur web.

### Téléchargements

- Un import dont le remplacement a été refusé par la bibliothèque peut de nouveau être supprimé tout de suite : il était indélébile pendant environ 40 minutes (le temps des reprises) et la ligne « Bloqué » réapparaissait sans explication. Le nettoyage ne touche que les fichiers sources du téléchargement, jamais le fichier de la bibliothèque.
- Quand le moteur refuse une suppression, un message d’erreur s’affiche au lieu de laisser la ligne réapparaître en silence.

## v1.28.19 — 1 novembre 2026

### Pages publiques et paquet UGREEN

- Deux pages publiques, lisibles sans compte : `/privacy` (politique de confidentialité en anglais et français, rédigée d’après un audit du code) et `/help` (installation et utilisation). Leurs liens sont aussi dans Réglages > À propos.
- Paquet UGREEN uniquement : création du premier compte avec un consentement explicite (case non pré-cochée, liens vers la politique et la licence GPL), exigé aussi côté serveur, avec la version de la politique et la date d’acceptation enregistrées. Les autres installations ne changent pas : aucune case, aucun refus.
- Paquet UGREEN : description, liens de confidentialité, d’aide, de support et d’éditeur renseignés pour l’App Center.

## v1.28.18 — 30 octobre 2026

### Paquets NAS

- UGREEN : le paquet n’expose plus que l’interface web (9810) et les ports BitTorrent (55000, 55001) ; le moteur et le résolveur restent internes au conteneur, ce qui réduit les risques de conflit de port à l’activation. Il utilise le réseau pont par défaut, comme l’exemple officiel UGREEN.
- Le conteneur ne s’arrête plus quand le système de fichiers refuse un `chown` sur un dossier monté (UGOS, ACL, partages réseau). Il vérifie que la configuration est inscriptible et écrit un message clair dans les journaux sinon (PUID/PGID à ajuster).

## v1.28.17 — 30 octobre 2026

### Téléchargements

- Un remplacement d’épisode refusé (nouveau fichier incomplet, nom occupé…) ne boucle plus : il suit le même budget que les films, une tentative puis trois reprises espacées de 10 minutes, après quoi le nouveau fichier est écarté et l’ancien conservé. Auparavant le moteur réessayait toutes les 15 secondes sans fin (860 fois en 4 heures sur un pack).
- Si le rappel vers la bibliothèque échoue pour une autre raison, le moteur espace ses tentatives (15 s, puis doublement jusqu’à 15 minutes) au lieu de les répéter à cadence fixe.

## v1.28.16 — 30 octobre 2026

### Téléchargements

- Un pack de saison téléchargé pour quelques épisodes ne bloque plus la file : une fois les épisodes voulus reçus et importés, le torrent libère son slot et arrête de télécharger le reste du pack.
- Le contenu d’un pack est lu dès les métadonnées : si l’épisode voulu n’y est pas, le pack est écarté avant tout téléchargement et une autre release est cherchée (packs de saison et releases d’épisode, comme déjà pour les intégrales).

## v1.28.15 — 30 octobre 2026

### Fichiers corrompus

- Supprimer ou remplacer fonctionne aussi avec un rapport établi avant la v1.28.14 : le fichier est relu à l’instant et n’est supprimé que s’il est toujours vide ou incomplet.
- En cas d’échec, la notification donne la raison la plus fréquente en clair (fichier modifié depuis le scan, déjà sain, partagé, en cours de téléchargement…).

## v1.28.14 — 30 octobre 2026

### Bibliothèque et maintenance

- Les fiches titre se mettent à jour toutes seules : compteurs de saison et statuts d’épisodes suivent aussitôt un import, une suppression ou un remplacement, sans lancer d’analyse manuelle.
- Fichiers corrompus : les lignes traitées disparaissent immédiatement, la progression de la recherche des remplaçants s’affiche en direct, et un fichier modifié depuis le scan (par exemple un nouveau téléchargement au même emplacement) n’est jamais supprimé ; un ancien rapport impose un nouveau scan.

## v1.28.13 — 29 octobre 2026

### Maintenance

- Dans la liste « Fichiers corrompus », on coche des lignes puis on choisit « Supprimer » ou « Supprimer et remplacer ». Les fichiers partent à la corbeille si elle est configurée. Avec le remplacement, les titres redeviennent manquants et sont recherchés un par un, comme la recherche des manquants. Un fichier redevenu sain, occupé ou partagé n’est jamais supprimé.

## v1.28.12 — 29 octobre 2026

### Publication

- Les installateurs, images et applications des versions 1.28.10 et 1.28.11 n’avaient pas pu être publiés (version du fichier de verrouillage incohérente). Cette version les regroupe : réglage « Analyse automatique ffprobe » désactivé par défaut et liste « Fichiers corrompus ».

## v1.28.11 — 29 octobre 2026

### Maintenance

- Une liste « Fichiers corrompus » (Réglages > Maintenance) repère les fichiers de la bibliothèque vides ou incomplets, comme un téléchargement jamais terminé : titre, chemin, taille et cause. Lecture seule, sans ffprobe : rien n’est supprimé ni modifié.

## v1.28.10 — 29 octobre 2026

### Analyse des fichiers

- Un réglage « Analyse automatique ffprobe » (Réglages > Maintenance) remet Movviz comme avant la v1.28.8 quand il est désactivé : plus d’analyse automatique des fichiers, plus de pistes ni de langues lues dans le fichier, Plex fait foi. Il est désactivé par défaut, y compris sur les serveurs qui se mettent à jour, le temps de traiter les fichiers vides ou incomplets de la bibliothèque. La lecture et l’import restent inchangés.

## v1.28.9 — 29 octobre 2026

### Reprendre et fiches

- Retirer un film ou une série de Reprendre est mémorisé par Movviz : le titre ne revient plus juste après, sur desktop comme sur Android, avec ou sans Plex, et réapparaît dès qu’il est regardé de nouveau.
- Les bords de la lumière d’ambiance du hero s’estompent même en plein écran, sans cadre rectangulaire visible.

### Analyse des fichiers

- L’analyse technique automatique ne relance plus ffprobe sur les fichiers que Plex décrit déjà, ni sur ceux qui sont réellement cassés (début du fichier vide, MP4 tronqué) : ils sont mémorisés après un seul essai, y compris après un redémarrage, jusqu’à ce que le fichier change. Fin des milliers d’erreurs ffprobe répétées qui saturaient le serveur au démarrage. La lecture, elle, sonde toujours le fichier à la demande.

## v1.28.8 — 29 octobre 2026

### Lecteur

- Les pistes audio et sous-titres des épisodes pas encore scannés par Plex sont désormais lues depuis le fichier : le menu Audio liste toutes les langues et le français est choisi par défaut.
- La langue affichée (MULTI · VF, VO…) des fichiers sans Plex est détectée depuis les pistes du fichier.
- La fiche film liste les pistes audio et sous-titres lues dans le fichier ; une analyse technique incrémentale ancre dans Movviz les informations de tous les fichiers, sans dépendre de Plex.

## v1.28.7 — 29 octobre 2026

### Bibliothèque

- Supprimer un épisode dont le fichier a déjà été effacé retire désormais l’entrée de la bibliothèque au lieu d’afficher une erreur.
- Un bouton de la fiche série vérifie la présence de chaque fichier et retire de la bibliothèque ceux qui ont disparu.

## v1.28.6 — 29 octobre 2026

### Fiches desktop

- La vidéo des pages de films et séries reprend la présentation du hero : coins arrondis, contour, dégradés et lumière d’ambiance.

## v1.28.5 — 28 octobre 2026

### Android TV

- Les déplacements à la télécommande utilisent le son de navigation du système.
- Retour ferme les menus des pistes audio et des sous-titres.
- Rétablit la tentative de lecture directe après une erreur de décodage à la reprise après pause.

## v1.28.4 — 28 octobre 2026

### Android TV

- Restaure le comportement de lecture de la version 1.28.1, en conservant le retour aux profils après la veille.

## v1.28.3 — 28 octobre 2026

### Installation et lecture

- La réinitialisation efface les comptes, réglages, entrées de bibliothèque et historique tout en conservant les films, séries et fichiers téléchargés.
- Le paquet Synology inclut FFmpeg, FFprobe et le résolveur ; leur compatibilité sur DSM reste à vérifier sur chaque architecture.
- Android TV retente la lecture directe après une erreur de décodage survenant juste après une pause, avant le repli en transcodage.
- La compilation Windows vérifie le téléchargement de FFmpeg et le retente en cas d'échec.

## v1.28.2 — 28 octobre 2026

### Installation et lecture

- L'assistant propose les dossiers de bibliothèque et de téléchargement, l'espace libre et l'import des fichiers existants. Les chemins configurés sont préservés.
- La recherche privilégie les saisons et épisodes avant une intégrale. Les titres des sessions actives ouvrent leur fiche lorsqu'ils sont identifiés.
- Après la veille de la TV, Movviz revient au choix des profils. La réinitialisation complète est temporairement désactivée afin de protéger les fichiers multimédias.

## v1.28.1 — 28 octobre 2026

### Réglages

- Actualise la recherche des réglages après la simplification de Découvrir dans la version 1.28.00.

## v1.28.00 — 28 octobre 2026

### Installation et téléchargements

- L'assistant propose un compte local ou Plex, le pays, les versions originales sous-titrées et les dossiers où les films et séries seront conservés. Plex reste facultatif. Les nouveaux réglages ne remplacent pas ceux des installations existantes.
- Les propositions du tableau de bord apparaissent même si la bibliothèque est vide. Les intégrales sont identifiées dans la file et une intégrale automatique clairement dépourvue des épisodes recherchés est retirée sans effacer ses fichiers, avant une nouvelle recherche.

## v1.27.81 — 28 octobre 2026

### NAS

- Corrige le manifeste UGREEN UPK pour que le contrôle officiel `ugcli` accepte la version minimale du firmware. Les paquets NAS restent construits depuis le même code Movviz et associés à cette release. Le SPK Synology reste expérimental jusqu’aux essais sur un NAS DSM réel.

## v1.27.80 — 28 octobre 2026

### NAS

- Ajout des paquets UGREEN UPK (Docker App) et Synology SPK natif, compilés par GitHub Actions depuis le même code et publiés avec les autres fichiers d'une même version. Le SPK est expérimental en attendant des essais sur DSM réel ; certaines fonctions utilisant FFmpeg ou Playwright peuvent manquer.

## v1.27.79 — 27 octobre 2026

### Android TV et Android

- Revenir dans Movviz après être passé par le menu Android pendant une série reprend bien l’épisode en cours, à sa position. Quand Android avait fermé l’app en arrière-plan, le lecteur repartait de l’épisode lancé au départ (et de son ancienne position) au lieu de celui atteint en enchaînant les épisodes.

## v1.27.78 — 27 octobre 2026

### Movviz AI

- Les demandes à critères sont maintenant exécutées sur les vraies données TMDb au lieu de la mémoire du modèle : période (« du 1er janvier 2025 à aujourd'hui », « depuis », « avant », « en 2025 »), pays de production ou coproduction (« film belge »…), nombre demandé et tri « les mieux notés ». Les films hors période ou hors pays ne sont plus proposés, et le pays comme la date sont revérifiés sur chaque fiche. Les films sans titre français (un film flamand, par exemple) s'affichent avec leur titre anglais, le titre original restant mentionné. La langue de la réponse suit mieux celle du message : une demande française tapée vite (« donne moi des film belge du premier janvier… ») ne repasse plus dans la langue du compte. Un message de suite après une liste (« quelle est la date de sortie du premier ? ») est de nouveau pris en compte : seuls les vrais reproches (« tu n'as pas respecté mes conditions ») reprennent les critères de la liste précédente. Un reproche court (« tu n'as pas respecté mes conditions ») reprend les critères de la dernière demande.

## v1.27.77 — 27 octobre 2026

### Android mobile et TV

- Retirer un titre de « Continuer à regarder » : sur mobile, un appui long sur la carte ; sur TV, un appui long sur OK (ou la touche Menu ou Info) sur la carte. Une confirmation simple demande de retirer : la lecture en cours est effacée (Movviz et Plex), la progression repart de zéro et le titre n'est pas marqué comme vu. Pour une série, seul l'épisode en cours est concerné. Les autres appareils se mettent à jour.

## v1.27.76 — 27 octobre 2026

### Android mobile

- Tablette : le panneau de droite (« En cours » et « Terminés ») disparaît, le contenu garde toute la largeur. La barre latérale de gauche est agrandie : icônes, libellés, logo et avatar. Le Fold ouvert et les téléphones ne changent pas.
- Accueil : un peu d'espace entre l'image du haut et le rail « Plateformes ».

## v1.27.75 — 27 octobre 2026

### Android mobile

- Tablette et paysage : le rail « Plateformes » apparaît maintenant sur l'accueil (il n'existait qu'en portrait, aucune plateforme n'était accessible). Les icônes carrées ont une taille adaptée au grand écran et ouvrent la page catégories de la plateforme, comme sur Android TV. Le portrait téléphone ne change pas.

## v1.27.74 — 27 octobre 2026

### Maintenance

- Contrôle de qualité du code renforcé : 44 erreurs de style corrigées sans changer le comportement, et toute nouvelle erreur est désormais refusée automatiquement.

## v1.27.73 — 27 octobre 2026

### Plateformes

- Netflix a maintenant autant de catégories que Disney+ : Créations Netflix, Studio Ghibli, Espagne et Amérique latine, Royaume-Uni et Productions allemandes s'ajoutent aux catégories communes.
- Découverte (bureau) : choisir une plateforme affiche les mêmes catégories que sur mobile et TV. L'onglet « Tout » mêle films et séries ; « Films » et « Séries » ne montrent chacun que leur type. « Voir tout » ouvre la grille complète d'une catégorie.
- Mobile : les catégories d'une plateforme s'affichent tout de suite, avec des emplacements vides qui se remplissent. Chaque rangée montre 8 affiches puis s'allonge au fil du défilement ; les suivantes et leurs affiches sont préchargées.

### Android TV et mobile

- Chargement d'une fiche : le logo du titre au centre de l'écran avec une barre de chargement dessous, à la place de la silhouette clignotante.

### Plex

- La liste des épisodes vus dans Plex sans fiche Movviz inclut maintenant les vues de tous les comptes, avec « Vu par ». « Relier à Plex » relie vraiment les épisodes d'une série déjà dans Movviz, sans toucher à leurs fichiers ni à leur statut.
- Une série ignorée ne produit plus aucun avertissement dans le journal.

## v1.27.72 — 27 octobre 2026

### Plex

- Nouvelle liste dans Réglages → Plex : les séries dont des épisodes ont été vus dans Plex (par le propriétaire du serveur) mais qui n'ont pas de fiche dans la bibliothèque Movviz. Cochez celles à ajouter : l'ajout ne lance aucune recherche de téléchargement et relie les épisodes à Plex. Rien n'est ajouté automatiquement, et une série peut être ignorée pour ne plus être proposée.
- Les séries déjà dans Movviz dont les épisodes ne sont pas reliés à Plex peuvent être reliées d'un clic.

## v1.27.71 — 27 octobre 2026

### File d'attente

- Une tâche en attente indique maintenant pourquoi : activité d'un utilisateur (et sur quelle page), page en chargement, lecture en cours, tâche lourde déjà en cours ou place libre à attendre.
- Nouveau bouton « Forcer le lancement » sur chaque tâche en attente : elle passe devant l'activité des utilisateurs et les lectures. Deux tâches lourdes ne tournent toujours jamais ensemble : dans ce cas, la raison s'affiche.
- Le journal de diagnostic note, au plus toutes les 5 minutes, pourquoi une tâche lourde reste en attente.

## v1.27.70 — 27 octobre 2026

### Android TV

- L'interface Bêta devient l'unique interface de Movviz TV : le choix « Interface Bêta » disparaît des Réglages et l'apparence Bêta s'applique dès le lancement.

## v1.27.69 — 27 octobre 2026

### Plex

- La synchronisation des vues Plex lit la bibliothèque par listings de section au lieu d'environ 1 500 requêtes (une par série, puis des paquets de 50 médias) : beaucoup moins de charge sur Plex et sur le serveur. Si le listing semble incomplet, elle reprend l'ancien parcours, identique à avant.

### Lecteur

- Quand le serveur redémarre pendant une mise à jour, le lecteur du bureau attend son retour (moins d'une minute) en affichant le chargement, au lieu d'indiquer qu'il faut lire dans Plex.

## v1.27.68 — 27 octobre 2026

### Android TV

- Les fiches s'affichent plus vite : la fiche est demandée en même temps que le reste au lieu d'attendre la bibliothèque, et elle est préchargée dès 300 ms d'arrêt sur une tuile (aussi depuis la recherche).
- Au retour d'un film ou d'un épisode, l'accueil ne se fige plus : la relecture des rangées personnalisées attend 15 s après la fin de la lecture et ne bloque plus l'interface.

## v1.27.67 — 27 octobre 2026

### Réglages

- La recherche trouve maintenant un réglage par son contenu, pas seulement par le titre de l'onglet : chaque mot saisi doit se retrouver dans les libellés et descriptions de l'onglet, sans tenir compte des accents ni de l'ordre. Le réglage trouvé s'affiche sous le titre.

## v1.27.66 — 27 octobre 2026

### Tâches planifiées

- Chaque tâche peut démarrer seulement dans une plage horaire (par exemple entre 4 h et 6 h), sans changer son intervalle. À régler dans Réglages → Tâches ; l'heure est celle du serveur.

### Diagnostic

- Les gels du serveur indiquent maintenant ce qui tournait à cet instant (film ou épisode recherché, dossier scanné), la mémoire utilisée et les pauses du ramasse-miettes. Les incidents d'au moins 1 s sont gardés dans un fichier qui survit aux redémarrages.

## v1.27.65 — 26 octobre 2026

### Indexeurs

- Retour au fonctionnement des indexeurs et du resolver antérieur aux trois dernières versions.

## v1.27.61 — 27 octobre 2026

### Accueil

- Les genres affichés dans la vedette de l'accueil (Animation, Action & Aventure…) ont le même fond gris que les raisons « Pourquoi ce contenu ? ».

## v1.27.60 — 27 octobre 2026

### Accueil

- « Prochainement » n'affiche plus de documentaires : seulement les films de fiction annoncés.

## v1.27.59 — 27 octobre 2026

### Android TV et Samsung

- « Vous regardez toujours ? » comme sur Netflix : après deux épisodes enchaînés tout seuls sans toucher la télécommande, l'épisode suivant attend votre réponse (Continuer à regarder ou Arrêter). Sans réponse, rien ne joue et la mise en veille de la TV reprend normalement. Toute touche de la télécommande remet le compteur à zéro ; rien ne change tant que vous utilisez la télécommande.

## v1.27.58 — 27 octobre 2026

### Android

- Accueil Android : les tuiles Plateformes affichent de vraies icônes carrées pour chaque service (Netflix, Disney+, Prime Video, Max, Apple TV+, YouTube, Crunchyroll, OCS), embarquées dans l'app, au lieu des initiales « YO » et « OC » quand le logo distant manquait.

## v1.27.57 — 27 octobre 2026

### Accueil

- Nouvelle rangée « Prochainement » sur tous les accueils (site, Android TV, Android, Samsung) : tous les films annoncés pour les douze prochains mois (date de sortie connue et jaquette), dans l'ordre des sorties, avec les mêmes cartes que les autres rangées. Les projets datés au-delà d'un an, souvent hypothétiques, n'y figurent pas.
- « Vos prochaines sorties » garde vos demandes pas encore sorties, juste après, avec le même nom partout (Android TV l'appelait « Prochainement »). Samsung affiche désormais ces deux rangées.

## v1.27.56 — 26 octobre 2026

### Lecteur

- La reprise ne repart plus à 0 : un flux coupé avant la fin du film (serveur redémarré, connexion interrompue pendant une longue pause) était pris pour la fin du film, qui passait en « vu » et perdait sa position, dans Movviz comme dans Plex. Le lecteur relance maintenant le flux à la même seconde, et seule une vraie fin compte.
- Plus de « Impossible de lire cette vidéo » en reprenant après plus de 5 minutes de lecture ou de pause, ni après un redémarrage du serveur : la lecture repart seule à l'endroit exact.
- Fermer le lecteur sur « Reprendre ? » ou après une erreur ne remet plus la position de reprise à 0.
- La qualité réellement affichée (4K, 1080p…) et la plage dynamique (HDR10, Dolby Vision, HLG) apparaissent au-dessus de la barre de progression.

## v1.27.55 — 26 octobre 2026

### Plateformes

- Pages plateformes (Android TV et Android) : les Nouveautés montrent les sorties populaires des six derniers mois en Europe et aux États-Unis ; le coréen et le français ont leurs propres rangées.
- Chaque catégorie écarte les titres confidentiels, et de nouvelles rangées arrivent pour toutes les plateformes : Super-héros, Inspiré d'une histoire vraie, Comédies romantiques, Moins de 1 h 40, Grands films, années 2010, 2000 et 90, Grands classiques.
- Disney+ gagne ses rangées dédiées : Univers Marvel, Pixar, Star Wars, Classiques Disney et National Geographic.
- Rangées deux fois plus fournies dès l'ouverture, avec un cache serveur pour rester instantané.
- Découverte sur ordinateur : le tri « Pour vous » d'une plateforme garde vos recommandations en tête puis enchaîne sur tout le catalogue de la plateforme classé selon vos goûts, au lieu de s'arrêter après quelques titres.

## v1.27.54 — 25 octobre 2026

### Recherche et Android TV

- Une release dont le titre ajoute des mots au titre recherché n'est plus prise pour lui : « L'Odyssée » (2026) avait téléchargé « L'Odyssée de Céleste » (2026), même année mais autre film. Le cas légitime « titre français + titre original » (L.Odyssee.The.Odyssey.2026) reste reconnu.
- La fiche d'un titre sur Android TV ne tremble plus en passant d'un bouton à l'autre.

## v1.27.53 — 25 octobre 2026

### Plateformes sur Android TV et Android

- Ouvrir une plateforme (Netflix, Disney+, Prime Video…) affiche maintenant une vraie page par catégories : Tendances, Nouveautés, Les mieux notés, puis Action et aventure, Comédies, Animés, Science-fiction, Policier et thriller, Drames, En famille, Horreur, Romance, Documentaires et bien d'autres.
- Films et séries sont mélangés intelligemment dans chaque rangée : le titre le plus pertinent passe devant, sans jamais plus de deux films ou deux séries d'affilée. Netflix montre enfin ses séries, qui manquaient jusqu'ici.
- Chaque rangée se charge à l'approche, s'allonge sans fin en allant à droite et se termine par « Voir tout » ; sur mobile, la « Sélection pour vous » reste en tête de page.

## v1.27.52 — 25 octobre 2026

### Plateformes sur Android TV

- La grille d'une plateforme (« Sur Disney Plus »…) ne saute plus et ne se fige plus en descendant : à chaque page chargée, le focus était renvoyé sur une carte déjà dépassée. Le focus reste désormais sur la carte choisie, même colonne.
- La rangée Plateformes de l'accueil est remontée juste sous la première rangée.
- Logos transparents sur Android TV et Android : les logos de plateformes (et les logos de titres PNG) ne s'affichent plus sur un rectangle noir, et l'en-tête d'une plateforme utilise le même logo de marque que les tuiles.

## v1.27.51 — 25 octobre 2026

### Profil sur Android TV et Android

- Le profil ne plante plus en descendant vers l'historique : un titre vu plusieurs fois y apparaissait en double, ce qui faisait planter la rangée. L'historique n'affiche plus qu'une fois chaque titre (le visionnage le plus récent).

## v1.27.50 — 25 octobre 2026

### Profil sur Android TV, Android et Samsung

- Le profil ne reste plus bloqué sur « Chargement de votre activité… » : le serveur envoyait une date vide pour les notes, que les applis Android refusaient en bloc. Le serveur envoie la vraie date et les applis tolèrent ce cas ; en cas d'échec, un bouton Réessayer remplace le chargement sans fin.
- Profil TV refait : avatar cerclé, nom, rôle du compte et cinq compteurs réels (en cours, films vus, séries vues, dans ma liste, notes données), puis Continuer à regarder, Ma liste, Historique et Mes évaluations — même ordre sur mobile et Samsung, qui gagne aussi ses compteurs et ses évaluations.
- Une reprise d'épisode ouvre bien l'épisode, et l'historique affiche le titre de l'épisode.

## v1.27.49 — 25 octobre 2026

### Bandes-annonces

- La recherche YouTube de secours n'accepte plus qu'une vidéo dont le titre contient celui du film : « Le Bon, le Bart et le Loki » ne reprend plus la bande-annonce de la série Loki. Les résultats déjà mis en cache sont recalculés.

## v1.27.48 — 25 octobre 2026

### Téléchargements

- Retélécharger une release qui avait déjà été importée puis mise en seed n'échoue plus aussitôt : le lien laissé dans le dossier de téléchargement vers le fichier de la bibliothèque, devenu cassé après sa suppression, est retiré avant d'écrire.

## v1.27.47 — 25 octobre 2026

### Téléchargements

- Retélécharger une release déjà importée dont le fichier a été supprimé (ou remplacé par une autre version) relance vraiment le téléchargement : le moteur répondait « déjà importé » sans rien télécharger, et le titre restait « en téléchargement » sans apparaître dans la file.

## v1.27.46 — 25 octobre 2026

### Sous-titres et lecture

- Les sous-titres texte choisis dans le lecteur du bureau s'affichent de nouveau : ils étaient bien extraits mais restaient bloqués dans un tampon de ffmpeg, et le lecteur ne les demandait pas au nouveau moteur. Les libellés de pistes n'affichent plus les titres redondants des releases (« FR Full : SRT »).
- Les films dont le chemin enregistré est celui vu par Plex (ex. /volume1/...) se lisent de nouveau : le chemin est traduit vers celui de Movviz, et à défaut la lecture passe par la source Plex au lieu d'échouer.
- Correspondance des chemins Plex ↔ Movviz : une correspondance qui mène vers un dossier inexistant est ignorée puis retirée dès qu'un vrai fichier la contredit, l'ajout manuel refuse un dossier Movviz absent, et la suggestion automatique fonctionne quand les deux racines ne partagent qu'un dossier (/volume1/docker/plex/films ↔ /data/films).

## v1.27.45 — 25 octobre 2026

### Lecture depuis les cartes

- Sur le tableau de bord, dans la bibliothèque et dans la découverte, les cartes affichent « + » hors bibliothèque, une horloge si le fichier manque et Lecture dès qu'un film local est disponible, sans attendre Plex.
- Le bouton Lecture du bandeau d'accueil et celui de la page épisode fonctionnent aussi dès que le fichier local existe, sans lien Plex.
- Cliquer sur l'image ouvre la fiche ; seul le bouton Lecture lance le lecteur.

### Pistes audio et sous-titres

- Les menus du lecteur (web, Android TV, Android mobile, Samsung) affichent la langue, le codec et les canaux (ex. « Français · E-AC-3 5.1 »), plus le titre de la piste et la mention Forcé pour les sous-titres.
- Les pistes sont lues dans le fichier lui-même : un titre sans liaison Plex a maintenant ses menus audio et sous-titres, et le changement de piste relance le moteur local.
- Sous-titres automatiques (réglage du profil, désactivé par défaut) : quand l'audio lu n'est pas dans la langue du profil — celle de l'interface, choisie avec les drapeaux — les sous-titres démarrent dans cette langue. Le réglage est lié au compte : le changer sur Android le change sur le bureau, la TV et Samsung.
- La langue audio par défaut suit la langue du profil tant qu'elle est sur « Automatique » ; sur Android, ce réglage n'était jamais appliqué à la lecture, c'est corrigé.

## v1.27.44 — 25 octobre 2026

### Redirections de ports manuelles

- Sur toutes les plateformes, le moteur et WebTorrent ne créent plus de règles UPnP/NAT-PMP. Les ports pairs TCP et DHT UDP utilisent le port configuré pour permettre leur redirection manuelle.
- Une règle ou réservation déjà présente sur le routeur ou le NAS doit être retirée dans cet appareil ; la mise à jour ne modifie pas sa configuration.

## v1.27.43 — 25 octobre 2026

### Mappage manuel des ports Docker

- Dans Docker, Movviz et WebTorrent ne tentent plus d'ouvrir les ports par UPnP/NAT-PMP. Les ports publiés par Docker et les redirections du routeur restent configurés manuellement ; les installations natives conservent leur comportement.
- Le trafic DHT UDP utilise le port WebTorrent configuré, afin que les redirections TCP et UDP pointent vers les ports réellement écoutés.

## v1.27.42 — 25 octobre 2026

### Ports WebTorrent configurables

- Les paramètres des clients de téléchargement permettent de choisir séparément les ports WebTorrent des films et des séries. La valeur est validée, conservée après redémarrage et appliquée en relançant le client torrent sans effacer la file.
- Dans Docker, le port publié reste à configurer sur l'hôte ; Movviz l'indique à côté du réglage.

## v1.27.41 — 25 octobre 2026

### Recherche automatique et ajouts récents

- La recherche automatique essaie le titre original, puis le titre localisé et un alias si aucun candidat admissible n'est trouvé. Les indexeurs sont interrogés séquentiellement et les mêmes règles de qualité restent appliquées.
- Le Hero confirme l'ajout seulement après une réponse valide et distingue une demande en attente d'un titre ajouté.
- Les films demandés de longue date remontent dans « Ajouts récents » à l'arrivée de leur fichier. Les rangées de bibliothèque et le tri récent utilisent aussi la date de disponibilité.

## v1.27.40 — 25 octobre 2026

### Accès GPU/iGPU sur NAS Docker

- Le lancement Compose détecte `/dev/dri/renderD128` sur le NAS et expose le périphérique ainsi que son groupe d'accès à Movviz. Sans GPU accessible, le déploiement reste inchangé et le transcodage CPU continue de fonctionner.
- Le mapping Docker doit être appliqué lors de la recréation du conteneur : le guide indique la commande pour les mises à jour et la configuration manuelle dans Container Manager.

## v1.27.39 — 24 octobre 2026

### Téléchargements plus réactifs

- L'accès aux téléchargements affiche immédiatement la structure de la page. Seul l'onglet ouvert est monté : l'historique ne montre plus le chargement ni le panneau de la file sur grand écran.
- La file charge les lignes suivantes au défilement. Ses relevés et ceux du panneau WebTorrent s'arrêtent lorsque la page passe en arrière-plan ou que l'on quitte la file, tout en restant rapides pendant un téléchargement actif.

## v1.27.38 — 24 octobre 2026

### Téléchargements, images et réglages

- La file affiche d'abord les téléchargements en cours et garde les torrents terminés et en partage dans leurs filtres. Un bref arrêt de WebTorrent conserve le dernier état connu au lieu de vider la file.
- L'historique ne charge que l'onglet ouvert, affiche 50 événements puis charge les suivants au défilement. Les autres onglets évitent leurs requêtes en arrière-plan.
- Les images et logos déjà connus s'affichent depuis le cache du navigateur, séparé par langue. Les images manquantes sont récupérées par petits groupes via le cache serveur ; les ajouts récents et les reprises passent en premier.
- Le réglage des animations coupe aussi l'ambilight et la rotation automatique du Hero. Le réglage vidéo du Hero arrête son lecteur immédiatement ; la lecture manuelle reste indépendante.
- Les films suivis encore à venir participent à la recherche automatique dès leur ajout, aux recherches différées et au suivi RSS. Une absence de release avant la sortie conserve leur statut « à venir » sans créer de fausse erreur.

## v1.27.37 — 24 octobre 2026

### Ajouts récents et reprises immédiats

- Les ajouts récents proviennent uniquement de la bibliothèque Movviz et s'affichent dans le même ordre pour tous les profils, sans filtre personnel ni limite d'année du Hero. Les séries remontent selon l'arrivée de leur dernier épisode disponible.
- L'ajout initial d'un film ou d'une série réveille l'accueil sur le web, Android TV et Android mobile. Les premiers épisodes d'une série déclenchent aussi l'actualisation des rangées récentes.
- « Reprendre » renvoie immédiatement les positions Movviz. Les cinq premières reprises Plex vérifiées, puis les suivantes, arrivent en arrière-plan et actualisent aussi les applications Android.
- La lecture et l'envoi de progression n'attendent plus une requête réseau Plex. L'import déclenche toujours le scan Plex en arrière-plan et le rapprochement des métadonnées peu après.

## v1.27.36 — 24 octobre 2026

### Optimisation Movviz AI

- Optimisation Movviz AI.

## v1.27.35 — 24 octobre 2026

### Épisodes et liste de suivi Plex

- Les administrateurs peuvent retirer un épisode depuis sa fiche, avec un choix séparé pour supprimer son fichier. Un fichier partagé par plusieurs épisodes est protégé. L'épisode retiré ne repart pas en recherche automatique et la synchronisation Plex ne le rattache pas à nouveau.
- « Ma liste » synchronise les films et séries ajoutés ou retirés dans les deux sens avec la Watchlist Plex du compte personnel. Les ajouts Movviz sont envoyés après la réponse, sans retarder la page ; la synchronisation planifiée reprend les échecs. Les conflits utilisent l'heure du changement ; une suppression Plex sans horodatage est datée à sa constatation.

## v1.27.34 — 24 octobre 2026

### Réactivité pendant les tâches automatiques

- La récupération planifiée des téléchargements non importés reste automatique toutes les 15 minutes, mais s'exécute seule parmi les tâches lourdes, après la période de démarrage, et cède la main pendant l'utilisation de l'interface ou du lecteur. La récupération lancée manuellement reste immédiate.
- L'import Seerr ne relance la déduplication de toute la bibliothèque que lorsqu'il a réellement ajouté une demande approuvée. La réconciliation quotidienne reste active.
- Les titres originaux en écriture non latine ne créent plus de faux homonymes : la recherche automatique accepte les bonnes releases sans année et protège toujours les vrais homonymes. Les échecs indiquent le filtre qui a rejeté les résultats.

## v1.27.33 — 24 octobre 2026

### Reprises Plex et réactivité

- La collecte complète des vues Plex s'exécute dans un worker dédié. Les vues existantes ne sont remplacées qu'après réception d'un snapshot complet et validé.
- Les synchronisations planifiées des vues et de l'historique Plex rejoignent les tâches lourdes : elles ne chevauchent plus une autre tâche lourde et attendent la fin de la lecture.
- L'ouverture d'une fiche déclenche encore la vérification rapide des vues, sans lancer le snapshot complet.
- On Deck affiche les reprises locales après au plus deux secondes d'attente Plex. Les cinq premières reprises Plex arrivent ensuite automatiquement, puis les suivantes progressivement, avec moins de passages répétés.

## v1.27.32 — 23 octobre 2026

### Priorité au lecteur et à l'interface

- Les tâches automatiques lourdes attendent la fin de la lecture dans le lecteur Movviz et une courte période sans interaction avant de démarrer. Elles restent en file et reprennent ensuite.
- Une tâche automatique lourde s'exécute seule parmi les tâches automatiques ; le benchmark automatique ne chevauche plus les synchronisations Plex ni l'import Seerr. Le bouton Benchmark utilise aussi cette file et affiche son attente. Les actions directes de l'utilisateur et l'acquisition immédiate gardent la priorité.

## v1.27.31 — 23 octobre 2026

### Épisodes doubles par saison

- Dans « Modifier la fiche », chaque saison propose « Épisodes doubles » à côté de son dossier. Le réglage associe chaque fichier à deux épisodes du catalogue et peut être désactivé saison par saison.
- Les nouveaux packs sont reconnus automatiquement uniquement si le nombre de fichiers, la numérotation et les durées confirment le format double. Le mot FINAL aide sans suffire à lui seul.
- Movviz affiche les épisodes couverts comme disponibles, lit le fichier commun, marque les deux épisodes vus en fin de lecture et passe ensuite au fichier suivant. Les vidéos sur disque ne sont pas renommées.

## v1.27.30 — 23 octobre 2026

### Hero du tableau de bord

- L’ambilight attend que sa copie de la vidéo YouTube confirme sa position avant d’afficher la lumière, puis se masque et se recale si les deux vidéos se désynchronisent.
- Le voile sombre ajouté en haut du hero est retiré ; le bord supérieur conserve les couleurs de la vidéo et de l’ambilight.

## v1.27.29 — 23 octobre 2026

### Chargement et reprises Plex

- « Reprendre » affiche d'abord les cinq reprises Plex les plus récentes, puis complète la liste progressivement en arrière-plan sur les appareils connectés.
- L'appariement RSS et les téléchargements automatiques continuent de fonctionner, mais cette phase attend désormais son tour parmi les tâches lourdes pour limiter les gels du serveur.
- Le diagnostic regroupe les gels consécutifs similaires et n'affiche plus une pile de mesure comme une erreur.

## v1.27.28 — 23 octobre 2026

### Performance et diagnostic

- Les lectures de bibliothèque déjà servies par le cache ne créent plus chacune une pile d'appel et deux événements de chronologie. Cela supprime une surcharge de mesure sur un chemin appelé très fréquemment.
- Les accès disque lents lors de la vérification des fichiers JSON sont désormais journalisés, en complément des décodages JSON lents. Les gels globaux et les tâches de fond restent mesurés.

## v1.27.27 — 23 octobre 2026

### Épisodes récemment ajoutés

- Les épisodes arrivés dans la bibliothèque restent visibles indépendamment de la liste des téléchargements. Une purge attend la confirmation de l’import avant d’effacer les informations nécessaires à l’association des fichiers.
- Les ajouts récents sont chargés par pages au fil du défilement, sans limite définitive de 150 fichiers. Un lot d’épisodes d’une même série occupe une seule carte sur desktop, Android TV et Android mobile.
- La purge des téléchargements affiche les éléments qu’elle n’a pas pu retirer au lieu de vider artificiellement la liste.

## v1.27.26 — 23 octobre 2026

### Android TV : interface Bêta et lecteur

- La barre latérale et les textes de l’interface Bêta sont moins imposants, tout en restant légèrement plus grands que ceux du mode Stable.
- Le passage entre les boutons du hero ne relance plus un recentrage continu de la page.
- Le contour blanc fugitif a été retiré de l’écran de chargement.
- Les options audio et sous-titres du lecteur gardent un texte lisible quand elles sont sélectionnées à la télécommande.

## v1.27.25 — 23 octobre 2026

### Diagnostic : voir ce qui gèle le serveur

- Réglages liste désormais chaque gel du serveur avec sa durée, sa nature (calcul bloqué ou attente d'un service externe) et les opérations qui s'exécutaient à cet instant précis.
- Une timeline des fenêtres mesurées montre le chevauchement des tâches de fond, comme le scan des indexeurs, la synchronisation Plex, l'import de demandes ou la réconciliation des téléchargements.
- Le scan des indexeurs distingue son temps de calcul (chargement des bibliothèques, comparaison des releases) de son temps d'attente (recherche et téléchargement auprès des indexeurs).
- Chaque fenêtre garde l'emplacement de code qui l'a ouverte : le coupable d'un ralentissement se lit, il ne se devine plus.

## v1.27.22 — 22 octobre 2026

### Acquisition : distinguer les séries homonymes et rechercher dès l’ajout

- Deux séries de la bibliothèque portant le même nom mais des années différentes, comme Scrubs (2001) et Scrubs (2026), exigent désormais une année explicite correspondant à la bonne série avant un téléchargement automatique. Les épisodes, packs de saison et intégrales ambigus sont écartés.
- Les recherches directes des séries homonymes incluent leur année et utilisent les identifiants TMDb, IMDb ou TVDB quand l’indexeur les prend en charge.
- L’ajout approuvé d’un film ou d’une série déclenche une recherche dans une place dédiée, même quand les tâches de fond occupent la file ordinaire. Si une release admissible est trouvée, elle est envoyée au téléchargement sans attendre une tâche planifiée. Les acquisitions restent séquentielles et les doublons sont évités.
- Les ajouts depuis l’assistant IA utilisent le même parcours. Les demandes nécessitant une approbation conservent leur validation préalable.

## v1.27.21 — 22 octobre 2026

### Desktop : connexion Plex par QR code

- Le bouton « Se connecter avec Plex » affiche un QR code à scanner avec un smartphone et un code court utilisable sur plex.tv/link.
- Le desktop attend la validation sur le smartphone, puis ouvre automatiquement le profil connecté, sans clic supplémentaire.
- La connexion Plex habituelle dans le navigateur reste accessible à droite du QR code. Un code expiré peut être renouvelé et fermer la fenêtre arrête l’attente.

## v1.27.20 — 22 octobre 2026

### Windows : vérification du démarrage et diagnostics de mise à jour

- Le contrôle d’installation attend que les services Movviz et Movviz Update soient actifs et que le serveur réponde avec la version attendue, au lieu d’échouer sur un statut transitoire de démarrage.
- Les journaux du service sont enregistrés dans le dossier prévu. Les diagnostics Windows sont regroupés avant leur envoi pour éviter l’erreur liée aux fichiers répartis sur plusieurs lecteurs.
- Le test de mise à jour réelle peut être lancé depuis une branche : il vérifie le redémarrage de Movviz et le maintien du processus Movviz Update pendant l’installation.

## v1.27.19 — 21 octobre 2026

### Accueil : Ma liste sur desktop, Android TV et Android mobile

- La liste personnelle apparaît en quatrième bloc par défaut, avant « À revoir », avec les ajouts les plus récents à gauche.
- Elle reprend les cartes existantes et se rafraîchit quand la liste change sur un autre appareil. Les préférences de visibilité sont conservées.
- L’application Tizen sera mise à jour ultérieurement.

### Assistant IA : identification des titres et vérifications factuelles

- L’assistant cherche d’abord dans la bibliothèque et reconnaît un même titre avec ou sans espaces, comme Vision Quest et VisionQuest. Les corrections de type et d’année sont conservées et les liens réutilisent l’identité vérifiée.
- Une demande de vérification sur le web ou de date de sortie déclenche une recherche quand elle est activée. L’assistant distingue une date annoncée d’une sortie confirmée et indique quand la vérification est indisponible.
- Une simple vérification ne peut plus provoquer un ajout automatique, même si le modèle produit une action erronée.

## v1.27.18 — 21 octobre 2026

### Desktop : épisodes récemment ajoutés regroupés comme sur Android TV

- Sur l’accueil et dans la bibliothèque Séries, plusieurs épisodes récemment ajoutés d’une même série sont rassemblés en une seule carte de saison.
- Le badge indique le nombre d’épisodes non vus de cette saison et devient une coche quand tout est vu. Un épisode ajouté seul conserve son numéro et sa lecture directe.
- Le regroupement précède la limite de cartes : une saison importée en bloc ne masque plus les autres séries récemment enrichies.

## v1.27.17 — 20 octobre 2026

### Interface : thème mobile et tablette, bannière et navigation

- Le thème Beta s’étend aux téléphones et tablettes avec des couleurs et surfaces cohérentes, une bannière plus lisible et des actions compactes. Les compteurs sont retirés de l’accueil.
- Sur ordinateur, un éclairage d’ambiance prolonge les couleurs de la bannière et suit la lecture de sa bande-annonce.
- Le choix de langue est accessible dans le menu utilisateur sur tous les écrans. Les marges de la page détail, les libellés des compteurs et l’accessibilité du bouton de fermeture des nouveautés sont ajustés.

### Windows : protection du service de mise à jour

- L’installateur désactive la fermeture automatique des applications par Windows pour préserver le service Movviz Update pendant l’installation.
- Les téléchargements PowerShell masquent leur progression et le contrôle d’installation en CI dispose de délais et de diagnostics plus précis.

## v1.27.16 — 20 octobre 2026

### Séries : les nouveaux épisodes sont enfin récupérés

- La liste des épisodes d’une série n’était construite qu’au moment de l’ajout : les épisodes et saisons annoncés ensuite (par exemple la saison 4 de Link Click, restée à 1 épisode sur 12), ainsi que les titres et dates d’épisodes publiés après coup, n’étaient jamais récupérés.
- Une nouvelle tâche planifiée, « Mise à jour des épisodes des séries », s’exécute une fois par jour : elle ajoute les épisodes et saisons manquants (les nouvelles saisons seulement pour les séries suivies) et met à jour les titres, dates de diffusion et noms de saisons. Les épisodes déjà sortis deviennent recherchables, les autres attendent leur date de diffusion.
- Rien n’est jamais supprimé : fichiers, téléchargements et liens Plex restent intacts, et les séries dont la numérotation diffère de TMDb (certains animes) ne sont pas modifiées.

## v1.27.15 — 20 octobre 2026

### Barre latérale : bouton de mise à jour lisible avec le zoom d’accessibilité

- Avec le texte agrandi (110 % ou 120 %), le bouton « Nouvelle mise à jour disponible » débordait de la barre latérale. Il affiche maintenant un libellé court (« Mise à jour v1.27.15 ») et s’agrandit si nécessaire au lieu de déborder ; le texte complet reste visible au survol.

## v1.27.14 — 20 octobre 2026

### Bandes-annonces : une vidéo de remplacement quand YouTube bloque la lecture

- Certaines bandes-annonces officielles ne peuvent pas être lues hors de YouTube (c’est le cas de celles de Toei pour Dragon Ball Super : Beerus). Quand toutes les vidéos d’un titre sont refusées, Movviz cherche désormais une autre bande-annonce, en privilégiant les chaînes officielles et les éditeurs d’anime (Netflix, Crunchyroll…).
- Les vidéos refusées sont mémorisées et ne sont plus jamais proposées, sur le web comme sur les applications Android.

## v1.27.13 — 20 octobre 2026

### Accueil : les séries arrivent dans la bannière

- La bannière d’accueil ne proposait que des films : elle met désormais aussi en avant les séries, en alternance avec les films. Une nouvelle série que Movviz sait que vous aimez apparaît donc dès sa sortie.
- Côté bibliothèque, la bannière tient compte des séries jamais regardées, récemment ajoutées, de celles dont un épisode vient d’arriver et du prochain épisode à sortir des séries suivies.
- Profite aussi aux applications Android TV et Android mobile, sans mise à jour de leur part.

## v1.27.12 — 20 octobre 2026

### Accueil : bannière plus lumineuse et plus claire (ordinateur)

- L’image de la bannière est nettement plus claire, avec une ombre légère sous les textes pour qu’ils restent lisibles.
- Les badges techniques (4K, HDR, MULTI, TrueHD…) ont leur propre ligne, sous les genres.
- « Informations » devient « Plus d’infos », l’icône du bouton Lire est pleine, et le texte des boutons est un peu plus grand.
- Les raisons de la suggestion sont affichées en permanence en bas à droite, sous les flèches de défilement, à la place du bouton « Pourquoi ce contenu ? ».
- Le bouton du son passe en haut à droite, avec un trait plus fin ; il est de nouveau cliquable.

### Interface

- Le thème Bêta devient l’unique apparence de Movviz : le choix entre Stable et Bêta est retiré des réglages.
- Barre latérale plus étroite, liens remontés d’un cran et icônes alignées à l’identique, que la barre soit dépliée ou repliée. Le bouton pour la replier ou la déplier se trouve désormais en bas, au-dessus du profil.

## v1.27.11 — 20 octobre 2026

### Recherche tolérante aux fautes sur Android TV, Android mobile et Samsung

- Les apps Android TV, Android mobile et Samsung indiquent désormais « Résultats pour … » quand une faute de frappe a été corrigée, comme sur le web.
- Sur Android TV, la correction retrouve aussi les titres déjà présents dans la bibliothèque.

### Interface web

- Correction d’erreurs d’affichage au chargement des pages : les éléments de démarrage de l’interface sont désormais placés au bon endroit de la page.

## v1.27.10 — 20 octobre 2026

### Recherche : plus rapide, plus claire, tolérante aux fautes

- Les fautes de frappe sont corrigées automatiquement : « hary potter », « matirx », « onepiece » ou « le seigneur des anaux » affichent directement les bons titres, avec la mention « Résultats pour … » et un lien pour rechercher le texte exact.
- Pendant la frappe, les résultats précédents restent affichés et s’estompent le temps du chargement, au lieu de disparaître à chaque lettre. Le message « Aucun résultat » n’apparaît plus avant la fin de la recherche.
- Une ligne « Autres titres à découvrir » complète le titre en cours de saisie, et une section « Dans le même esprit » enrichit les recherches qui donnent peu de résultats.
- Quand rien ne correspond, la page propose de chercher directement sur les indexeurs et affiche les films en tendance.
- Un clic dans la barre vide affiche les recherches récentes et les tendances. Échap efface la recherche puis quitte la barre, la flèche bas descend dans les résultats.
- Une recherche ne crée plus qu’une seule entrée dans l’historique du navigateur, et effacer la barre ramène immédiatement au catalogue.
- Pendant une recherche, seuls les filtres de la recherche sont affichés ; les personnes sans photo ne sont plus proposées.

### Apparence : le thème Bêta par défaut

- Le thème Bêta est désormais celui de tous les comptes, dès le premier affichage et sans passage par le thème Stable. Le thème Stable reste disponible dans les réglages.

## v1.27.09 — 20 octobre 2026

### Téléchargements : WebTorrent devient le moteur unique

- Suppression des moteurs aria2 et rTorrent, du sélecteur de moteur dans les réglages et de leurs dépendances dans les installateurs Windows, Linux et Docker. WebTorrent reste le moteur intégré pour les films et les séries.
- Les anciennes sélections de moteur sont reprises avec WebTorrent sans effacer la file, les fichiers ni l'historique. Si la restauration d'un téléchargement échoue, la file enregistrée est conservée pour permettre une nouvelle tentative.

### Windows : mises à jour indépendantes de Movviz

- Le nouveau service « Movviz Update » contrôle le téléchargement officiel par SHA256, installe la mise à jour et confirme que la version attendue répond après redémarrage. Il reste actif quand l'installateur arrête Movviz, et conserve les journaux en cas d'échec.
- Le réglage automatique désactivé continue d'autoriser uniquement les mises à jour demandées par clic. Une installation manuelle de cette version est nécessaire une première fois pour créer le service, sans perdre les données ni les réglages.
- Le test de compilation Windows génère désormais son icône, comme l'installateur de production, pour fonctionner également sur un runner vierge.

## v1.27.08 — 20 octobre 2026

### Windows : installation du service Movviz Update

- Le service indépendant « Movviz Update » télécharge et contrôle l'installateur officiel, redémarre Movviz et vérifie la version en fonctionnement, avec des journaux conservés. Le réglage automatique désactivé continue d'autoriser uniquement les installations demandées par clic.
- Correction du contrôle des tests PowerShell qui avait empêché la fabrication de l'installateur Windows précédent. Installer cette version manuellement une première fois pour créer le nouveau service ; les données et réglages sont conservés.

## v1.27.07 — 20 octobre 2026

### Windows : un service indépendant pour les mises à jour

- Le nouveau service « Movviz Update » installe les mises à jour sans être arrêté avec Movviz, puis vérifie que la nouvelle version répond après redémarrage. Le téléchargement est contrôlé par son empreinte SHA256 et les journaux d'installation sont conservés pour diagnostiquer un échec.
- Le réglage de mise à jour automatique est respecté dès l'ouverture de l'interface : lorsqu'il est désactivé, seule une installation demandée par clic est lancée. L'interface suit désormais l'installation jusqu'au retour de la version attendue et affiche les erreurs.
- Pour créer ce nouveau service sur une installation existante, installer cette version manuellement une première fois. Les données et réglages sont conservés.

## v1.27.06 — 20 octobre 2026

### Android TV : la fiche d'un épisode répond de nouveau à la télécommande

- En ouvrant la fiche d'un épisode depuis une saison, aucun bouton n'était sélectionné et la télécommande ne répondait plus : l'écran restait figé. Le bouton « Lecture » (ou « Retour ») est de nouveau sélectionné à l'ouverture et toutes les actions sont accessibles.

### Accueil : plus de clignotement dans le hero

- En changeant de mise en avant dans le hero, l'image passait brièvement par le noir avant d'afficher la suivante. La nouvelle image se pose désormais directement par-dessus l'ancienne, une fois chargée, sur Android TV comme sur les téléviseurs Samsung.

## v1.27.05 — 19 octobre 2026

### Nouveau logo « M ruban »

- Le nouveau logo de Movviz, un M en ruban violet, arrive dans le design bêta sur le web : logo complet dans la barre latérale, à la connexion, à l'installation, dans le lecteur et dans « À propos », et M seul quand la barre est repliée, avec un léger reflet qui le traverse de temps en temps.
- Sur Android TV, Google TV et Android mobile, il devient l'icône de l'application, la bannière de l'écran d'accueil Google TV et le logo affiché dans l'application. Sur les téléviseurs Samsung, il devient aussi l'icône et la marque de l'application.

### Design bêta : un écran de chargement sobre et instantané

- Nouvel écran de chargement sur le web et sur Android TV : le M au centre sur une nuit violette, avec sa lueur, MOVVIZ dessous et une barre fine qui suit le vrai chargement. Il s'affiche dès l'ouverture de la page, avant même que l'application soit chargée, et ne pèse plus que quelques dizaines de kilo-octets.
- Le design stable garde son écran de chargement actuel.

### Android TV : un hero immobile

- En naviguant entre les boutons du hero de l'accueil, toute la page tremblait. Elle reste désormais parfaitement immobile.

## v1.27.04 — 19 octobre 2026

### Recherche : chaque série garde ses propres téléchargements

- Une release portant exactement le nom d'un autre film ou d'une autre série de la bibliothèque n'est plus attribuée à un titre plus long qui le contient : l'intégrale de « Dragon Ball Super » n'est plus prise pour « Dragon Ball Super : Beerus », qui est une autre série. Cela vaut pour la recherche automatique, les flux RSS et les remplacements de version. Les releases qui omettent simplement un sous-titre restent reconnues, et les noms alternatifs ajoutés à la main sur une fiche restent prioritaires.

## v1.27.03 — 19 octobre 2026

### Le design stable adopte le design bêta de ce matin

- Le design stable reprend à l'identique le design bêta tel qu'il était le 19 octobre au matin, avant le nouveau logo et le nouvel écran de chargement : couleurs, barre latérale, cartes et mise en page sur ordinateur, ainsi que l'écran de chargement cinéma (projecteur, halos, logo complet et pourcentage). Le design bêta continue d'évoluer de son côté.

### Analyse des fichiers fiable après un gros import

- Après l'import d'un grand nombre d'épisodes d'un coup (une intégrale), l'analyse des fichiers (codecs, pistes audio et sous-titres) pouvait se couper jusqu'au redémarrage suivant, et surcharger le serveur au passage. Elle reste désormais disponible, sans pic de charge.

## v1.27.02 — 19 octobre 2026

### Mises à jour : plus jamais proposer une version plus ancienne

- Après une mise à jour, la barre latérale pouvait encore proposer d'« installer » la version précédente, d'après une information gardée en mémoire avant le déploiement. Une mise à jour n'est maintenant proposée — et installée automatiquement sous Windows — que si elle est réellement plus récente que la version en cours.

## v1.27.1 — 19 octobre 2026

### Bleach : l'intégrale téléchargée est bien rangée dans la bibliothèque

- Une intégrale de Bleach entièrement téléchargée et correctement rangée sur le disque pouvait n'apparaître nulle part dans Movviz : il suffisait qu'un seul épisode ne soit plus reconnu comme attendu pour que tout le lot soit refusé. Chaque fichier est désormais vérifié individuellement d'après l'emplacement où il a réellement été rangé (saison, dossier, nom), et les épisodes concernés deviennent disponibles sans rien retélécharger.
- Aucun fichier existant n'est jamais remplacé ni supprimé par ce rattrapage, et un épisode attendu par un autre téléchargement reste réservé à celui-ci.

## v1.27.0 — 19 octobre 2026

### Design bêta : un écran de chargement fluide et qui ne part qu'une fois tout prêt

- L'animation de l'écran de chargement est désormais calculée à part du reste de la page : elle reste parfaitement fluide (60 images par seconde) même pendant que le tableau de bord se prépare derrière, là où elle saccadait auparavant. Elle est aussi plus légère à dessiner, notamment sur les grands écrans.
- L'écran de chargement apparaît vite, et ne disparaît que lorsque tout ce qui est visible à l'écran est chargé — données, rangées, affiches et polices : plus rien ne se charge sous les yeux après son départ.

### Tableau de bord plus rapide

- Les données du tableau de bord commencent à se télécharger dès l'ouverture de la page, en même temps que l'application, au lieu d'attendre qu'elle soit prête.

### Technique

- Passage à Next.js 16.3.

## v1.26.056 — 19 octobre 2026

### Tableau de bord plus rapide

- Les données du tableau de bord (bibliothèque, lignes de recommandations, bandeau d'accueil, « Reprendre ») sont maintenant compressées avant l'envoi : plusieurs mégaoctets en moins à chaque ouverture, ce qui se ressent surtout à distance. Les applications Android en profitent aussi, sans mise à jour.

### Design bêta : écran de chargement plus rapide et plus sobre

- L'écran de chargement apparaît plus vite : ses images restent en cache dans le navigateur, la scène s'affiche dès que le décor est prêt et les néons s'allument ensuite en douceur. Le décor de l'écran de chargement est visible immédiatement, avant même le chargement de l'application.
- Sa disparition est un simple fondu, sans zoom ni éclat final.

### Design bêta web : barre latérale

- Barre latérale un peu plus étroite, logo centré ; repliée, seul le symbole « O » reste.

## v1.26.055 — 19 octobre 2026

### Design bêta : retour au violet, nouvel écran de chargement et nouveaux logos

- Le design bêta retrouve son violet (le doré de la version précédente est abandonné) sur le web et sur Android TV.
- Nouvel écran de chargement en violet, sur le web comme sur Android TV : un grand couloir lumineux de 21:9 (ajusté exactement en 21:9, côtés rognés en 16:9, mot du logo toujours entier sur les écrans étroits). La lumière court en douceur le long des vraies lignes de la scène — sol, plafond, piliers, contour du triangle — avec un reflet chromé sur le logo et une barre qui suit l'avancement réel. Les animations restent discrètes.
- Nouveaux logos violet chromé (symbole « O », format complet petit et grand), animés sans halo autour du « O », partout où le logo apparaît en bêta, y compris le README.
- Android TV : démarrage toujours aussi rapide (images décodées en arrière-plan, version légère affichée tout de suite), avec « réduire les animations » la scène reste immobile.

## v1.26.054 — 19 octobre 2026

### Design bêta : un or foncé à la place du violet, sur le web et sur Android TV

- Les violets et mauves du design bêta deviennent un or foncé, dans la même teinte que le logo : boutons d'action principaux, états actifs, barres de progression, contours de focus, filtres et lueurs. La luminosité et la transparence d'origine sont conservées pour que tout reste lisible. Le design stable ne change pas.
- Sur Android TV, la barre de navigation prend exactement le même fond que le reste de l'écran : un seul aplat.

### Android TV bêta : nouvel écran de chargement et nouveau logo

- Nouvel écran de chargement cinématographique en plein écran (la barre de navigation reste cachée dessous) : mur d'écrans éclairé en direct, reflets qui courent sur les arêtes orange, lumière sur les lettres du logo, braises, et une barre qui suit l'avancement réel avec le message de l'étape en cours. Un éclat marque la fin.
- Démarrage au plus vite : les images sont décodées en arrière-plan dès le lancement de l'application, une version légère de la même scène s'affiche immédiatement dans l'attente, et rien n'est calculé à l'exécution (masques et halos sont fournis prêts à l'emploi). Avec « réduire les animations », la scène reste immobile.
- Le logo complet petit format animé remplace le symbole et le texte partout (sélecteur de profil, connexion, installation, lecteur, barre étendue). Barre repliée : seul le symbole « O » animé reste, plus grand et centré.

### Design bêta web : logo partout, barre latérale épurée

- Le logo complet petit format animé s'affiche partout (connexion, installation, lecteur, À propos) ; dans la barre latérale il laisse place au symbole « O » animé quand elle est repliée.
- Dans la barre latérale, le logo est décalé un peu vers la gauche et la ligne de séparation sous l'en-tête a disparu.

## v1.26.053 — 19 octobre 2026

### Design bêta : le splash démarre instantanément, logo complet dans la barre latérale

- L'écran de chargement apparaît dès l'ouverture de la page, sans attendre le chargement de l'application : une ambiance floue de la scène est affichée tout de suite, puis la scène animée apparaît en fondu par-dessus dès qu'elle est prête. L'image de fond est préchargée, et le fondu noir de départ a disparu.
- Dans la barre latérale du design bêta, le logo complet petit format animé remplace le « O » et le texte quand la barre est étendue ; quand elle est repliée, seul le « O » animé reste.
- Le logo de MOVVIZ est mieux espacé : la distance entre le « O » et le premier « V », et entre le dernier « V » et le « I », est désormais homogène avec le reste des lettres.

## v1.26.052 — 19 octobre 2026

### Design bêta : nouvel écran de chargement et nouveau logo

- Au démarrage, le design bêta affiche un nouvel écran de chargement cinématographique : mur d'écrans, reflets qui courent sur les arêtes orange, lumière qui balaie les lettres du logo, braises, et une barre qui suit la progression réelle du chargement. Un éclat de lumière marque la fin.
- L'écran s'adapte à tous les formats : 16:9, ultra-large 21:9 (la scène se prolonge de chaque côté sans étirement) et téléphone en portrait. Il est rendu à la résolution réelle de l'écran, donc net sur les écrans haute définition.
- La signature « Vos univers en un seul endroit » est traduite dans les cinq langues. Avec l'option « réduire les animations », la scène reste immobile.
- Nouveau logo en trois formats vectoriels : le symbole « O » seul, le logo complet petit format et le logo complet grand format, avec leurs versions animées (balayage de lumière sur les lettres, sans halo autour du « O »). Le design bêta affiche le nouveau symbole animé dans la barre latérale, à la connexion et dans les réglages.
- Le design stable ne change pas. Le logo du README GitHub est remplacé par la version animée.

## v1.26.051 — 19 octobre 2026

### Fiches : le statut s'affiche tout de suite

- À l'ouverture d'une fiche (web, Android TV, mobile, Samsung), le statut (dans la bibliothèque, épisodes manquants ou disponibles) s'affiche immédiatement. Avant, la page attendait que Movviz interroge Plex, ce qui pouvait prendre une dizaine de secondes pour Bleach pendant lesquelles elle proposait « Ajouter à la bibliothèque ».
- La vérification avec Plex se fait désormais en arrière-plan, au plus une fois par minute et par série, et la fiche se met à jour toute seule quand elle trouve du nouveau. Le parcours de Plex propre à Bleach est conservé dix minutes au lieu d'être refait à chaque ouverture.
- Le compteur de téléchargements de la barre latérale ne retient plus le chargement des pages: il répond avec la dernière valeur connue et se rafraîchit en arrière-plan.

## v1.26.050 — 19 octobre 2026

### Bleach : les logos japonais de la série originale dans le sélecteur

- Le sélecteur de logo de Bleach propose maintenant aussi les logos japonais, dont le logo classique « BLEACH ブリーチ » rouge et bleu de la série originale, qui n'existe pas en français ni en anglais.
- Le logo choisi automatiquement et les autres séries ne changent pas.

## v1.26.049 — 19 octobre 2026

### Bleach : la recherche manuelle retrouve les épisodes de Thousand-Year Blood War

- La sélection manuelle d'un épisode de Thousand-Year Blood War ne cherchait que les releases nommées par cour (« S04E01 ») et ne trouvait rien pour les épisodes publiés en numérotation continue (« S17E41 »). Elle interroge maintenant les deux formes et affiche toutes les releases qui correspondent à l'épisode.
- La sélection manuelle d'un cour entier cherche aussi les packs publiés sous « Bleach S17 ».

## v1.26.048 — 19 octobre 2026

### Android et Samsung : Thousand-Year Blood War lisible dans les téléchargements

- Les listes de téléchargements d'Android TV, d'Android mobile et de Samsung affichent « Bleach: Thousand-Year Blood War » avec sa saison et son épisode (par exemple S4 · E1), au lieu de « Bleach S17E41 ». Les autres séries ne changent pas.
- Le suivi des téléchargements dans les fiches n'est pas modifié: les épisodes restent associés exactement comme avant.

## v1.26.047 — 19 octobre 2026

### Bleach : les intégrales se rangent dans les bonnes saisons

- Une intégrale (numérotation absolue de 1 à 366, fichiers « Bleach - 150 », « S01E150 », ou dossiers de saison) place désormais chaque épisode dans sa saison Movviz. Avant, seuls les premiers épisodes étaient rangés et les autres restaient non appariés, ou l'import échouait.
- L'intégrale de Thousand-Year Blood War (épisodes 1 à 50) est découpée automatiquement dans les 4 saisons de la série, quelle que soit la numérotation des fichiers.
- Un pack d'une seule saison garde sa numérotation locale, sans confusion avec l'absolue.

### Téléchargements : Thousand-Year Blood War affiché comme sa propre série

- La file, l'historique et les recherches affichent « Bleach: Thousand-Year Blood War » avec sa saison et son épisode (par exemple S4E1), au lieu de « Bleach S17E41 ».
- Un clic ouvre la fiche de la bonne série. Le rangement des fichiers n'a pas changé.

### Accueil : bandeau mis en avant épuré

- Les points de pagination sont centrés en bas, le bouton pause et le texte « À l'affiche » disparaissent.

### Logos de titre : ils finissent toujours par apparaître

- Quand un logo n'est pas disponible tout de suite, Movviz réessaie plus longtemps, avec des délais croissants. Le texte du titre sert d'attente, puis le logo le remplace dès qu'il arrive, sur le bandeau, les fiches et les rangées.
- Une réponse sans logo n'est plus conservée un jour entier par le navigateur: un incident passager ne cache plus le logo jusqu'à la session suivante.

## v1.26.046 — 19 octobre 2026

### Android TV et mobile : état de réparation Bleach fiable

- Les fiches Bleach utilisent désormais la projection de partie demandée et le drapeau de réparation fourni par le serveur. Une ligne compacte du tableau de bord ne peut plus faire croire que TYBW doit être réparé alors que son ordre est déjà correct.
- Sur Android TV, l’action de réparation est cliquable et réservée aux administrateurs; elle présente l’aperçu et demande confirmation avant de modifier les données. Les blocages indiquent pourquoi la réparation est impossible.
- Le focus d’ouverture vise une action réelle de la fiche; le titre décoratif ne reçoit plus de contour de sélection.
- Tizen n’a pas d’action équivalente d’ajout ou de réparation Bleach dans sa fiche.

## v1.26.045 — 19 octobre 2026

### Android TV : focus stable à l’ouverture des saisons

- Le garde-fou d’ouverture ne reprend plus le focus quand l’utilisateur navigue volontairement vers une saison. Une redirection en cours est annulée dès que la saison est sélectionnée.
- Tizen n’a pas de redirection différée équivalente; sa navigation de saison reste inchangée.

## v1.26.044 — 19 octobre 2026

### Android TV : ajout bibliothèque Bleach fiable

- Après l’ajout, Android TV relit la partie Bleach sélectionnée et conserve séparément les vues Original et TYBW. Le bouton « Ajouter à la bibliothèque » ne réapparaît plus pendant la réconciliation.
- Les recherches de saison libèrent toujours leur indicateur de chargement, même si la requête échoue ou est annulée.
- Tizen retire le bouton d’ajout dès que le serveur confirme l’ajout, pour garder le même comportement.

## v1.26.043 — 18 octobre 2026

### Android TV : navigation et séparation Bleach/TYBW

- Les rangées TV éliminent les cartes dupliquées avant de créer leurs clés Compose, ce qui évite le crash en descendant dans les suggestions.
- Les ajouts récents de Bleach original et de Thousand-Year Blood War restent séparés. Les épisodes TYBW utilisent les numéros de cours 1–4 à l’écran, tout en gardant la saison 17 canonique pour la lecture et le suivi.
- Le chargement des saisons ignore désormais les réponses tardives d’une autre partie de Bleach, même si les deux fiches partagent le même identifiant TMDb.

## v1.26.042 — 18 octobre 2026

### Numérotation Bleach et recherche TYBW

- Android TV reprend les huit mêmes logos de plateformes que le dashboard desktop, chargés depuis les SVG source du projet.
- Les intégrales originales numérotées S01E001–S01E366 sont redistribuées dans les 16 saisons et leurs dossiers saisonniers, avec le renommage local attendu.
- TYBW conserve son suivi interne S17 et ses cours 1–4 en dossiers distincts. La recherche d’un épisode comme S17E41 accepte les releases S17 ou S04E01, et écarte les packs des autres cours.
- Android TV, Android mobile et Tizen transmettent la partie Bleach sélectionnée lors du chargement et du rafraîchissement des saisons; S17 ne remonte plus dans la fiche originale.

## v1.26.041 — 18 octobre 2026

### Bleach : téléchargements et fiches complètes

- Les catalogues Bleach déjà répartis sur 16 saisons sont reconnus sans migration ni modification de l’historique. Les téléchargements manuels fonctionnent aussi pour une saison non suivie ou déjà disponible ; les packs TYBW conservent leur numérotation et leur dossier indépendant.
- Les deux fiches disposent de la recherche d’intégrale, de la liste personnelle, de la notation, du rafraîchissement des métadonnées et de la suppression ciblée. Les profils de qualité, alias et choix personnels restent indépendants.
- Les 16 saisons de Bleach reçoivent une jaquette et un résumé de leur arc. Bleach et Thousand-Year Blood War disposent de logos distincts, avec une version haute définition pour TYBW.

## v1.26.040 — 18 octobre 2026

### Bleach et TYBW sur tous les écrans

- Android mobile, Android TV et Samsung Tizen affichent les deux résultats Bleach et Thousand-Year Blood War. La navigation conserve la partie choisie, et les actions de lecture, de suivi et de recherche utilisent les épisodes correspondants.
- Les deux fiches retrouvent le même éditeur que les autres titres, avec des choix de fond et de logo indépendants, conservés après rechargement et dans les listes.
- Les nouveaux téléchargements sont rangés dans deux dossiers distincts, Bleach (2004) et Bleach - Thousand-Year Blood War (2022), avec leur identifiant IMDb dans un fichier `.plexmatch`. TYBW reprend la numérotation de chaque partie, alors que les coordonnées du suivi Movviz restent stables. Les anciens fichiers ne sont pas déplacés automatiquement.
- La synchronisation reconnaît les fiches Plex indépendantes de TYBW, même renommées, et conserve un lien Plex par partie. Le renommage générique ne peut plus réunir leurs dossiers. Un moteur trop ancien bloque ces nouveaux imports au lieu d’ignorer le rangement demandé.

## v1.26.039 — 18 octobre 2026

### Recherche depuis une rangée

- Après « Voir tout », une saisie dans la barre de recherche interroge maintenant le catalogue au lieu de continuer à charger l’ancienne rangée. Les deux fiches Bleach et Thousand-Year Blood War apparaissent également dans ce parcours, comme dans une recherche directe.

## v1.26.038 — 18 octobre 2026

### Bleach et Thousand-Year Blood War séparés

- La recherche et la bibliothèque présentent deux fiches distinctes : Bleach (2004), avec ses 16 saisons et 366 épisodes, et Bleach: Thousand-Year Blood War (2022), organisée par parties. Les identifiants fournisseurs et l’historique restent conservés.
- Les recherches, demandes, téléchargements manuels et automatiques, remplacements de qualité et actions de suivi sont limités à la partie choisie. TYBW S02E01 correspond au premier épisode de The Separation et ne peut plus être confondu avec Bleach original S02E01. Les titres japonais et les noms des parties sont également reconnus.
- Le moteur distingue les numéros des fichiers source, le suivi Movviz et le nommage attendu par Plex. Les packs sont limités aux épisodes réellement couverts ; les coordonnées sont conservées lors d’un redémarrage et d’une nouvelle tentative d’import.
- Les anciens catalogues dont l’ordre est certain sont réorganisés avec sauvegarde préalable, sans déplacement des fichiers ni suppression du suivi. Les historiques et instantanés Plex ambigus bloquent les corrections risquées ; aucun contenu réel n’est déduit d’un simple nom de fichier.
- La fiche TYBW utilise son synopsis, son affiche et sa première diffusion. L’ajout d’une partie absente complète le même catalogue, y compris lorsqu’une saison vide existait déjà. Les titres longs des saisons restent lisibles sur mobile.

### Accueil

- Retrait de la ligne « Trouver l’inspiration ». Le choix Stable/Bêta et le démarrage direct dans l’apparence enregistrée sont conservés.

## v1.26.037 — 18 octobre 2026

### Accueil allégé

- Retrait des textes « Le cinéma, chez vous » et « Votre prochaine grande histoire » de l’accueil Bêta.
- Retrait du libellé visible « Plateformes » et de sa colonne réservée : les logos occupent directement la largeur disponible.

## v1.26.036 — 17 octobre 2026

### Une Bêta plus cinématographique

- L’accueil Bêta adopte une composition éditoriale : grande ouverture typographique, héros encadré, images mises en avant et rangées plus aérées. La navigation passe à une sélection ivoire sur graphite et la recherche reçoit une nouvelle surface.
- Le splash Bêta ouvre des volets de projection, révèle le logo depuis une fente lumineuse et déploie deux orbites. Les faisceaux et le reflet de progression accompagnent le chargement ; la sortie se fait en rapprochement et fondu, sans ajouter de délai d’attente.
- Stable conserve son rendu, son ancien splash et sa géométrie. Le choix du compte reste appliqué dès le premier HTML ; les préférences de réduction des animations restent respectées.

## v1.26.035 — 17 octobre 2026

### Apparence Stable / Bêta

- Réglages → Mon expérience → Apparence et aperçus propose désormais un choix personnel Stable ou Bêta, enregistré sur le compte et appliqué sans rechargement. Stable conserve l’interface actuelle ; une erreur de sauvegarde rétablit le mode précédent.
- Le choix enregistré s’applique dès le premier rendu serveur : un compte en Bêta démarre directement en Bêta, sans apparition intermédiaire de Stable, même lorsque l’API des préférences tarde à répondre.
- Le mode Bêta affine la typographie desktop, les espacements, les cartes et les badges. Les actions principales donnent un retour d’appui discret ; la réduction des animations reste respectée. La fiche titre reste partagée entre la page et le panneau.

### Une ouverture de cinéma

- Le splashscreen Bêta accueille le démarrage avec le logo officiel agrandi, des faisceaux violets et cyan, un halo lumineux et une progression redessinée. Il s’adapte aux petits écrans et garde une version calme avec la réduction des mouvements.
- L’ancien splash reste disponible en Stable. La nouvelle animation n’ajoute aucun temps d’attente au chargement et ne se rejoue pas à chaque navigation.

### Fiabilité du frontend

- Correction des sept erreurs ESLint identifiées dans le héros et la fiche titre : initialisation du diaporama, détection mobile, typage de l’orientation et déclarations des fonctions de recherche/lecture.
- La position de reprise est rattachée au média courant pour éviter d’afficher celle du titre précédent ; elle est relue après fermeture du lecteur.

## v1.26.034 — 15 octobre 2026

### Recherche et téléchargement après une demande

- L’ajout d’un film ou d’une série lance maintenant une tâche de recherche côté serveur, sans maintenir la requête du téléphone ouverte pendant les appels aux indexeurs. La recherche continue après la réponse et reste visible dans les tâches.
- Une demande de téléchargement pour un titre déjà présent mais incomplet relance les éléments manquants. Les clics répétés partagent la même tâche ; les médias disponibles, les contenus non suivis, les ajouts sans recherche et les demandes en attente d’approbation restent protégés.
- L’approbation d’une demande utilise également cette file ; une erreur d’ajout ne marque plus prématurément la demande comme approuvée.

### Remise en seed et Android TV

- Les torrents importés peuvent partager les fichiers renommés après vérification de leurs empreintes, en lecture seule. Les chemins et les métadonnées du torrent sont conservés après redémarrage ; l’interface distingue vérification, partage complet, partage partiel et fichiers indisponibles.
- La validation continue exécute les tests du moteur de téléchargement, dont le partage après import.
- Android TV utilise Media3 1.9.4.

## v1.26.033 — 14 octobre 2026

### Android mobile : zoom sans découpe dans l’ancien cadre

- Le conteneur vidéo garde toute la surface disponible. Le zoom redimensionne la surface native en conservant les proportions, au lieu d’agrandir l’image dans un cadre 16:9 qui pouvait encore couper les côtés malgré l’espace libre.
- Le cadrage est actualisé dès que le détecteur confirme les bandes noires intégrées, sans attendre une autre action sur le lecteur. Le détecteur et ses protections contre les scènes sombres sont conservés.
- Deux boutons distincts « Adapter » et « Remplir » sont visibles dans les commandes ; le mode actif est mis en évidence et le choix reste mémorisé par profil sur l’appareil.

## v1.26.032 — 14 octobre 2026

### Android mobile : affichage adapté aux téléphones et tablettes

- Le lecteur affiche par défaut toute l’image sans déformation, en adaptant la largeur ou la hauteur à la surface disponible. Un bouton permet de basculer entre « Adapter » et « Remplir » ; le choix est mémorisé sur l’appareil pour chaque serveur et profil.
- Le détecteur de bandes noires intégrées est conservé. En mode Adapter, le zoom tient compte des dimensions du lecteur pour garder toute l’image utile visible, y compris sur tablette ; en mode Remplir, l’image est recadrée pour occuper l’écran.
- Les changements de taille du lecteur et de mode sont pris en compte même en pause. Les commandes peuvent passer sur plusieurs lignes dans une fenêtre étroite.
- Les gestes verticaux de luminosité et de volume sont supprimés. Les doubles appuis pour avancer ou reculer et le glissement sur la timeline sont conservés.

## v1.26.031 — 13 octobre 2026

### « Effacer la lecture » : le profil redevient vierge

- Le bouton efface maintenant aussi la liste, les notes, les goûts et la mémoire de l'assistant IA, ainsi que la conversation avec lui. Le profil lui-même (nom, photo, mot de passe, réglages) ne bouge pas.
- Côté Plex, en plus des vus et des reprises, les notes et la watchlist du profil sont effacées, toujours avec le compte Plex de ce profil uniquement. Un profil géré sans compte Plex à lui garde sa watchlist Plex, et l'écran le signale.
- Une ancienne watchlist Plex resynchronisée ne revient pas dans Movviz.
- Les textes d'avertissement (web, Android mobile, Samsung) disent désormais exactement ce qui part et ce qui reste.

## v1.26.030 — 13 octobre 2026

### Profil : nouveau bouton « Effacer la lecture »

- Chaque profil peut repartir de zéro côté visionnage : les titres vus, les reprises en cours et l'historique de lecture sont effacés. Les notes, la liste et les goûts du profil restent.
- Deux avertissements avant d'agir : une première confirmation, puis un dernier écran où il faut retaper « EFFACER » (web et Android mobile) ou cocher « je comprends » (Samsung).
- Seul le profil connecté est effacé, jamais celui d'un autre, et tout utilisateur peut le faire pour son propre profil.
- Si le profil est relié à Plex, son statut vu et ses reprises y sont aussi effacés, avec le compte Plex de ce profil uniquement : les vues des autres comptes Plex ne sont pas touchées. Le résultat côté Plex est affiché une fois terminé, et si Plex n'a pas pu tout effacer, c'est dit clairement.
- Les anciennes vues ne reviennent pas à la synchro Plex suivante. Une vraie lecture faite après l'effacement compte normalement.
- Disponible sur le web (page Profil), l'application Android mobile (menu du profil) et l'application Samsung (page Profil).

## v1.26.029 — 13 octobre 2026

### Assistant IA : liste des modèles Gemini mise à jour

- Google a retiré Gemini 3.5 Flash et Gemini 3.7 Flash le 8 octobre. Gemini 3.6 Flash remplace 3.5 Flash dans les modèles recommandés, et 3.7 Flash disparaît de la liste.
- Si l'assistant était réglé sur un de ces deux modèles, il passe tout seul sur son remplaçant (3.6 Flash ou 3.8 Flash), comme Google le fait déjà de son côté.

## v1.26.028 — 12 octobre 2026

### Assistant IA : les modèles ne sont plus testés à chaque ouverture des réglages

- Réglages → Assistant IA testait chaque modèle Gemini par une vraie requête à chaque ouverture, ce qui consommait le quota gratuit du jour. Le résultat est maintenant gardé en mémoire et les tests sont refaits une fois par semaine.
- Un modèle dont le quota du jour est épuisé est reconnu comme disponible, au lieu d'être marqué « non vérifié » et retesté.
- Un test qui n'a pas pu aboutir (réseau, limite par minute) est refait au plus une fois par jour.

## v1.26.027 — 12 octobre 2026

### Une seule interface sur le web : le Bêta devient l'apparence de Movviz

- Le thème Stable est supprimé du web (ordinateur et mobile). L'interface Bêta s'applique désormais à tout le monde, y compris aux comptes qui avaient choisi Stable. Les autres réglages du tableau de bord (hero, vidéos, rangées) sont conservés.
- Le choix Stable/Bêta disparaît des réglages du tableau de bord et de l'assistant d'installation.
- Android TV garde pour l'instant son propre choix Stable/Bêta. L'application Android mobile et l'application Samsung n'avaient qu'une seule apparence : rien ne change pour elles.

## v1.26.025 — 12 octobre 2026

### Synchro des vues Plex : beaucoup plus rapide après une grosse mise à jour de Plex

- Après une grosse mise à jour de Plex, la synchro des vues pouvait tourner près de 9 minutes et figer le serveur jusqu'à 7 secondes : chaque film vu était revérifié par une requête séparée à Plex. Ces vérifications sont maintenant groupées par 50, et la synchro rend la main au serveur bien plus souvent.
- Un tel lot inhabituel (plus de 500 changements de vue d'un coup) est signalé dans le journal, pour repérer un Plex qui a réattribué ses identifiants.

## v1.26.024 — 12 octobre 2026

### Tâches planifiées : plus légères, une tâche lourde à la fois

- Jamais deux tâches lourdes en même temps (scan disque, relance des manquants, mises à niveau, métadonnées TMDb, réconciliations, diagnostic, benchmark). Les petites tâches fréquentes (état des téléchargements, RSS, Seerr, Plex) et tes propres actions continuent en parallèle.
- Une recherche manuelle lourde (« Rechercher les manquants », analyse technique, resynchronisation des vues Plex ou TVDB, scan des sagas) passe devant : la tâche lourde automatique en cours se met en pause et reprend juste après.
- Aucune tâche planifiée pendant les 3 premières minutes après un démarrage du serveur, sauf celles des téléchargements.
- Nouveau bouton « Arrêter » sur chaque tâche en cours ou en attente, dans Réglages → Tâches planifiées et dans la file d'attente.
- Réglages → Tâches planifiées affiche le « pire gel » de chaque tâche (combien de temps elle a figé le serveur), les tâches lourdes, et les noms des trois tâches qui s'affichaient mal.
- Les intervalles des tâches sont remis aux valeurs par défaut une seule fois avec cette version. Ceux que tu règles ensuite sont conservés.

### Moins de gels du serveur

- Le scan disque ne fige plus le serveur toutes les heures : il lit le disque sans bloquer et ne compare plus que les fichiers pas encore rattachés.
- Le scan RSS ne recompare plus tout le cache à chaque passage : une nouvelle release est comparée à tous les titres manquants, un titre ajouté à toutes les releases du cache, et un passage complet a lieu au démarrage puis une fois par jour. Une sortie du jour est toujours récupérée dans les 15 minutes qui suivent son arrivée sur les indexeurs.
- La vérification des mises à niveau qualité suit le même principe.
- Le rafraîchissement des métadonnées TMDb n'enregistre plus que les titres qui ont changé.
- Quand la mise à niveau automatique est activée, la vérification des remplacements suggérés ne refait plus la même recherche. La mise à niveau automatique signale elle-même les remplacements qu'elle n'a pas pu télécharger. Désactivée, la vérification fonctionne comme avant.
- La mise à niveau automatique ne compte plus comme « mis à niveau » un film dont le téléchargement a échoué.
- Intervalles revus : mise à niveau automatique toutes les 12 h (au lieu de 6 h), liste de suivi Plex toutes les 5 min (au lieu de 1 min, sans une ligne de journal par utilisateur et par minute). La relance des films manquants passe devant les tâches de maintenance.

### Points de priorité

- Les curseurs n'envoient plus une requête à chaque pixel glissé et ne reviennent plus en arrière tout seuls.
- Le curseur « Téléchargements » sert enfin à quelque chose : au-dessus de 50, un téléchargement actif réduit les autres tâches à 2 en parallèle. En dessous, il ne les ralentit pas.
- Ajout du curseur des intros Plex, qui manquait.

## v1.26.023 — 12 octobre 2026

### Changements
- Republication du code exact de la v1.26.021 sous le numéro v1.26.023 : les correctifs des versions 1.26.017 à 1.26.021 sont de retour.

## v1.26.022 — 12 octobre 2026

### Retour au code de la 1.26.016

- Republication du code exact de la v1.26.016 sous le numéro v1.26.022 pour permettre sa mise à jour depuis les versions plus récentes.
- Les changements introduits dans les versions 1.26.017 à 1.26.021 sont retirés de cette release.
- Ce retour sert à vérifier le comportement des fiches Android TV ; la résolution du problème reste à confirmer sur le serveur et la TV.

## v1.26.021 — 12 octobre 2026

### Samsung : la rangée « Tendances Movviz » apparaît aussi

- Même correctif que la 1.26.020 sur l'app Samsung (Tizen) : après un redémarrage du serveur, l'accueil et Découvrir relisent les rangées tant que le serveur les prépare encore, au lieu de rester sans tendances.

## v1.26.020 — 12 octobre 2026

### Movviz TV : la rangée « Tendances Movviz » apparaît

- Après un redémarrage du serveur, les tendances sont calculées en quelques secondes. Le site attendait qu'elles arrivent, mais l'app TV prenait l'accueil tel quel et le gardait sans tendances. L'app TV (et l'app mobile) relit maintenant les rangées tant que le serveur les prépare encore.
- Quand le serveur signale de nouvelles suggestions, l'accueil de l'app TV se met à jour tout de suite. Avant, la nouvelle rangée arrivait en coulisses sans jamais s'afficher.

## v1.26.019 — 12 octobre 2026

### Android : « Voir plus » ne fait plus planter l'application

- Sur mobile et sur TV, ouvrir « Voir plus » d'une rangée de suggestions puis faire défiler pouvait fermer l'application d'un coup, quand la page suivante renvoyait un titre déjà affiché. Les doublons sont maintenant ignorés.

## v1.26.018 — 12 octobre 2026

### Recherche : tous les résultats TMDb s'affichent

- La recherche ne masque plus aucun titre sans note sur TMDb : tout ce que TMDb trouve apparaît. Les lignes de Découvrir gardent leur tri des titres sans intérêt.

## v1.26.017 — 12 octobre 2026

### Recherche : les films tout récents se trouvent par leur titre

- Un film que personne n'a encore noté sur TMDb (film de festival, sortie française à venir, comme « Un bon avocat ») était caché de la recherche comme un résultat sans intérêt. Il apparaît maintenant quand on tape son titre. Les résultats sans note qui ne correspondent pas à la recherche restent masqués.

## v1.26.016 — 12 octobre 2026

### Relance des manquants : 3 jours d'attente au maximum

- Un titre déjà cherché sans résultat attend 1 jour, puis 3 jours au maximum avant d'être recherché à nouveau (au lieu de 7). Le scan RSS, la recherche des sorties du jour et la recherche manuelle n'attendent jamais : un titre qui apparaît dans un flux est téléchargé tout de suite.

## v1.26.015 — 12 octobre 2026

### Films et séries manquants : le RSS d'abord, la relance plus légère

- Le scan RSS des indexeurs passe toutes les 15 minutes au lieu de toutes les heures. Un film ou une série manquante est téléchargé dès qu'il apparaît dans un flux, sans attendre la relance.
- Quand des sorties ont été publiées entre deux passages sans apparaître dans le flux (trop de nouveautés d'un coup), Movviz s'en aperçoit, lit la page suivante de l'indexeur et le note dans le journal.
- La relance des manquants passe toutes les 8 heures au lieu de 6. Un titre déjà cherché sans résultat attend 1 jour, puis 3, puis 7 avant d'être recherché à nouveau ; il revient au début dès qu'il est trouvé.
- La relance des épisodes manquants couvre maintenant toute la bibliothèque. Avant, elle ne regardait que les premières séries de la liste.

### Indexeurs : une clé refusée ne passe plus inaperçue

- Le test d'un indexeur fait maintenant une vraie petite recherche : une clé API refusée apparaît en échec, même quand l'indexeur publie sa liste de capacités sans clé.
- Une recherche refusée par un indexeur (clé invalide ou sans les droits nécessaires) est notée comme une erreur dans le journal, au lieu de passer pour « aucun résultat ».

## v1.26.014 — 12 octobre 2026

### Plex : synchronisation des vues plus légère

- La synchronisation des vues Plex compare l'état de Plex à celui de Movviz avec des index préparés une seule fois, au lieu de reparcourir toute la bibliothèque pour chaque épisode, et laisse respirer le serveur pendant le traitement. Les résultats sont identiques ; les petits gels de l'interface pendant cette tâche disparaissent.

## v1.26.013 — 12 octobre 2026

### Récupération des téléchargements : plus de gels du serveur

- La tâche qui récupère les téléchargements terminés mais non importés compare toujours chaque fichier à la bibliothèque de la même façon, mais sans recalculer tous les titres à chaque fichier, et laisse respirer le serveur entre deux fichiers. Après un redémarrage, elle pouvait figer l'interface jusqu'à 11 secondes.

## v1.26.012 — 11 octobre 2026

### Plex : fin de la boucle de synchronisation des vues

- Quand un « vu » ne peut pas être envoyé à Plex (profil retiré des partages du serveur, épisode absent de Plex…), Movviz réessaie d'abord chaque minute, puis de plus en plus rarement : toutes les 5 minutes après 10 minutes, toutes les 30 minutes après une heure, toutes les 6 heures après un jour. Avant, il réessayait chaque minute sans fin, ce qui pouvait figer le serveur plusieurs secondes et noyer le journal de recherche.
- Les épisodes d'une même série sont renvoyés ensemble, avec une seule vérification du compte Plex et une seule ligne de journal par série.
- Un épisode vu qui n'existe pas sur le serveur Plex (par exemple dans un historique importé) reste vu dans Movviz, sans appel à Plex ni avertissement dans le journal.

### Plex : réconciliation quotidienne allégée

- La réconciliation complète Plex ne réécrit plus un film quand rien n'a changé. Avant, toute la bibliothèque comptait comme « mise à jour » chaque jour (notification « 2351 film(s) mis à jour ») et le serveur pouvait se figer environ une minute pendant ce passage. La notification ne compte plus que les vrais changements.

### Diagnostic, icônes et bandes-annonces

- Le diagnostic renvoie les compteurs par type et les 50 premiers exemples, au lieu de plusieurs dizaines de milliers de lignes.
- Icônes d'onglet et d'application légères, et un favicon.ico.
- Les bandes-annonces déjà trouvées restent en cache après un redémarrage du serveur.

## v1.26.011 — 11 octobre 2026

### Sécurité : clé TMDB réservée aux administrateurs

- Changer, supprimer ou tester la clé TMDB demande désormais un compte administrateur, comme pour OMDb et TVDB. Avant, ces actions passaient sans vérifier la session.
- Un test vérifie maintenant que chaque route qui modifie quelque chose contrôle elle-même qui l'appelle.

### Tests

- Les tests de Découverte suivent la disposition actuelle (tri conservé en changeant de plateforme, onglet « Tout »).
- Les tests de détection ffmpeg ne supposent plus une carte NVIDIA sur la machine, et le test du cache ffprobe n'est plus instable.

## v1.26.010 — 11 octobre 2026

### Android TV et mobile : mise en veille en pause

- Quand la lecture est en pause, l'économiseur d'écran et la mise en veille du téléviseur se déclenchent de nouveau après leur délai habituel, comme avec Plex. Pendant la lecture, y compris pendant un chargement, l'écran reste allumé.

## v1.26.009 — 11 octobre 2026

### Android mobile : compléter une saison

- Sur la page d'une saison, le téléchargement de la saison a son propre bouton, sur une ligne à part des actions de lecture. Il s'appelle « Compléter la saison » quand une partie des épisodes est déjà là, « Télécharger la saison » quand aucun ne l'est, et affiche le pourcentage en direct pendant le téléchargement.

## v1.26.008 — 11 octobre 2026

### Android TV et mobile : téléchargement d'un épisode

- Sur la fiche d'un épisode manquant, le bouton devient « Télécharger l'épisode » au lieu de « Télécharger la saison ». Il affiche ensuite l'état en direct : en file d'attente, recherche, téléchargement avec pourcentage en temps réel, puis import, avant de passer à « Lecture ».
- « Télécharger la saison » n'est proposé que pour une saison dont aucun épisode n'est présent, avec le même suivi en direct. Sur TV, une saison entamée garde « Compléter la saison », lui aussi suivi en direct.
- Un pack de saison en cours affiche sa progression sur chacun de ses épisodes, plus seulement sur le premier.
- Mobile : les épisodes manquants s'ouvrent désormais pour pouvoir être téléchargés (ils étaient inactifs).

## v1.26.007 — 10 octobre 2026

### Récupération automatique des blocages

- Un worker de sauvegarde JSON bloqué est remplacé après deux minutes ; les sauvegardes échouées sont réessayées avec les données les plus récentes.
- Dans Docker, un superviseur indépendant relance le serveur web après cinq minutes d'indisponibilité continue, avec dix minutes de grâce au démarrage, au moins quinze minutes entre les relances et au maximum trois relances par heure.
- Les échecs prolongés de sauvegarde sont détectés par la sonde de santé. Les processus de téléchargement et du résolveur conservent leur sortie de logs lors d'une relance du serveur web.
- L'arrêt tente d'enregistrer les changements en attente après l'arrêt des workers d'écriture. Les décisions de récupération apparaissent dans les logs sous `[watchdog]`.

## v1.26.006 — 8 octobre 2026

### Bibliothèque : proportions et filtres

- Le menu Genres est aligné à droite du compteur de titres.
- La page utilise la même largeur utile que le tableau de bord afin de conserver les mêmes proportions de cartes et d’espacements sur grand écran.

## v1.26.005 — 8 octobre 2026

### Téléchargements automatiques

- Réactivation par défaut de la recherche automatique des manquants, y compris pour les anciennes configurations désactivées ; une désactivation volontaire après cette mise à jour reste mémorisée.
- Le scan RSS horaire actualise les statuts des nouvelles sorties et reconnaît les titres originaux des films. La recherche des sorties récentes utilise la date connue lorsque la date VF manque.
- Les fréquences personnalisées des recherches automatiques sont plafonnées à huit heures pour prévoir au moins trois passages par jour, lorsque le serveur est actif.

### Bibliothèque et personnalisation

- Films, Séries et Collections sont regroupés dans la page Bibliothèque existante. Les anciennes adresses Films et Séries redirigent vers ses filtres.
- Les genres passent dans un menu déroulant au-dessus du nombre de titres. La grille occupe toute la largeur et reprend les dimensions des cartes du tableau de bord.
- La personnalisation des listes est accessible sur ordinateur dans Découverte et ajoutée au tableau de bord : ordre, masquage, réaffichage et réinitialisation, enregistrés par compte.
- Dans Découverte, la pastille verte des titres disponibles est réduite de moitié ; « Vu » apparaît en bas à droite, indépendamment du statut de téléchargement.

## v1.26.004 — Octobre 2026

### Téléchargements : remplacement sûr et statut seed

- L'ancien film reste disponible et lisible pendant le téléchargement de son remplacement ; il est retiré uniquement après installation et validation du nouveau fichier au nom final, sans suffixe « (2) » ni sauvegarde résiduelle.
- En cas de refus (fichier utilisé, nom occupé, fichier incomplet ou inaccessible), le nouveau est conservé pour trois nouvelles tentatives espacées de 10 minutes, y compris après redémarrage. Après le dernier échec, le nouveau est supprimé et l'ancien conservé ; Téléchargements affiche un message précis.
- Un torrent terminé en partage affiche « En seed » et ne devient plus bloqué à cause d'une vitesse de téléchargement nulle.

### Desktop : badges du hero

- Les badges techniques reprennent la présentation et l'alignement des genres ; « FHD » devient « 1080P » dans le hero desktop.

## v1.26.003 — Octobre 2026

### Desktop : badges techniques du hero à côté des genres

- Sur ordinateur, les badges de résolution, HDR, langue et codecs du hero sont affichés immédiatement après les genres, sur la même ligne si l’espace le permet.
- Leur présentation et leurs données restent identiques ; sur mobile et tablette, ils conservent leur emplacement en haut à droite.

## v1.26.002 — Octobre 2026

### Android mobile : timeline glissable et immersion

- Le curseur, la progression et le temps affiché suivent le doigt sur la timeline. Le saut vidéo est effectué au relâchement, sans rechargements répétés pendant le glissé.
- Le geste de timeline bloque la luminosité et le volume ; les contrôles restent visibles jusqu’au relâchement.
- Le lecteur utilise toute la surface de l’écran, en masquant les barres système.
- Les bandes noires intégrées dans un flux vidéo sont détectées sur plusieurs images claires concordantes et retirées par un zoom d’affichage progressif. Les scènes sombres ne déclenchent pas le zoom ; les vidéos natives en 21:9 sont exclues.

## v1.26.001 — Octobre 2026

### Accessibilité desktop par profil

- Dans Mon profil, une section Accessibilité permet de choisir la taille du texte sur ordinateur : 100 %, 110 % ou 120 %, avec aperçu immédiat et retour au réglage standard.
- La préférence est enregistrée dans le compte et retrouvée sur les autres ordinateurs. Elle ne modifie pas les applications Android ou TV.
- L’agrandissement couvre les textes de l’interface, les menus et les panneaux, dans les apparences Stable et Bêta, avec adaptation des zones de navigation et des commandes.
- À 100 %, les styles d’agrandissement sont entièrement désactivés ; les affiches, logos et vidéos conservent leurs dimensions.

## v1.25.201 — Octobre 2026

### Android mobile : lecteur discret et hauteur prioritaire

- En lecture, aucun titre ni logo : les contrôles compacts et les actions d’épisode disparaissent après 2,5 secondes sans interaction.
- En pause, un léger gradient accompagne le logo officiel du film ou de la série ; le titre sert de secours si le logo manque ou ne peut pas être chargé. Le logo disparaît dès la reprise.
- Timeline de 4 dp, poignée de 18 dp et cibles tactiles d’au moins 44 dp. Le badge de mode de lecture est réduit.
- Les formats vidéo et audio réellement lus sont affichés discrètement près des temps, sans inventer HDR ou Atmos ni reprendre les caractéristiques du fichier source après transcodage.
- La vidéo remplit la hauteur de l’écran en conservant ses proportions ; un contenu moins large que le téléphone conserve des bandes noires latérales.

## v1.25.200 — Octobre 2026

### Android mobile paysage : placement de l’aperçu vidéo

- Dans la fiche en deux volets, l’aperçu de la bande-annonce est décalé vers la gauche de 33 % de sa largeur, sans modifier sa taille ni son format.
- Le fondu, le texte et l’image de fond restent en place ; la vidéo qui dépasse est masquée aux limites de l’écran.

## v1.25.199 — Octobre 2026

### Android mobile paysage et couleurs du thème Bêta

- Accueil Android mobile en paysage : balayage horizontal du hero pour afficher le titre précédent ou suivant ; le délai de rotation automatique repart après une sélection manuelle.
- Fiche Android mobile en deux volets : le visuel et les dégradés couvrent toute la surface, avec un fondu continu vers le texte et le fond de page, sans coupure verticale.
- Apparence Bêta sur ordinateur : la recherche et les cartes des plateformes de Découverte reprennent les couleurs de la palette, y compris au survol et à la sélection.

## v1.25.198 — Octobre 2026

### Apparence Bêta : retour de la barre de recherche habituelle

- Sur ordinateur, l'apparence Bêta reprend la barre de recherche de l'apparence Stable, identique : on tape directement dans la barre du haut.
- La palette `Ctrl K` est retirée.

## v1.25.197 — Octobre 2026

### Apparence Bêta : Téléchargements fidèle à la maquette, fiche titre en onglets

- Téléchargements : sous le titre, un résumé en direct (téléchargements actifs, débit, espace libre) remplace le texte d'explication.
- Chaque ligne de la file est alignée en colonnes : contenu, progression, débit, temps restant, sources. Les actions restent discrètes (pause, recherche, suppression, détails).
- La progression change de couleur selon l'état : violet en cours, gris en attente, vert terminé, rouge bloqué.
- La colonne « Sources » affiche maintenant le vrai nombre de pairs, au lieu de flèches vides.
- La colonne de droite s'organise en « Débit en direct », avec une courbe remplie, et en « État ». Les boutons groupés ne sont plus rouges, sauf au survol.
- Fiche d'un titre sur ordinateur : Épisodes, Distribution, Similaires et Détails passent en onglets sous le résumé.
- Correction : l'infobulle « Détails » affichait un texte technique au lieu du mot traduit.
- Les reprises de lecture ne changent pas. Stable, le mobile et les applications TV non plus.

## v1.25.196 — Octobre 2026

### Android mobile : correctif

- L'Historique de Mon espace ne fait plus planter l'application quand un même film ou épisode y figure plusieurs fois (revu ou relancé) : chaque titre n'apparaît qu'une fois, à sa date la plus récente.

## v1.25.195 — Octobre 2026

### Apparence Bêta : accueil plein cadre sur ordinateur

- La grande image de l'accueil sort de son cadre : elle occupe toute la largeur, passe sous la barre du haut et se fond dans le noir de la page.
- Le titre, le résumé et les boutons sont alignés sur le reste de la page.
- Le diaporama, le logo du titre, la bande-annonce en fond et les cartes des plateformes ne changent pas. Stable, le mobile et les applications TV ne changent pas non plus.

## v1.25.194 — Octobre 2026

### Android mobile : refonte premium, recherche, lecteur et réglages

- Recherche : avec « Tout », les personnes trouvées apparaissent en tête, en photos rondes, avant les films et séries.
- Chaque résultat indique s'il est déjà dans la bibliothèque ou en cours de téléchargement.
- Les filtres (genres, durée, plateformes…) s'ouvrent en feuille depuis le bas en portrait, avec une liste qui défile.
- Les onglets actifs (Films/Séries, En cours/Terminés, filtres de recherche) passent en blanc, comme les saisons.
- Lecteur : un double appui à gauche ou à droite recule ou avance de 10 s, et un glissé vertical règle la luminosité (à gauche) ou le volume (à droite).
- Téléchargements : un résumé en tête montre la progression globale, le débit total et la fin estimée.
- Réglages : la mise à jour automatique devient une ligne claire avec un interrupteur.
- L'écran de mise à jour est plus lisible sur téléphone.

## v1.25.193 — Octobre 2026

### Apparence Bêta : « Salle obscure » s'étend à tout l'ordinateur

- Toutes les couleurs sont unifiées : un noir profond, un seul violet pour les sélections et la progression. Le cyan, le bleu électrique et les dégradés rose disparaissent des boutons, filtres et panneaux.
- Le vert, l'orange et le rouge gardent leur sens : terminé, attention, échec.
- Page Téléchargements retravaillée : onglets soulignés, filtres en puces, lignes plus sobres, progression violette, vitesses lisibles en chiffres alignés, puces d'état colorées selon l'état, et colonne live (graphique, débits, compteurs) assortie au reste.
- Le bouton principal (Lire, Reprendre, Ajouter à la bibliothèque) passe en clair sur l'accueil et sur la fiche d'un titre. Les autres actions restent des icônes, avec leur nom au survol.
- Bibliothèque : les filtres Type et Tri n'apparaissent plus deux fois, ils restent dans la barre d'outils du haut.
- L'accueil des réglages perd ses halos colorés et reprend les mêmes surfaces que le reste.
- Les cartes des plateformes, leurs logos et leurs effets au survol ne changent pas. Stable, le mobile et les applications TV ne changent pas non plus.

## v1.25.192 — Octobre 2026

### Android mobile : refonte premium de la fiche film et série

- La fiche prend la couleur de l'affiche : le fond se teinte doucement selon le titre au lieu d'un noir identique partout.
- En paysage et sur Fold ouvert à plat, la fiche s'affiche en deux volets : l'image reste fixe à gauche et les informations défilent à droite.
- Sur Fold ouvert tenu droit, la fiche reprend la mise en page portrait avec plus d'espace.
- Le bouton Lire est blanc partout, et la progression de reprise s'affiche directement dans le bouton.
- En portrait, « Lire depuis le début » et « Marquer vu » deviennent des boutons ronds sur une seule ligne.
- Les saisons se choisissent avec des puces compactes « Saison 2 · 10 ép. » sur téléphone et Fold.
- En portrait, un épisode s'ouvre dans une feuille qui monte du bas, refermable d'un appui au-dessus.

## v1.25.191 — Octobre 2026

### Android mobile : refonte premium, première étape (châssis)

- Le Z Fold ouvert tenu droit n'affiche plus l'interface TV : il a maintenant sa propre mise en page tactile, avec un rail de navigation légendé à gauche.
- Nouveau rail de navigation en verre dépoli en paysage et sur Fold. Il intègre la recherche, et l'onglet Téléchargements affiche un anneau de progression pendant un téléchargement.
- Sur Fold ouvert à plat ou sur tablette, le panneau de droite garde sa place quand l'écran est assez large et adopte le même style verre.
- La vedette de l'accueil passe en pleine largeur en paysage et sur Fold, avec son résumé et un bouton Lecture blanc plus lisible.
- Le dock du bas est plus léger : l'onglet actif est marqué par une icône violette soulignée au lieu d'une pilule colorée.
- La recherche de l'accueil en portrait devient une icône dans l'en-tête, ce qui laisse plus de place au contenu.
- Les boutons et vignettes réagissent au toucher par un léger enfoncement, et les textes secondaires prennent une teinte plus douce.
- Le bouton Movviz AI flottant ne change pas.

## v1.25.190 — Octobre 2026

### Apparence Bêta : premiers pas de « Salle obscure » sur ordinateur

- Nouvelle palette de commandes : `Ctrl K` (ou un clic sur la barre du haut) cherche à la fois les films et séries, les pages et les réglages, et propose de lancer la recherche dans Découverte ou une recherche torrent.
- La barre du haut s'allège : la langue et le lien Soutenir Movviz passent dans le menu du profil, et le cœur ne bat plus en continu.
- Couleurs plus sombres et neutres, entrée active de la barre latérale en surface surélevée, polices dédiées à Movviz (embarquées, sans connexion), titres de page sans dégradé et un seul anneau de focus, identique à la souris et au clavier.
- Un lien vers un réglage précis ouvre désormais le bon onglet même quand la page Réglages est déjà affichée.
- L'apparence Stable, le mobile et les applications TV ne changent pas.

## v1.25.189 — Octobre 2026

### Android TV : nouvelle interface Bêta à essayer

- Nouveau réglage Paramètres > Apparence > Interface Bêta. Il est désactivé par défaut : l'apparence actuelle ne change pas tant que vous ne l'activez pas.
- Avec l'interface Bêta, les textes sont plus grands et lisibles depuis le canapé (badges, notes, synopsis, informations des fiches), et la sélection a partout le même cadre blanc.
- Les rangées, affiches et cartes de reprise sont alignées sur une même marge et un peu plus grandes ; la barre de progression des reprises est plus visible.
- La vedette de l'accueil ne change plus pendant que vous êtes sur son bouton, et ce bouton s'appelle désormais « Voir la fiche », ce qu'il fait réellement.

## v1.25.188 — Octobre 2026

### Android mobile : recherche par acteur

- Dans l’onglet Acteurs de la recherche, toucher un acteur ouvre maintenant sa fiche avec sa filmographie.
- Chaque résultat affiche la photo et le métier de la personne, et la recherche indique quand elle charge ou échoue au lieu d’afficher « Aucun acteur ».
- La recherche d’acteurs (mobile et web) trouve beaucoup plus de personnes : elle utilise désormais la recherche TMDb dédiée aux personnes.

## v1.25.187 — Octobre 2026

### Movviz Companion : suivi en direct du téléchargement

- Le bouton affiche maintenant le pourcentage de téléchargement en temps réel, avec une fine barre de progression, et se met à jour tout seul : plus besoin d’actualiser la page.
- Quand le téléchargement se termine, le bouton passe automatiquement en « Disponible » avec l’accès direct à la fiche dans Movviz.
- Messages d’erreur plus précis quand la connexion au serveur échoue (accès non autorisé, serveur à mettre à jour, serveur injoignable), et demande d’autorisation plus fiable pour un serveur en HTTP.

## v1.25.186 — Octobre 2026

### Movviz Companion : installation corrigée

- L’extension se charge de nouveau dans Chrome et Edge : une déclaration invalide de l’icône l’empêchait de s’installer depuis la version précédente.

## v1.25.185 — Octobre 2026

### Movviz Companion : logo visible et bouton plus lisible

- Le logo Movviz s’affiche enfin dans le bouton, sur tous les sites pris en charge.
- Le bouton est désormais une carte sombre avec un halo violet, plus grande et lisible même sur les pages blanches. Quand un titre est disponible, « Ouvrir dans Movviz » devient le bouton principal.

## v1.25.184 — Octobre 2026

### Movviz Companion : logo net

- L’icône de l’extension reprend le logo Movviz en PNG transparent, sans le contour sombre qui apparaissait sur les bords.

## v1.25.183 — Octobre 2026

### Movviz Companion : demande tes films et séries depuis les sites de cinéma

- Nouvelle extension navigateur (Chrome, Edge, Brave) : un bouton Movviz apparaît sur TMDb, IMDb, AlloCiné, SensCritique, TheTVDB, Letterboxd, Rotten Tomatoes, JustWatch, Trakt et Taste pour demander un film ou une série en un clic.
- Le statut s’affiche en direct (en attente, en cours, disponible) avec un accès direct à la fiche dans Movviz. Si un site change sa mise en page, le bouton reste visible en bas à gauche.
- Connexion avec un jeton API personnel (Profil, Jetons API) : la demande suit tes droits habituels, approuvée tout de suite pour un administrateur ou un utilisateur en approbation automatique.
- L’archive de l’extension est jointe à chaque release, avec une page d’options aux couleurs de Movviz disponible dans les cinq langues.

## v1.25.182 — Octobre 2026

### Lecture : pause/reprise fiables et gros fichiers qui ne tournent plus dans le vide

- Une pause de plus de quelques secondes, ou la lecture d’un gros fichier, ne coupe plus la connexion vidéo : sur Android TV et mobile, le lecteur n’impose plus de durée maximale à un flux, et le serveur ne l’interrompt plus au bout de 5 minutes.
- Il est de nouveau possible de mettre en pause pendant un chargement, et l’icône suit l’état réel. Un lecteur laissé en pause le reste après une reprise automatique, et la sortie de l’écran met bien la lecture en pause même pendant un chargement.
- Moins de mémoire utilisée : la bande-annonce de l’accueil est libérée dès que le lecteur s’ouvre ou que l’application passe en arrière-plan.
- Lecture des fichiers locaux plus fluide sur les gros fichiers.

## v1.25.181 — Octobre 2026

### Films et Séries : titres de rangées corrects et rangées personnalisables

- Les rangées de suggestions des pages Films et Séries portent enfin leur vrai nom (Salués par la critique, Anime, Action, Comédie, etc.) au lieu de « Films » ou « Séries » partout.
- Nouveau bouton crayon sur Films, Séries et Découvrir : chaque utilisateur peut monter, descendre, placer en premier ou masquer une rangée de suggestions, et la remettre à tout moment. L’organisation est enregistrée sur son compte, page par page, et un bouton permet de revenir à l’ordre par défaut.

## v1.25.180 — Octobre 2026

### Samsung Tizen : parcours plus proche d'Android TV NX

- Réglages, fiche titre, saisons et épisodes revus : état vu/non vu, compteur d'épisodes vus et manquants, reprise à l'endroit exact ou depuis le début.
- Accueil cohérent quand l'IA n'est pas activée : aucune zone vide ni élément IA visible.
- Nouveaux libellés traduits dans les cinq langues, et audit UX de la version Samsung ajouté à la documentation de portage.

## v1.25.179 — Octobre 2026

### Téléchargements : fin des mauvaises éditions et des mots interdits contournés

- Une release d'une édition nationale d'une émission n'est plus prise pour la série de base : « Hot Ones Quebec » n'est plus téléchargée pour « Hot Ones » (même chose pour Canada, France, Belgique, Australie, etc.).
- « Remplacer les bloqués » respecte désormais les mots interdits : une release contenant un terme interdit (par exemple VFQ) n'est plus choisie automatiquement, quel que soit son score. La recherche manuelle continue de tout afficher.

## v1.25.178 — Octobre 2026

### Samsung Tizen : premier client NX en bêta et release GitHub

- Ajout d’un client Samsung TV packagé en `.wgt`, avec les couleurs, la police Roboto, le logo, le rail au focus et les dimensions issus d’Android TV NX. Écrans serveur, connexion Movviz/Plex par code et QR, sélection de profils, accueil avec hero, bibliothèque, découverte, recherche et fiche titre unique avec saisons/épisodes et distribution.
- Réutilisation des routes et règles serveur pour les comptes, reprises, historiques, statuts vus, listes personnelles, demandes de titres, recherches de téléchargements et IA lorsque celle-ci est activée. Les profils restaurent chacun leur session authentifiée ; aucun jeton Plex n’est envoyé au client.
- Adaptateur AVPlay avec lecture authentifiée, reprise, pause, déplacement dans le flux, choix audio/sous-titres par replanification serveur, progression et épisode suivant. Capacités déclarées limitées à H.264/AAC SDR 1080p en attendant les essais matériels ; la lecture sur TV physique et la parité complète Android TV ne sont pas encore validées.
- Workflow Samsung sur les mêmes tags `v*` que les autres plateformes : vérification des types/tests, archive et SHA-256 joints à la release. Sans certificats Samsung configurés, le paquet porte explicitement le nom `client-unsigned.wgt` et doit être signé avant installation. HEVC/HDR/4K, bandes-annonces, marqueurs et réglages avancés restent à finaliser et à vérifier sur le modèle cible.

## v1.25.177 — Octobre 2026

### Android TV : retours et ouverture de saison au D-pad

- Au retour d'une fiche ouverte depuis la recherche, le focus revient sur la carte choisie, avec restauration du filtre et de la grille.
- Une saison s'ouvre sur l'action de lecture de son en-tête, sans masquer celui-ci. Le retour d'une fiche épisode conserve la priorité à sa carte d'origine ; les déplacements Compose et les règles de lecture restent inchangés.

## v1.25.176 — Octobre 2026

### Android TV : saisie de recherche allégée

- La saisie n'invalide plus tout le conteneur de navigation à chaque lettre. La normalisation des titres de bibliothèque est calculée une fois par actualisation, et les correspondances et leur tri sont calculés hors du thread d'affichage.
- Les calculs obsolètes sont annulés et leurs résultats ne peuvent pas remplacer ceux de la nouvelle saisie. Priorité à la bibliothèque, tri, filtres, dédoublonnage, pastilles vues, temporisation réseau et navigation à la télécommande sont conservés.

## v1.25.175 — Octobre 2026

### Bêta : reflet lumineux sur le contour des cartes

- Au survol desktop, un reflet fin blanc-violet suit la souris sur le bord des cartes. Le centre est masqué pour préserver les couleurs et la lisibilité des affiches, avec un halo extérieur discret.
- Aucun zoom ou agrandissement ajouté : le suivi souris existant est conservé. Aucun changement du fond, du mode Stable, des contenus ou de la lecture ; aucune bibliothèque supplémentaire ni animation permanente.

## v1.25.174 — Octobre 2026

### Ajouts récents : ne pas confondre changement de vue et arrivée de fichier

- La synchronisation et la réconciliation Plex conservent la date d'arrivée d'un fichier déjà connu. Passer des épisodes en vus ou non vus, ou rafraîchir leurs métadonnées, ne leur redonne plus artificiellement la date de synchronisation dans les ajouts récents.
- Un premier import utilise la date d'ajout réelle fournie par Plex ; un vrai remplacement de fichier conserve son comportement de nouvelle arrivée. Les dates d'acquisitions locales déjà enregistrées sont préservées.
- Correction dans la source partagée des données, sans modifier les vues, les historiques, les comptes Plex ni les règles de reprise.

## v1.25.173 — Octobre 2026

### Réglages utiles, saisons spéciales et Découverte

- Suppression des options d'accueil neutralisées (statistiques, file de téléchargements et tâches) et des profils de qualité graphique. La composition actuelle et le rendu graphique standard restent fixes ; couper les animations et choisir Stable/Bêta restent disponibles. Les textes des choix retirés sont nettoyés ; le wizard conserve uniquement ses choix encore utiles.
- Le lecteur intégré s'appelle Movviz player, activé par défaut. Le choix personnel désactivé ouvre Plex, y compris lorsqu'une source locale aurait autrement contourné ce choix. Les préférences explicites des comptes existants restent conservées ; le moteur reste automatique.
- Sur desktop, l'option existante des épisodes spéciaux pilote désormais réellement l'affichage de la saison 0. Elle est désactivée une seule fois pour tous les profils après cette mise à jour, puis chacun peut la réactiver. Sur Android TV, les spéciaux sont masqués comme ils le sont déjà sur smartphone. Aucun fichier, historique ou statut vu n'est supprimé.
- Découverte propose Nouveautés, Tendance, Meilleur et Pour vous dans le même sélecteur, pour toutes les plateformes. Le tri est conservé au changement de plateforme ou de type ; Pour vous utilise les recommandations du compte, filtrées par la plateforme choisie. Avec des filtres supplémentaires, les résultats filtrés sont réordonnés sans changer leur pagination.
- Dans Films et Séries, les rangées de plateformes distinguent maintenant les suggestions pour vous et les nouveautés, avec les mêmes libellés que Découverte.
- Suppression du cadre rectangulaire ajouté dans le champ de recherche Bêta ; seul son contour arrondi indique le focus.

## v1.25.172 — Octobre 2026

### Bêta : fond original et interactions affinées

- Le fond de page et celui de la sidebar retrouvent le thème original : aucun fond décoratif ajouté en Bêta. Le suivi souris et le relief des tuiles sont conservés.
- Les badges de notes et d'épisodes sont plus lisibles, les barres de reprise mieux définies et la plateforme sélectionnée dans Découverte dispose d'un repère discret.
- Les boutons du hero et les flèches des carrousels donnent un retour visuel plus net au survol, au clic et au clavier, sans déplacer la mise en page.
- Ces finitions restent réservées à Bêta sur desktop, respectent la réduction des animations et ne modifient ni la lecture, ni les données, ni les préchargements.

## v1.25.171 — Octobre 2026

### Bêta : finition cinéma premium desktop

- Bêta applique désormais une apparence cohérente au dashboard, aux cartes de films et séries, à Découverte, aux fiches, à la recherche, aux réglages et au panneau Movviz AI. Stable garde son apparence existante.
- Les affiches et plateformes disposent d'une lumière au survol et d'un léger relief. Les contrôles, fenêtres de prévisualisation et fiches sont harmonisés ; les transitions de fiches sont affinées sans remplacer leur comportement.
- Les effets de pointeur partagent une seule tâche par frame, sans recomposition React ni animation permanente. Ils sont coupés pendant la lecture, sur les écrans tactiles et lorsque les animations sont réduites.
- Les réglages et le cache d'apparence sont vérifiés contre le profil connecté. Les données, la recherche, les carrousels, les préchargements et les règles de lecture ne sont pas modifiés.
- Les effets sélectionnés dans les bibliothèques gratuites sont adaptés à Movviz sans empiler leurs moteurs ni ajouter de dépendance de production.

## v1.25.170 — Octobre 2026

### Affichage Stable et Bêta

- Le sélecteur Accueil et carrousels propose désormais Stable (l'interface actuelle, par défaut) et Bêta (la nouvelle finition premium desktop). Le tableau de bord applique réellement le mode enregistré et permet de revenir à Stable.
- Les anciens modes Cinéma, Classique et Compact deviennent Stable. Les réglages de vidéos, de contenu et de carrousels restent conservés et communs aux deux apparences.
- Bêta affine le cadre du hero, les boutons, les titres et les plateformes, sans changer la lecture ou les données. Les styles premium restent exclusivement activés en Bêta.
- Le choix reste propre à chaque profil ; une erreur de sauvegarde ne laisse plus croire que le nouveau mode est enregistré.

## v1.25.169 — Octobre 2026

### Correction de publication Docker

- Le README est inclus dans le contexte de build Docker pour permettre la validation des versions et du changelog. Le contrôle reste actif ; aucun comportement utilisateur n'est modifié.
- Cette publication reprend les corrections de vues et de reprises de la version 1.25.168 dont le build Docker avait échoué.

## v1.25.168 — Octobre 2026

### Vues et reprises cohérentes sur tous les appareils

- Android TV et smartphone utilisent désormais la même décision serveur que le web à la fermeture et au changement d'épisode : épisodes à 80 %, films selon leur générique ou la marge de fin existante, avec la protection de temps de lecture réel. La fin naturelle reste une validation explicite.
- Les reprises S01E01 sans progression sont retirées des sources locale et Plex, notamment après un import incomplet. Un premier épisode réellement commencé et les passages à une saison suivante restent disponibles.
- Aucune suppression de vues ou d'historique importé ; la séparation des profils Plex et la synchronisation existante sont conservées.

## v1.25.167 — Octobre 2026

### Changelog après mise à jour

- La fenêtre Nouveautés ne marque plus une version comme lue en cas d'erreur, de notes absentes ou tant que le splash la masque. La validation intervient à sa fermeture.
- Les chargements interrompus sont annulés et les erreurs transitoires disposent de deux nouvelles tentatives. Les anciennes validations non fiables ne masquent plus les notes.
- Les notes des versions 163 à 166 sont rétablies. Le changelog est inclus dans le serveur autonome et le build vérifie désormais les notes ainsi que les versions du README et du lockfile.

### Rattrapage des nouveautés récentes

- Les carrousels préparent deux écrans d'avance, avec une anticipation limitée et priorité aux images visibles, recherches et fiches demandées.
- La reprise d'une série ne propose plus d'épisode inexistant ou absent ; les vues, l'historique importé et la séparation des comptes Plex sont préservés.
- La version installée et le bloc mise à jour sont de retour en bas de la sidebar, en modes ouvert et compact.

## v1.25.166 — Octobre 2026

### Version et mise à jour dans la sidebar

- La version installée est à nouveau visible sous le profil, y compris en mode compact.
- Le bloc mise à jour revient pour les administrateurs : installation sur Windows et Linux natif, accès aux informations sur Docker/NAS. La navigation reste inchangée.

## v1.25.165 — Octobre 2026

### Priorité à la navigation

- La détection d'activité couvre clavier, tactile, défilement et navigation. La priorité est renouvelée pendant les chargements utiles, pas par les rafraîchissements déjà en cache.
- Les images visibles ne patientent pas derrière l'anticipation. Les carrousels proches préparent deux écrans d'avance, avec deux préchargements spéculatifs et un décodage à la fois pour l'ensemble des rangées.
- Les tâches de fond sont correctement classées ; les demandes utilisateur TMDb restent prioritaires, avec ordre stable et limites de concurrence conservées.

## v1.25.164 — Octobre 2026

### Reprises valides uniquement

- Le prochain épisode vient du catalogue réel, ordonné par saison et épisode. Une série terminée ne fabrique plus un épisode supplémentaire.
- Un épisode suivant absent empêche la reprise sans sauter vers un épisode ultérieur ; un épisode en cours disponible garde la priorité.
- La vérification s'applique aux reprises locales et Plex, sans modifier les vues, l'historique importé ni les règles de synchronisation des profils.

## v1.25.163 — Octobre 2026

### Réactivité des carrousels

- Les rangées préchargent deux largeurs d'avance et évitent les rendus inutiles pendant le défilement.
- Le compteur de téléchargements ne s'affiche plus deux fois dans la sidebar ouverte.

## v1.25.162 — Octobre 2026

### OCS et YouTube

- OCS et YouTube restent toujours visibles dans Découverte, y compris si TMDb ne les liste pas pour la Belgique.
- Lorsqu'un catalogue fournisseur belge est vide, la recherche utilise automatiquement le catalogue France pour cette plateforme ; les résultats belges existants restent prioritaires.
- Le tri Découverte est ordonné Nouveautés, Tendances, Meilleur ; « Pour vous » reste accessible quel que soit le fournisseur.

## v1.25.161 — Octobre 2026

### Movviz AI plus vivant

- Les questions et tentatives d'usurpation sur le créateur reçoivent désormais des réponses mystérieuses variées, sans divulguer d'identité ni recycler la même phrase.
- Movviz AI peut taquiner avec insolence les choix réellement vus, et répondre à une insulte avec une légère pointe de mépris théâtral, sans escalade ni attaque gratuite.

## v1.25.160 — Octobre 2026

### Plateformes Découverte et téléchargements inactifs

- Cliquer une plateforme (tuile ou menu) ouvre son catalogue sans conserver l'ancienne recherche ou les filtres incompatibles ; le type Films/Séries reste inchangé.
- Les plateformes disponibles sont tirées des listes films et séries du pays choisi. OCS et YouTube ne sont plus proposés dans un pays où TMDb ne fournit aucun catalogue, sans bascule silencieuse vers la France.
- Un téléchargement sous 20 octets/s pendant deux minutes passe en « bloqué », même avec des pairs connectés ou un filet de données. Une reprise significative peut le remettre en fin de file.
- Les pauses, l'attente d'un créneau et les vérifications restent exclues du délai d'inactivité ; une reprise manuelle reçoit un nouveau délai complet.

## v1.25.159 — Octobre 2026

### Redémarrage du client torrent

- Bouton administrateur dans les paramètres rapides des téléchargements, avec « Redémarrage en cours… » et protection contre les doubles clics.
- Arrêt réel et recréation des clients torrent, puis restauration de la file, des pauses et de l'historique importé sans suppression des fichiers. Les processus natifs doivent être arrêtés avant leur remplacement.
- État consultable pendant l'opération ; en cas d'échec, la sauvegarde est conservée pour une nouvelle tentative au lieu d'écraser la file avec un état partiel.

## v1.25.158 — Octobre 2026

### Cartes Films et Séries sur desktop

- Les pages Films et Séries reprennent la largeur desktop du tableau de bord et de Découverte. Leurs rangées utilisent déjà le même composant et les mêmes dimensions responsive de cartes.
- Le rendu téléphone et tablette reste inchangé.

## v1.25.157 — Octobre 2026

### Termes autorisés de release

- Un terme autorisé doit être distinct : FRENCH ne contourne plus un interdit lorsqu'il est seulement contenu dans SUBFRENCH ou TRUEFRENCH.
- Les séparateurs habituels des releases restent acceptés, notamment VOSTFR+FRENCH. La règle commune couvre la sélection automatique et le contrôle après import, sans changer les exceptions manuelles.

## v1.25.156 — Octobre 2026

### Taille des cartes Découverte sur desktop

- Découverte utilise la même largeur de contenu et la même taille responsive de cartes que le tableau de bord sur desktop, dans les rangées et les grilles de résultats.
- Les placeholders suivent les mêmes dimensions ; les tailles sur téléphone et tablette restent inchangées.

## v1.25.155 — Octobre 2026

### Réactivité du premier chargement

- Les sources de Découverte et des pages Films/Séries répondent indépendamment : une source lente ne retient plus toutes les rangées. Les rangées déjà calculées restent disponibles immédiatement pendant une actualisation, et sont conservées si celle-ci échoue.
- Les suggestions gardent tout l'historique, le classement et les filtres par profil. Les états vus et les rejets sont vérifiés aussi sur les données servies depuis le cache.
- Le remplissage progressif utilise la voie de basse priorité et n'ajoute plus d'attente réseau au premier passage. Les appareils sont prévenus lorsque les rangées deviennent disponibles ; le web dispose d'un rattrapage limité au temps de préparation.
- Le calcul des acteurs et mots-clés ne charge plus de bandes-annonces, de notes externes ni de plateformes inutiles. Les calculs simultanés d'un même profil sont mutualisés ; les vraies fiches conservent leur fonctionnement.

## v1.25.154 — Octobre 2026

### Suggestions fondées sur tout l'historique

- Tous les titres vus du profil contribuent au bassin de suggestions, sans plafond de 20 titres ni mélange entre utilisateurs. Le classement conserve les notes, les préférences, le consensus entre titres et la diversité.
- Les suggestions du dashboard, des films et des séries utilisent le même bassin ; Netflix, Disney+ et Prime Video filtrent ce bassin complet selon la disponibilité dans le pays du profil, au lieu de classer un catalogue indépendant.
- Les relations et les disponibilités publiques sont mises en cache progressivement avec une concurrence limitée. Les rangées web, smartphone et Android TV se rafraîchissent automatiquement à mesure de leur préparation, sans changer les DTO existants.
- Les titres vus ou rejetés restent exclus. Les nouveautés, les tendances et les rangées éditoriales conservent leur fonctionnement ; les suggestions personnelles ne sont plus complétées artificiellement par les mieux notés génériques.

## v1.25.153 — Octobre 2026

### Pause réelle et export d'historique Plex

- La pause WebTorrent ferme les connexions de transfert existantes et rejette leurs reconnexions pendant la pause, sans supprimer les fichiers ni perdre leur sélection. Les récupérations automatiques ne s'exécutent plus sur un torrent pausé.
- Les commandes pause/reprise attendent la réponse du moteur ; un échec ne retourne plus un succès trompeur et l'état manuel est persisté.
- Un export explicite permet de transmettre les vues historiques d'un profil Movviz à son propre compte Plex via la file durable existante. Les autres profils, les dates Movviz et les lectures en cours restent inchangés ; les imports ordinaires ne créent toujours aucune boucle.

## v1.25.152 — Octobre 2026

### Progression SQLite et cohérence des vues

- L'écriture de progression SQLite utilise le bon nombre de paramètres ; elle ne peut plus échouer sur « 34 values for 33 columns ».
- Après synchronisation, le miroir JSON reprend les décisions canoniques du même utilisateur, sans nouvelle décision ni propagation Plex, en conservant les dates et les états inconnus. Cette réparation ne réinitialise aucune lecture en cours.
- Un miroir JSON illisible ne masque plus les décisions SQLite valides. Le contrôle du bundle vérifie aussi une vraie écriture de progression et la réparation du miroir sans ajouter d'événement d'historique.

## v1.25.151 — Octobre 2026

### Moteur SQLite en production

- Le chargement du module SQLite reste fonctionnel dans le bundle Webpack de production, au lieu d'être remplacé par un chargeur inexistant.
- À la remise en service, les vues JSON de chaque utilisateur complètent uniquement les états canoniques inconnus, avec leurs dates d'origine. Une décision canonique existante, notamment « non vu », n'est jamais écrasée ; aucune vue n'est envoyée vers Plex par cette récupération.
- Un contrôle exécuté sur le vrai bundle de production vérifie SQLite, la conservation des vues et des dates, l'isolation des utilisateurs et le respect des décisions « non vu ».

## v1.25.150 — Octobre 2026

### Vérification de l'import Plex

- L'import d'un ancien profil vérifie les vues dans le stockage effectivement utilisé par les clients : SQLite lorsqu'il est disponible, sinon le repli JSON. Il ne confond plus l'absence du moteur SQLite avec l'absence de toutes les vues.
- Le rapport précise le stockage utilisé et les diagnostics Plex indiquent la disponibilité du moteur de contexte. Le repli JSON reste limité au même utilisateur et n'écrase pas les décisions d'un moteur SQLite disponible.

## v1.25.149 — Octobre 2026

### Vues Plex et recherche

- Les observations Plex sont dédupliquées par utilisateur et les anciens événements sans état vu peuvent être réparés sans écraser une décision plus récente.
- Les associations de comptes refusent les noms ambigus et le compte de liaison ne sert jamais de repli pour un profil partagé. Les historiques complets sont repris une fois puis rattrapés par pages, sans plafond total de vues.
- L'import d'un ancien compte vérifie désormais les états réellement enregistrés avant d'annoncer sa réussite.
- La recherche web conserve la frappe pendant les navigations et annule les réponses obsolètes. Android mobile et TV protègent aussi les recherches de titres et de personnes contre les réponses tardives et les appels redondants.

## v1.25.148 — Octobre 2026

### Indexeur YGGReborn

- YGGReborn est proposé dans le catalogue Torznab avec son URL API officielle. Le formulaire donne accès au guide officiel pour obtenir la clé API.

## v1.25.147 — Octobre 2026

### Indexeur V3x

- V3x est disponible dans le catalogue des indexeurs avec son URL Torznab préremplie et une authentification par clé API.
- Le formulaire d’ajout et de modification propose un lien vers les intégrations V3x pour récupérer la clé API.

## v1.25.146 — Octobre 2026

### Suivi des épisodes et reprise cohérente

- Un épisode est marqué vu dès 80 % de lecture ; la progression et la reprise utilisent le même seuil.
- Les lecteurs TV et mobile transmettent la saison et le numéro d’épisode afin d’enregistrer le statut vu sur le bon épisode. Les anciennes progressions identifiables sont réconciliées.
- Une série propose l’épisode en cours ou le prochain épisode non vu dans l’ordre des saisons, sans reprendre un épisode déjà terminé. La suite locale reste disponible pendant la synchronisation Plex.

## v1.25.145 — October 2026

### Navigation desktop continue

- Les titres Accueil, Bibliothèque et Activité et leurs espacements sont retirés de la sidebar. Toutes les entrées principales suivent une cadence uniforme de 44 px avec 4 px entre les lignes.

## v1.25.144 — October 2026

### Ajustements de la sidebar desktop

- Le bouton du rail compact occupe sa propre ligne sous le logo ; les icônes restent alignées verticalement entre les deux modes.
- Gestion n'affiche plus de titre en double et son flyout compact ne s'ouvre que sur demande, même depuis une page Gestion.
- Les badges du rail compact affichent les nombres jusqu'à 99, puis « 99+ ».

## v1.25.143 — October 2026

### Sidebar desktop stable et compacte

- La sidebar desktop mémorise désormais son état étendu ou compact (240 px / 76 px) et ne s'ouvre plus au passage de la souris.
- Les entrées gardent une géométrie de 44 px et un axe d'icône stable ; la navigation est organisée en Accueil, Bibliothèque, Activité et Gestion.
- Gestion dispose d'un badge agrégé, d'un flyout clavier dans le rail compact et la recherche torrent y est déplacée pour laisser la recherche globale à la Topbar.
- Les mises à jour ne créent plus de bruit permanent : Réglages affiche uniquement un indicateur lorsqu'une mise à jour est disponible.

## v1.25.142 — September 2026

### Statistiques du profil et pagination de l'historique

- Android mobile affiche les vrais totaux de la watchlist et des notes fournis par le serveur, même lorsque les rangées du profil n'en montrent qu'une partie. Le compteur de liste réagit immédiatement à l'appui.
- La page d'historique à 200 entrées conserve un élément de contrôle pour détecter la suite ; le curseur filtre directement la base afin de retrouver les pages anciennes sans charger davantage de cartes.

## v1.25.141 — September 2026

### Liste mobile : favoris conservés au-delà de 20 titres

- Le profil transmet jusqu'à 500 éléments de la watchlist à Android mobile. Le bouton favori d'un film ajouté après le 20e reste coché lors du rafraîchissement du profil.

## v1.25.140 — September 2026

### Lecture conservée après remplacement d'un épisode

- La TV garde « Lecture » dans la fiche épisode et la fiche saison dès que Movviz possède le fichier local ou une source de lecture valide.
- Plex enrichit les métadonnées sans pouvoir masquer la disponibilité locale.
- À l'ouverture d'une série ciblée, Movviz vérifie rapidement les chemins locaux puis les épisodes ambigus de cette seule série, sans scan global ni redémarrage de l'application.

## v1.25.139 — September 2026

### Assistant IA : les demandes de polar affichent des cartes

- « Un bon polar sombre » est reconnu comme une demande de recommandations et produit des cartes cliquables sur le web et Android mobile.
- Si le modèle renvoie une liste de titres au lieu du format attendu, Movviz la convertit en cartes. Les cartes déjà proposées sont réutilisées directement quand le modèle recopie l'historique ; le bloc technique « Cartes proposées » ne s'affiche plus dans la discussion.

## v1.25.138 — September 2026

### Épisodes retéléchargés : remplacement fiable du fichier

- Un nouvel épisode prend le nom et la place de l'ancien, même si le moteur l'avait provisoirement nommé comme un autre épisode. Le remplacement de S04E15 ne laisse plus S04E15 absent ni une copie « (2) » à côté de S04E16.
- Le nouveau fichier est vérifié et placé en attente avant le basculement. Si celui-ci échoue, l'ancien reste disponible et le moteur peut retenter l'import.
- Movviz TV, mobile et web lisent immédiatement le nouveau fichier local. L'analyse ffprobe continue en arrière-plan ; un callback d'import rejoué après le renommage est acquitté sans créer de doublon.

## v1.25.137 — September 2026

### Assistant IA : identité du créateur protégée

- Seul le compte authentifié du créateur bénéficie de la conversation complice prévue pour lui. Un autre utilisateur ne peut plus obtenir ce statut en affirmant être Seb ou en donnant son prénom.
- Les questions sur l'identité du créateur et les tentatives d'usurpation reçoivent une réponse mystérieuse sans appel au modèle. Les anciens échanges erronés sont écartés du contexte envoyé au modèle, dans le chat et les relances de session.

## v1.25.136 — September 2026

### Accueil : rangées dans le même ordre sur web, Android TV et Android mobile

- Les ajouts récents suivent immédiatement Reprendre. Sur Android TV, les ajouts Films et Séries TV restent deux rangées successives.
- « Moins de 40 minutes » apparaît juste après « Tendances Movviz ».
- L'ordre reste correct avec les anciennes configurations du dashboard ; Reprendre reste en tête sur Android dès qu'un média est à reprendre.

## v1.25.135 — September 2026

### Assistant IA : réponses lisibles et cliquables sur le web et Android mobile

- Les marqueurs internes de notes, faits et choix ne s'affichent plus dans la discussion, y compris dans les anciennes réponses et quand le modèle les échappe. Une simple question sur la note d'un film n'enregistre plus une note inventée.
- Les paragraphes, listes et mots mis en valeur sont rendus proprement. Les titres reconnus dans les réponses ouvrent leur fiche, et les réponses proposées deviennent des boutons faciles à toucher.

## v1.25.134 — September 2026

### Assistant IA : « ajoute à ma liste » instantané

- Quand on désigne une carte qu'il vient de montrer (« ajoute le deuxième à ma liste », « ajoute Mandibules à ma liste », « ajoute-les à ma liste »), l'assistant la range tout de suite dans Ma liste, sans attendre le modèle : moins d'une seconde au lieu d'une vingtaine.

## v1.25.133 — September 2026

### Assistant IA : « ajoute le deuxième à ma liste » n'ajoute que le deuxième

- « Ajoute le deuxième à ma liste » ajoutait toute la filmographie de la personne dont on parlait au lieu du seul titre visé. « Ma liste » était pris pour une demande de liste de films. L'assistant ajoute maintenant uniquement la carte désignée.

## v1.25.132 — September 2026

### Assistant IA : listes de films d'une personne, instantanées et fiables

- Les listes de cartes d'une personne (« tous les films de Dupieux », « les 3 meilleurs », « montre en 5 ») s'affichent tout de suite. Elles pouvaient attendre jusqu'à une minute : l'assistant redemandait au modèle des titres dont il n'avait plus besoin.
- « 10 films de Dupieux », « les 5 meilleurs films de Nolan » ou « 3 films des Dupieux » affichent maintenant le bon nombre de cartes des films de cette personne. Avant, l'assistant proposait des films sans rapport, comme Détour mortel. Le nom est d'abord vérifié sur TMDb : « 10 films d'horreur » reste une recommandation par genre.

## v1.25.131 — September 2026

### Assistant IA : « ajoute à ma liste » range dans Ma liste

- « Ajoute à ma liste », « mets-le dans ma watchlist » ou « garde-le dans mes favoris » ajoutent maintenant le titre à la liste de l'utilisateur (Ma liste), comme le bouton des fiches. Ça ne lance jamais de téléchargement.
- L'assistant comprend quels titres sont visés parmi les cartes qu'il vient de montrer : un titre cité, « le deuxième », « le dernier », « les 3 premiers » ou « ajoute-les ». Sinon, il prend le titre dont on parle.
- Il confirme ce qui a vraiment été rangé et réaffiche les cartes des titres ajoutés. La liste se met à jour tout de suite sur le web et sur Android.

## v1.25.130 — September 2026

### Assistant IA : les filmographies en cartes, et plus jamais d'ajout non demandé

- « Montre-moi tous les films de Quentin Dupieux » affiche maintenant des cartes cliquables, comme une recommandation par genre, au lieu d'une longue liste en texte. Chaque carte indique si le titre est déjà dans ta bibliothèque.
- Les relances sur la même personne fonctionnent : « montre-moi ses films », « les 10 meilleurs », « montre en 8 », « une liste de 3 films de Dupieux ». L'assistant reprend la personne dont on vient de parler et affiche le bon nombre de cartes, triées par note quand on demande les meilleurs. Avant, il répondait de mémoire, sans cartes, et prétendait même ne pas avoir accès au catalogue en ligne.
- L'assistant n'ajoute plus rien au téléchargement sans qu'on le lui demande. Une demande de liste avait lancé le téléchargement de trois films. Un ajout ne part désormais que sur une vraie demande (« ajoute », « télécharge », « récupère »…) ou sur un « oui » à sa propre proposition d'ajout. Sinon, les titres s'affichent en cartes, à ajouter d'un clic.

## v1.25.129 — September 2026

### Réglages IA : un test pour chaque clé

- Chaque clé Gemini a maintenant son propre bouton « Tester ». Le test passe uniquement par cette clé, avec le modèle choisi, sans qu'une autre clé prenne le relais : on voit tout de suite quelle clé répond, laquelle échoue et avec quel message de Google.
- Le résultat indique le temps de réponse de Google et le nombre de tokens de « réflexion » du modèle, pour comprendre d'où vient une réponse lente.
- Le bouton « Tester » du fournisseur teste désormais toutes les clés une par une et affiche un résultat sous chacune.

## v1.25.128 — September 2026

### Assistant IA : toujours le modèle choisi, une demande à la fois

- L'assistant utilise uniquement le modèle choisi dans les réglages IA. Il ne bascule plus jamais sur un autre modèle, en particulier pas sur les modèles limités à 20 demandes par jour.
- Un message envoyé, une seule demande à Google : chaque message part sur la clé suivante. Si une clé échoue, la même demande passe à la clé d'après, sans jamais doubler les envois.
- Si Google est surchargé sur toutes les clés, l'assistant attend 2 secondes et retente une fois, toujours avec le même modèle.

## v1.25.127 — September 2026

### Assistant IA : il tient le coup quand Google est surchargé

- Depuis deux jours, les modèles Gemini gratuits principaux (Flash Lite) sont souvent saturés chez Google : réponse « trop de demande » ou aucune réponse, sur toutes les clés à la fois. L'assistant retombait alors sur les modèles de secours, limités à 20 demandes par jour et vite épuisés : réponses ratées, et plus de cartes de films avec leurs boutons.
- Quand Google répond qu'il est surchargé, l'assistant attend maintenant 2 secondes et retente une fois les modèles principaux, au lieu d'abandonner.
- Réglages IA : le journal montre le détail de chaque tentative (modèle, clé, réponse exacte de Google), pour voir tout de suite d'où vient un échec.

## v1.25.126 — September 2026

### Plus de gel du serveur pendant la réconciliation Plex quotidienne

- Chaque nuit, la réconciliation complète avec Plex relançait l'analyse technique de tous les films en même temps, près de 2 000 d'un coup. Le NAS saturait, toutes les analyses échouaient, Movviz ne répondait plus et, faute de résultat enregistré, la même vague revenait le lendemain.
- Movviz analyse maintenant au plus deux fichiers à la fois, et une lecture qui démarre passe toujours devant les analyses en arrière-plan.
- Un film n'est ré-analysé après une synchro Plex que si son fichier a changé, ou s'il n'a encore jamais été analysé.
- Un fichier dont l'analyse échoue n'est plus réessayé à chaque synchro tant qu'il ne change pas. La lecture, elle, le réessaie toujours.
- En cas d'échec, les journaux indiquent maintenant la raison exacte donnée par l'outil d'analyse.

## v1.25.125 — September 2026

### Fiches : plus jamais « En attente de synchronisation Plex »

- Une série disponible sans lien Plex (Plex éteint, pas encore synchronisé, ou fichiers tout juste rangés) affichait un bouton grisé « En attente de synchronisation Plex » et ne se lisait pas. Movviz sait où sont les fichiers : le bouton lit maintenant directement le prochain épisode présent sur le disque (le premier non vu), et chaque épisode de la liste se lit aussi. Plex se synchronise en arrière-plan, sans jamais bloquer.
- Les séries déjà reliées à Plex gardent exactement le même comportement.

## v1.25.124 — September 2026

### Monster : rangement fiable sous Windows, et bouton pour le lancer

- Sous Windows, le dossier « Monster (2022)\Saison 04 » était créé mais restait vide : le système refusait de déplacer un fichier encore ouvert par un autre programme (Plex, un antivirus…). Le fichier est maintenant copié, sa taille vérifiée, et la bibliothèque utilise la copie tout de suite. L'original est supprimé dès qu'il est libéré.
- Fiche des séries Monster → Modifier : nouveau bouton « Ranger comme dans Plex » qui range les fichiers tout de suite et affiche le résultat de chaque épisode, avec l'erreur exacte si le système refuse.
- Fiches : le chemin affiché est celui du NAS (celui que voit Plex), et non plus celui de l'intérieur du conteneur Movviz, quand Movviz connaît la correspondance entre les deux.

## v1.25.123 — September 2026

### Monster : les quatre volets rangés comme une seule série pour Plex

- « Monstre : L'Histoire de Lizzie Borden » n'apparaissait nulle part dans Plex une fois téléchargé. TMDb présente chaque volet de l'anthologie Netflix Monster comme une série à part, alors que Plex n'en connaît qu'une, « Monster », dont ce sont les saisons. Rangée dans son propre dossier « Saison 1 », Lizzie Borden était fusionnée par Plex avec la saison 1 de Dahmer : ses épisodes y devenaient invisibles.
- Movviz range désormais l'anthologie comme Plex l'attend, dans le dossier « Monster (2022) » : Dahmer en saison 1, les frères Menendez en saison 2, Ed Gein en saison 3 et Lizzie Borden en saison 4. Les fichiers déjà téléchargés (Lizzie Borden, Ed Gein) sont déplacés automatiquement une minute après la mise à jour, puis Plex est relancé. Quand le NAS refuse un simple déplacement entre deux dossiers, le fichier est copié, vérifié, puis l’original supprimé. Dans Movviz, chaque volet reste une série à part, avec sa propre fiche.
- Cette règle ne concerne que Monster ; le renommage en masse n'y touche pas.

## v1.25.122 — September 2026

### Fiches : le chemin des fichiers en entier

- « Modifier la fiche » (le crayon) affiche maintenant le chemin complet des fichiers, sur plusieurs lignes au lieu d'être coupé, avec un bouton pour le copier.
- Pour une série, qui n'en montrait aucun : le dossier de la série, puis celui de chaque saison.
- Les chemins Windows (D:\…) s'affichent comme ceux du NAS.

## v1.25.120 — September 2026

### Assistant IA : contexte complet ou compact, au choix

- Réglages → Assistant IA : nouveau choix « Contexte de l'assistant ». Complet (par défaut) garde toutes les consignes détaillées ; Compact garde les mêmes règles et la même personnalité en environ 40 % plus court, pour des réponses un peu plus rapides.
- Dans les deux cas, l'assistant parle de façon plus humaine : phrases de longueurs variées, tournures naturelles, pas de liste quand une phrase suffit, pas de conclusion toute faite, et il peut hésiter, changer d'avis ou reconnaître simplement une erreur. Sa personnalité reste exactement la même.

## v1.25.119 — September 2026

### Assistant IA : il sait qui l'a créé

- L'assistant sait que Seb (profil dj41ph4) est son créateur. Avec lui, il est plus complice : clins d'œil à ses propres mises à jour et à ses bugs passés, franc-parler, et il ne se présente plus comme à un inconnu. Il garde sa personnalité et sa dignité : créateur ne veut pas dire maître.
- Avec tous les autres, il sait que la personne qui prétend l'avoir créé se trompe, et il le prend avec humour.
- Préparation d'une version allégée de ses consignes (même personnalité, mêmes règles, 40 % plus courte), testable seulement par un administrateur tant qu'elle n'a pas fait ses preuves.

## v1.25.118 — September 2026

### Android TV : retour sur l'accueil sans D-pad bloqué ni barre latérale

- Après être revenu d'une fiche ouverte depuis « Continuer à regarder », BAS depuis le bouton « Lire » du hero ne faisait plus rien. Le passage vers la rangée du dessous visait sa toute première carte, qui n'était plus affichée une fois la rangée défilée ou réordonnée. Les rangées de l'accueil s'ouvrent maintenant par la rangée elle-même : BAS arrive sur la dernière carte choisie, ou la première visible.
- Au retour d'une fiche, le focus revient dans l'accueil au lieu de rester sur la barre latérale, même quand tu étais descendu plus bas dans la page.

## v1.25.117 — September 2026

### Assistant IA : plus de films « dans la lignée » d'un titre qu'il avait mal compris

- Quand l'assistant proposait des films, il ajoutait d'office des titres « Dans la lignée de » celui dont vous parliez, même si tu n'avais rien demandé de tel. Il avait pris « rien d'autre » pour le film « Papa et rien d'autre » ; malgré ta correction, un simple « fais comme tu veux » donnait ensuite toute une liste dans la lignée de ce film.
- Les titres similaires ne sont ajoutés que si tu le demandes (« dans le même genre », « comme celui-là », « dans la lignée »…) ou pour la fiche que tu regardes.
- Quand tu le corriges (« je t'ai demandé… », « c'est pas ça », « tu as mal compris »), l'assistant oublie le titre qu'il avait cru reconnaître.

## v1.25.116 — September 2026

### Android TV : le focus reste où tu es, et les fiches s'ouvrent plus vite

- Plus de retour tout seul sur la barre latérale, ni de saut vers « Lire » pendant que tu navigues. Quand la fin d'un chargement (reprise, saisons, état « vu ») modifiait la fiche, l'app replaçait le focus d'office, parfois sur un bouton caché sous l'écran saison : il disparaissait alors complètement. Ces placements automatiques n'ont plus lieu dès que tu t'es déplacé, et jamais sous un écran ouvert par-dessus.
- Si un élément sélectionné disparaît pendant un chargement, le focus revient dans la fiche, sur ton dernier choix, au lieu de filer vers la barre latérale. GAUCHE, RETOUR et OK fonctionnent comme avant.
- « Reprendre » répond tout de suite au lieu d'interroger Plex pendant 2 à 5 secondes à chaque ouverture de fiche. La liste est rafraîchie en arrière-plan et relue dès qu'un « vu » ou une reprise change.
- TV et téléphone : jusqu'à 10 demandes simultanées vers le serveur au lieu de 5. Une demande lente ne fait plus attendre la fiche et les images derrière elle.

## v1.25.115 — September 2026

### Android TV : les fiches du compte propriétaire de Plex s'ouvrent à nouveau

- Pour le compte propriétaire du serveur Plex, ouvrir une fiche de série faisait vérifier chaque épisode auprès de Plex, par lots de 50 envoyés l'un après l'autre, avant de répondre : de 10 à 50 secondes sur une longue série. L'app TV abandonnait au bout de 20 secondes pendant que le serveur continuait, chaque fiche ouverte relançait une vérification complète, et les demandes de la TV s'empilaient derrière : fiches qui ne venaient jamais, images de la page précédente restées affichées.
- La fiche reçoit maintenant tout de suite l'état « vu » connu. La vérification auprès de Plex se fait en arrière-plan, une seule à la fois par titre et pas plus d'une fois toutes les deux minutes. Si Plex signale un vrai changement, la fiche se met à jour en direct sur tous tes appareils.

## v1.25.114 — September 2026

### Android TV : les ajouts récents ne se limitent plus à une seule série

- Quand une série arrive d'un coup (Regular Show, 15 épisodes le même jour), elle occupait presque toute la liste des derniers épisodes envoyée aux appareils. Une fois regroupée par série sur la TV, la rangée ne montrait plus qu'elle. La liste va maintenant jusqu'à couvrir vingt séries différentes : le bloc Regular Show avec ses 15 épisodes reste en tête, suivi des autres ajouts récents.
- Web et téléphone : la rangée qui montre chaque épisode reste limitée aux 24 derniers.

## v1.25.113 — September 2026

### Assistant IA : il lit aussi les films qu'il propose

- À voix haute, l'assistant ne lisait que son texte : les cartes restaient muettes, et une recommandation ne nommait aucun film. Il lit maintenant chaque titre proposé avec sa phrase, par exemple « Nobody : bourrin, jubilatoire et taillé dans le même bois que John Wick », sur le web comme sur le téléphone.
- Téléphone : seule une réponse à une question posée sur cet appareil est lue. Une conversation qui arrive d'un autre écran reste silencieuse.

## v1.25.112 — September 2026

### Android mobile : des voix aussi naturelles que sur PC

- L'assistant parle avec le moteur de synthèse de Google quand il est installé, la même famille de voix que Chrome sur PC, au lieu du moteur du téléphone (celui de Samsung sur un Galaxy, bien plus robotique).
- Les voix en ligne, les plus naturelles, passent en tête, et la meilleure est choisie d'office tant que tu n'en as pas choisi une autre. Hors connexion, le téléphone repasse tout seul sur sa voix locale.

## v1.25.111 — September 2026

### Assistant IA : fini les réponses qui traînent 10 secondes

- De temps en temps, Gemini met 10 à 15 secondes à répondre à une demande qu'il traite d'habitude en une seconde : le même message, renvoyé juste après, répond en 1,2 seconde. Si la réponse n'est pas arrivée au bout de 4 secondes, Movviz envoie maintenant la même demande avec la clé suivante et garde la première réponse qui arrive ; l'autre est annulée.
- Une réponse normale ne coûte jamais de demande en plus : la relance ne part que pour une demande en retard.

## v1.25.110 — September 2026

### Android TV : fin des chargements infinis sur le compte propriétaire de Plex

- Seul le compte propriétaire du serveur Plex vérifie, à chaque ouverture de fiche, l'état « vu » de chaque épisode directement auprès de Plex. Pour un épisode jamais regardé, Plex ne donne aucune date, et Movviz n'en avait aucune trace non plus. Movviz y voyait pourtant une différence et enregistrait un « non vu » daté de l'instant de la vérification : un nouveau à chaque vérification, prévenait tes appareils, qui relisaient la fiche, ce qui relançait la vérification, une fois par seconde, sans fin. C'est pour ça que seul ce compte était bloqué.
- Un épisode jamais vu des deux côtés reste « jamais vu » : Movviz ne lui invente plus de date de « non vu ». Plus de réécriture inutile, plus de boucle, et plus de fausse date récente qui aurait pu l'emporter sur un vrai « vu » plus ancien arrivé ensuite (un import par exemple). Un vrai « non vu » est toujours enregistré : un épisode repassé à « non vu » dans Plex, ou vu dans Movviz mais non vu dans Plex.
- Par sécurité, tes appareils ne sont plus prévenus que lorsqu’un « vu » ou « Reprendre » change vraiment : une synchronisation Plex qui réaffirme un « vu » déjà connu ne déclenche plus rien. Le temps réel entre appareils fonctionne comme avant.

## v1.25.108 — September 2026

### Android mobile : la saisie du chat colle au clavier

- Sur certains téléphones, la zone de saisie de Movviz AI flottait au milieu de l'écran quand le clavier s'ouvrait : Android avait déjà remonté l'écran et la hauteur du clavier était comptée une deuxième fois. La marge se calcule maintenant à partir de la position réelle du clavier, et la saisie reste collée juste au-dessus, comme dans toute messagerie.

## v1.25.107 — September 2026

### Temps réel : la conversation avec Movviz AI suit sur tous tes écrans

- Une conversation commencée sur le PC continue sur le téléphone, et inversement : chaque question et chaque réponse apparaissent aussitôt sur tes autres appareils, sans rouvrir le chat.
- « Effacer » efface la conversation partout en même temps, et une carte remplacée (« Déjà vu », « Pas pour moi ») l'est aussi sur les autres écrans.
- « Lance-le » ne démarre la lecture que sur l'appareil où tu l'as demandé, jamais sur un autre écran qui affiche la même conversation.

## v1.25.106 — September 2026

### Assistant IA : il connaît la date et l'heure

- L'assistant connaît maintenant le jour et l'heure réels, à l'heure de ton appareil (web, téléphone). Il ne prend plus une date passée pour « le futur », il calcule correctement les durées, les âges et les anniversaires, et il sait quand il est tard.
- Documentation : le README a été entièrement réécrit et détaille chaque fonctionnalité de Movviz.

## v1.25.105 — September 2026

### Temps réel : « Disponible → Lire » à l'instant, accueil Android à jour

- Android TV et téléphone : l'accueil reflète enfin les changements en direct. « Reprendre », les épisodes récents et la bibliothèque rafraîchis en temps réel n'atteignaient pas l'écran d'accueil, qui lisait une copie figée. Même chose pour la carte retirée de « Reprendre » quand on marque un titre vu.
- Temps réel : quand un téléchargement se termine, la fiche ouverte passe aussitôt à « Lire » et l'épisode apparaît dans « Épisodes récemment ajoutés », sans relire toute la bibliothèque : seul le titre concerné est relu.
- Fiches Android : plus aucune relecture en boucle pendant un téléchargement. La fiche est lue à l'ouverture, puis seulement quand le serveur signale un changement.
- Web : pas de changement, il réagissait déjà à ces événements.

## v1.25.104 — September 2026

### Temps réel : un changement sur un appareil apparaît aussitôt sur les autres

- Temps réel : marquer vu ou non vu, avancer une lecture, retirer un titre de « Reprendre » ou modifier « Ma liste » sur le PC se répercute aussitôt sur Android TV et le téléphone, et inversement. Le serveur prévient les appareils du même utilisateur au moment du changement, et seulement à ce moment-là : plus aucun rafraîchissement inutile quand rien ne bouge. Cela fonctionne même Plex éteint.
- Téléchargements : les applications Android ne relisent plus la file toutes les 8 secondes. Le serveur signale lui-même un nouveau téléchargement, y compris ceux lancés automatiquement, la fin d'un téléchargement ou une progression d'au moins 1 %, et seulement quand un appareil est connecté.
- Android TV et téléphone : au retour dans l'application (fin de lecture, retour d'une autre application), « Reprendre » et les vus sont relus une fois, pour rattraper ce qui a changé pendant l'absence. Même chose après une coupure réseau.

## v1.25.103 — September 2026

### Assistant IA : il agit au lieu de poser des questions, et « Effacer » efface pour de bon

- Assistant IA : « Effacer la conversation » efface vraiment. Sur Android, une relecture de la conversation partie juste avant ou pendant l'effacement pouvait la faire réapparaître. Sur le web, une copie locale la réaffichait au rechargement suivant.
- Assistant IA : il lance ce qu'on lui demande. « Lance Silent Night » démarre ce titre de la bibliothèque. « Lance un film au hasard » ou « lance un film d'action / d'horreur / une comédie… » choisit lui-même un film de ta bibliothèque, pas encore vu, du genre demandé, et le lance.
- Assistant IA : « j'ai envie de regarder quelque chose ce soir », « des pépites moins connues », « un film d'action », « quelque chose de court »… donnent directement des propositions, au lieu d'une question en retour.
- Assistant IA : les boutons « Un film / Une série » n'apparaissent plus sous une question qui porte sur autre chose (par exemple « une comédie ou un thriller ? »).

## v1.25.102 — September 2026

### Serveur : tâches de fond allégées

- Serveur : les recherches automatiques (films manquants, sorties du jour, flux RSS) comparaient sans cesse les mêmes noms de releases aux mêmes titres de la bibliothèque, soit environ 5 secondes de calcul par passage. Ces comparaisons sont maintenant mémorisées, avec des résultats strictement identiques.
- Serveur : chaque lecture de données interrogeait le disque pour savoir si le fichier avait changé, des centaines de fois par passage, un appel bloquant et lent sur un disque de NAS chargé. Cette vérification est maintenant faite au plus une fois par seconde et par fichier. Les écritures ne sont pas retardées, aucune donnée n'est concernée.
- Serveur : la construction des liens « Ouvrir dans Plex » pour chaque épisode de la bibliothèque est plus rapide, avec des liens identiques.
- Serveur : lors d'un arrêt propre, les dernières modifications encore en attente d'écriture sont enregistrées immédiatement.

## v1.25.101 — September 2026

### Serveur : fin des réécritures géantes du cache TMDb

- Serveur : le cache des données TMDb, enregistré sur disque (plusieurs centaines de Mo), était réécrit en entier dès qu'une seule donnée changeait, jusqu'à toutes les 30 secondes pendant les tâches de fond. Cela coûtait plusieurs secondes de calcul par passage, et le disque, saturé, faisait attendre tout le reste. Désormais seules les données modifiées sont ajoutées. La réécriture complète n'a lieu qu'une fois par jour, ou quand le fichier contient plus de versions périmées que de données utiles. Au démarrage, la version la plus récente de chaque donnée est bien celle qui est relue.

## v1.25.100 — September 2026

### Diagnostic : mesure précise des ralentissements du serveur

- Diagnostic (administrateurs) : un profil de l'activité du serveur sur quelques dizaines de secondes indique quelles opérations l'occupent le plus. Il sert à cibler les tâches de fond qui figent le serveur plusieurs secondes, sans deviner.

## v1.25.99 — September 2026

### Fiches beaucoup plus rapides à ouvrir

- Fiches : une fiche jamais ouverte mettait 3 à 4 secondes côté serveur, jusqu'à une dizaine sur mobile. Trois causes, corrigées :
  - pour écarter les bandes-annonces verticales, le serveur interrogeait YouTube pour chaque vidéo, et chaque échec était oublié : on réessayait à chaque ouverture en attendant jusqu'à 3 secondes. Il n'attend plus que 0,4 seconde au plus, retient les réponses définitives et ne réessaie pas une vérification en panne avant une heure ;
  - les tâches de fond (films manquants, rafraîchissement des métadonnées…) occupaient toutes les places de la file vers TMDb : une fiche ouverte faisait la queue derrière elles. Les demandes des utilisateurs passent désormais devant, avec des places réservées ;
  - les notes IMDb et Rotten Tomatoes sont récupérées en même temps que la bande-annonce, et non plus après.
- Android mobile : la fiche charge tout en même temps au lieu d'une étape après l'autre (vérification bibliothèque, puis fiche, puis logo, puis reprise). Une fiche déjà ouverte réapparaît à l'instant, saisons comprises, puis se met à jour en silence. « Vérification du fichier… » ne s'affiche plus pour un titre qu'on sait déjà dans la bibliothèque.

## v1.25.98 — September 2026

### Android TV : bouton « Épisode suivant » à la place du bandeau

- Android TV : le gros bandeau « Épisode suivant » de fin d'épisode est supprimé. À la place, le bouton habituel « Passer le générique » devient « Épisode suivant » quand une suite existe : même style, même endroit, et il apparaît pendant le générique de fin fourni par Plex, à ses horaires exacts. Pour un épisode dont Plex ne connaît pas le générique, le même bouton apparaît dans les 45 dernières secondes.

## v1.25.97 — September 2026

### Assistant IA : discuter à la voix

- Assistant IA : deux nouveaux réglages dans Réglages → IA, désactivés par défaut, « Dictée vocale » et « Lecture à voix haute ». Tant qu'ils sont coupés, aucun bouton vocal n'apparaît.
- Dictée vocale : un bouton micro à côté de l'envoi. On parle, le texte s'affiche en direct puis part tout seul. Lancé depuis le micro, l'assistant réécoute après chaque réponse pour une vraie conversation sans les mains, jusqu'au prochain appui sur le micro.
- Lecture à voix haute : l'assistant lit ses réponses (sans les emojis) avec une voix de l'appareil, au choix parmi celles disponibles, les plus naturelles en premier. Un court essai permet d'entendre chaque voix. Sur Android, un appui long sur le haut-parleur rouvre le choix de la voix.
- Web : tout passe par le navigateur, gratuit et sans quota. Le micro demande l'autorisation du navigateur, et sous Windows celle de Paramètres > Confidentialité > Microphone. Il ne fonctionne qu'en https ou sur localhost (règle des navigateurs). En http, le bouton micro l'indique, et la lecture à voix haute fonctionne quand même.
- Android mobile : la dictée passe par la reconnaissance vocale de Google, sans autorisation micro pour Movviz, et la lecture par le moteur vocal du téléphone.

## v1.25.96 — September 2026

### Assistant IA : « lance-le » lance vraiment le film

- Assistant IA : il peut lancer la lecture. « Lance-le », « démarre le film » ou « vas-y lance » ouvrent le lecteur sur le titre dont vous parlez : le film lui-même, ou pour une série l'épisode en cours, sinon le prochain non vu. Un bouton ▶ reste dans la conversation pour le relancer. Sur le web comme dans l'application Android mobile.
- Assistant IA : si le titre n'a pas encore de fichier dans la bibliothèque, il le dit et propose de l'ajouter. Avant, cette demande pouvait finir en « J'ai raté ma réponse sur ce tour ».

## v1.25.95 — September 2026

### Assistant IA : propositions fidèles à la demande, pas de boutons sur un au revoir

- Assistant IA : une demande de film ne propose plus de série, et inversement. Quand la plupart de ses idées sont déjà vues, les titres ajoutés en complément doivent désormais partager un genre avec la demande : un « film d'horreur pour débutant » affichait une série animée tirée de la dernière chose regardée.
- Assistant IA : les boutons de réponse rapide n'apparaissent que si son message pose vraiment une question. Un « bonne soirée » n'en affiche plus.

## v1.25.94 — September 2026

### Lecture : l'avancement et les « vu » ne se perdent plus

- Lecture : l'avancement et la fin d'un épisode ou d'un film n'étaient plus enregistrés, sur tous les appareils (web, Android TV, mobile). Les sessions de lecture n'existaient qu'en mémoire du serveur : chaque redémarrage, par exemple à chaque mise à jour automatique, les effaçait, et un lecteur déjà lancé continuait d'envoyer sa progression dans le vide. La position restait bloquée à la dernière valeur enregistrée avant le redémarrage, et un titre terminé restait dans « Reprendre ». Les sessions sont désormais conservées et retrouvées après un redémarrage. Le lecteur web rouvre aussi une session d'office s'il en perd une.
- Reprendre : marquer vu un titre qui est dans « Reprendre » efface son avancement et le retire aussitôt de la liste, même avant que Plex ait pris en compte le « vu ». Sur Android TV et mobile, la carte disparaît dès l'appui.

## v1.25.93 — September 2026

### Assistant IA : réponses rapides adaptées à sa question

- Assistant IA : les boutons de réponse rapide sous un message répondent à la question qu'il vient de poser. Il les propose lui-même (par exemple « Oui, ce soir », « Plus tard », « Un autre du même genre »), au lieu des boutons fixes « Vas-y / Un film / Une série / Surprends-moi » qui s'affichaient même quand il parlait d'un titre précis.
- Assistant IA : il n'écrit plus le nom d'un emoji en toutes lettres à côté de l'emoji (« popcorn 🍿 »).

## v1.25.92 — September 2026

### Assistant IA : plus jamais « oui maître », et il ne se laisse pas écraser

- Assistant IA : quelqu'un qui a exigé d'être appelé « Maître » (ou Seigneur, Majesté…) n'a plus droit aux « oui maître ». L'assistant imitait ses propres anciennes réponses de la conversation : ces formules sont désormais effacées de ce qu'il relit et de ce qu'il écrit. Une consigne lui rappelle que ce titre n'est pas un nom, y compris d'une session à l'autre. Une phrase qui parle du titre (« tu n'es pas mon maître ») reste intacte.
- Assistant IA : face à une insulte ou à du mépris (« tu sers à rien », « va te faire foutre »…), il ne s'excuse plus platement et ne donne plus raison à l'insulte. Il garde sa tenue avec une pique subtile, sans attaque gratuite ni rancune, et dose sa réponse selon le ton : répartie légère pour une taquinerie, correction honnête pour une vraie critique.

## v1.25.91 — September 2026

### Épisodes récemment ajoutés : fini les titres bloqués en tête

- Épisodes récemment ajoutés : des épisodes déjà présents dans la bibliothèque (par exemple « H ») revenaient en tête de la liste et renvoyaient leur notification « est maintenant disponible », comme s'ils venaient d'arriver. La récupération automatique des téléchargements, qui passe toutes les 15 minutes et à chaque redémarrage, les réimportait à chaque fois. Elle laisse désormais tranquille un fichier que la bibliothèque a déjà. Un fichier revu au même endroit garde sa date d'ajout d'origine.

## v1.25.90 — September 2026

### Android TV et mobile : bouton « Vu » instantané

- Android TV et mobile : le bouton « Vu » bascule dès l'appui. Movviz enregistre ensuite en arrière-plan, sans faire attendre la réponse du serveur, et remet l'état d'avant seulement si l'enregistrement échoue.

## v1.25.89 — September 2026

### Assistant IA : Gemini seul, clés utilisées à tour de rôle

- Assistant IA : Groq est retiré. Sa limite gratuite (8 000 tokens par minute) refusait toutes les questions du chat, dont la consigne est bien plus longue. Gemini répond à tout, recherche web comprise : la recherche passe par Tavily et Gemini rédige la réponse à partir des résultats.
- Assistant IA : avec plusieurs clés Gemini, chaque message part sur la clé suivante (message 1 sur la clé 1, message 2 sur la clé 2… puis retour à la première). Chaque clé se repose entre deux utilisations, au lieu d'user la première avant de toucher aux autres. Si une clé est occupée ou épuisée, la suivante prend le relais dans le même message, sans attente.

## v1.25.88 — September 2026

### Assistant IA : il ne reste plus muet quand Gemini sature

- Assistant IA : un message sur deux restait sans réponse quand le modèle Gemini était saturé (« high demand ») ou avait atteint sa limite de requêtes à la minute. L'assistant passe désormais aussitôt au modèle Gemini suivant, qui a son propre quota, au lieu d'abandonner. Il n'attend plus 45 secondes un modèle bloqué avant d'essayer ailleurs.

## v1.25.87 — September 2026

### Assistant IA : boutons des propositions alignés

- Assistant IA : les boutons d'une proposition (coche, Ma liste, Déjà vu, 👍, 👎) tiennent sur une seule ligne, sur toute la largeur de la carte, avec 👍 et 👎 calés à droite. Sur une fenêtre étroite, 👎 ne passe plus tout seul à la ligne.

## v1.25.86 — September 2026

### Assistant IA : il comprend malgré les fautes de frappe

- Assistant IA : les fautes de frappe ne l'empêchent plus de comprendre. « apelle moi maitre », « je l'ai deja vu », « recomande moi un flim d'horeur » ou « le prochian episdoe » sont reconnus comme s'ils étaient bien écrits, pour toutes ses réactions et pas seulement quelques phrases. Les titres de films et de séries restent cherchés tels que tu les as écrits, et les mots courants ne sont jamais « corrigés » à tort.

## v1.25.85 — September 2026

### Assistant IA : il garde le fil et ne se soumet à personne

- Assistant IA : il garde le fil d'une conversation après une série de propositions. Il retient désormais les titres qu'il a présentés en cartes et comprend « le deuxième », « celui-là » ou « pourquoi celui-ci ? » plusieurs messages plus tard.
- Assistant IA : « appelle-moi maître » (ou seigneur, majesté, patron…) n'est plus pris pour un prénom et ne remplace plus le vrai. L'assistant refuse le titre avec humour, rappelle à son interlocuteur qu'il n'est qu'un humain, réclame son vrai nom et le menace gentiment d'un surnom de son cru. Il le fait toujours avec ses propres mots, jamais avec une phrase toute faite, et continue d'aider pour tout le reste. Un ancien « prénom » de ce genre déjà enregistré est corrigé automatiquement.

## v1.25.84 — September 2026

### Assistant IA : bouton « Ma liste » sur les propositions

- Assistant IA : un titre déjà dans la bibliothèque n'affiche plus que la coche verte, ce qui laisse de la place aux actions.
- Assistant IA : nouveau bouton « Ajouter à ma liste » entre la coche et « Déjà vu », sur le web (ordinateur et navigateur mobile) comme dans l'application Android mobile. Il utilise la même liste que le reste de Movviz, et un second appui retire le titre de la liste.

## v1.25.83 — September 2026

### Assistant IA : plus d'erreur Gemini en pleine question, plusieurs utilisateurs servis en même temps

- Assistant IA : l'erreur « Requests ending with a model turn are not supported » ne peut plus se produire. Le message spontané de l'assistant pouvait s'ajouter à la conversation pendant qu'une question était en cours de traitement : les modèles Gemini 3 refusaient alors la demande. Ce message n'intervient plus pendant une conversation active, et l'assistant répond toujours au dernier message de l'utilisateur.
- Assistant IA : plusieurs personnes peuvent lui parler en même temps sans attendre la réponse des autres. Les demandes partent à quelques instants d'intervalle pour respecter les quotas gratuits, mais jusqu'à trois réponses sont préparées simultanément.

## v1.25.82 — September 2026

### Assistant IA : Groq et Gemini uniquement, recherche web réelle

- Assistant IA : deux fournisseurs seulement, Groq (modèle GPT-OSS 120B) et Gemini, tous deux avec une offre gratuite. Mistral, Cerebras (qui exige un moyen de paiement), OpenRouter et OpenCode (inutilisable en dehors de son propre logiciel) sont retirés.
- Assistant IA : on choisit simplement le fournisseur principal ; si celui-ci échoue (quota atteint, erreur), l'autre prend le relais automatiquement. Il n'y a plus d'ordre à régler ni d'option de bascule à activer.
- Assistant IA : la conversation dépasse la limite gratuite de Groq (8 000 tokens par minute), elle part donc directement vers Gemini, sans passer par une demande refusée. Groq sert aux appels plus courts.
- Assistant IA : la recherche web (musique d'un film, scène culte, filmographie) passe par un vrai moteur de recherche, Tavily, dont les résultats sont résumés par l'assistant. Il suffit de coller sa clé Tavily gratuite sous l'option « Recherche web » dans Réglages → IA.

## v1.25.81 — September 2026

### Cerebras comme assistant IA principal

- Assistant IA : nouveau fournisseur Cerebras (modèle GPT-OSS 120B, rapide, avec un quota gratuit généreux), placé en premier par défaut. Sa clé gratuite se crée sur cloud.cerebras.ai puis se colle dans Réglages → IA.
- Assistant IA : un message resté sans réponse (fournisseur indisponible) ne reste plus orphelin dans la conversation.
- Android mobile : dans la bibliothèque, le sélecteur Films / Séries est aligné sur le reste de la page.

## v1.25.80 — September 2026

### Assistant visible dès l'ouverture sur mobile, bibliothèque sur trois colonnes, clés Gemini enchaînées

- Android mobile : la bulle de l'assistant IA apparaît dès l'ouverture de l'application, en portrait comme en paysage. Choisir son profil la faisait disparaître juste après son chargement, et elle ne revenait qu'après une rotation de l'écran.
- Android mobile, portrait : la bibliothèque affiche trois affiches par ligne sur toute la largeur, au lieu de deux avec un grand vide à droite. Les filtres « Genres » et « Durée » ont leur texte bien centré.
- Assistant IA (ordinateur, téléphone et application mobile) : un titre ajouté depuis une suggestion affiche simplement « Ajouté ».
- Assistant IA : avec plusieurs clés Gemini, une clé dont le quota du jour est épuisé passe immédiatement la main à la suivante, sans temps d'attente.

## v1.25.79 — September 2026

### Android mobile : assistant visible en portrait, épisodes lisibles, retour haptique

- Android mobile : la bulle de l'assistant IA apparaît de nouveau en portrait. L'application demandait l'état de l'assistant avant d'avoir chargé l'adresse du serveur, et ne réessayait jamais : la bulle n'apparaissait qu'après une rotation de l'écran.
- Android mobile : dans le chat, la zone de saisie reste juste au-dessus du clavier, au lieu de remonter presque en haut de l'écran.
- Android mobile, portrait : la liste des épisodes d'une saison est entièrement revue. Titre sur deux lignes, date de diffusion, résumé sur toute la largeur, coche « vu » discrète et marges de téléphone. Les titres étaient coupés après trois lettres.
- Android mobile, portrait : la fenêtre d'un épisode empile ses boutons au lieu d'écrire « Retour » lettre par lettre. Sur la fiche, « Reprendre » et « Série vue » prennent toute la largeur, les cartes de saison sont plus compactes, « Distribution » et « Titres similaires » sont alignés sur le reste de la page, et les titres sous les affiches ne sont plus coupés au milieu d'un mot.
- Android mobile : chaque bouton donne un léger retour haptique au toucher, y compris ceux qui marquent un titre ou un épisode comme vu. Le réglage de vibration du téléphone est respecté.
- Téléchargements : plus de durée restante absurde (« 37458 h ») quand une source ne débite presque rien, et les titres sur deux lignes sont correctement espacés.
- Administration : la reprise de l'historique d'un profil Plex supprimé tourne désormais en arrière-plan, sans être coupée au bout d'une minute.

## v1.25.78 — September 2026

### Dates des vues Plex corrigées, séries en cours qui restent en tête

- Plex : pour tous les comptes partagés (tout le monde sauf le propriétaire du serveur), les dates des vues venant de Plex étaient enregistrées dans la mauvaise unité et apparaissaient en janvier 1970. Elles sont désormais justes, et les dates déjà enregistrées sont réparées automatiquement au démarrage du serveur. Les vues récentes retrouvent ainsi leur place dans l'historique et dans les suggestions.
- Marquer comme vu un ancien épisode d'une série ne fait plus reculer cette série dans les titres vus récemment : la date la plus récente l'emporte toujours.
- Administration : un diagnostic liste tous les comptes connus du serveur Plex, y compris un profil Plex Home supprimé, avec le nombre de lectures de chacun. Un outil permet de reprendre l'historique d'un tel profil dans un compte Movviz, sans jamais faire passer ces anciennes vues devant les vues récentes, sans toucher à ce qui est en cours de lecture et sans rien écrire dans Plex.

## v1.25.77 — September 2026

### Assistant IA plus pertinent et sur mobile, suppression de comptes, import des utilisateurs Plex réparé

- Assistant IA : il ne propose plus jamais un titre déjà vu, y compris une série commencée ou encore en cours de diffusion, ni un titre déjà proposé dans la même conversation. Il connaît la liste de tout ce que vous avez vu, même quand il conseille en quelques mots.
- Assistant IA : il agit au lieu de reposer des questions. « Dans le même genre », « de l'animation », « tu sais ce que j'aime » donnent directement une sélection. Il s'appuie sur un profil de goûts calculé à partir de ce que vous regardez vraiment (genres dominants, acteurs et réalisateurs favoris, séries en cours) et va chercher des titres moins connus quand les classiques sont déjà vus.
- Assistant IA : « mets-le en vu » et « j'ai déjà tout vu » marquent réellement les titres comme vus. Chaque suggestion a un bouton « Déjà vu » et un bouton « Pas pour moi » qui la remplacent aussitôt par une autre. Des réponses rapides (« Plus sombre », « Plutôt un film », « Des pépites moins connues »…) apparaissent sous ses réponses, et il présente ses sélections avec sa propre phrase.
- Assistant IA : demandez-lui ce qu'il peut faire pour vous, il répond par une liste claire de ce qu'il sait vraiment faire. Il connaît aussi les nouveautés de la version de Movviz en cours.
- Android mobile : l'assistant IA arrive dans l'application, avec la même conversation que sur ordinateur, les mêmes suggestions et les mêmes boutons.
- Utilisateurs : un administrateur peut supprimer un compte depuis sa fiche. Le compte est déconnecté de tous ses appareils. Impossible de supprimer son propre compte ou le dernier administrateur.
- Plex : « Importer les utilisateurs Plex » retrouve de nouveau les personnes qui ont accès au serveur. L'import s'appuyait sur la liste d'amis Plex, souvent vide même pour de vrais utilisateurs du serveur. Pour la même raison, un nouvel utilisateur du serveur pouvait se voir refuser la connexion avec son compte Plex.
- Mise à jour sur NAS / Docker : le bouton « Cliquez ici pour mettre à jour », inutilisable sur ces installations, est retiré de la fenêtre de mise à jour.

## v1.25.76 — September 2026

### Assistant IA réparé, « À revoir sans modération », plus de titres déjà vus dans les suggestions

- Assistant IA : il répond de nouveau. Movviz saturait lui-même le quota gratuit de Mistral (environ une requête par seconde) : la mise à jour du profil était relancée à chaque action après un échec, l'ouverture du chat attendait deux appels à l'IA, et un seul message pouvait en déclencher jusqu'à une quinzaine. Les appels passent maintenant un par un et au bon rythme, un fournisseur qui refuse est laissé au repos une minute, et un message ne demande plus que deux corrections au maximum.
- Assistant IA : le chat s'ouvre immédiatement, sans attendre l'IA. Une recommandation demandée depuis une fiche s'affiche sans attendre l'analyse de chaque titre proposé ; les analyses manquantes se font ensuite, en arrière-plan.
- Gemini : Google a fermé les modèles 2.5 aux nouveaux comptes. Movviz passe sur Gemini 3.5 Flash Lite et, si Google refuse un modèle, essaie automatiquement le suivant. Dans Réglages → IA, la liste des modèles Gemini est testée avec votre clé et ne montre que ceux qui répondent vraiment, avec leur quota gratuit quotidien.
- Accueil (desktop, Android TV et mobile) : nouvelle rangée « À revoir sans modération » avec les films et séries déjà vus et encore disponibles, du plus récent au plus ancien. Un titre marqué 👎 n'y apparaît pas.
- Suggestions : un film ou une série déjà vu n'y apparaît plus, qu'il ait été marqué vu à la main ou simplement regardé.

## v1.25.75 — September 2026

### Images nettes sur Android, mêmes optimisations sur mobile, mesure des ralentissements du serveur

- Android TV et mobile : les affiches, fonds, photos d'acteurs, vignettes d'épisodes et de saisons s'affichent nets dès le départ. Elles étaient chargées dans une taille trop petite pour leur cadre, puis agrandies (flou), et ne devenaient nettes qu'une fois la carte sélectionnée. Les photos d'acteurs sont aussi chargées dans une meilleure résolution pour les TV 4K.
- Android mobile : les mêmes améliorations que sur Android TV. L'application n'interroge plus le serveur quand elle n'est pas à l'écran. L'avance et le recul rapides sont groupés en un seul saut. Dans une série, « Passer le générique » lance l'épisode suivant.
- Juste après un redémarrage du serveur, une fiche n'attend plus la relecture du cache TMDb pour les informations déjà en mémoire. Chaque lecture pouvait auparavant attendre jusqu'à 3 secondes pendant cette phase.
- Diagnostic : le serveur enregistre désormais quelle tâche planifiée ou quelle étape du démarrage le fige, et pendant combien de temps. Il note aussi la lecture des gros fichiers, pour cibler les prochaines optimisations.

## v1.25.74 — September 2026

### Android TV : fiche entière à l'ouverture, avance rapide groupée, plus de requêtes en arrière-plan

- La fiche s'ouvre désormais entière : logo, badge d'état et informations restent visibles quand « Lire » est sélectionné, au lieu d'un défilement automatique qui coupait le haut. Passer de « Lire » à « Bande-annonce » ne fait plus bouger la fiche ; le défilement normal reprend en descendant vers les saisons, la distribution ou les titres similaires.
- Avance et recul rapides groupés dans le lecteur : les appuis successifs sur ⏩ / ⏪ (ou sur la barre de progression) s'additionnent à l'écran (« +1:00 »), puis un seul saut part quand on relâche. Avant, chaque appui relançait la lecture côté serveur, et une série d'appuis rapides pouvait finir en erreur de lecture.
- L'application ne rafraîchit plus rien quand elle n'est pas à l'écran (TV passée sur une autre application, lecture en cours). Une fiche laissée ouverte continuait à interroger le serveur plusieurs dizaines de fois par minute ; tout se rafraîchit d'un coup au retour.

## v1.25.73 — September 2026

### Android TV : « Passer le générique » en un seul OK, Échap ferme la fiche sur desktop

- Android TV : quand « Passer l'intro » ou « Passer le générique » apparaît, la télécommande est placée dessus et y reste, même quand la barre de lecture se masque. Avant, la barre reprenait la sélection et OK ne faisait pas le saut. Une flèche réaffiche la barre sans perdre le bouton.
- Android TV : dans une série, OK sur « Passer le générique » lance directement l'épisode suivant (l'épisode quitté est marqué vu). L'intro, un film ou le dernier épisode sautent simplement la séquence, comme avant.
- Desktop : Échap ferme la fiche ouverte, comme le bouton « Fermer ». Il ne ferme rien si une fenêtre est ouverte par-dessus (modifier, versions, recherches), pendant une saisie ou en plein écran vidéo.

## v1.25.72 — September 2026

### « Sélection pour vous » sans invasion d'un acteur, cartes plus sobres

- « Sélection pour vous » : la filmographie des acteurs et réalisateurs favoris est soumise à la même limite que le reste. Depuis la v1.25.71, elle pouvait remplir la rangée (plusieurs films d'une même saga, apparitions TV sans rapport).
- Le lien entre films et séries ne s'appuie plus sur la langue française ou européenne d'un titre vu : une comédie française regardée n'amène plus de séries françaises quand ce n'est pas votre goût. Le japonais (anime) ou le coréen (drama) restent pris en compte.
- Accueil desktop : « Suggestions adaptées » revient au format paysage, comme les autres rangées. Seule « Tendances Movviz » garde le format affiche.
- Bibliothèque desktop : la pastille « Disponible » des cartes (et le compteur d'épisodes des séries) est 25 % plus petite.

## v1.25.71 — September 2026

### « Sélection pour vous » tient compte de tout ce que vous avez vu

- Chaque titre vu apporte désormais sa part de suggestions. Avant, un seul titre fort (noté, aimé ou vu récemment) amenait tous ses similaires en tête et remplissait la moitié de la rangée. Les titres recommandés par plusieurs de vos visionnages passent devant : c'est le signe le plus sûr de ce que vous aimez.
- Films et séries se nourrissent l'un l'autre : les séries que vous regardez orientent aussi les films proposés, et inversement (un anime amène des films d'animation japonais, une série policière des films du même registre, un film épique des séries épiques). Quelqu'un qui ne regarde que des séries reçoit maintenant aussi des films.
- Même amélioration pour « Voir tout », la page Découverte et le hero de l'accueil, sur desktop, Android TV et Android mobile.

## v1.25.70 — September 2026

### Audit des deux dernières versions : protections renforcées

- Lecture sur Android TV et mobile : la lecture en cours compte de nouveau comme une activité, et les tâches de fond se mettent en retrait pendant un film ou un épisode, comme avant la v1.25.69. Seules les pages laissées ouvertes sans rien faire ne brident plus l'arrière-plan.
- Réconciliation bibliothèque / disque : un fichier n'est considéré comme disparu que s'il est réellement introuvable. Une erreur passagère du stockage (NAS occupé, partage réseau lent) ne compte plus comme une disparition. Un dossier de téléchargement momentanément inaccessible (partage démonté, disque en veille) est ignoré pendant la passe, au lieu de faire paraître absente toute la bibliothèque qu'il contient.
- Nouvelle sécurité : si une passe trouve d'un coup plus de 50 fichiers introuvables représentant plus de 20 % de la bibliothèque, rien n'est déplacé vers la corbeille et une notification signale l'anomalie. La réconciliation n'a jamais supprimé de fichier du disque. Cette sécurité empêche en plus qu'un stockage indisponible remplisse la corbeille de titres encore présents.
- L'import Overseerr/Seerr fusionne de nouveau les éventuels doublons de la bibliothèque à chaque passage, comme avant la v1.25.68 (sans la vérification disque qui figeait le serveur).
- Juste après un redémarrage, une page n'attend plus que 3 secondes au maximum la relecture du cache TMDb, pour ne jamais dépasser le délai d'attente des applications Android.

## v1.25.69 — September 2026

### Démarrage sans gel, tâches de fond qui avancent, « Moins de 40 minutes » sans courts

- « Vous avez peu de temps ? Moins de 40 minutes » ne propose plus les courts de moins de 10 minutes (bonus, clips, mini-épisodes), sur desktop, Android TV et Android mobile.
- Après chaque redémarrage ou mise à jour, le serveur relisait d'un seul bloc son cache TMDb de plusieurs centaines de Mo et se figeait plusieurs secondes : tout restait en chargement. Il le relit désormais progressivement sans bloquer. Le reste de l'application répond aussitôt, et seules les pages qui ont besoin de TMDb attendent quelques instants la fin de la lecture, au lieu de tout redemander à TMDb. Le premier démarrage après cette mise à jour convertit une dernière fois l'ancien fichier.
- Une TV ou un téléphone laissé ouvert sur une fiche ou sur un film en lecture comptait comme un utilisateur en train de cliquer, en continu : les tâches de fond (synchronisation Plex, intros et génériques…) se mettaient en retrait et pouvaient traîner des heures. Seules les vraies actions comptent désormais : ouvrir une fiche, naviguer, lancer ou avancer une lecture. Les rafraîchissements automatiques ne comptent plus, sur toutes les applications.
- Les mesures de performance réservées aux administrateurs incluent maintenant la répartition de la mémoire du serveur.

## v1.25.68 — September 2026

### Bande-annonce avec image sur Android TV, serveur qui ne se fige plus

- Android TV : la bande-annonce plein écran jouait le son sur un écran noir. La vidéo YouTube était bien lue, mais dans un cadre de hauteur nulle, donc invisible. Elle occupe désormais tout l'écran.
- L'import périodique des demandes Overseerr/Seerr relançait à chaque passage une vérification complète du disque, qui figeait tout le serveur jusqu'à plus de 30 secondes sur un NAS : chaque page et chaque fiche restaient alors en chargement, jusqu'à l'abandon côté Android TV. L'import ne fait plus que dédoublonner les titres qu'il vient d'ajouter, et la vérification du disque (quotidienne ou lancée à la main) ne bloque plus le serveur pendant qu'elle tourne.
- La sauvegarde du cache TMDb, qui dépasse plusieurs centaines de Mo sur une grosse bibliothèque, était écrite d'un seul bloc et figeait le serveur plusieurs secondes à chaque fois. Elle est maintenant écrite par petits morceaux, sans interrompre les autres requêtes.

## v1.25.67 — September 2026

### Android TV : Retour fiabilisé dans le lecteur, heure affichée sur la barre

- Depuis l'ajout de « Retour referme d'abord la barre », Retour pouvait rester sans aucun effet quand la barre était déjà masquée : la zone qui capte les touches à ce moment-là relançait quand même le minuteur d'affichage sur un appui Retour, entrant en course avec la fermeture du lecteur. Corrigé.
- La barre de lecture affiche désormais l'heure actuelle en haut à droite, à côté du titre du film ou de l'épisode en haut à gauche.

## v1.25.66 — September 2026

### Suggestions moins avares, fiches instantanées, barre de lecture enrichie

- Le moteur de suggestion (« Sélection pour vous », « Dans la lignée de … », « Suggestion Netflix/Prime pour vous ») retirait systématiquement tout titre déjà présent dans la bibliothèque, même jamais regardé — alors que « Titres similaires » en bas d'une fiche ne filtre jamais la bibliothèque et affiche ces mêmes titres. Seul ce qui a réellement été vu est désormais exclu.
- Rouvrir une fiche déjà consultée cette session s'affiche instantanément (une version fraîche se recharge en silence derrière) ; le tout premier chargement affiche la silhouette de la fiche à la place du spinner. Une fiche pointée à la télécommande pendant 750 ms se précharge en tâche de fond, pour un rendu instantané une fois ouverte.
- La barre de lecture affiche la résolution (4K/1080p/720p) et le codec audio (Dolby Digital/Digital+, TrueHD, DTS, AAC…) réellement décodés, avec le même style de badge que le desktop.
- Un premier OK pendant la lecture n'affiche que la barre, sans mettre en pause : il fallait auparavant un aller-retour de focus involontaire pour que ça n'arrive pas. Un second OK, sur le bouton pause désormais réellement focalisé, met en pause.
- Retour fait d'abord redescendre la barre de lecture si elle est affichée, avant de quitter le lecteur au Retour suivant.

## v1.25.65 — September 2026

### Android TV : lecture, bibliothèque, recherche et focus stabilisés

- La bande-annonce plein écran perdait parfois le son après une remise en mémoire tampon (réseau capricieux) : l'image restait mais le son ne revenait pas. Il est désormais réappliqué à chaque reprise de lecture au lieu d'une seule fois au début.
- Dans la Bibliothèque, changer de tri ou de genre remonte maintenant la grille tout en haut au lieu de laisser le premier titre hors champ. Le tri, le genre choisi et la nouvelle case « Afficher les manquants » (décochée par défaut, qui masque les films sans fichier et les séries sans aucun épisode disponible) restent en mémoire en changeant d'onglet, y compris au retour d'une fiche.
- Le filtre Films/Séries de la Bibliothèque et de Découverte se souvient de son dernier choix au lieu de retomber sur Films à chaque retour.
- La recherche fait apparaître un titre déjà présent dans la bibliothèque dès les premières lettres tapées, sans attendre la fin de la saisie ni la réponse distante.
- Les cartes, jaquettes et badges ne zooment plus du tout au focus, et le contour de sélection ne clignote plus en quittant un bouton.
- Un film ou un épisode regardé à plus de 80 % puis quitté (Retour, ou passage à l'épisode suivant) est désormais marqué vu et disparaît de Continuer à regarder, comme c'était déjà le cas en atteignant le générique. Ce qui était déjà dans ce cas avant cette mise à jour est mis à jour automatiquement, une seule fois.
- La pastille « vu » (épisode, saison, film, recherche) prend partout le même style : pastille noire à coin arrondi, identique à celle des saisons.
- Ouvrir une fiche n'atterrit plus directement sur le bouton « Lire » : le haut de l'écran (jaquette, titre) reste visible à l'ouverture, BAS menant toujours au bouton.

## v1.25.64 — September 2026

### Android TV : logo sur les films de « Continuer à regarder »

- Les vignettes de la rangée « Continuer à regarder » ne demandaient le logo officiel du titre que pour les séries : un film repris (« 300 », « 100 Millions ! ») gardait toujours son nom écrit en dessous, jamais son logo. Les films sont désormais traités comme les séries.

## v1.25.63 — September 2026

### Android TV et smartphone : chargement premium ; Android TV : focus stable à l'ouverture d'une fiche

- Le texte « Chargement… » seul sur un fond noir est remplacé, sur Android TV et sur smartphone, par un vrai chargement de marque : le logo Movviz respire au centre d'un halo aurora qui tourne lentement, avec un filet lumineux qui balaie dessous. Il sert pour les fiches film et série, la fiche d'un acteur et le chargement des épisodes.
- Ouvrir une fiche depuis l'accueil ne renvoie plus le D-pad sur « Accueil » : pendant le chargement, personne ne pouvait recevoir le focus, qui tombait alors sur la barre latérale et n'en revenait plus. L'écran de chargement garde maintenant le focus, et la demande de focus est relancée à l'arrivée de la fiche.
- Le bouton principal d'une fiche est désormais un seul et même bouton qui change de libellé (« Lire », « Reprendre à … », « Ajouter à la bibliothèque »), au lieu d'être détruit puis recréé à chaque actualisation ; il est présent dès l'ouverture, grisé le temps de la vérification, au lieu du texte « Vérification du fichier… ». Le focus ne bouge donc plus quand la fiche se rafraîchit.
- La rangée « Continuer à regarder » affiche le logo officiel du titre sur la vignette, à la place du nom écrit dessous.

## v1.25.62 — September 2026

### Android TV : fiche épisode façon Plex, bande-annonce plein écran

- La fiche d'un épisode reprend le principe de Plex : fond teinté par la couleur dominante de la capture, capture plus petite avec son bandeau « Regardé » / « En cours », nom de la série en grand, titre de l'épisode, « Saison · Épisode », puis une ligne avec la définition en pastille, la date, la durée et la note, les boutons, le synopsis et le tableau du fichier sur deux colonnes.
- Ouverte depuis « Continuer à regarder », la fiche n'avait ni capture, ni synopsis, ni durée, ni note : elle relit maintenant les métadonnées de la saison dès qu'elles sont chargées, et affiche le titre TMDb de l'épisode quand il existe plutôt que « Épisode N ».
- La bande-annonce s'ouvre dans une fenêtre à part qui couvre tout l'écran, barre latérale comprise ; Retour la referme et le focus revient sur le bouton « Bande-annonce ».
- Pour éviter le délai dépassé au lancement, le lecteur YouTube est servi depuis l'adresse de Movviz comme sur le desktop, au lieu de youtube.com, et une source n'est abandonnée qu'après 25 secondes. L'état du lecteur et ses erreurs sont désormais tracés pour diagnostiquer un échec sur une box.

## v1.25.61 — September 2026

### Android TV : lecture et reprise fiabilisées, temps du transcodage audio, tri « Récemment ajouté »

- Le temps s'affichait « 0:00 » et la barre ne bougeait pas quand l'audio d'un fichier n'est pas décodable par la TV (le serveur envoie alors un flux sans durée ni index). La position affichée est maintenant le point de départ plus le temps de lecture, la durée vient des informations du fichier, et avancer ou reculer redemande le flux au serveur à la nouvelle position. La reprise, l'enregistrement de la position, l'enchaînement d'épisode et les marqueurs d'intro suivent cette même position.
- Les boutons de lecture de la série, de la saison et de la fiche épisode passent par un seul chemin. Le bouton « Reprendre à … » transmet au lecteur la position qu'il annonce, au lieu que le lecteur la recalcule autrement : un épisode entamé mais qui n'était pas le dernier de sa série repartait du début malgré le libellé. Sans reprise, l'épisode démarre du début, et un épisode introuvable dans la file de lecture le dit au lieu de ne rien faire.
- La fiche d'un épisode a un bouton « Du début » à côté de « Reprendre », et une reprise vue sur l'accueil apparaît aussi sur la fiche.
- Après « Retour » depuis une fiche épisode ouverte par « Continuer à regarder », le focus revient sur la carte de l'épisode au lieu de retomber sur la barre latérale.
- Bibliothèque Films et Séries : nouveau tri « Récemment ajouté », placé avant Nom, Note et Année et choisi par défaut.

## v1.25.60 — September 2026

### Android TV : boutons côte à côte et « vu » en simple icône, marque-page rond sur desktop

- Sur la fiche d'un film ou d'une série, Lire / Reprendre, Bande-annonce et « vu » sont sur une seule ligne au lieu d'une pile verticale de trois boutons.
- « Marquer vu » devient une icône : grise et éteinte tant que ce n'est pas vu, verte et allumée (fond, coche et liseré) une fois vu, blanche au focus comme tous les boutons. Le libellé s'affiche sous l'icône quand elle a le focus, sans décaler les boutons voisins. Même bouton sur la fiche film, la fiche série, la page d'une saison et la page d'un épisode, où « Marquer vu » ne se coupe plus sur deux lignes.
- Sur desktop, « Ajouter à ma liste » sur la page d'un titre est un bouton rond comme la loupe, le filtre ou l'œil : l'icône se colore et se remplit quand le titre est dans la liste, le libellé reste en infobulle.

## v1.25.59 — September 2026

### Une série ne peut plus être téléchargée à la place d'un film

- Une saison entière de série pouvait s'installer dans le dossier d'un film : « Resident Evil (2026) » et « Van Helsing (2021) » avaient reçu les 13 épisodes de `The Resident S06` et de `Van Helsing S04`, nommés « (2) » à « (13) » à côté du film. La sélection d'une release de film ne regardait que le titre et l'année : un nom d'épisode n'a pas d'année, donc il passait, et rien ne rejetait la mention de saison.
- Un film refuse désormais toute release qui porte un marqueur de saison ou d'épisode (S04, S01E05, « Saison 2 »), à tous les endroits où il en choisit une : recherche automatique, scan des flux, mise à niveau de qualité et ajout d'une version. « Special Edition » et les titres comme « Season of the Witch » restent acceptés.
- Le moteur film n'importe plus qu'un seul fichier vidéo par torrent, le plus gros, sans plus déverser les autres dans le dossier avec un suffixe. Un torrent « film » qui contient plusieurs fichiers d'épisodes n'est pas importé du tout, et le film retourne en « manquant ».
- À faire à la main pour les titres déjà touchés : supprimer les fichiers en trop dans le dossier du film, puis remettre le film en « manquant » depuis sa fiche.

## v1.25.58 — September 2026

### Android TV : plus de plantage sur la rangée Genres, cartes de saison et cartes épurées

- L'application plantait dès que le D-pad faisait défiler la rangée des genres de Découverte, sans même entrer dedans. Cinq listes n'avaient pas la protection contre le défilement qui évite l'erreur du composant de listes TV : les genres et les plateformes de Découverte, les genres de la Bibliothèque, la liste des Paramètres et sa rangée de langues. Elles l'ont maintenant, et plus aucune liste du client n'en est privée.
- Les cartes de saison d'une fiche série n'affichent plus « 0/10 » ni la ligne « x/y vus » dessous : un simple chiffre sur fond noir en haut à droite donne le nombre d'épisodes non vus, remplacé par une coche quand la saison est entièrement vue.
- Les noms de films et de séries incrustés sur les affiches sont retirés ; les logos, eux, restent.
- À l'ouverture d'une fiche série, le focus ne reste plus sur la saison 1 (encadrée comme si elle était choisie) quand le bouton principal vient de se recomposer : il retourne au bouton principal.

## v1.25.57 — September 2026

### Android TV : photos de profil relues à chaque lancement, bande-annonce fiabilisée

- La photo et le nom du profil actif sont relus depuis Movviz à chaque lancement et à chaque retour au premier plan, et les images de profil sont redemandées au serveur au lieu de ressortir du cache. Avant, une photo changée ailleurs n'arrivait sur la TV qu'à l'ajout d'un nouveau profil, parce que l'appli, souvent gardée en mémoire, ne relisait rien sans passer par le sélecteur.
- La bande-annonce YouTube démarre d'abord muette, comme l'aperçu de l'accueil, puis remet le son dès que la lecture commence : un démarrage avec le son pouvait rester bloqué sans aucune erreur, sur un écran de chargement.
- Une source qui ne démarre pas en 12 secondes est abandonnée pour la suivante, et quand plus aucune ne fonctionne, l'écran indique la cause au lieu de charger indéfiniment.

## v1.25.56 — September 2026

### Android TV : bande-annonce, focus qui reste dans le contenu, finitions des fiches

- Les fiches film et série ont un bouton « Bande-annonce » : lecture plein écran avec le son, à partir des mêmes bandes-annonces que sur le desktop (YouTube d’abord, puis les sources directes en dernier recours). OK ou lecture/pause bascule la lecture, gauche et droite reculent ou avancent de 10 secondes (maintenir répète), Retour referme et rend le focus au bouton. Une barre affiche le temps écoulé, la progression et la durée à chaque touche puis s’efface seule, et reste visible en pause ; un retour visuel confirme chaque action.
- Le voile sombre du haut des fiches couvre désormais toute la hauteur de l'image : il laissait une bande d'image à nu, puis une coupure nette en bas.
- Dans une fiche série, plus aucune saison n'a de contour permanent : toutes ont la même bordure discrète au repos, et seule la carte qui a le focus reçoit le contour de marque, ce qui supprimait la confusion entre « sélectionnée » et « focalisée ».
- Le focus ne retombe plus dans la sidebar en changeant de page. Après un clic sur un onglet, il entre dans la nouvelle page. Au retour d'une fiche vers l'accueil, la demande de focus réessaie sans jamais se replier sur la sidebar. Au retour d'une page de saison, le focus revient sur la carte de cette saison, et au retour de la fiche d'un épisode, sur la carte de cet épisode.
- Le message affiché pendant une mise à jour disait que l'application allait redémarrer toute seule, ce qui n'est pas le cas : il demande maintenant de redémarrer l'application après la mise à jour (TV et mobile).
- Aucune interception de touche ajoutée dans la sidebar ni dans les pages : seules la lecture de la bande-annonce gère ses propres touches, à l'intérieur de son écran.

## v1.25.55 — September 2026

### Android TV : fiche épisode façon Plex, accueil Films / Séries TV, photo de profil

- Un appui sur une carte d'épisode ouvre toujours sa fiche : capture en fond, état « Regardé » ou « En cours » sous l'image, titre de la série, saison, épisode, note, durée et date, puis « Lecture » (ou « Reprendre à 00:12:34 » quand une reprise existe), « Marquer vu » et le tableau du fichier (vidéo, HDR, audio, source). La coche « Vu » sous chaque carte disparaît : tout se fait depuis la fiche.
- L'accueil sépare les ajouts récents en deux rangées, « Récemment ajouté dans Films » et « Récemment ajouté dans Séries TV », au lieu d'une rangée mélangée.
- Dans les rangées de séries, plusieurs épisodes arrivés ensemble ne s'affichent plus côte à côte : ils forment une seule carte de saison, avec le nombre d'épisodes non vus en haut à droite, ou une coche quand toute la saison est vue. Un épisode seul garde sa carte épisode, avec la coche s'il est déjà vu.
- Le serveur ajoute à l'accueil compact le nombre d'épisodes disponibles par saison, pour compter la saison entière. Sans lui, le compteur retombe sur les épisodes récents seuls.
- La photo de profil s'affiche enfin dans la sidebar : les images utilisaient un client réseau sans session, alors que le client mobile partage celui de l'API. Les initiales ne servent plus que de repli.
- Aucune interception de touche ajoutée : le D-pad reste géré par le moteur de focus Compose.

## v1.25.54 — September 2026

### Android TV / Mobile NX : le statut Vu reste attaché à l'épisode

- La coche « Vu » d'un épisode passait par le callback de saison et envoyait `scope="season"` à `/api/watch/toggle`. Le serveur faisait donc exactement ce qui lui était demandé : il étendait l'action à tous les épisodes connus de la saison.
- Les actions unitaires TV et mobile réutilisent désormais `toggleEpisodeWatched(...)`, déjà présent dans les ViewModels et équivalent au comportement desktop : un seul épisode est envoyé, sans scope.
- Les vrais boutons « Marquer la saison vue » conservent `toggleEpisodesWatched(..., scope="season")` et « Marquer toute la série vue » conserve `scope="series"`. Aucun endpoint ni comportement serveur n'a été réinventé.

## v1.25.53 — September 2026

### Android TV : sortie fiable du hero Accueil au D-pad

- Le haut d’Accueil pouvait rester bloqué sur les boutons du hero : DOWN dépendait encore de la recherche spatiale automatique de Compose pour découvrir la première carte d’une TvLazyColumn, qui n’est pas toujours candidate tant qu’elle n’est pas suffisamment entrée dans le viewport.
- Le hero et la première carte de la première rangée sont maintenant reliés par focusProperties.down et un FocusRequester dédié. Le bouton principal garde également une sortie LEFT explicite vers la sidebar.
- Aucun onKeyEvent/onPreviewKeyEvent n’est réintroduit : le déplacement reste entièrement géré par le moteur de focus Compose, et le visuel ne change pas.

## v1.25.52 — September 2026

### Android TV : la photo de profil s'affiche dans la sidebar

- Les trois pastilles de profil du rail (pied de rail, en-tête du menu, lignes de profil) n'acceptaient qu'un avatar en URL absolue : une photo servie en chemin relatif par Movviz n'était jamais résolue contre le serveur du profil et retombait silencieusement sur les initiales. Un avatar Plex expiré (401) laissait de son côté un rond vide, faute de repli sur erreur.
- Elles utilisent désormais le même composant que le client mobile, où l'affichage fonctionne : résolution de l'URL relative, recadrage de l'image et retour aux initiales aussi bien en cas d'URL absente que d'échec réseau.
- Aucun changement visuel : formes, tailles, corps des initiales et dégradé de repli restent identiques.

## v1.25.50 — September 2026

### Android TV : D-pad réparé après la refonte sidebar

- La navigation latérale et le contenu utilisent de nouveau un seul moteur de focus : `focusProperties`/`focusGroup` de Compose, sans interception globale de `UP`.
- La sidebar étant désormais à gauche, la sortie du contenu vers le menu se fait sur `LEFT`; `UP`/`DOWN` restent natifs dans les listes, rangées, grilles et fiches.
- Les anciens appels `runCatching { requestFocus() }.isSuccess` ont été corrigés : le booléen réellement renvoyé par `requestFocus()` est maintenant respecté, donc un refus de focus n'est plus pris pour un succès.
- Aucun changement visuel : dimensions, couleurs, cartes, sidebar et animations restent identiques à la refonte actuelle.

## v1.25.49 — September 2026

### Un épisode re-téléchargé remplace son fichier au lieu de s'installer à côté

- Une sélection manuelle — ou un ré-téléchargement, ou une montée en qualité — sur un épisode qui avait déjà un fichier laissait les deux sur le disque. Le moteur renomme le fichier importé avant de connaître l'intention : il se heurtait au nom déjà pris et déposait un « Série - S01E01 (2).mkv » à côté de l'original, que Plex présentait ensuite comme une seconde version en continuant de servir l'ancienne. L'ancien fichier est maintenant supprimé et le nouveau reprend le nom final attendu : choisir une release à la main remplace réellement celle en place. Les saisons et les packs intégrale suivent la même règle ; seuls les films en bénéficiaient jusqu'ici.
- Ce retour au nom final ne fonctionnait en réalité pour personne, films compris : le suffixe de collision était cherché à la fin du nom de fichier alors qu'il est posé juste avant l'extension, donc jamais reconnu.
- La suppression de l'ancien fichier vise désormais le chemin réel sur le disque et non celui vu depuis Plex, qui peut en différer — c'est ce qui laissait des fichiers en place quand l'entrée venait d'un scan de la bibliothèque.
- Le nom final n'est jamais écrasé s'il est occupé par un fichier tiers, un ré-import sur le même chemin ne se supprime pas lui-même, et rien n'est touché hors des racines bibliothèque du moteur.

## v1.25.48 — September 2026

### Recherche C411 : la page complète de résultats est enfin demandée

- Movviz laissait C411 choisir la taille de sa page par défaut, qui ne renvoie qu'une tranche partielle et plutôt ancienne des résultats : des épisodes récents restaient invisibles dans Movviz alors que la recherche web de l'indexeur, elle, les listait. Chaque recherche interactive demande désormais explicitement les 100 premiers résultats.
- Ce correctif était déjà dans l'image publiée sous v1.25.47, mais le numéro de version n'avait pas été incrémenté : l'application affichait toujours v1.25.46 après mise à jour. La numérotation repart d'aplomb en v1.25.48.

## v1.25.46 — September 2026

### Plex → Movviz : fin des échecs `plex_history_page_invalid_shape`

- Plex omet la clé `Metadata` sur les pages d'historique vides (compte sans historique, ou pagination au-delà du total) : ces réponses sont désormais traitées comme des pages vides cohérentes au lieu de faire échouer toute la synchronisation des vues.
- Une page à un seul élément sérialisée en objet unique (cas du bootstrap `size=1`) est enveloppée en tableau ; seul un `MediaContainer` absent ou une forme vraiment invalide déclenche encore l'erreur, avec un diagnostic de forme dans le message pour trancher au prochain log.

## v1.25.45 — September 2026

### Android TV : les épisodes d'une saison passent en grille

- La saison présente désormais ses épisodes en grille de vignettes 16:9 sur quatre colonnes, à la place de la liste verticale. Une saison de vingt épisodes tient en cinq rangées et se parcourt à la télécommande en deux dimensions au lieu d'une longue descente.
- Le fond de l'écran prend la couleur dominante de la jaquette de la saison au lieu d'un noir uniforme.
- L'en-tête regroupe la jaquette avec son nombre d'épisodes, l'avancement, et une barre d'actions sur une seule rangée : lire, compléter la saison, marquer vue, retour.
- Chaque vignette porte son numéro d'épisode, sa pastille « vu », sa barre de reprise et son état de téléchargement ; le titre, la note, la durée et la date restent lisibles sous l'image.

### Plus aucun agrandissement au focus

- Les cartes, tuiles, boutons et photos de profil ne changent plus de taille lorsqu'ils sont sélectionnés. Trois causes distinctes se cumulaient, dont l'agrandissement appliqué par défaut à toutes les surfaces cliquables, et l'élargissement en paysage des cartes de l'accueil — ce dernier décalait sa rangée entière et rognait le badge de saison incrusté sur l'image.
- Un bouton n'est plus jamais blanc au repos : fond gris et texte blanc, le blanc à texte noir étant réservé à l'élément réellement sélectionné, pour que le focus reste l'élément le plus visible de l'écran.

### Navigation à la télécommande

- L'ouverture d'une fiche série laissait le focus bloqué dans la barre latérale : aucune action n'était sélectionnable tant qu'aucun épisode n'était téléchargé, et une série jamais commencée n'avait aucun bouton de lecture.
- L'écran d'une saison s'ouvrait parfois sans aucun élément sélectionné, la télécommande semblait alors ne plus répondre.
- Remonter des épisodes vers la barre d'actions envoyait le focus derrière l'écran affiché, dans le menu latéral.
- Revenir du menu latéral vers un épisode demandait une dizaine d'appuis et du tâtonnement : la flèche droite visait un élément caché sous l'écran de saison. Un seul appui suffit désormais, et il rend la main à la vignette quittée.
- Fermer une saison rend le focus à la fiche de la série au lieu de le laisser dans le menu latéral.

### Lecture

- Passer à l'épisode suivant marque le précédent comme vu dès qu'il a été lu à plus de 70 %, sur Android TV comme sur mobile. Un épisode réellement terminé ne réapparaît plus dans « Continuer à regarder » parce que le générique a été sauté.

## v1.25.44 — September 2026

### Android TV : liste des saisons et des épisodes refondue

- La liste des épisodes d'une saison est repensée façon Plex : vignette plus grande, titre et synopsis nettement plus lisibles de loin, et une ligne d'informations qui indique enfin la durée, la date de diffusion, la définition et le HDR du fichier réellement présent.
- Un épisode déjà commencé affiche sa barre de progression directement sur sa vignette, y compris lorsque plusieurs épisodes d'une même série sont en cours.
- Appuyer sur OK lance maintenant la lecture immédiatement ; un bouton « Infos » ouvre la fiche détaillée de l'épisode, qui devient un écran plein et non plus une fenêtre flottante.
- Un épisode manquant est désormais atteignable à la télécommande : sa fiche permet de le télécharger, ce qui était impossible puisque la ligne entière était inaccessible.
- L'écran de saison s'ouvre sur le prochain épisode à regarder plutôt que sur le premier, et gagne un en-tête avec jaquette, avancement et barre d'actions : lire, compléter la saison, marquer la saison vue, retour.
- « Compléter la saison » reste proposé tant qu'il manque des épisodes, alors qu'il disparaissait dès qu'un seul épisode était disponible.
- La fiche d'une série propose un bouton de lecture même quand aucun épisode n'est en cours : il pointe sur le prochain épisode non vu. Jusqu'ici, une série jamais commencée n'avait aucun bouton de lecture.
- Les vignettes de saison indiquent leur avancement (épisodes vus, liseré de progression, coche quand la saison est terminée) à la place d'un simple nombre d'épisodes.
- Les épisodes spéciaux redeviennent accessibles : ils apparaissent après les saisons numérotées et n'entrent jamais dans le calcul de complétion d'une série.
- La liste d'épisodes reprend les couleurs de Movviz : c'était la seule zone de l'application restée sur un gris neutre.

### Interface TV et mobile : plus d'agrandissement au focus

- Les cartes, tuiles, boutons et photos de profil ne s'agrandissent plus lorsqu'ils sont sélectionnés. L'agrandissement rendait flous les éléments incrustés — numéro d'épisode, pastille « vu », logo — pendant toute l'animation. La sélection reste signalée par l'ombre portée et le contour de focus.

### Corrections

- Photo de profil : celle choisie depuis le web n'apparaissait jamais sur Android TV ni sur Android mobile dès que l'appareil connaissait déjà un profil, c'est-à-dire à chaque démarrage sauf le tout premier. Le sélecteur de profils et la pastille de profil se remettent désormais à jour en arrière-plan à chaque lancement, sans ralentir l'ouverture de l'application.
- La navigation à la télécommande ne peut plus se perdre derrière un écran : depuis la liste des épisodes ou la fiche d'un épisode, le focus ne redescend plus dans la fiche de la série restée en dessous, et Retour ferme toujours exactement un niveau.
- La durée et la note propres à chaque épisode sont désormais transmises par le serveur ; elles étaient récupérées auprès de TMDb puis abandonnées sans être utilisées.

## v1.25.43 — September 2026

### Performances : analyses techniques et caches

- Les analyses techniques des fichiers (ffprobe) échouaient en masse dès qu'une synchronisation Plex en lançait plusieurs dizaines en parallèle : leur résultat était lu avant d'avoir fini d'être écrit. Elles aboutissent désormais toutes.
- Le cache de ces analyses perdait la quasi-totalité de ses entrées quand plusieurs s'exécutaient en même temps, ce qui faisait ré-analyser les mêmes fichiers à chaque synchronisation. Les résultats sont maintenant conservés, ce qui supprime une charge de fond permanente sur le serveur.
- Le cache TMDb ne sérialise plus chaque réponse pour alimenter une simple statistique d'affichage, et le panneau Cache des réglages cesse d'interroger le serveur en continu lorsque rien ne progresse.

### Corrections

- La fiche d'un épisode ne plante plus lorsqu'elle est ouverte directement — lien, favori ou rafraîchissement de la page — au lieu d'être atteinte depuis la fiche de la série.

## v1.25.42 — September 2026

### Android TV / mobile : synchronisation Plex des séries

- L'ouverture d'une fiche série sur Android TV et mobile déclenche maintenant la même vérification Plex ciblée que le web, pour que les épisodes vus remontent immédiatement dans Movviz.
- Le rafraîchissement au retour sur la fiche conserve ce comportement ; les chargements généraux restent inchangés.

## v1.25.41 — September 2026

### Plex → Movviz : vues de séries immédiates

- L'ouverture d'une fiche série lit maintenant les états Plex de tous ses épisodes déjà indexés, par lots de 50 clés, puis les réconcilie immédiatement. Naruto ne dépend plus du prochain passage de l'historique global ni du snapshot cadencé.
- Une réponse Plex partielle ne peut jamais transformer un épisode absent de la réponse en « non vu ».
- Une saison normale est complète quand tous ses épisodes disponibles sont vus ; une série est complète quand toutes ses saisons normales le sont. Les épisodes spéciaux (saison 0) ne bloquent jamais la complétion de la série.

## v1.25.40 — September 2026

### Plex → Movviz : synchronisation sans SQLite

- Quand le moteur de contexte SQLite n'est pas disponible sur le serveur, une décision Plex acceptée est désormais écrite immédiatement dans le magasin JSON de compatibilité lu par l'interface. Le diagnostic « appliqué » correspond donc enfin à un état réellement visible dans Movviz.

## v1.25.39 — September 2026

### Plex → Movviz : réparation immédiate des vues divergentes

- Une observation Plex stable (« vu » ou « non vu » déjà présente dans le journal local) répare désormais l'état Movviz si celui-ci a divergé : l'interface ne peut plus rester à tort sur « non vu » après qu'une synchronisation ciblée a confirmé Plex.
- Les protections de fraîcheur restent inchangées : une action locale plus récente continue de l'emporter sur une observation Plex ancienne.

## v1.25.38 — September 2026

### Plex → Movviz : diagnostic ciblé fiable

- La lecture ciblée d'un film indique désormais explicitement si Plex a renvoyé « vu » ou « non vu » et si le réconciliateur a appliqué ou refusé l'observation, sans exposer de token ni de clé Plex.

## v1.25.37 — September 2026

### Plex → Movviz : rattrapage des clés de films absentes

- Lorsqu'une fiche film ne possède pas encore sa `ratingKey` locale, Movviz la résout désormais dans Plex sur le titre exact puis valide impérativement le même identifiant TMDb avant de lire son état vu.
- Les échecs de résolution sont tracés explicitement ; ils ne sont plus confondus avec une synchronisation réussie ni ne peuvent associer deux films homonymes.

## v1.25.36 — September 2026

### Resynchronisation complète des vues Plex en arrière-plan

- Les réglages Plex proposent désormais « Synchroniser toutes les vues » : le contrôle complet et autoritaire des états vu / non vu part dans la file Movviz, avec progression persistante, sans bloquer la page.
- Les premières synchronisations conservent le bootstrap complet automatique avant tout passage incrémental ; le bouton est le recours explicite pour le relancer après une incohérence.
- Une seule tâche complète peut tourner à la fois et les actions locales plus récentes restent protégées par le réconciliateur existant.

## v1.25.35 — September 2026

### Plex → Movviz : état « vu » immédiat sur les films

- L’ouverture d’une fiche film vérifie désormais directement sa `ratingKey` Plex et réconcilie son état « vu / non vu » sans attendre le scan d’historique global ni son snapshot de 30 minutes.
- Cette vérification ciblée est indépendante d’un bootstrap d’historique long, mais conserve les protections de concurrence et de fraîcheur : une action locale plus récente n’est jamais écrasée.
- En cas d’indisponibilité Plex ou de clé encore inconnue, la fiche reste utilisable et le mécanisme général de synchronisation conserve le relais.

## v1.25.34 — September 2026

### Association locale des saisons WebTorrent

- Une release manuelle explicitement nommée pour une autre saison est désormais refusée avant son ajout à WebTorrent : `S02` ne peut plus être téléchargée comme `S01` par erreur.
- Filet de sécurité côté import : quand tous les fichiers réellement importés indiquent une unique saison suivie différente, Movviz rattache l'état local à cette saison réelle immédiatement, sans dépendre de Plex.
- Les packs mixtes, incomplets, sans numéro de saison ou visant une saison inconnue ne sont jamais réaffectés par inférence.

## v1.25.33 — September 2026

### Plex History V2 : pagination source, bootstrap reprenable et incrémental borné

- `getAccountHistoryPage()` devient la primitive unique de lecture Plex History : une seule page HTTP, offset calculé sur le nombre brut d'éléments Plex et parsing/filtrage centralisés.
- Bootstrap History V2 : pages ASC de 100, `currentStart` représente l'offset source Plex, reprise fiable après redémarrage et migration volontaire des anciens états V1 vers un nouveau full scan sans toucher aux vues existantes.
- Les vues récentes restent prioritaires via une petite page DESC indépendante du bootstrap ; le snapshot owner est différé pendant le full puis exécuté à sa fin.
- Incrémental DESC multi-pages jusqu'au curseur, y compris les timestamps identiques, sans recharger tout l'historique.

## v1.25.32 — September 2026

- Recherche Android mobile et TV : état explicite en cas d'erreur, session expirée ou résultat vide, sans présenter une panne comme une recherche vide.
- Recherche interactive : la dernière requête annule les précédentes et la première page est affichée sans attendre la pagination.
- Diagnostic sûr de `/api/metadata/search` : code HTTP, durée, pagination et résultat décodé, sans journaliser la recherche ni les identifiants de session.

## v1.25.31 — September 2026

### Bootstrap historique complet et Plex → Movviz le plus réactif

- Bootstrap historique complet : tant que `bootstrapCompleted=false`, `pollHistory` pagine `GET /status/sessions/history/all` et traite **toutes** les entrées (batches 200, persistance `plex-history-bootstrap.json` reprenable) au lieu de `slice(0,20)`. Les vues de 2022 supprimées de Plex en 2024 restent importables si `canonical` résolvable.
- Après `bootstrapCompleted=true`, sync incrémentale par `lastViewedAt` uniquement (quelques entrées). Ne perd aucun événement, ne recommence jamais les 4000+ depuis zéro.
- `localAccountId` reste `null` pour partagés sans binding : `historyAvailable=false` → `pollHistory` ignoré, `snapshot/quickVerify` restent actifs via `accessToken` du share.

## v1.25.30 — September 2026

### Plex → Movviz : chaîne history corrigée, plus de `viewCount` owner pour les profils partagés

- Contradiction corrigée : `viewCount`/`batchPlexViewState` donnait l'état de l'owner même avec le token d'un autre user. Pour `shared`/`managed`, `snapshotWatchState`/`quickVerify`/`fullRescan` sont désormais désactivés (`unsupported_per_user_viewstate`) — plus d'import `WATCHED/UNWATCHED` depuis l'état owner.
- `PlexHistoryEntry.ratingKey` optionnel : `getAccountHistory()` garde les films/épisodes dès `title`/`grandparentTitle+parentIndex+index` (Guid transmis), `watchSync` passe en **resolve-first** (épisodes : `resolveEpisode(requireRatingKey:true)` → vrai `episode.ratingKey` via `allLeaves`, films : `resolveMovie` par titre exact Plex/Movviz + levée d'ambiguïté `Guid tmdb://`). Plus de `no verifyKey` / `movie without ratingKey`.
- `resolveEpisode` : nouveau `requireRatingKey` (history→verify refuse `RESOLVED` sans vraie clé), fast-path `grandparentRatingKey → getShowEpisodesAtomic` direct, fallback titre exact `Dragon Ball Z Kaï` avec log `exactTitleMatches`, TMDB-id `findPlexShowByTmdbId` quand titres divergent, `getSectionRawItemsAtomic` atomique. Taux de rejets mal formés au plus bas, chaque rejet a une vraie raison.
- History filtré par `accountID` reste le trigger `WATCHED` pour `shared`/`managed` : `verifyWatchState` n'est plus appelé, une observation `WATCHED` directe est créée depuis `viewedAt`; `absence history` reste `UNKNOWN`, jamais `UNWATCHED`.

## v1.25.29 — September 2026

### Plex partagé et épisodes/films sans ratingKey — fin des `NOT_IN_SHARED` fantômes

- Les utilisateurs Plex partagés (`plexId` externe) ne dépendent plus de `getPlexFriends()` ( graphe social, souvent `friends=0` ) : `resolvePlexUserContext()` interroge désormais `GET /api/servers/{machineIdentifier}/shared_servers` (token propriétaire) et mappe exclusivement `SharedServer.userID == plexId` → `accessToken` devient le `serverToken` Plex du user, sans connexion personnelle requise. Fallback `getPlexFriends` supprimé du chemin PMS.
- `getSharedServers()` lit `res.text()`, détecte `Content-Type` / premier caractère et parse JSON ou XML `<SharedServer>` (whitelist `id, userID, username, email, thumb, accessToken, accepted` uniquement, token jamais loggé). `HTTP non-200` = erreur, `HTTP 200` + XML valide = succès.
- `localAccountId` ne conditionne plus le watched-state : `PlexUserContext` expose `localAccountId: number|null` + `historyAvailable: boolean`. Un partagé `RESOLVED` avec `accessToken` valide passe `source=shared … localAccountId=null historyAvailable=false` → `snapshot/quickVerify/viewCount` actifs, `pollHistory` ignoré proprement.
- History `getAccountHistory()` conserve désormais les épisodes dès `grandparentTitle+parentIndex+index` même sans `grandparentRatingKey` ni `ratingKey`; `PlexHistoryEntry.ratingKey` devient optionnel. Films sans `ratingKey` enrichis via `resolveMovie` (titre exact Movviz → titre exact Plex library → vrai `ratingKey` + TMDB, `Guid` levée d'ambiguïté) au lieu de `continue`.
- WatchSync réécrit en **resolve-first** : `resolveEpisode/resolveMovie` → vrai `ratingKey` Plex (`allLeaves`, vrai `episode.ratingKey`) → `verifyWatchState` → `reconcile`. Les `no verifyKey … S4E14` et `movie without ratingKey … La vie est belle` disparaissent.
- `resolveEpisode` priorise le lookup Plex (`allLeaves`) quand la clé d'entrée manque, sinon Movviz exact d'abord ; upsert `mediaIdentityMap` sur la vraie clé. Taux de rejets malformés fortement réduit.
- Observabilité conservée : `source=shared`, `tokenFp`, `plex.identity` sans token en clair.

## v1.25.28 — September 2026

### Architecture Plex Sync, Watch State & Recommandations — fiabilisation complète

- Séparation stricte `PlexHistoryObserver` (activité, déclencheur) et `PlexWatchStateObserver` (état `WATCHED/UNWATCHED` via `viewCount/lastViewedAt` avec le token PMS de l'utilisateur). Corrige le bug P0 : « Marquer comme vu » dans Plex ne créait pas d'entrée history et restait invisible (désormais détecté par snapshot).
- Contexte Plex unifié `resolvePlexUserContext()` — `owner/account/managed` via IDs stables, `machineIdentifier` + `serverToken` par `userId`, cache 5 min, invalidation sur 401/403. Suppression du fallback silencieux vers `adminToken` pour les données personnelles.
- Reconciler canonique unique `PlexReconciler` (`BASELINE/UNCHANGED/REMOTE_WATCHED/REMOTE_UNWATCHED/ACK/CONFLICT`) + révision LWW — plus d'écriture directe depuis les observers, plus de boucle `Movviz→Plex→Movviz`.
- Snapshot atomique par bibliothèque (`fetch all pages → validate → build set → diff`) — un snapshot partiel n'est jamais interprété comme `UNWATCHED`, média supprimé ≠ `UNWATCHED`.
- Résolveur épisodes restructuré avec raisons `MISSING_RATING_KEY/MISSING_SEASON/AMBIGUOUS_MATCH` + échantillonnage, pipeline `ratingKey→GUID→SxxExx→library lookup`.
- Vérification ciblée après chaque `scrobble/unscrobble` (`/:/scrobble` 200 ≠ preuve) + `outbox` `PENDING` conservée jusqu'à ACK, `STALE_INTENT` ignorée.
- Stores isolés par `userId+machine+ratingKey` (`plex-observed-state.json`, `plex-media-identity-map.json`, curseur `plex-history-cursors.json` par utilisateur, circuit-breaker par utilisateur, lock `plex-sync:userId`).
- Recommandations strictement `userId` — lecture de `CanonicalWatchState`, agrégation TV en signal show-level (poids `log1p`, saturation), exclusion `FullyWatched` uniquement.
- Observabilité `GET /api/plex/status` (admin) : `binding/status/tokenFp/localAccount/lastHistory/lastSnapshot/watchedObserved/canonical/outbox/circuit` + logs structurés `plex.identity/history/snapshot/reconciler` sans token en clair.
- Taux de rejets épisodes expliqué et fortement réduit, compteurs `rejectedForeign/Unattributed/Malformed` + `sampleMalformed` visibles.

## v1.25.27 — September 2026

### Fiabilisation complète du statut « vu » et pastille sur les affiches Android

- Correction critique : un crash ou une panne au tout mauvais moment pouvait laisser un titre marqué vu de façon incohérente en base ; l'écriture est désormais entièrement atomique (tout ou rien).
- Le statut « vu / non vu » affiché dans l'app vient maintenant toujours de la source la plus fiable disponible, plus jamais d'une copie qui pouvait occasionnellement se désynchroniser.
- Un export vers Plex qui échouait (panne réseau, Plex indisponible) était perdu silencieusement ; il est désormais automatiquement retenté en arrière-plan jusqu'à réussir.
- Nouvel outil de diagnostic et de réparation pour les comptes historiquement affectés par le bug de collision d'identifiant déjà corrigé (deux comptes distincts partageant les mêmes films/épisodes vus).
- Les applications Android (mobile et TV) affichent désormais une pastille « vu » sur les affiches de films dans l'accueil, Découvrir, le catalogue et la recherche.

## v1.25.26 — September 2026

### Résolution de profil Plex par identifiant + quatre bugs trouvés par audit

- Correction critique : certains comptes (typiquement ceux gérés par l'admin, jamais connectés personnellement à Plex) échouaient à 100 % de leurs tentatives de synchronisation, indéfiniment. La résolution du compte Plex passe désormais par un identifiant stable au lieu de dépendre d'une connexion personnelle qui peut ne jamais avoir lieu.
- Le même bug que la synchro des vues (champ manquant côté Plex) touchait aussi la liste « Continuer à regarder » — corrigé de la même façon.
- Une route de création de compte oubliée lors de la précédente correction utilisait encore l'ancien identifiant à risque de collision — corrigée.
- Un départage de conflit à égalité stricte comparait deux valeurs sans rapport, le rendant peu fiable — corrigé pour comparer les bonnes valeurs.

## v1.25.25 — September 2026

### Deux bugs Plex confirmés en direct via les journaux de production

- Correction critique : 100 % des épisodes de chaque compte étaient rejetés « malformés » à chaque synchronisation Plex, quel que soit le compte — un champ que le serveur Plex ne renvoie jamais était utilisé pour identifier la série, empêchant tout épisode d'être marqué vu.
- Correction critique : deux comptes distincts pouvaient obtenir le même identifiant interne lors de la création (connexion Plex), faisant silencieusement partager tout leur historique vu entre eux. Un identifiant garanti unique est désormais utilisé partout, et toute collision future est bloquée au lieu d'être ignorée.
- Les comptes déjà affectés par la collision passée nécessitent un nettoyage ponctuel avant la resynchronisation complète.

## v1.25.24 — September 2026

### Le popup « Nouveautés » ne tronquait plus les notes de version

- Bug confirmé en direct : un item de changelog enroulé sur plusieurs lignes n'affichait que sa première ligne dans le popup, alors que le fichier source était toujours complet.

## v1.25.23 — September 2026

### Correction critique : le suivi Plex ne se mettait plus à jour

- Bug de régression réel : quand le moteur de contexte SQLite est
  indisponible (notamment en production Docker), toute nouvelle décision
  « vu » (Plex, manuel, lecteur, IA, import) était silencieusement rejetée
  au lieu d'être appliquée — confirmé en direct (« vue ajoutée sur Plex,
  synchro forcée, rien dans Movviz »).
- Le résolveur fait maintenant confiance à la source quand aucune
  information de conflit n'est disponible, au lieu de bloquer par défaut.

## v1.25.22 — September 2026

### Android Mobile NX / TV NX : le Hero utilise enfin les vraies recommandations

- Correction d'un bug réel : Mobile NX et TV NX n'envoyaient aucun
  paramètre à l'appel du Hero, ce qui faisait toujours retomber le serveur
  sur le repli local (bibliothèque récemment ajoutée, non personnalisé) —
  le pipeline de recommandations (seeds pondérés, scorer, goût) n'était
  jamais atteint sur Android, contrairement au web.
- Aucun changement de contrat de données, aucune app à réinstaller pour
  une raison technique liée à la version.

## v1.25.21 — September 2026

### Statut « vu / non vu » : source de vérité unique

- Correction d'un bug réel : une resynchronisation Plex tardive (historique
  contenant encore une ancienne vue) pouvait ressusciter un titre marqué
  « non vu » manuellement, faute de comparaison de dates entre les sources.
- Nouveau résolveur canonique (`applyWatchDecision`) : la décision la plus
  récente (Plex, lecteur, action manuelle, IA, import) gagne toujours par
  le temps réel de l'événement, jamais par l'ordre de synchronisation.
- Correction d'un vrai bug d'un caractère qui écrivait un timestamp dans la
  mauvaise colonne lors de la fusion des états de lecture.
- Le scrobble/unscrobble Plex sortant est désormais suivi et visible
  (succès/échec), là où seul un journal diagnostique existait avant.
- Contrat API inchangé — aucune mise à jour requise sur Desktop, Mobile NX
  ou TV NX.

## v1.25.20 — September 2026

### Refonte du moteur de recommandations « Pour vous »

- Les seeds (titres utilisés comme point de départ des suggestions) sont désormais pondérés par force de signal réelle — note explicite, 👍, engagement série, récence — au lieu de traiter tout titre vu comme équivalent. Un film détesté-mais-vu ne pèse plus autant qu'un 5★.
- Les candidats TMDb (`recommendations` + `similar`) sont agrégés par preuve multi-seed avec une fonction de consensus saturante, et classés par un scorer pur et déterministe (testable sans réseau) plutôt qu'une formule dominée par la popularité TMDb.
- « Parce que vous avez regardé X » et le Hero du tableau de bord réutilisent désormais les mêmes primitives de goût communes (`userContext/taste.ts`) au lieu de logiques de scoring dupliquées — le Hero n'avait jusqu'ici aucun lien avec cette couche.
- Correction d'un bug de région : le catalogue Netflix/Disney+/Prime et les badges « où regarder » forçaient `watch_region=FR` pour tout le monde, y compris les comptes belges/suisses/canadiens. Nouveau réglage « Région de streaming » dans le profil (11 pays, appliqué automatiquement sur Desktop, Mobile NX et TV NX puisqu'il est stocké côté compte).
- Contrat des routes API inchangé — aucune mise à jour requise côté Android Mobile NX ou TV NX.

## v1.25.19 — September 2026

### Android TV NX : avatar rafraîchi à chaque démarrage

- Aucun changement visuel par rapport à v1.25.18.
- Les seules images dont le cache est forcé sont les photos de profil.
- Un identifiant de session est ajouté à l'URL de l'avatar à chaque nouveau démarrage du process TV : Coil recharge donc réellement la photo au lieu de réutiliser une ancienne image en cache.
- L'URL reste stable pendant toute la session afin d'éviter des téléchargements répétés lors des recompositions.
- Le cache-buster éphémère n'est jamais persisté dans les préférences locales.

## v1.25.18 — September 2026

### Android TV NX — sidebar premium + avatars Movviz réellement synchronisés

- Sidebar déployée réduite de 195 dp à 156 dp (-20 %).
- Suppression du gros dégradé actif et du contour blanc 2 dp : états actif/focus plus sobres, fond de marque léger et liseré 1 dp.
- Correction du fond actif qui ne remplissait pas la largeur du bouton déployé.
- Popup profil et footer harmonisés avec le même langage visuel premium.
- Le profil actif est désormais rafraîchi même s'il existe déjà en cache : une photo changée sur desktop remplace immédiatement l'ancien avatar TV.
- Les profils déjà connus de l'appareil réconcilient nom/avatar avec `/api/tv-profiles`; l'avatar Movviz (`customAvatar`) reste prioritaire et Plex n'est qu'un fallback.
- Même réconciliation appliquée au client NX mobile.
- Hero « À la une » : `Lire` par défaut, `Reprendre` uniquement lorsqu'une vraie progression existe.

# Changelog

## v1.25.17 — September 2026

### Profils : avatar Movviz canonique sur desktop, mobile NX et TV NX

- L'avatar personnalisé Movviz reste la source de vérité : un rafraîchissement de la photo Plex met seulement à jour le fallback et ne peut plus effacer `customAvatar`.
- Les fichiers d'avatar Movviz encore présents sur disque sont récupérés automatiquement si une ancienne logique les avait désactivés.
- Android TV NX et Android Mobile NX normalisent les URLs `/api/avatars/...` par rapport au serveur Movviz afin que picker, sidebar, badges et fiche profil affichent tous la même photo.
- L'upload Movviz tente aussi une réplication vers Plex via l'endpoint privé utilisé par Plex Web ; cette synchro est strictement best-effort et un refus côté Plex n'empêche jamais l'avatar Movviz local de fonctionner.

## v1.25.16 — September 2026

### Android TV NX : focus D-pad sidebar/content fiabilisé

- Sidebar : suppression de l'interception globale de `DPAD_RIGHT`; la sortie vers le contenu repose désormais sur `focusProperties.exit`, prévue nativement par Compose.
- Ordre des modifiers corrigé : `focusProperties` enveloppe `focusGroup` dans la NavRail et sur l'accueil, afin que les règles de sortie s'appliquent au bon focus target.
- Suppression du fallback de focus non câblé dans la NavRail, qui compliquait le parcours sans jamais être utilisé.

## v1.25.15 — September 2026

### Android TV NX : D-pad sidebar débloqué (focusGroup exit)

- `Accueil 1×→ 3×↓ 3×←` renvoyait vers `Rechercher` au lieu d'`Accueil` — passage de `enter` à `exit` sur la `Box` contenu + `TvLazyColumn` en `focusGroup` pour que `LEFT` depuis n'importe quelle 1ère carte aille bien sur l'onglet sélectionné.

## v1.25.14 — September 2026

### Android TV NX : hero centré en haut

- Backdrop du hero aligné `TopCenter` (au lieu de centre) — on voit le haut de l'affiche, plus le bas coupé.

## v1.25.13 — September 2026

### Android TV NX : D-pad Accueil 1×→ 3×↓ 3×← débloqué

- `Accueil > droite > 3× bas > 3× gauche` ne coince plus dans la sidebar — `focusGroup` + `focusProperties { enter/exit }` sur NavRail/Content remplacent les `left =` sur items lazy (qui cassaient le spatial), `TvLazyColumn` en `focusGroup`, `RIGHT` priorise `moveFocus` puis `contentFocus`.

## v1.25.12 — September 2026

### Android TV NX : hero immersif restauré

- Le hero retrouve sa taille immersive d'origine (500 px max, 46% viewport, padding 52/40/46, width 620) — seules les tuiles et la sidebar restent à -25% comme demandé.

## v1.25.11 — September 2026

### Android TV NX : réduction 25% globale + D-pad débloqué

- Toute l'interface TV réduite de 25% (sidebar 63/195 dp, cartes 99/203/124 dp, typo 11/17 sp, etc.) — sidebar comprise, ratios et gradients conservés.
- D-pad : `Accueil > droite > 3× bas > 3× gauche` ne bloque plus dans la sidebar — `LEFT` depuis la 1ère carte de chaque rangée (dont « Prochainement ») va explicitement sur l'onglet sélectionné, `UP` remonte à la NavRail, `RIGHT` retrouve le contenu même après scroll.

## v1.25.10 — September 2026

### Correctif téléchargements : pause/reprise WebTorrent

- `pause`/`resume` ne faisaient plus rien depuis la refonte (casse sensible à la casse sur l'infoHash) — `WebTorrentBackend` et `AbstractBackend` passent désormais en insensible à la casse, `findByInfoHash` aussi ; le bouton pause/reprise du desktop comme du mobile repilote bien WebTorrent.

## v1.25.9 — September 2026

### Android TV NX : sidebar carrée, D-pad Prochainement débloqué

- NavRail : icônes 56 dp carrées (14 dp radius) en rail replié, gradient conservé sur l'actif — comme le carré de la 2e image, plus de pill étirée moche au repos.
- D-pad : `LEFT` depuis la 1ère carte de chaque rangée (dont « Prochainement ») va désormais explicitement sur l'onglet sélectionné via `focusProperties`, plus au hasard géométrique (Prochainement → Profil) — 1ère carte `LEFT` ne bloque plus.
- Accueil : `UP` depuis le hero/contenu remonte proprement à la NavRail, `DOWN` reste dans la colonne sans s'échapper vers la sidebar/launcher.

## v1.25.8 — September 2026

### Android TV NX : durée restante sur Continuer, API on-deck enrichie

- `GET /api/plex/on-deck` expose désormais `durationMs` côté TV : la rangée « Continuer » affiche `S2 E3 · 22 min restantes` (ou `22 min restantes` pour un film) au lieu d'un simple `S2 E3`, avec barre fine conservée.

## v1.25.7 — September 2026

### Android TV NX : D-pad débloqué, logos retrouvés, séries démêlées

- D-pad : LEFT depuis le contenu vise désormais l'onglet sélectionné (plus au hasard), UP ne tombe plus sur l'ancre invisible de 2 px, DOWN ne s'échappe plus vers la sidebar/launcher, BACK depuis une fiche restaure la même carte (focusRestorer) au lieu de la NavRail — 3 pièges bloquants corrigés (rapport 183 tests : 161 PASS).
- Plateformes : tuiles 16/9 avec fond blanc 95 % derrière le logo (comme Découverte), visibles même pour les logos sombres ; hero et rangées gardent leurs halos.
- Séries démêlées : pilule FILM/SÉRIE sur les rangées mélangées (Sélection, Tendances, Ajoutés, éditoriales), recherche type-split côté serveur (`?type=movie|series`) au lieu d'un filtre client.

## v1.25.6 — September 2026

### Android TV NX : maquette Accueil, trailers alignés, pattern TV partout

- Accueil : rangée « Plateformes » (tuiles 16/9, mêmes logos que Découverte, Voir-tout personnalisé au clic), hero conforme à la maquette (46 % / 500 px max, CTA « Reprendre » en dégradé de marque, dots bas-droite), rangée « Continuer » en cartes paysage 270x150 fixes avec still d'épisode, contexte S/E et progression incrustée, glow violet au focus.
- Bandes-annonces : la TV jouait les sources directes (recherche par titre, parfois le mauvais film) avant YouTube, contrairement au desktop qui ne joue que YouTube — YouTube passe désormais en premier partout (hero, cartes, fiche titre), le direct n'est qu'un dernier recours.
- Logo : animation orbitale retirée (halo tournant, ondes, particules, pulsation), mark fixe.
- Découverte, Bibliothèque, Recherche et Paramètres basculés sur TvLazyColumn/TvLazyRow + focusRestorer ; Back/Escape dans le champ de recherche rend la main au D-pad sans quitter l'écran.
- Pastille « VF » du hero ajoutée mais affichée uniquement sur donnée réelle (aucun champ VF renvoyé par le serveur aujourd'hui : jamais fabriquée).

## v1.25.5 — September 2026

### Android TV : cache mémoire images doublé

- Le cache mémoire Coil passe de 10 % à 20 % de la RAM applicative : moins de re-téléchargements d'affiches/backdrops dans les rangées, plus fluide sur les boîtiers bien dotés.

## v1.25.4 — September 2026

### Nettoyage visuel : fond animé retiré, suggestions et métadonnées affinées

- Le fond animé "Aurora" (arrière-plan de l'app) est retiré — composant inutilisé qui alourdissait le rendu sans plus-value visuelle actuelle.
- Moteur de suggestions et récupération des métadonnées TMDb affinés (orientation vidéo, textes traduits).

## v1.25.3 — September 2026

### Android TV/mobile : sidebar conforme au design, corrections lecteur et profils

- Sidebar Android TV recalée sur les valeurs exactes de la maquette (largeurs, espacements, icônes) — l'icône Découverte (boussole) et le bug qui empêchait le D-pad d'atteindre le contenu de cet écran sont corrigés.
- Carte de saison et badge "vu" sur les épisodes restylés dans l'identité Movviz au lieu d'un gris/blanc plat.
- Photo de profil : un changement fait depuis le web n'était pas repris par les apps Android TV et mobile au lancement suivant (avatar rafraîchi en mémoire mais jamais réenregistré sur l'appareil) — corrigé sur les deux apps.
- Aperçu vidéo (accueil et fiche titre) : la vidéo se recadrait différemment de l'image statique derrière elle, créant une bande visible à la bascule — corrigé sur Android TV et mobile.
- Compilé et vérifié visuellement sur émulateur Android TV ; la grille de recherche et un cas rare de lecture déclenchée par erreur au D-pad restent à investiguer.

## v1.25.2 — September 2026

### Android TV : refonte de la navigation et du visuel

- La navigation passe d'une barre du haut à une sidebar latérale repliable (icônes seules, s'agrandit au focus télécommande) — palette bleu-nuit, dégradé de marque bleu→violet→magenta.
- Films et Séries fusionnent en un seul onglet Bibliothèque (Films/Séries/Collections) ; Recherche devient un onglet à part entière avec le même filtre Tout/Films/Séries que le mobile ; Découverte redevient accessible directement.
- ⚠️ Non compilé/testé sur device — première vérification réelle via le build CI déclenché par ce tag.

## v1.25.1 — September 2026

### Hotfix : timeouts API pendant le sync Plex

- La détection « même fichier physique » rechargeait `plex-path-mappings.json` (un `stat` disque) à chaque comparaison, en synchrone : sur une grosse bibliothèque, chaque item Plex scannait des milliers de chemins en bloquant l'event loop, et toutes les routes API Timeout pendant le sync.
- Les gardes passent désormais en deux temps sans aucun syscall : égalité normalisée d'abord (mémoire seule), puis mappings chargés une seule fois + suffixe. Même traitement dans la réconciliation disque.
- Aucun changement de comportement métier : mêmes fusions, mêmes règles, juste sans I/O.

## v1.25.0 — September 2026

### Bibliothèque Plex : fin des doublons, lecture immédiate et chemins Docker

- Le verrou anti-doublons du sync Plex est désormais partagé entre tous les bundles (plus de double import lors d'un double-clic ou d'un chevauchement avec le planificateur), avec re-vérification après chaque appel TMDb.
- Même chemin physique = même film : le sync fusionne au lieu de créer un doublon, y compris avec des mounts différents (Movviz `/data/film` ↔ Plex `/volume1/docker/plex/film`) et des agents Plex divergents. La grille masque aussi les doublons résiduels par `tmdbId`.
- Réglages → Plex : nouvelle section de correspondance des chemins (Docker/Linux uniquement) — destinations finales du torrent comparées aux emplacements réels des sections Plex, suggestions à valider d'un clic, saisie manuelle possible. Rien n'est appliqué sans validation.
- Lecture dès que le fichier est déplacé et renommé au bon endroit, sans attendre Plex (web, Android TV et mobile). Plex reste un enrichissement asynchrone (badges, URL de secours).
- Le bouton de synchronisation affiche désormais un état d'avancement persistant (phase, section, compteur, secondes) et reste désactivé tant que le run serveur tourne.
- La réconciliation quotidienne ne remonte plus de fausses anomalies liées aux doubles vues de mounts (comparaison exacte + traduction via mappings + suffixe parent/fichier).
- Filets resserrés : réconciliation des téléchargements toutes les 2 minutes, récupération des terminés non importés toutes les 15 minutes.

## v1.24.170 — September 2026

### Barre latérale : repli automatique au survol

- La barre latérale se réduit désormais automatiquement en une colonne d'icônes et s'agrandit au survol de la souris, en poussant le contenu (plus de bouton manuel à cliquer).
- Icônes repliées agrandies, plus espacées, sans fond sur les icônes inactives — seule l'icône active garde sa tuile dégradée.

## v1.24.169 — September 2026

### Téléchargements : les jaquettes s'affichent enfin

- La vraie cause : la file d'attente reconstruit les informations de chaque titre à chaque rafraîchissement depuis le moteur de téléchargement, sans jamais inclure la jaquette — corrigé. Fonctionne maintenant pour les téléchargements en cours ET déjà présents dans la file/l'historique (rétroactif, rien à relancer).

## v1.24.168 — September 2026

### Téléchargements : titre cliquable, détails sobres, jaquettes pour les prochains téléchargements

- Cliquer sur le titre d'un téléchargement ouvre maintenant sa fiche, comme partout ailleurs dans l'app.
- Le détail sous le titre (résolution, source, codec, audio, HDR) est redevenu du texte sobre au lieu de grosses pastilles colorées ; l'indexeur "Inconnu" n'est plus affiché quand l'info n'a jamais été enregistrée.
- La jaquette de chaque titre s'affiche désormais pour tout nouveau téléchargement lancé à partir de cette version (l'info n'était jamais enregistrée nulle part avant, y compris sur le chemin réellement emprunté par une recherche/récupération manuelle) — les entrées déjà présentes dans la file/l'historique n'en auront pas rétroactivement.

## v1.24.167 — September 2026

### Téléchargements : bascules rapides cohérentes avec le reste de l'app

- "Démarrage auto au boot" et "Séquentiel" utilisent maintenant le même composant d'interrupteur que partout ailleurs dans Movviz, au lieu d'un style maison qui détonnait.

## v1.24.166 — September 2026

### Barre latérale rétractable

- La barre latérale peut désormais se replier en une simple colonne d'icônes agrandies (logo + icônes façon dock), pour gagner de la place à l'écran. Préférence mémorisée par appareil.

### Découverte : filtre plateforme réinitialisable

- Cliquer à nouveau sur une plateforme déjà sélectionnée désactive le filtre au lieu de rester bloqué dessus.

## v1.24.165 — September 2026

### Découverte : barre du haut agrandie et corrigée

- Onglets, logos plateformes, bouton Filtres et tri sont environ 50 % plus grands et plus lisibles.
- Les logos plateformes remplissent mieux leur cadre.
- Le libellé "Trier par" s'affichait comme une clé technique brute au lieu du texte traduit — corrigé.

### Téléchargements : jaquettes et actions manquantes

- Chaque téléchargement affiche désormais sa jaquette (au lieu d'une simple icône) dans une ligne légèrement plus haute.
- Les boutons "remplacer" (recherche manuelle) et "supprimer" étaient absents à côté de pause sur le tableau de bord des téléchargements — ajoutés.
- Les bascules "Démarrage auto au boot" et "Séquentiel" affichent maintenant un message d'erreur au lieu de rester silencieusement sans effet en cas d'échec.

## v1.24.164 — September 2026

### Accueil : les réglages du tableau de bord reprennent effet

- Les réglages du hero (vidéo, vitesse du diaporama, année minimale, contenu suggéré) et l'affichage des lignes sont de nouveau pris en compte sur l'accueil — ils n'avaient plus aucun effet depuis la refonte de l'accueil.
- La bande-annonce du hero est désormais activée par défaut pour tous les comptes, y compris ceux qui l'avaient déjà (sans le savoir) sur "désactivé".
- Le menu déroulant "Année minimale des carrousels" est enfin lisible (fond sombre au lieu du blanc par défaut du navigateur).

### Accueil et Découverte : cartes plus grandes et vraiment adaptatives

- La barre latérale est élargie d'environ 15 %.
- Les cartes de films/séries de l'accueil et de Découverte sont agrandies d'environ 25 % et rétrécissent désormais réellement avec la fenêtre (comme les tuiles Plateformes), au lieu de rester figées à une taille fixe.

## v1.24.163 — September 2026

### Accueil : visuels et bande-annonce du hero alignés aux fiches

- Le hero privilégie les backdrops éditoriaux paysage sans titre intégré, afin que le logo Movviz reste seul au-dessus de l'image.
- Le lecteur du hero utilise désormais exactement le profil iframe des fiches film et série.

## v1.24.162 — September 2026

### Accueil : hero disponible même sous surcharge TMDb

- Le premier rendu du hero utilise immédiatement les backdrops déjà stockés dans la bibliothèque, sans dépendre d'une requête TMDb lente ou expirée.
- Les recommandations enrichies et les bandes-annonces sont chargées ensuite, sans pouvoir masquer l'image habituelle du hero.

## v1.24.161 — September 2026

### Accueil : repli sûr du hero

- La bande-annonce reste une surcouche du backdrop du hero : sans vidéo ou lors d'une erreur de l'iframe YouTube, l'image habituelle reste visible avec tous les contrôles du hero.
- Une erreur isolée du lecteur ne peut plus faire disparaître l'ensemble du hero.

## v1.24.160 — September 2026

### Accueil : bandes-annonces du hero fiabilisées

- Le hero adopte le même profil iframe que les fiches film et série.
- Une iframe YouTube chargée se révèle désormais après un court délai si YouTube ne transmet pas ses messages internes de lecture, au lieu de laisser le fond statique indéfiniment.

## v1.24.159 — September 2026

### Accueil : plafond ultrawide ajusté

- Le canevas desktop fluide et centré est désormais plafonné à 2000 px au lieu de 2200 px.

## v1.24.158 — September 2026

### Accueil et découverte : largeur fluide et OCS rétabli

- L'accueil utilise désormais toute la largeur utile sur desktop, puis reste centré avec un plafond de 2200 px sur ultrawide. Les cartes conservent leur taille et affichent donc plus de contenus, tandis que les tuiles de plateformes gagnent en espace.
- Le hero passe en pleine largeur au ratio 18:9 ; « Reprendre » redevient une rangée éditoriale au-dessus des suggestions adaptées.
- Les exclusions par pouce vers le bas sont relues par les rangées locales : un titre écarté de « Moins de 40 minutes » ne revient plus après rechargement.
- OCS conserve son logo et son nom, mais interroge désormais le catalogue TMDb actuel Ciné+ OCS (id 685) au lieu de l'ancien id 56 vide.

## v1.24.157 — September 2026

### Accueil : plateformes à largeur dynamique

- Les huit logos de plateformes remplissent désormais la largeur du contenu jusqu'à l'alignement « Tout voir ».
- La grille se réduit proprement de 8 à 3 colonnes selon la largeur de l'écran, sans défilement horizontal ni petites tuiles fixes.

## v1.24.156 — September 2026

### IA : offres gratuites réellement sélectionnables

- Les catalogues OpenCode Zen et OpenRouter sont relus dynamiquement et filtrés pour ne proposer que les modèles gratuits.
- Gemini est limité aux modèles gratuits officiellement documentés et réellement accessibles par la clé configurée ; Mistral est explicitement limité au quota inclus du plan gratuit.
- Le verrou est appliqué dans l'interface, à la sauvegarde et à l'appel réel : une ancienne configuration ne peut plus sélectionner silencieusement un modèle facturable.

## v1.24.155 — September 2026

### IA : le bouton Tester affiche l'erreur brute du provider

- Le test ne renvoyait que « quota » ou « échec », ce qui masquait la vraie cause (clé invalide, facturation manquante, modèle inconnu, rate-limit réel). Le message exact du provider s'affiche désormais à la suite dans le panneau.

## v1.24.154 — September 2026

### IA : le bouton Tester testait le mauvais provider

- La route de test construisait sa chaîne depuis le primary stocké au lieu du provider cliqué : « Tester » sur opencode testait en réalité mistral, avec un OK affiché sous la mauvaise carte. Corrigé avec une chaîne réduite au provider demandé.

## v1.24.153 — September 2026

### Logos plateformes : fin des fonds blancs

- Disney+ et Apple TV+ utilisent leurs variantes blanches (mêmes tracés, arc bleu Disney+ conservé) : toutes les tuiles restent sombres, plus aucun fond blanc.
- OCS s'affiche direct sur tuile sombre, sans fond blanc.

## v1.24.152 — September 2026

### Logos plateformes locaux

- La rangée Plateformes de l'accueil et de Découverte (onglets + grille) utilise des SVG locaux (Netflix, Disney+, Prime Video, HBO Max, Apple TV+, YouTube, Crunchyroll, OCS récupéré depuis Wikimedia) au lieu des logos TMDb distants, avec fond clair pour les logos sombres.

### Barre de recherche façon mobile

- La barre de recherche reprend exactement le rendu Android mobile : pill 46px, bordure électrique bleu → violet → magenta, fond #131836, icône + placeholder 13px #B3B3B3.

### Fin du mode clair

- Suppression complète du mode clair : sombre imposé partout, sans choix possible — retrait du switcher de la topbar, de l'étape Apparence du wizard, de la section Apparence du profil, de tout le CSS light et de la préférence serveur.

## v1.24.151 — September 2026

### Android smartphone — Mon espace

- La barre basse portrait renomme l'onglet « Bibliothèque » en « Mon espace », plus juste pour un hub qui rassemble la watchlist, l'historique récent et les collections.
- Les trois onglets (Watchlist, Historique, Collections) s'affichent en grille de 3 colonnes au lieu du défilement horizontal.
- Tout le contenu est cliquable : les cartes ouvrent la fiche du titre, les collections se naviguent et les sagas répondent au tap.

## v1.24.150 — September 2026

### Tableau de bord NX

- Fixe la rangée Plateformes : Netflix, Disney+, Prime Video, HBO Max, Apple TV, YouTube, Crunchyroll et OCS.
- Agrandit les tuiles rectangulaires de plateformes et retire Canal+ de cette composition.

## v1.24.149 — September 2026

### Tableau de bord NX

- Rééquilibre la composition ultra-large : contenu ancré vers la sidebar, largeur utile élargie, hero plus compact et colonne Reprendre enrichie.
- Transforme les suggestions principales en affiches verticales et donne plus de présence aux plateformes et à la recherche.
- Affiche le temps réellement restant dans Reprendre à partir de la durée et de la position Plex.

## v1.24.148 — September 2026

### Découverte NX

- Corrige la grille Nouveautés et Tendance : chaque tuile utilise toute sa cellule et son statut reste superposé au visuel.
- Le panneau Filtres reste ouvert pendant le choix d'un genre sur desktop.

## v1.24.147 — September 2026

### Découverte NX

- Les rails utilisent désormais la largeur réelle des tuiles, sans espaces vides ni boutons d’ajout détachés entre les contenus.

## v1.24.146 — September 2026

### Découverte NX

- La barre desktop Découverte reprend la composition de l’esquisse : onglets compacts, plateformes séparées, bouton Filtres et tri lisible, sans halo ni encadré global.

## v1.24.145 — September 2026

### Fidélité NX desktop

- Suppression des halos, des ombres lumineuses et des cadres décoratifs qui ne figurent pas dans l’esquisse NX.
- La reprise, les plateformes et les actions de la topbar retrouvent une composition sombre, compacte et lisible.

## v1.24.144 — September 2026

### Fidélité NX desktop

- La coque desktop est densifiée : sidebar compacte, état actif bordé, topbar et recherche resserrées.
- Accueil, Découverte, Bibliothèque et Téléchargements adoptent des contrôles plus nets et la hiérarchie éditoriale de la charte NX, sans modifier l’interface mobile.

## v1.24.143 — September 2026

### Téléchargements

- Le panneau de réglages rapides affiche des intitulés traduits, un lien explicite vers les clients de téléchargement et des interrupteurs accessibles sans réduire leur lisibilité.

## v1.24.142 — September 2026

### Fidélité NX desktop

- La barre Accueil affiche désormais les plateformes réelles sous le hero ; Lecture est prioritaire et Ma liste est actionnable.
- La bibliothèque reçoit sa toolbar NX avec filtres réels (4K, HDR, ma liste, récent et tri) et des rails plus compacts.
- Le rail Téléchargements expose l’attente, l’espace libre et des réglages rapides réellement reliés au moteur.

## v1.24.141 — September 2026

### Interface NX desktop

- Refonte des pages Accueil, Découverte, Bibliothèque et Téléchargements : composition desktop dense, rails de contenus, filtres plateformes, colonne Genres et tableau de suivi en temps réel.
- Les pages Films et Séries privilégient désormais les suggestions, avec un accès explicite à leur bibliothèque respective.
- Le tableau de bord conserve une composition fixe, avec un rail dédié à la reprise de lecture et sans doublon de cette rangée.

### Plex et téléchargements

- Une connexion Plex personnelle depuis mobile ou TV récupère immédiatement la liste de suivi de l’utilisateur et active sa synchronisation privée.
- Le moteur conserve un historique réel des débits pour les statistiques de téléchargement live.

## v1.24.140 — September 2026

### Android

- Les administrateurs peuvent désormais créer un compte utilisateur depuis les réglages Android, avec les mêmes règles de validation et d’autorisation que l’interface web.

## v1.24.139 — September 2026

### Interface

- Le chargement optimisé est désormais le seul comportement de l’interface, actif par défaut même pour les anciennes configurations. Le choix Compatibilité a disparu des Réglages.

## v1.24.138 — September 2026

### Fiabilité de Découverte

- Toutes les requêtes TMDb partagent désormais une file globale de six connexions maximum, y compris entre les rangées chargées en parallèle.
- Les requêtes TMDb identiques en cours sont mutualisées et les recommandations n'analysent plus de détails que nécessaire, évitant les rafales de timeouts qui vidaient Découverte.

## v1.24.137 — September 2026

### Interface desktop

- Les tuiles et boutons secondaires reprennent les contours électriques de la charte NX mobile : silhouette violet/cyan plus lisible, halo discret et focus renforcé, sans modifier la structure des pages.

## v1.24.136 — September 2026

### Découverte et suggestions

- Un clic sur « Mauvaise recommandation » retire immédiatement le titre de toutes les rangées concernées, décale les cartes restantes puis charge un remplaçant. Le rejet reste durable après actualisation ou redémarrage.
- Gestion → Exclusions affiche toutes les recommandations rejetées et permet de les réautoriser individuellement.

## v1.24.135 — September 2026

### Découverte

- La rangée Anime reste mondiale, même lorsqu'un filtre de continent est sélectionné. Les films et séries animés japonais ne disparaissent donc pas de Découvrir.

## v1.24.134 — September 2026

### Découverte

- Les continents couvrent maintenant tous les pays et territoires ISO reconnus par TMDb : cocher ou décocher un continent applique bien l'ensemble correspondant au filtre d'origine.
- Les logos des plateformes sur les cartes (Netflix, Disney+, Prime Video, etc.) sont affichés sans fond ni encadrement blanc.

### Docker

- Les images AMD64 et ARM64 sont publiées avec des manifests Docker V2 plutôt que des manifests OCI, afin que Synology Container Manager puisse lire le tag `latest` et télécharger les mises à jour.

## v1.24.133 — September 2026

### Installation

- Windows et Linux utilisent aussi les ports BitTorrent configurables `55000`/`55001` par défaut. Les deux variables sont transmises au service Windows, et une surcharge systemd persistante est documentée pour Linux.

## v1.24.132 — September 2026

### Docker

- Les ports BitTorrent des films et séries utilisent désormais `55000` et `55001` par défaut, et sont configurables indépendamment par variables Docker. Ces variables remplacent aussi les ports précédemment enregistrés par le moteur, évitant tout conflit persistant avec un autre client torrent. UPnP ouvre et retire automatiquement les mappings TCP et UDP correspondants lorsque le routeur le permet.

## v1.24.131 — September 2026

### Docker

- Le manifeste Docker expose maintenant explicitement les trois services Movviz : interface/API (`9810`), moteur de téléchargement (`9820`) et résolveur Cloudflare (`9830`), en plus des ports BitTorrent.

## v1.24.130 — September 2026

### Installation

- L'assistant de première installation propose désormais, avant la configuration des indexeurs, de désactiver la recherche et le téléchargement automatiques des contenus suivis mais manquants.

## v1.24.129 — September 2026

### Android mobile NX

- La recherche persistante en paysage réserve maintenant sa hauteur, plus 3 dp, dans chaque page de la colonne centrale : aucun hero, titre ou premier élément de liste n'est masqué à l'ouverture ou lors d'un changement d'onglet.

## v1.24.128 — September 2026

### Découverte

- **Tendance / Top / Nouveautés alignés pour les genres synthétiques** : `Animes` et `Romance ado` (Teen) respectent désormais le tri choisi — `Tendances` (`popularity.desc`), `Top` (`vote_average.desc` + `vote_count.gte 200`) et `Nouveautés` (`primary_release_date.desc`/`first_air_date.desc` + cap à aujourd'hui) — et l'année, au lieu d'un `popularity.desc` hardcodé. Les autres filtres (plateforme, studio, durée) sont aussi transmis.

## v1.24.127 — September 2026

### Android mobile NX

- La barre de recherche du portrait est désormais persistante et opaque au-dessus de la colonne centrale en paysage ; le hero et les listes défilent dessous.
- Tri Netflix, Prime Video et plateformes : boutons NX premium (contours électriques, surfaces bleu-nuit et sélection en dégradé violet).
- Les catalogues de plateformes ne deviennent plus vides lorsqu’un bassin valide ne contient que des nouveautés : repli sur ces titres au lieu d’afficher une page sans résultat.

## v1.24.126 — September 2026

### Android mobile NX

- Mode paysage : la recherche quitte la barre latérale et devient une action globale flottante en haut à droite du contenu central.

## v1.24.125 — September 2026

### Android mobile NX

- Paysage et mode déplié : menu plus étroit avec logo conservé en haut, largeur adaptative du panneau de téléchargements et espace central préservé (minimum 360 dp avec trois colonnes).
- Carte de mise en avant arrondie et espacée en paysage, sans changement du portrait ni de TV NX.
- Charte portrait étendue au paysage : contours électriques bleu-violet-magenta des cartes et boutons de lecture en dégradé mauve.
- Photo du profil actif rafraîchie depuis le compte connecté même lorsqu’un profil local existe déjà ; le cache du sélecteur conserve aussi la photo personnalisée Movviz.
- Correction de la référence Compose du sélecteur de tri des catalogues.

### Intelligence artificielle

- La liste de priorité IA est désormais l’unique source de vérité : une ancienne valeur `primary` ne peut plus passer devant le fournisseur placé en n° 1.

## v1.24.124 — September 2026

### Android NX

- Les catalogues Netflix, Prime Video et Disney+ ne restent plus vides après une panne TMDb temporaire : une réponse initiale vide n’empoisonne plus le cache pendant 45 minutes.
- Les pages de plateforme proposent désormais « Sélection pour vous » par défaut, « Mieux notés » et « Plus récents ».
- Actualisation immédiate des avatars sur TV NX même lorsque Plex remplace l’image sans changer son URL.
- Les compteurs « Films vus » et « Séries vues » affichent désormais les totaux Plex/Movviz agrégés au lieu de compter uniquement les 20 cartes récentes visibles.

## v1.24.123 — September 2026

### Intelligence artificielle

- Ajout d’OpenCode Zen aux fournisseurs IA, avec clé API, test de connexion et prise en charge des protocoles Chat Completions et Responses.
- Sélection volontairement limitée aux six modèles officiellement gratuits de Zen : aucun modèle payant ne peut être enregistré.
- Ordre de priorité des fournisseurs entièrement configurable ; le moteur respecte le classement choisi pour le fournisseur principal et chaque fallback.

### Profils

- Synchronisation d’avatar Movviz ↔ Plex en dernier changement gagnant, avec empreinte anti-boucle, invalidation du cache TV NX et repli sûr : un échec Plex ne bloque jamais l’upload Movviz.

## v1.24.122 — September 2026

### Visionnage unifié

- Source unique de statut vu/non vu sur desktop, Mobile NX et TV NX, avec agrégation réelle épisode, saison et série.
- Synchronisation Plex bidirectionnelle conservant les dates réelles ; un visionnage confirmé reste prioritaire sur une simple absence de statut.
- Reprise nettoyée dès qu'un titre est vu ou remis à zéro, avec une seule reprise active par série.

### Suggestions et IA

- Classement personnalisé fondé sur les goûts et la traction publique : popularité, volume de votes et qualité du match passent avant les contenus obscurs équivalents.
- Les nouveautés très suivies d'un fournisseur peuvent remonter immédiatement lorsqu'elles correspondent aux goûts, sans attendre d'accumuler des milliers de votes.
- Profil enrichi par les thèmes et mots-clés TMDb, en complément des genres, ambiances, acteurs, réalisateurs, franchises, notes et comportements réels ; le même contexte alimente les suggestions et l'IA Movviz.

## v1.24.121 — September 2026

### Android

- Retrait des clients Android historiques Mobile et TV : seuls Movviz NX Mobile et Movviz NX TV restent compilés et publiés. Les routes API existantes restent inchangées.

## v1.24.120 — September 2026

### Profils

- Photo de profil personnalisée par utilisateur (Réglages → Profil sur desktop, photo tappable sur la fiche mobile) : JPEG/PNG/WebP/GIF ≤ 2 Mo, visible desktop + mobile + TV, prioritaire sur la photo Plex (inchangée).
- Note : réplication vers Plex impossible via API publique (aucun endpoint documenté — seule l'app officielle sait le faire) ; la photo Movviz vit côté Movviz, hook prêt dans `src/lib/avatars.ts`.

## v1.24.119 — September 2026

### NX Mobile

- Photo Plex récupérée partout : Coil partage le client HTTP session-authentifié, URLs relatives résolues contre le serveur, repli initiales en cas d'échec (badge, rail, picker, fiche, barre TV).
- Fond de page unique (#0F142F, ton du bandeau logo) sur tous les écrans portrait/paysage, barres système et démarrage — fini les fonds noirs.

## v1.24.118 — September 2026

### NX Mobile

- Hero déplié compact : logo réduit, synopsis sur la fiche uniquement — Lire / Plus d'infos toujours visibles (mesuré écrasés à 12px sur émulateur).

## v1.24.117 — September 2026

### NX Mobile

- Paysage premium partout : rail tactile aussi sur fiche titre/acteur et « Tout voir », immersif étendu, hero fiche réduit, marges compactes (Découverte, Catalogue, Biblio, Profil, Paramètres, Fiche, Acteur, Grille), grille « Tout voir » 3 colonnes, recherche tactile.

## v1.24.116 — September 2026

### NX Mobile

- Vrai zéro-dépassement : le spacing entre 3e et 4e carte (et 4e/5e plateforme) compte dans l'ajustement — mesuré au pixel via bounds (Horimiya en [1053,1080]).

## v1.24.115 — September 2026

### NX Mobile

- Zéro bout de 4e carte : marge de sécurité 4dp dans l'ajustement exact (arrondis Dp→px mesurés sur émulateur).
- Hero déplié : synopsis 1 ligne pour laisser Lire / Plus d'infos visibles sur paysage bas.

## v1.24.114 — September 2026

### NX Mobile

- Anti-« MO » : nom d'utilisateur en repli partout (salutation, avatar header, rail déplié) quand aucun profil n'est actif ; l'avatar mène au sélecteur dans ce cas.
- Rangées 3 plein cadre exact (arithmétique Dp flottante sur viewport réel) : fini le bout de 4e carte ; légendes aussi en déplié.
- Déplié : immersif (hors TV réelle), rail slim sans scroll, recherche tactile, jaquettes du panneau via la bibliothèque, marges compactes sur Découverte/Biblio/Catalogue/Profil/Paramètres, hero compact.
- Barre basse : « Téléchargements » en entier (poids 1.3) ; pastille MAJ aussi dans le rail déplié.

## v1.24.113 — September 2026

### NX Mobile

- Profil façon esquisse 08 : photo cerclée mauve électrique, nom + rôle réel (Compte admin / Compte utilisateur), engrenage Paramètres, stats 2×2 (Films vus / Séries vues / Dans ma liste / Notes données), menu Mon activité / Mes recommandations / Paramètres / Changer de profil / Se déconnecter aux destinations réelles.
- Mode déplié (paysage ≥ 700dp) : rail tactile gauche persistant + panneau latéral En cours / Terminés sur l'accueil, mêmes contours électriques. Portrait et TV inchangés.
- Barre basse : libellés en 9.sp, « Téléchargements » n'est plus tronqué.

## v1.24.112 — September 2026

### NX Mobile

- Barre basse esquisse 01 : 4 onglets juste (Accueil/Découverte/Bibliothèque/Téléchargements) avec icône + libellé toujours visibles, actif en pastille dégradé.
- Pastille mise à jour déplacée dans l'en-tête à gauche de l'avatar (visible uniquement si dispo), anneau mauve électrique avec halo qui respire + hitbox 44dp.
- Immersif type jeu vidéo sur l'accueil portrait : boutons système Android masqués, retour temporaire au swipe de bord.

## v1.24.111 — September 2026

### NX Mobile

- Bordure électrique nuancée (bleu `#3D7BFF` → violet `#8B2FFF` → magenta `#BC3FFF`) sur tuiles Plateformes, cartes films/séries et recherche — fini l'aplat plat.
- Plateformes : 4 icônes plein cadre ajustées au viewport (fini la 5e coupée), swipe conservé pour la suite.
- Rangées films/séries : ajustement exact 3 cartes plein cadre sur tous les écrans larges (plafond 120dp supprimé, il laissait dépasser un bout de 4e).

## v1.24.110 — September 2026

### NX Mobile

- Accueil portrait : 3 cartes plein cadre par rangée comme l'esquisse 01 (largeur calculée `(viewport-32-20)/3`, bornée 92–120dp, tuile « Voir plus » alignée) au lieu de 2,5 avec la 3e coupée.
- Mauve électrique NX Mobile uniquement : Brand `#7C3AED` → `#8B2FFF`, Brand2 `#C04BFF` → `#BC3FFF`, Glow `#A06BFF` → `#A66BFF`. Web et 3 autres modules inchangés.
- Barre de recherche portrait : filet électrique fin `1.dp à 22%` comme le liseré du dock et la pill de l'esquisse 01.

## v1.24.109 — September 2026

### Android TV NX

- Corrige un plantage systématique en descendant dans les rangées de l'accueil (et de plusieurs autres écrans : fiche titre, recherche, catalogue, téléchargements, fiche acteur, sélecteur de profil, lecteur) : `NoSuchMethodError` sur `LazyLayoutPrefetchState.schedulePrefetch`, incompatibilité binaire entre `androidx.tv:tv-foundation` et la version de `compose.foundation` résolue par le projet. Même bug déjà corrigé côté NX Mobile (préchargement désactivé par réflexion, aucun comportement visible affecté) — jamais porté sur NX TV jusqu'ici. Appliqué aux 14 `TvLazyRow`/`TvLazyColumn`/`TvLazyVerticalGrid` du module.

## v1.24.108 — September 2026

### Continuer à regarder

- Un épisode ou un film terminé (y compris pendant le générique) ne reste plus affiché dans « Continuer à regarder »/« Reprendre » — sur desktop, Android TV et Android mobile à la fois, puisque les 3 s'appuient sur le même point serveur (`listOnDeckEntries`). Même règle de seuil « proche de la fin » (5 min restantes pour un film, 2 min pour un épisode, 10 % pour un média court — celle déjà utilisée par le lecteur pour marquer un visionnage comme terminé) appliquée uniformément à la progression suivie par Movviz ET à l'on-deck brut de Plex, pas seulement l'une des deux sources. Effectif immédiatement sur les titres déjà « coincés », sans purge manuelle.

## v1.24.107 — September 2026

### NX Mobile

- Corrige des aperçus vidéo montrant occasionnellement un film totalement différent (ex. Demon Slayer affichant une bande-annonce prise de vue réelle sans rapport) : l'aperçu ambiant privilégiait à tort les sources « enrichies » (Apple/Netflix/Disney+/Prime Video/IMDb), qui matchent par similarité de titre et peuvent confondre un homonyme, au lieu des vidéos TMDb rattachées directement au bon identifiant. Le TMDb (identité fiable) est maintenant tenté en premier ; les sources enrichies ne reprennent la main que si cette vidéo ne démarre réellement pas après quelques secondes, pour ne jamais laisser l'aperçu figé faute de lecture.

## v1.24.106 — September 2026

### NX Mobile

- Fiche média portrait : hero (backdrop/aperçu vidéo) agrandi (300dp → 460dp) et dégradé assombrissant repoussé vers le dernier tiers au lieu de dès la moitié — l'image/vidéo restait visible trop peu de temps avant d'être maquillée par le fond, rendant la fiche peu immersive.

## v1.24.105 — September 2026

### NX Mobile

- Corrige le logo tronqué en haut de l'écran « Ajouter un profil » (connexion) : le halo multicolore du mark débordait au-dessus de sa boîte et se faisait couper par le viewport du scroll, faute de marge au-dessus du tout premier élément.

## v1.24.104 — September 2026

### NX Mobile

- Icônes plateformes de l'accueil : retire le fond blanc derrière chaque logo (les icônes TMDb sont déjà des icônes carrées en couleur, le fond blanc était superflu).
- Liseré dégradé mauve permanent (conforme à la maquette) autour des icônes de plateformes et des affiches films/séries en portrait — la bordure de focus TV blanche reste inchangée en paysage/TV.

## v1.24.103 — September 2026

### NX Mobile

- Rail « Plateformes » de l'accueil : icônes carrées uniformes (comme demandé) au lieu des puces arrondies à largeur variable héritées de Découverte/TV.

## v1.24.102 — September 2026

### NX Mobile

- Restaure la bascule Suggestions/Bibliothèque dans Découverte > Films/Séries (portrait) — disparue par erreur avec l'ancien sélecteur 3 voies, elle donnait accès au catalogue complet possédé (2439 films chez l'utilisateur), sans elle le catalogue était injoignable en un tap direct.

## v1.24.101 — September 2026

### NX Mobile

- Corrige les tuiles « Plateformes » de l'accueil : inertes (aucune action au tap) et toutes de largeur uniforme au lieu d'épouser leur logo, comme sur l'esquisse.
- Remonte « Selon votre humeur » en haut de Découverte, juste sous les genres, au lieu de tout en bas.
- Refond l'écran « Voir tout » (Plateformes/genres/humeur/rangées éditoriales) en portrait : il n'avait ni en-tête ni bouton retour (page bloquée après un tap), grille à 2 cartes surdimensionnées par ligne — remplacée par l'en-tête standard (mark + avatar) et une grille à 4 colonnes cohérente avec le reste de l'app. Même correctif pour la fiche acteur (Distribution).
- Corrige le contenu masqué sous la barre basse flottante en bas de page sur Découverte, Bibliothèque, Téléchargements et Recherche.

## v1.24.100 — September 2026

### NX Mobile

- Refonte complète du portrait smartphone selon la maquette UX fournie : barre basse réduite à Accueil/Découverte/Bibliothèque/Téléchargements (icônes seules), Profil et Recherche désormais accessibles via l'avatar et le champ de recherche d'en-tête plutôt que des onglets dédiés.
- Accueil : rail « Plateformes », rangées « Reprendre vos films »/« Reprendre vos séries » distinctes, plus de bandeau héro en portrait (non prévu par la maquette).
- Découverte : sélecteur Films/Séries plein-largeur en dégradé de marque, rangée « Reprendre un film/une série ».
- Bibliothèque : devient un vrai point d'entrée Watchlist/Historique/Collections (au lieu d'un alias du catalogue Films/Séries), watchlist et historique réels, collections utilisateur + sagas TMDb possédées.
- Téléchargements : onglets « En cours »/« Terminés » avec compteurs réels, temps restant et vitesse affichés, plus de bouton Actualiser.
- Fiche média : bouton retour et bascule watchlist flottants sur le bandeau, watchlist réellement bidirectionnelle (ajout/retrait serveur).
- Recherche : chip « Acteurs » (recherche personne réelle), recherches récentes de session, section Résultats avec accès aux filtres.
- Mise à jour dynamique de la barre basse conservée (5e icône, apparaît/disparaît selon la disponibilité).

## v1.24.99 — September 2026

### NX Mobile

- Refonte de l'onboarding premier démarrage selon la maquette : serveur, compte (+ Plex), profils, synchronisation, accueil. Les lancements suivants démarrent sur « Qui regarde ? », et l'ajout d'un profil passe par l'écran de connexion avant de revenir aux profils.
- Bottom nav portrait alignée sur la maquette : Découverte / Films / Séries / Ma liste / Profil, avec « Recommandé pour vous » et « Plateformes de streaming ».
- Version unique : les 4 APK lisent désormais `package.json` (version desktop) au lieu d'une valeur figée — plus de désynchronisation possible.

### Build

- Alignement Gradle : Gradle 8.13, AGP 8.13.2, Kotlin 2.2.21, Compose BOM 2025.08.01, Media3 1.7.1, Navigation 2.9.3 sur les 4 modules Android + CI.

## v1.24.98 — September 2026

### Corrections

- Corrige la compilation NX Mobile cassée par la fusion v1.24.97 : `Border(...)` avec arguments positionnels au lieu de nommés dans `DiscoverHubScreen.kt`/`LibraryHubScreen.kt`, et une double déclaration de `SearchTypeFilter` dans `SearchScreen.kt` (deux écrans distincts avaient chacun défini leur propre énumération du même nom) — renommée `PortraitSearchTypeFilter` pour l'écran de recherche portrait.

## v1.24.97 — September 2026

### Découverte (web)

- Refonte du bloc Découverte desktop selon l'esquisse : héro avec 3 vraies actions (Voir maintenant / Ma liste / Bande-annonce), section « Vos plateformes de streaming » remontée juste sous le héro avec les vraies couleurs de marque, badge plateforme sur les cartes des rangées qui appartiennent déjà réellement à une plateforme.

### NX Mobile

- Alignement de la navigation mobile et de la connexion via Plex OAuth.
- Icônes de lanceur réelles par densité (mdpi à xxxhdpi) sur les 4 apps Android, remplaçant les icônes adaptatives XML.

## v1.24.96 — September 2026

### Corrections

- NX Mobile portrait, écran Découverte : les puces « Selon votre humeur » étaient trop petites pour être tapées confortablement (repéré en test réel) — cible tactile agrandie à 44dp minimum.
- Les rangées Genres/Plateformes/Studios/Selon votre humeur utilisaient une marge fixe de 52dp héritée de la TV au lieu des 16dp du reste du contenu portrait — même correctif que la rangée Distribution de la fiche titre (v1.24.95), elles suivent maintenant la même marge.

## v1.24.95 — September 2026

### Corrections

- Corrige l'alignement de la rangée « Distribution » sur la fiche titre NX Mobile portrait : elle utilisait une marge fixe de 48dp au lieu des 16dp du reste de la fiche (titre, boutons, Titres similaires), ce qui la décalait visiblement vers la droite.

## v1.24.94 — September 2026

### Corrections

- Corrige la compilation NX Mobile cassée par la refonte v1.24.93 (mauvais paramètres nommés sur `Border(...)` et un overload `Modifier.padding()` inexistant) — aucun APK n'avait pu être généré pour v1.24.93.

## v1.24.93 — September 2026

### NX Mobile

- Vraie refonte structurelle du portrait téléphone (pas seulement des couleurs) : en-tête persistant avec barre de recherche toujours visible (l'ancien portrait n'affichait aucun en-tête), pilules segmentées Découverte/Films/Séries, filtres réels Genres/Humeur/Durée/Plateformes, carte héro à coins arrondis avec badge de note et double bouton Voir/Bande-annonce, chips « Selon votre humeur » en pastilles fines, écran Recherche reconstruit (barre persistante, pilules de type, Suggestions, Tendances du moment, résultats en liste).
- Navigation basse à 5 onglets et badge de mise à jour inchangés.

## v1.24.92 — September 2026

### NX Mobile

- Refonte visuelle de l'app NX Mobile : palette alignée sur le reste de Movviz (violet/void/abyss), chips actifs en dégradé de marque sur les filtres et le sélecteur de contenu, dock de navigation plus sombre.
- Nouvelle section « Selon votre humeur » sur Découverte : accès rapide aux genres par ambiance (aventure, détente, frissons, émotion, rire, inspiration). Navigation à 5 onglets et badge de mise à jour inchangés.

## v1.24.91 — September 2026

### Corrections

- Corrige "Sessions actives" : la lecture d'un épisode local n'ouvrait jamais de session de suivi (elle ne dépendait que de la durée Plex), donc n'apparaissait jamais dans le panneau — quel que soit l'appareil ou l'app (mobile, NX Mobile, TV, NX TV).
- Le logo du splashscreen se chargeait trop tard (après hydratation JS) ; il est désormais préchargé dès le HTML initial.
- Retouche le dock de navigation portrait de NX Mobile : l'indicateur de mise à jour ne pousse plus la barre vers le haut et n'est plus un aplat opaque.

## v1.24.90 — September 2026

### Identité visuelle

- Nouveau mark Movviz (ruban croisé rose/violet) sur toute la plateforme, à partir des fichiers officiels : sidebar web, favicon/PWA, icônes adaptatives Android (mobile, NX Mobile, TV, NX TV), bannières Android TV, icône Windows et icône Docker.
- Nouveaux splashscreens desktop et Android NX avec le lockup complet (mark + « Movviz »), chargés en priorité.

## v1.24.89 — September 2026

### NX Mobile et NX TV

- Une fiche ouverte depuis Reprendre résout désormais en priorité l’entrée de bibliothèque locale avant d’afficher ses actions. Un fichier déjà indexé ne propose donc plus jamais « Ajouter à la bibliothèque » pendant le chargement ; Plex reste optionnel.

## v1.24.88 — September 2026

### NX Mobile et NX TV

- Sépare explicitement les cartes de reprise des épisodes récemment ajoutés : seules les premières peuvent afficher « Reprendre », une progression et une vignette de reprise ; les épisodes récents affichent uniquement leur badge `Sxx · Exx`.
- Recompose le dock portrait de NX Mobile : flottant, centré, compact, avec expansion et fondu fluides de l’onglet actif ; le contenu réserve désormais l’espace nécessaire sous la dernière rangée.

## v1.24.87 — September 2026

### NX Mobile et NX TV

- Corrige la transition vers l’épisode suivant : le nouveau média est réellement chargé, l’épisode sauté est clôturé et ne reste pas dans Reprendre.
- En quittant un lecteur ou en passant l’app en arrière-plan, l’audio s’arrête et la position est conservée. Les génériques et fins de lecture ne créent plus de reprise.
- Les reprises d’épisodes affichent désormais l’image de l’épisode, le logo de la série et le badge `S03 · E10` ; les films conservent leur jaquette.
- Revoit la navigation portrait de NX Mobile : capsule basse à icônes explicites, libellé uniquement sur l’onglet actif, Découverte disponible, nom du profil actif et raccourci discret de mise à jour.

## v1.24.86 — September 2026

### NX Mobile et NX TV

- Ajoute la page Téléchargements dédiée, alimentée en direct par la file serveur.
- Rend la barre de lecture réellement tactile : toucher la piste recherche immédiatement à la position choisie.
- Les fiches conservent leur état vivant de téléchargement puis basculent vers Lecture dès que le média est disponible.

## v1.24.85 — September 2026

### Movviz NX Mobile

- Adapte l’interface smartphone portrait sans modifier le rendu TV/paysage : barre compacte avec menu d’actions, accueil plus dense, catalogue lisible, fiches et épisodes redimensionnés.
- Corrige les textes et marges des profils, du sélecteur de profil, de la connexion Plex et des paramètres sur petit écran.
- Aligne les quatre canaux Android et le paquet web sur le même numéro de release.

## v1.24.84 — September 2026

### NX Mobile — actions au premier plan tactiles

Répare les actions superposées de NX Mobile : les onglets Accueil/Séries/Films/Profil, recherche, paramètres, changement de profil et signal de mise à jour captent désormais explicitement le toucher en plus du D-pad. Les contrôles de lecture conservent le même traitement tactile.

## v1.24.83 — September 2026

### Movviz NX Mobile — port direct de NX TV

Remplace le premier socle NX Mobile par le code de `android-tv-nx` : même démarrage local-first, cache isolé par serveur/compte/profil, profils Plex, accueil NX, hubs Films/Séries, fiches, pages saison/épisodes, lecteur, mise à jour et protections D-pad. Le port tactile conserve ces comportements au lieu de reprendre l’ancienne application mobile.

Le package reste `com.movviz.nx.mobile`, l’asset de mise à jour reste `Movviz-NX-Mobile-client.apk` et la signature retail est inchangée. L’activité est redimensionnable sur téléphone, tablette et Fold ; la barre NX devient défilable au toucher sur écran compact tout en conservant tous ses accès. Le logo M est appliqué au lancement et à la navigation.

## v1.24.82 — September 2026

### Movviz NX Mobile — nouveau canal indépendant

Ajoute `Movviz NX Mobile` (`com.movviz.nx.mobile`) : une application Android tactile indépendante de Movviz Mobile et NX TV, signée par la même clé retail. Elle conserve les profils, les reprises, le lecteur, l’accueil et la mise à jour automatique de Movviz tout en gardant ses propres données et son propre asset de release (`Movviz-NX-Mobile-client.apk`).

L’interface s’adapte aux téléphones, tablettes et appareils pliables : activité redimensionnable, sélecteur de profils à 2/3/4 colonnes selon la largeur, grille de bibliothèque adaptive et formulaires centrés sur grands écrans. L’icône NX est utilisée comme icône Android.

## v1.24.81 — September 2026

### Movviz NX — accueil local-first finalisé

L’accueil NX publie désormais un snapshot unique par vague P0/P1 : le contenu local s’affiche immédiatement, puis les données serveur remplacent l’ensemble de façon cohérente sans cascade de recompositions ni saut de focus. Le rendu du premier viewport est confirmé avant le lancement du travail secondaire ; la file de téléchargements, les recommandations et les métadonnées éloignées restent en arrière-plan.

En l’absence de cache, l’écran de préparation affiche une progression liée aux étapes réellement franchies. En cas de serveur indisponible, le dernier accueil valable du même serveur, compte et profil reste utilisable avec une indication discrète hors ligne, sans répéter des requêtes de repli inutiles. Le préchargement se limite aux affiches proches et au seul backdrop focalisé ; Coil emploie explicitement son chargeur partagé.

## v1.24.80 — September 2026

### Correctif release retail Android

Répare le contrôle d’empreinte de la clé retail dans les workflows Android. Les builds TV, NX et mobile refusent toujours toute clé différente, mais lisent désormais correctement l’empreinte renvoyée par `keytool`. La version `1.24.80` (`124080`) remplace la release v1.24.79 dont la CI avait été arrêtée avant publication d’APK.

## v1.24.79 — September 2026

### Movviz NX — démarrage local-first et release retail sûre

L’accueil NX restaure maintenant instantanément le dernier état local, strictement isolé par serveur, compte et profil, puis réconcilie en arrière-plan la bibliothèque, les reprises et les recommandations. Le choix d’un profil déjà connu ne reste plus bloqué par la latence réseau ; la session est néanmoins revalidée en arrière-plan et une session invalide renvoie au login.

La file de téléchargements démarre seulement après le premier viewport et est annulée à chaque changement de profil. Les logs `TV-PERF` permettent de mesurer les étapes de démarrage réelles.

La CI Android exige désormais la clé retail Movviz et vérifie son empreinte : elle échoue au lieu de publier un APK signé avec une clé temporaire. Les trois APK partagent le même `versionCode` dérivé du tag (`124079`), ce qui répare le chemin de mise à jour automatique.

## v1.24.78 — September 2026

### Chaînes Google TV — Movviz TV et Movviz NX

Les applications Android TV publient désormais leur chaîne Movviz et leur rangée système « Continuer à regarder » sur l’écran d’accueil Google TV. La dépendance officielle AndroidX TV Provider est partagée par Movviz TV et Movviz NX afin que les deux canaux restent cohérents.

## v1.24.77 — September 2026

### Movviz NX — Accueil ne bloque plus la télécommande

Depuis Accueil, appuyer sur bas depuis la barre de navigation pouvait rester sans effet tant que le tableau de bord n'avait pas fini de charger, obligeant à passer par Films ou Séries pour redescendre. La cible de focus existe désormais dès la première image affichée, avant même l'arrivée des données.

## v1.24.76 — September 2026

### Movviz NX — Films et Séries deviennent de vrais hubs

Chaque univers Films et Séries a maintenant son propre hub avec une bascule Suggestions/Bibliothèque compacte, sans plus jamais mélanger les deux intentions ni les deux catalogues. L'accueil s'enrichit des mêmes rangées éditoriales que Films/Séries, y compris les nouveautés et suggestions par plateforme, dans un flux mélangeant films et séries comme un vrai écran de streaming. Corrige au passage un vrai défaut de focus qui pouvait sauter arbitrairement lors du passage vers la Bibliothèque.

## v1.24.75 — September 2026

### Découverte — plateformes lisibles et classement affiné

Les logos de plateformes et studios de Découverte (Films/Séries) sont désormais toujours visibles, y compris Disney+ et Canal+ qui restaient illisibles sur fond sombre — chaque logo repose maintenant sur un badge clair, comme sur le site. Le classement des rangées "Suggestion {plateforme} pour vous" est affiné : les quelques titres en tête bénéficient désormais d'une analyse de tonalité dédiée plutôt que de dépendre uniquement d'une analyse déjà en cache, pour un tri plus fidèle aux goûts réels de chaque profil.

## v1.24.74 — September 2026

### Découverte — nouveautés et suggestions par plateforme, séparées

Chaque plateforme (Netflix, Disney+, Prime Video) de Découverte affiche maintenant deux rangées distinctes : « Nouveautés {plateforme} pour vous », strictement triée par date de sortie, et « Suggestion {plateforme} pour vous », triée uniquement selon vos goûts (genres, historique, notes) sans tenir compte de la date de sortie. Le « Voir tout » de ces deux rangées défile aussi loin que le catalogue réel de la plateforme le permet. Movviz NX reçoit le même découpage sur son propre écran Découverte.

## v1.24.73 — September 2026

### Movviz NX — saisons et épisodes navigables

La page dédiée à une saison utilise désormais une liste réellement défilable au D-pad : même une longue saison garde tous ses épisodes accessibles, sans que les lignes changent de taille au focus. La zone haute est placée sous la barre de navigation, chaque épisode conserve une vignette (avec repli visuel si TMDb n’en fournit pas) et la coche « vu » reste réservée à droite. Les sources Movviz et Plex suivent enfin la même règle pour afficher l’action de lecture d’un épisode. Les recommandations par plateforme conservent un cache séparé par profil, type et pays de découverte.

## v1.24.72 — September 2026

### Découverte — nouveautés Netflix, Disney+ et Prime Video pour vous

Découverte (Films et Séries) affiche désormais « Nouveautés Netflix pour vous », « Nouveautés Disney+ pour vous » et « Nouveautés Prime Video pour vous » : les catalogues de ces plateformes sont proposés triés selon vos propres goûts (affinité de genre, historique, notes) plutôt que par simple popularité générique — deux comptes voient le même catalogue Netflix, mais dans un ordre différent. Le « Voir tout » et la pagination conservent ce classement personnel. Les icônes de plateformes en bas de Découverte restent inchangées. Movviz NX reçoit le même enrichissement sur son propre écran Découverte, avec les rangées de logos Plateformes et Studios en bas d'écran.

## v1.24.71 — September 2026

### Movviz NX — saisons en plein écran

Choisir une saison sur une fiche série NX ouvre maintenant un écran dédié, plutôt que de déplier une liste d’épisodes au milieu de la fiche : la fiche série reste un sommaire clair, et la liste d’épisodes profite de tout l’espace avec un parcours D-pad simple, retour fermant exactement ce niveau avant de quitter la fiche. Les lignes d’épisode gardent désormais une géométrie fixe (vignette, titre, coche « vu ») pour que le focus n’y change jamais la mise en page.

## v1.24.70 — September 2026

### Movviz NX — aperçus réellement disponibles

Les aperçus vidéo sont de nouveau autorisés sur les Android TV et émulateurs disposant de moins de 2 Go de mémoire totale, tant que la mémoire libre reste sûre. Les fiches utilisent le même pipeline d’aperçu que les cartes, la loupe de navigation est redessinée, le badge « Reprendre » n’encombre plus les affiches et chaque carte de distribution reçoit un socle de texte opaque pour rester lisible sur les portraits clairs.

## v1.24.69 — September 2026

### Movviz NX — finition navigation et profil

La navigation Android TV NX gagne des icônes cohérentes, des états de focus plus lisibles et une recherche directement saisissable au D-pad. Les fiches reviennent sur un point focal visible, les titres d’épisodes restent lisibles, et le tableau de bord profil récupère les affiches manquantes depuis la médiathèque ou les métadonnées afin d’éviter les cartes vides.

## v1.24.68 — September 2026

### Movviz NX — recherche et mises à jour accessibles

La navigation NX affiche maintenant Paramètres, avec l’activation de la recherche automatique et la vérification forcée des mises à jour. Lorsqu’une release est détectée, une flèche de mise à jour apparaît dans la barre et déclenche l’installation sur confirmation. La recherche affiche et focalise à nouveau son champ de saisie dès l’ouverture.

## v1.24.67 — September 2026

### Movviz NX — choix foyer au démarrage

Le sélecteur de profils est maintenant systématiquement affiché au démarrage lorsqu’au moins un profil est disponible sur le serveur, indépendamment du rôle du dernier compte actif. La détection des mises à jour reste automatique ; après la première autorisation Android d’installer les applications inconnues, l’installation peut se poursuivre sans intervention.

## v1.24.66 — September 2026

### Movviz NX — profil Plex et épisodes récents

L’avatar Plex du profil actif est maintenant affiché dans la pastille haute et ouvre le sélecteur de profils. L’accueil NX ajoute une rangée d’épisodes réellement ajoutés, indépendante des reprises, strictement triée du plus récent à gauche vers le plus ancien. Le tableau de bord profil réserve aussi une zone sûre sous la navigation et utilise des cartes poster lisibles à distance.

## v1.24.65 — September 2026

### Movviz NX — release Android TV et canal autonome

Movviz NX reçoit son APK retail dédié, signé avec la même clé que Movviz TV mais publié sous un asset GitHub distinct. Son signal de mise à jour et son installation automatique ne peuvent donc jamais remplacer Movviz TV. L’en-tête NX suit désormais le comportement Netflix : il reste transparent au sommet du hero et se voile seulement lorsque les rangées passent sous la navigation, sans modifier les parcours D-pad. Les identités sont également séparées : icône circulaire pour l’application, marque « M » dans l’interface.

## v1.24.64 — September 2026

### Bibliothèque mobile Films et Séries façon Plex

Chaque onglet Films ou Séries TV dispose maintenant de trois vues distinctes : **Recommandé**, avec les reprises puis des rangées d’affiches ; **Parcourir**, une grille locale dense avec recherche, tri et genres ; et **Collections**, des rangées par univers de la bibliothèque. Les épisodes récemment ajoutés apparaissent dans Recommandé des Séries avec leur affiche, leur série et `Sxx · Exx`.

## v1.24.63 — September 2026

### Accueil mobile recentré sur les reprises

La grande carte « À la une » est retirée de l’accueil smartphone. Les reprises restent la première rangée après l’en-tête, suivies des épisodes récemment ajoutés, puis de la bibliothèque et des découvertes. Ajouter une rangée ne peut plus déplacer ni remplacer « Reprendre ».

## v1.24.62 — September 2026

### Épisodes récemment ajoutés sur l’accueil mobile

L’accueil smartphone affiche maintenant une rangée dédiée aux épisodes réellement arrivés en dernier dans la bibliothèque, qu’ils viennent d’un import Plex ou de Movviz. Chaque carte conserve la série, le titre de l’épisode et son repère `Sxx · Exx`, et ouvre directement la fiche de la série. Cette rangée est distincte des reprises et des vues : elle décrit les fichiers disponibles, sans exposer l’historique d’un autre profil.

## v1.24.61 — September 2026

### Vues Plex strictement isolées par profil

La synchronisation des vues Plex résout désormais systématiquement le profil Plex lié par API vers son compte local du serveur Plex avant de lire l’historique. En cas de doute, l’import est refusé : aucune vue d’un autre profil ne peut être ajoutée ou effacée. L’ouverture de Movviz déclenche aussi une synchronisation fraîche, limitée par profil, au lieu d’attendre le cycle de fond. Les marquages effectués dans Movviz continuent à être envoyés vers ce même profil Plex uniquement.

## v1.24.60 — September 2026

### Accueil mobile personnel et signature Movviz

L’accueil mobile distingue maintenant clairement ce qui existe déjà dans la bibliothèque du profil et les titres à découvrir : la première rangée mélange films et séries réellement disponibles, puis les recommandations personnelles excluent les œuvres déjà possédées, vues ou refusées. Un mot-symbole Movviz compact ancre aussi la page, dans l’esprit de la signature Plex, sans réduire l’espace consacré aux contenus.

## v1.24.59 — September 2026

### Reprises mobile et lecture de séries réparées

Accueil recharge désormais la liste de reprise unifiée à chaque retour dans l’onglet et conserve le mélange films/séries, trié par date et heure de dernière lecture. Découverte réemploie cette même source dans ses onglets séparés Films et Séries. La lecture mobile récupère aussi les anciennes entrées d’épisodes locaux sans champ de source, sans détourner un épisode Plex vers la source locale.

## v1.24.58 — September 2026

### Vues synchronisées, épisode par épisode

Les actions « vu / non vu » sont maintenant disponibles sur Android mobile et Android TV au niveau du film, de l’épisode, de la saison entière et de la série entière. Elles écrivent le suivi unique du profil Movviz et propagent la modification vers Plex lorsqu’un média Plex est lié. Les épisodes futurs sont volontairement exclus : lorsqu’une saison est finie, seul le premier épisode disponible de la saison suivante devient la reprise.

## v1.24.57 — September 2026

### Accueil et mises à jour Android mobile

L'accueil mobile reprend les rangées éditoriales de la TV (sélection personnelle, formats courts, tendances, ajouts récents et prochaines sorties), toujours par profil et avec les reprises en premier. Une release détectée est maintenant signalée sans interruption par une pilule pulsante et un badge dans la navigation ; l'installation commence seulement après confirmation.

## v1.24.56 — September 2026

### APK Android mobile publié

La marge du titre de la rangée de reprise utilise maintenant la surcharge Compose correcte ; la CI peut finaliser l’APK smartphone et l’attacher à la release.

## v1.24.55 — September 2026

### Correctif publication Android mobile

La compilation Kotlin de l’accueil Android mobile est corrigée ; la version release peut à nouveau être produite et publiée.

## v1.24.54 — September 2026

### Accueil Android mobile unifié

Android mobile reçoit un véritable onglet Accueil : les reprises « Continuer à regarder » arrivent en premier, puis le hero et les rails de bibliothèque. Cette rangée consomme exactement la route unifiée par utilisateur déjà utilisée par le web et Android TV ; progression, prochain épisode et ordre Plex/Movviz restent donc identiques sur les trois plateformes.

## v1.24.53 — September 2026

### Plex réellement additionnel et catalogues TV denses

Les reprises présentes dans Plex ne dépendent plus d’un lien préalable à la bibliothèque Movviz : leurs identifiants TMDb et leurs visuels sont résolus directement, puis fusionnés avec la reprise Movviz par identité et par date réelle. Films, Séries et les écrans « Voir tout » Android TV passent à une grille fixe, dense et stable à 1080p/4K, avec des contrôles plus compacts et sans agrandissement au focus.

## v1.24.52 — September 2026

### Reprises réellement unifiées et accueil TV stabilisé

La route unique « Continuer à regarder » utilise maintenant une horloge commune Movviz/Plex et trie chaque reprise par sa vraie date de lecture. Plex peut fournir immédiatement le premier épisode de la saison suivante sans attendre une synchronisation historique locale ; seule la première suite proposée par Plex est retenue. Une réindexation Plex d’épisode est aussi résolue par série + saison + épisode. Sur Android TV, les affiches restent fixes en portrait au focus, sans recadrage paysage ni déplacement de rangée ; les reprises gardent leur barre de progression lisible et l’accueil reste dense à 1080p/4K.

## v1.24.51 — September 2026

### Android TV — reprises prioritaires et cartes calibrées salon

La rangée « Continuer à regarder » est toujours placée en tête dès qu'une reprise existe, même si une ancienne disposition du dashboard l'avait masquée. Les cartes de l'accueil retrouvent des proportions adaptées à un écran TV : la sélection s'ouvre en paysage sans remplacer toute la rangée. Les reprises complètent désormais le visuel Plex avec le backdrop Movviz sans texte lorsqu'il est disponible.

## v1.24.50 — September 2026

### TV — logo officiel généralisé et grille de navigation corrigée

Le principe affiche portrait sans logo au repos / logo officiel posé séparément au focus s'étend désormais à Découverte, aux titres similaires, à la filmographie d'un acteur, ainsi qu'au catalogue complet et aux grilles "voir tout" (où la carte reste fixe en portrait plutôt que de s'ouvrir en paysage, une grille verticale ne pouvant pas grandir sans décaler ses voisines). Le titre texte disparaît partout où ce logo est affiché ; il reste en repli discret sur les grilles quand aucun logo TMDb n'est disponible. Le chargement des logos est protégé contre les doublons réseau. La barre de navigation latérale déployée aligne enfin ses onglets sur un même bord au lieu de flotter à des largeurs différentes.

## v1.24.49 — September 2026

### TV — accès direct au profil et thème de l'accueil affiné

Sur Android TV, le profil est désormais accessible en un raccourci direct depuis le rail de navigation, sans repasser par l'écran de sélection des comptes. L'écran d'accueil et son thème visuel ont été retravaillés pour plus de cohérence. Par ailleurs, les cérémonies de récompenses (Oscars, Césars, Golden Globes...) et les contenus non fictionnels remontés comme "séries" par les catalogues (journaux, talk-shows, téléréalité) ne sont plus jamais proposés comme suggestions, quelle que soit leur source.

## v1.24.48 — September 2026

### Reprises Plex et Movviz unifiées

La reprise est désormais calculée une seule fois, par utilisateur, pour le web, le profil et Android TV. Plex reste optionnel : ses positions et son historique complètent les données Movviz sans jamais les remplacer. Les vues Plex sont enregistrées avec leur date réelle dans la timeline commune, qui ordonne correctement les lectures Plex et Movviz. Pour les séries, seule la toute première suite non vue est proposée : après une saison 4 terminée, saison 5 épisode 1 apparaît ; la saison 6 attend la fin complète de la saison 5. Arrêter pendant le générique marque aussi immédiatement le média comme vu et le synchronise vers Plex quand il est relié.

## v1.24.47 — September 2026

### Profils indépendants sur TV et mobile

Les profils Android sont désormais stockés uniquement sur l’appareil, par compte Movviz et par serveur. Une désinstallation ne récupère plus les profils d’un autre appareil ou foyer, et la session Plex d’un utilisateur ne peut plus remplacer celle d’un autre.

## v1.24.46 — September 2026

### Watchlist des épisodes et Plex facultatif

Ajout des actions Watchlist par épisode dans le détail des séries et garde-fous supplémentaires : les tâches Plex serveur sont ignorées proprement quand Plex n’est pas configuré, sans perturber le profil média local.

## v1.24.45 — September 2026

### Transport de synchronisation utilisateur

Les mutations Watchlist et watched exposent désormais leur capacité et leur horloge de transport, avec résolution LWW et conservation de l’historique lors d’un passage à non vu.

## v1.24.44 — September 2026

### Convergence Plex des notes et reprises

Les notes locales sont synchronisées vers Plex en arrière-plan et la reprise distante respecte désormais le timestamp LWW au lieu de privilégier mécaniquement la valeur la plus grande.

## v1.24.43 — September 2026

### Profil média unifié et synchronisation Plex

Ajout du profil média partagé, de la résolution LWW par champ, de la Watchlist avec épisodes et tombstones, des APIs de profil et du raccordement Android TV. Plex reste facultatif et ne déclenche aucune acquisition automatique.

## v1.24.42 — September 2026

### Android TV — reprise, sous-titres, genres et mise à jour maîtrisée

Android TV gagne une reprise réellement dynamique au retour du lecteur (`Reprendre à HH:MM:SS`), des sous-titres désactivés par défaut avec mémorisation par profil et média, la correction du filtrage des catégories qui comparait à tort les IDs TMDb aux noms de genres, une purge complète des données personnalisées lors d'un changement de profil, un focus plus vivant et une flèche de mise à jour clignotante dans la sidebar. Les mises à jour automatiques ne peuvent plus démarrer en pleine navigation ou lecture : seule la courte fenêtre de démarrage autorise l'auto-installation ; ensuite l'utilisateur déclenche explicitement l'installation depuis l'indicateur.
### Versions de publication alignées

La version de référence est maintenant la même dans le paquet web, le lockfile, le badge README et les configurations Gradle mobile et TV : `1.24.42` (`versionCode` `12442`). Les builds CI conservent la dérivation depuis le tag de release.

## v1.24.41 — September 2026

### Publication Android réparée

Les pipelines Android mobile et TV utilisent désormais la version actuelle de l'outil de préparation du SDK, qui installe directement Android 35 et les build-tools 35.0.0. La génération des APK de publication fonctionne à nouveau.

## v1.24.38 — September 2026

### Fini les documentaires et making-of dans les suggestions

TMDb mélange régulièrement des documentaires et des making-of dans `/recommendations`, `/similar` et même la filmographie d'un acteur favori — le chat IA les excluait déjà, mais pas "Suggestions pour vous" ni "Parce que vous avez regardé", qui en proposaient encore malgré des 👎 répétés sur ce genre. L'affinité de genre n'exclut jamais un genre entier (elle ne fait qu'atténuer son score), donc ce n'était pas suffisant. Le genre Documentaire est maintenant une règle dure, appliquée dans le filtre partagé par toutes les rangées de suggestions : priorité au film et à la série, plus aucun documentaire ne s'y glisse. La recherche manuelle n'est pas concernée — un documentaire recherché explicitement reste trouvable.

## v1.24.37 — September 2026

### L'affinité par acteur/réalisateur pilote enfin la vraie rangée "Suggestions pour vous"

L'affinité par acteur/réalisateur ajoutée en v1.24.36 n'alimentait que la conversation avec l'IA, pas la rangée "Suggestions pour vous" elle-même — noter cinq étoiles à deux films de Jim Carrey, ou simplement en regarder plusieurs sans jamais noter, ne faisait rien apparaître d'autre de lui dans les suggestions. Elle pilote maintenant aussi cette rangée : la filmographie complète des 3 acteurs/réalisateurs favoris (calculés à partir des notes, des votes 👍/👎 ET du simple fait de revoir souvent le même acteur, sans note explicite) est récupérée via TMDb et injectée dans le pool de candidats, promue au même titre que l'affinité de genre ≥95 % — un match direct sur l'acteur passe même devant.

## v1.24.36 — September 2026

### Nouvelle affinité par acteur/réalisateur — "j'adore Jim Carrey" compte enfin pour lui-même

L'affinité de genre calculée (vues, notes, votes, demandes) ne relie jamais un titre noté à SES INTERPRÈTES — noter deux films de Jim Carrey 5/5 renforçait seulement "Comédie" en général, rien ne rapprochait ses AUTRES films entre eux. Une nouvelle affinité par acteur/réalisateur, construite à partir des titres explicitement notés ou votés 👍/👎 (jamais tout l'historique de vues, pour rester rapide), vient compléter le genre : "apprécie particulièrement Jim Carrey comme acteur" devient un fait que l'IA connaît directement et peut réutiliser pour proposer ses autres films. Alimente pour l'instant la conversation avec l'IA (génération de recommandations et bouton "Créer le contexte"), pas encore le classement TMDb pur de "Suggestions pour vous".

## v1.24.35 — September 2026

### "Suggestions pour vous" — séries épuisées trop vite, et pouce vers le haut désormais dynamique aussi

Le catalogue TMDb "recommandations" pour les séries est nettement plus pauvre que celui des films — après quelques 👎, la rangée séries n'avait souvent plus de remplaçant à proposer (la carte disparaissait sans que rien ne prenne sa place), alors que la rangée films ne s'épuisait jamais de la même façon. Une seconde source TMDb ("similaire", basée sur le contenu plutôt que sur les habitudes des autres utilisateurs) vient maintenant compléter la première pour les deux types. Un pouce vers le haut recalcule aussi la rangée maintenant, comme un pouce vers le bas — une note peut faire remonter d'autres titres.

## v1.24.34 — September 2026

### Année minimale des carrousels — deux causes distinctes de titres trop anciens

Le hero de l'accueil sélectionnait un petit nombre de candidats (environ 6) puis filtrait par année ensuite — quand une bonne partie de ces candidats se trouvait sous l'année minimale, il complétait volontairement avec les titres exclus plutôt que d'afficher un hero incomplet, ce qui pouvait montrer plusieurs titres antérieurs à la limite fixée. Le pool de candidats est désormais bien plus large dès le départ quand une année minimale est définie, pour que le filtre ait de vrais candidats récents à retenir sans jamais avoir besoin de ce repli. La rangée "Suggestions pour vous" des pages Films/Séries, elle, ne consultait pas du tout ce réglage — corrigé aussi.

## v1.24.33 — September 2026

### L'IA affichait un JSON brut au lieu de noter — et ne notait en réalité rien du tout

Sur une demande de notation en lot ("mets 5 étoiles à tous les Dragon Ball"), l'assistant répondait parfois avec un bloc JSON brut affiché tel quel dans la conversation, en plus de ne RIEN enregistrer réellement malgré un ton confiant ("c'est noté !"). Le modèle utilisait un format non reconnu au lieu du marqueur attendu en interne — désormais reconnu et appliqué pour de vrai, avec une confirmation propre à la place du JSON. Les titres mentionnés dans une conversation d'avant cette mise à jour n'ont pas été notés : il faudra redemander à l'IA pour ceux-là.

## v1.24.32 — September 2026

### Aller sur Profil ramenait toujours vers une recherche — la vraie cause cette fois

Le correctif précédent (annuler une recherche différée en attente) réglait un vrai bug, mais pas celui-ci : le signalement persistait même sur un rechargement complet de l'URL /profile, ce qui écartait tout état React. La vraie cause : le gestionnaire de mots de passe du navigateur associe un champ "mot de passe actuel" à un champ "nom d'utilisateur" proche pour proposer l'auto-remplissage — le formulaire de changement de mot de passe du profil n'en a aucun à proximité, donc le navigateur choisissait le seul autre champ texte visible sur la page : la recherche globale (toujours affichée en haut), qu'il remplissait avec le nom d'utilisateur enregistré puis soumettait. Un champ nom d'utilisateur cible désormais correctement ce mécanisme, et la recherche est explicitement exclue de l'auto-remplissage.

## v1.24.31 — September 2026

### "Créer le contexte" (profil) ignorait les notes et l'affinité de genre calculée

Le bouton "Créer/Régénérer le contexte" du profil synchronisait déjà la bibliothèque vers le journal SQL en arrière-plan, mais le texte réellement envoyé à l'IA pour synthétiser le contexte n'incluait ni les notes 1-5 étoiles, ni l'affinité de genre déjà calculée (vues, votes, notes, demandes) — seulement les titres vus, les demandes et les votes 👍/👎 bruts. Les deux manquent désormais à l'appel, aussi bien pour la reconstruction manuelle que pour la mise à jour automatique en arrière-plan (qui se déclenche maintenant aussi sur une nouvelle note, pas seulement une vue/demande/vote).

## v1.24.30 — September 2026

### Cliquer sur Profil ramenait vers une recherche avec le nom d'utilisateur

Taper dans la recherche puis cliquer immédiatement sur "Profil" ouvrait bien la fiche profil, mais était suivi ~300ms plus tard d'un retour silencieux vers `/discover?q=<pseudo>` : la recherche (Topbar/Sidebar) ne se démonte jamais entre deux pages (le chrome de l'appli reste monté, seul le contenu change), donc la recherche différée programmée par la frappe précédente restait active et finissait par s'exécuter après coup, écrasant la navigation déjà faite. Toute recherche différée en attente est désormais annulée dès qu'une navigation aboutit.

## v1.24.29 — September 2026

### "Suggestions pour vous" consulte enfin l'affinité de genre calculée

Le moteur derrière la rangée "Suggestions pour vous" (candidats TMDb) ne consultait toujours pas l'affinité de genre calculée à partir de l'activité réelle (vues, votes, notes, demandes) — seule la conversation avec l'IA en bénéficiait depuis la dernière mise à jour. Un titre dont l'affinité de genre dépasse 95 % (seuil volontairement très haut, seule une preuve solide et confirmée le franchit) passe désormais devant le classement TMDb plutôt que de simplement l'influencer légèrement.

## v1.24.28 — September 2026

### Moteur de contexte — la boucle vues/notes/votes/demandes ↔ suggestions se referme

Le journal SQLite par utilisateur (introduit précédemment) ne recevait jusqu'ici que la lecture et les corrections explicites via l'IA — les votes 👍/👎, les notes 1-5 étoiles, les demandes et les ajouts via l'IA continuaient d'exister uniquement dans des fichiers JSON séparés, sans jamais rejoindre ce journal unifié, et rien ne lisait la moindre recherche ou ouverture de fiche puisqu'aucune des deux n'était captée nulle part. Toutes ces actions écrivent désormais aussi dans le journal unifié (en plus de leur stockage existant, sans rien casser), y compris deux signaux qui n'existaient nulle part avant : les recherches et les ouvertures de fiche. Le moteur de goût par genre (déjà utilisé pour les réponses de l'IA) intègre maintenant ces vues comme preuve supplémentaire, et pèse pour la première fois sur le classement réel des recommandations envoyées par l'IA — jusqu'ici il ne servait qu'à colorer le ton des réponses, jamais à choisir quoi recommander. Les demandes de téléchargement restent volontairement un signal faible et plafonné (souvent demandées pour d'autres, pas pour soi) ; l'historique déjà accumulé est repris rétroactivement dans le journal, rien n'est perdu. Toujours strictement par compte — jamais de mélange entre profils, propriétaire Plex compris.

## v1.24.27 — September 2026

### "Mauvaise recommandation" n'excluait pas le titre des suggestions, et ne recalculait pas la rangée

Le bouton 👎 sur une carte "Suggestions pour vous" enregistrait bien le retour, mais le moteur derrière cette rangée (recommender/engine.ts, distinct de celui utilisé par l'IA en conversation) ne consultait jamais ce journal — le même titre pouvait ressortir indéfiniment. Il exclut désormais tout titre précédemment noté 👎. La carte disparaît aussi immédiatement de la rangée, mais la liste n'était jusqu'ici jamais recalculée derrière : un simple trou à la place, jamais remplacé avant expiration du cache. Le retrait déclenche maintenant une revalidation de la rangée, qui glisse dynamiquement un autre titre à sa place.

## v1.24.26 — August 2026

### Android mobile — refonte façon TV, ajout en un tap, mise à jour automatique

Le client smartphone reprend les mêmes principes que la refonte récente de la version TV. Le placeholder "Ma liste" (jamais implémenté) devient un vrai onglet Bibliothèque : la bibliothèque complète en grille, triable par nom/note/année et filtrable par genre, avec un sélecteur Films/Séries — Découverte reste l'écran pour trouver du contenu à ajouter. Le bouton "Ajouter" de la carte à la une de l'Accueil se contentait jusqu'ici de rouvrir la fiche du titre (il fallait un second tap là-bas pour ajouter réellement) ; il ajoute maintenant directement à la bibliothèque en un tap, comme le fait déjà chaque carte de Découverte. La recherche affiche désormais le même bouton dynamique sur chaque résultat, pour ajouter sans passer par la fiche. Enfin, le client mobile reçoit le même mécanisme de mise à jour automatique que la TV (vérification au lancement contre la dernière release GitHub, téléchargement vérifié par SHA-256, installation en arrière-plan avec repli sur l'installeur système), réglable et vérifiable manuellement depuis Profil.

## v1.24.25 — August 2026

### Épisodes sans date — plus de "Manquant" après un épisode déjà annoncé "À venir"

Un épisode sans date de diffusion connue passait "Manquant" (donc recherché comme s'il pouvait déjà exister), même quand un épisode numéroté avant lui dans la même saison était encore "À venir" avec une date future connue — chronologiquement impossible, une série ne peut pas avoir diffusé l'épisode 6 avant les épisodes 4/5. Tout épisode non daté qui suit, dans la même saison, un épisode encore à venir hérite maintenant du même statut "À venir" plutôt que d'afficher un faux "Manquant".

## v1.24.24 — August 2026

### Android TV — navigation repensée, Découverte séparée du catalogue, lecteur redescendu

La barre de navigation latérale (224dp fixe, toujours dépliée) se réduit désormais aux icônes seules au repos et ne se déploie — en restant plus étroite qu'avant — que lorsque le D-pad s'en approche, pour ne plus grignoter en permanence l'espace des listes de films/séries. Chaque onglet a maintenant sa propre icône (Accueil, Découverte, Films, Séries n'affichaient que du texte). L'ancien écran Films/Séries (hero + rangées éditoriales façon Netflix) devient l'onglet Découverte, avec un sélecteur Films/Séries pour ne pas mélanger les deux univers dans les mêmes rangées ; les onglets Films et Séries deviennent la bibliothèque complète en grille, triable par nom/note/année et filtrable par genre. Dans le lecteur vidéo (mode fenêtré, hors plein écran), la barre de contrôle était ancrée au bas d'un panneau limité à 80% de la hauteur d'écran, laissant un vide sous les contrôles — le panneau est agrandi à 92% pour la redescendre près du bord réel.

## v1.24.23 — August 2026

### Recherche manuelle — le cache ne remplace plus jamais la recherche live

Deux correctifs précédents (v1.24.21, v1.24.22) réduisaient les cas où le cache local suffisait à couper court à l'interrogation des indexeurs, mais chaque garde-fou avait son propre angle mort — le dernier en date bloquait même un résultat de cache pourtant exact. La recherche manuelle interroge maintenant systématiquement tous les indexeurs configurés à chaque fois, et fusionne ces résultats avec ceux du cache au lieu de choisir entre les deux : plus aucune configuration de cache ne peut empêcher un indexeur d'être interrogé pour une recherche que tu lances toi-même.

## v1.24.22 — August 2026

### Recherche interactive — un seul résultat en cache pouvait aussi couper court la recherche en direct

Le correctif précédent ne couvrait que le cas d'une saison/épisode ciblé. La recherche texte libre ("Recherche interactive") pouvait subir le même souci sans qu'aucune pénalité de saison ne soit en cause : le cache RSS ne garde qu'un instantané récent (~100-150 releases tous indexeurs confondus), donc un seul résultat y figurant pour un titre suffisait à empêcher l'interrogation complète des indexeurs, alors que certains en avaient bien plus à proposer. Il faut désormais plus d'un résultat en cache pour considérer la recherche comme déjà satisfaite.

## v1.24.21 — August 2026

### Recherche manuelle — une recherche par saison/épisode pouvait ignorer un indexeur entier

Une release en cache, de la mauvaise saison ou du mauvais épisode, pouvait — grâce à des bonus de qualité (résolution, seeders...) — franchir de justesse le seuil minimal malgré le plafond appliqué aux mauvaises correspondances. Sa seule présence suffisait alors à faire croire que la recherche avait déjà une réponse, ce qui annulait complètement l'interrogation en direct des indexeurs — masquant des dizaines de résultats corrects disponibles ailleurs. Un résultat en cache pénalisé pour mauvaise saison/épisode ne bloque plus la recherche en direct.

## v1.24.20 — August 2026

### Indexeurs — bouton pour actualiser les catégories

Réglages → Indexeurs propose maintenant un bouton dédié pour recharger la liste réelle des catégories d'un indexeur directement depuis le panneau de sélection, sans passer par le bouton « Tester » général.

## v1.24.19 — August 2026

### Recherche — une catégorie personnalisée d'indexeur (ex. « Émission ») pouvait être ignorée

Une catégorie propre à un indexeur (comme « Émission » sur C411, un identifiant hors de la numérotation standard Torznab), pourtant bien cochée dans ses réglages, ne remontait jamais en recherche « Séries » dès que cet indexeur avait aussi au moins une catégorie standard cochée. Le filtrage ne reconnaît plus que les catégories explicitement de l'autre type (film vs série) comme à exclure — une catégorie personnalisée inconnue de Movviz reste incluse.

## v1.24.18 — August 2026

### Recherche manuelle — diagnostic par indexeur

Un indexeur absent des résultats d'une recherche manuelle restait invisible dès qu'un autre indexeur, lui, trouvait quelque chose — un seul log agrégé masquait le détail. Le journal (Réglages → Journaux) affiche maintenant, à chaque recherche directe, le nombre de résultats bruts puis filtrés pour chaque indexeur individuellement.

## v1.24.17 — August 2026

### Synchronisation Plex — diagnostic complet sur la disparition des épisodes vus

Le journal (Réglages → Journaux) affiche maintenant, à chaque synchro, le nombre brut d'événements « épisode » réellement reçus de Plex avant tout filtrage — auparavant, si Plex n'en renvoyait aucun dès le départ, rien ne le distinguait d'un filtrage silencieux en aval. La prochaine synchro dira enfin précisément où le problème se situe.

## v1.24.16 — August 2026

### Android TV — navigation et lecteur unifiés

La navigation Android TV adopte une NavRail réellement réservée : aucun écran ni backdrop ne passe désormais sous elle, et le Hero occupe toute la largeur utile de la zone de contenu. L'accueil s'appuie sur les listes TV natives : le D-pad remonte de rangée en rangée avec le défilement associé, puis rejoint la NavRail uniquement au sommet.

Le lecteur rassemble toutes les commandes dans son dock inférieur. La progression est atteignable au D-pad et se règle avec gauche/droite ; le dock affiche l'état réel de lecture : lecture directe, transcodage audio ou transcodage vidéo. Les fallbacks de compatibilité conservent également le bon état lors des retries réseau.

## v1.24.15 — August 2026

### Journaux — filtrage par tag ou texte

Réglages → Journaux propose maintenant un champ de recherche libre, en plus du filtre par niveau existant, pour isoler un tag précis (ex. `plex.watchSync`) au milieu du bruit des milliers de lignes RSS/recherche.

## v1.24.14 — August 2026

### Sessions actives — un audio transcodé s'affichait comme « Flux direct »

Une session Movviz qui ne transcodait que l'audio (vidéo copiée telle quelle) s'affichait comme « Flux direct » dans le panneau admin, alors que le lecteur affichait bien « Audio transcodé ». Corrigé — ce cas s'affiche maintenant comme un transcodage, et le codec audio cible s'affiche même quand la vidéo, elle, n'est pas transcodée.

### Lecteur — bouton « Passer le générique » qui chevauchait la barre de lecture

En rétrécissant la fenêtre, les boutons de la barre de contrôle passaient sur deux lignes et grandissaient la barre au-delà de la marge prévue pour les boutons « Passer l'intro »/« Passer le générique »/épisode suivant, qui se retrouvaient alors par-dessus. Corrigé.

## v1.24.13 — August 2026

### Téléchargement — un épisode disponible pouvait rester marqué « manquant »

Plusieurs épisodes d'une même série qui terminaient leur téléchargement au même moment pouvaient se marcher dessus : l'écriture de disponibilité de l'un écrasait celle de l'autre, laissant l'épisode affiché « manquant » malgré un fichier bien présent sur le disque. Le correctif déjà en place pour ce type de conflit sur les films et sur l'import direct des séries manquait sur ce chemin de secours (utilisé quand un torrent disparaît du moteur avant que l'import ne se déclenche) ; il est maintenant protégé de la même façon.

### Synchronisation Plex — visibilité sur la disparition des épisodes vus

Le journal (Réglages → Journaux) indique désormais précisément combien d'épisodes issus de l'historique Plex ont été rejetés et pourquoi, au lieu d'un compte silencieusement ramené à zéro. Un exemple des champs bruts renvoyés par Plex pour un épisode rejeté est également journalisé, pour confirmer la cause exacte sur ce serveur.

## v1.24.12 — August 2026

### Sessions actives — le lecteur Movviz natif s'affiche maintenant, en plus de Plex

Le widget « Sessions actives » (visible admin uniquement) n'affichait que les flux relayés par Plex. Il liste maintenant aussi ce qui est lu directement via le lecteur Movviz, tous utilisateurs confondus, avec les mêmes informations que pour Plex : titre, affiche, utilisateur, appareil, lecture directe/copie/transcodage, et progression.

## v1.24.11 — August 2026

### Recherche manuelle — un titre présent sur C411 pouvait rester invisible dans Movviz

Un indexeur mis en pause 10 minutes après une seule erreur 429 (protection contre le trafic récurrent en arrière-plan : auto-grab, scan RSS) était aussi exclu de la recherche manuelle pendant toute cette pause, sans aucune indication à l'écran. La recherche manuelle interroge maintenant tous les indexeurs configurés sans tenir compte de cette pause — la limite de requêtes par minute propre à chaque indexeur reste respectée dans tous les cas.

## v1.24.10 — August 2026

### Synchronisation Plex — le compte administrateur et les profils Home ne remontaient plus « vu »

Depuis le passage à l'historique de session Plex pour suivre ce qui a été vu par compte, le compte administrateur et les profils gérés par Plex Home (contrairement aux comptes externes invités) ne synchronisaient plus jamais leur historique : Plex filtre cet historique par un identifiant propre au serveur (interne, distinct de l'identifiant cloud plex.tv stocké jusqu'ici), que ces deux types de comptes n'ont jamais eu. La synchronisation résout maintenant le bon identifiant local par nom d'utilisateur Plex avant d'interroger l'historique.

## v1.24.09 — August 2026

### Maintenance

Version bump sans changement fonctionnel.

## v1.24.08 — August 2026

### Branding unifié — Windows, Android, Web/PWA et Docker

Le nouveau logo Movviz rose/mauve avec clap blanc devient l'identité commune de l'application. L'installeur et les raccourcis Windows utilisent désormais un ICO multi-résolution, Android Mobile et Android TV partagent les mêmes launcher/adaptive icons, le banner TV est aligné, et le Web/PWA ainsi que les assets Docker utilisent le même visuel canonique.

## v1.24.07 — August 2026

### Maintenance

Version bump sans changement fonctionnel — nettoyage de l'historique des releases/tags GitHub antérieurs à la 1.24.06.

## v1.24.06 — August 2026

### Réglages → Lecteur — désactivation totale du HDR/Dolby Vision → SDR

Le tonemapping HDR10, HDR10+, HLG et Dolby Vision vers SDR peut désormais être coupé entièrement depuis Réglages → Lecteur, même quand le benchmark du serveur dépasse le seuil de 3× habituellement requis. Activé, le comportement ne change pas : le tonemapping reste autorisé uniquement au-dessus de ce seuil.

### Android TV — accueil synchronisé avec le desktop

L'accueil du client Android TV consomme désormais le même layout que le dashboard desktop (`/api/dashboard/layout`) : ordre et visibilité des rangées, activation du hero, vitesse du slideshow et autoplay du trailer suivent la configuration serveur au lieu d'un agencement fixe propre à la TV. Les rangées « Sélection pour vous » et « Tendances Movviz » utilisent exactement les mêmes sources que le desktop (`/api/metadata/recommendations`, rangée trending), et « Ajoutés récemment »/« Prochainement » reprennent les dates réelles (`addedAt`, date de sortie VF) au lieu d'un tri approximatif.

## v1.24.04 — August 2026

### Lecteur Movviz unifié

Le lecteur automatique passe par un seul planner Movviz pour les fichiers locaux et les sources Plex brutes : lecture directe quand le client sait réellement décoder, remux lorsque seule la piste/le conteneur doit changer, transcodage audio sans toucher à la vidéo quand seule l’audio est incompatible, et transcodage vidéo uniquement lorsque nécessaire. La piste audio réellement sélectionnée est décidée avant le codec : une piste DTS non sélectionnée ne peut plus déclencher un transcodage alors que la piste écoutée est AAC. HDR→SDR reste interdit sous 3× au benchmark. Les transcodages vidéo logiciels s’adaptent au benchmark et sont limités à 1,5× de lecture anticipée pour garder du buffer sans faire travailler inutilement le serveur.

### Windows, Linux et ARM64

FFmpeg/ffprobe utilisent désormais un runtime média commun. L’installeur Windows embarque ses propres binaires et le service pointe explicitement dessus ; les images Docker amd64/arm64 vérifient FFmpeg et ffprobe pendant leur build. Le benchmark utilise la même résolution de runtime que le lecteur.

### Réglages → Lecteur

Les options de lecture quittent Réglages → Plex. Un onglet Lecteur dédié regroupe activation par profil, langue audio, moteur automatique, réserve/cache, diagnostic et benchmark. Les anciens choix manuels MSE/FFmpeg/HLS/Bêta sont migrés vers Auto ; Plex conserve uniquement connexion, synchronisation et profils.

## v1.24.03 — August 2026

### Assistant de configuration — blocage juste après la création du compte

La création du compte administrateur, ajoutée en tout début d'assistant dans la version précédente, restait bloquée sur un écran de chargement infini juste après validation du formulaire, empêchant de terminer la configuration. Corrigé.

## v1.24.02 — August 2026

### Assistant de configuration — création de compte restaurée

Sur une toute première installation, l'assistant de configuration ne proposait plus de créer le compte administrateur ni de lier un compte Plex : l'étape Assistant IA restait bloquée sur son chargement, le moteur de téléchargement affichait « aucun client configuré » et l'étape Plex restait vide. Terminer l'assistant renvoyait alors en boucle vers cette même page, car aucun compte n'avait jamais été créé. La création du compte administrateur est désormais la toute première étape de l'assistant, avant tout le reste.

### Import Netflix et synchronisation Plex — dates de visionnage

L'import d'un historique Netflix enregistrait chaque titre comme « vu à l'instant » au lieu de conserver sa vraie date de visionnage. Cette date réelle est maintenant préservée. La synchronisation Plex en temps réel met également à jour le contexte de l'IA immédiatement au lieu d'attendre jusqu'à plusieurs minutes.

### Écran de démarrage et fenêtre « Nouveautés »

La fenêtre présentant les nouveautés d'une mise à jour pouvait s'afficher par-dessus l'écran de démarrage animé au lieu d'attendre sa disparition. Elle n'apparaît désormais qu'une fois l'écran de démarrage terminé.

## v1.24.01 — August 2026

### Movviz AI — continuité conversationnelle et préférences explicites

Movviz AI conserve désormais beaucoup mieux le fil des derniers tours : les références implicites comme « ça », « lui », « celui-là » ou « ce changement » sont résolues en priorité depuis la conversation récente au lieu de repartir de zéro. Les corrections explicites de l'utilisateur remplacent immédiatement les anciennes suppositions contradictoires et restent prioritaires dans le contexte.

Les préférences explicites sur un titre sont désormais persistées dans le User Context Engine avec une confiance maximale et alimentent directement le scoring de recommandations. Une correction comme « tu te trompes, j'adore Watchmen » devient donc un signal structuré, durable et prioritaire au lieu d'une simple phrase oubliable.

Le Dialogue Director a également été assoupli : suppression de l'escalade automatique, des introductions de défi stéréotypées et de l'obligation de gagner ou d'avoir le dernier mot. Les réponses de joute peuvent être plus courtes, plus naturelles et varier entre humour, sarcasme, ironie, autodérision ou réponse sèche, avec un garde-fou anti-répétition renforcé.

## v1.24.00 — August 2026

### Movviz AI — User Context Engine unifié

Movviz AI dispose désormais d'un moteur de contexte utilisateur unifié et persistant. Un ledger SQLite par `user_id` conserve l'historique média sans mélanger les profils : lectures, films et épisodes terminés, rewatchs distincts, progression, reprises et chronologie réelle quand elle est connue. Les anciennes données de visionnage/progression sont bootstrapées de manière idempotente sans fabriquer de dates absentes.

Le Query Engine peut exploiter cet état vérifié pour fournir à l'IA la progression exacte des séries, les contenus en cours et l'historique récent, avec enrichissement par métadonnées/genres. Ratings, feedback, demandes, facts, insights et mémoire IA restent compatibles via une couche d'adapters unifiée afin d'éviter toute migration destructive. Des traits de goûts fondés sur des preuves et un niveau de confiance peuvent également alimenter la personnalité sans transformer une inférence en fait.

Le Context Engine est additif et résilient : les stores existants restent fonctionnels, les écritures SQLite n'empêchent jamais la lecture en cas de panne et `MOVVIZ_CONTEXT_ENGINE_DISABLED=true` permet un rollback immédiat. Les tests couvrent notamment l'isolation multi-utilisateur, l'idempotence et la conservation de plusieurs rewatchs.

### Runtime — Node.js 22

Le serveur Movviz passe à Node.js 22 minimum pour garantir la disponibilité de `node:sqlite`. L'installeur Windows embarque désormais Node 22 et les builds Linux utilisent/annoncent également Node 22 minimum.

## v1.23.04 — August 2026

### Release — versions et artefacts alignés

Release de synchronisation : version applicative, lockfile et valeurs de repli Android TV/mobile alignés sur `1.23.04`. Le tag `v1.23.04` déclenche les builds GitHub de l’installeur Windows, de l’archive Linux et des clients Android TV/mobile ; l’image Docker reste générée depuis `main`. Aucun changement fonctionnel n’est introduit par cette release.

## v1.23.03 — August 2026

### Fiches — cadrage YouTube virtuel affiné

Le profil `detail`, partagé par la fiche complète et la fiche volante/TitlePanel, conserve le moteur YouTube virtuel 1920×1080 de v1.23.02 mais passe d’un zoom `1.10` à `1.15`. Le changement reste centré et volontairement conservateur afin de rendre le bénéfice visuel plus perceptible dans les fiches sans toucher au carrousel `hero` déjà validé ni aux cartes `card`. Le bridge `postMessage`, les fallbacks, les toggles, la sélection des trailers et la modal de bande-annonce interactive restent inchangés.

## v1.23.02 — August 2026

### YouTube ambiant — moteur 1080p virtuel unifié

Les trois surfaces ambiantes (carte hover, hero/carrousel et en-tête de fiche) utilisent désormais le même moteur YouTube brut avec un vrai viewport logique `1920×1080`, piloté par `postMessage` puis réduit en CSS via `ResizeObserver`. Chaque surface possède son propre preset de cadrage : `card` conserve le zoom validé `1.36`, tandis que `hero` et `detail` démarrent à `1.10` pour reproduire au plus près leur rendu précédent et rester réglables indépendamment après validation visuelle. Le bridge, `apiInterface`, le masquage du chrome lorsqu'il est exposé, la boucle avant `ENDED`, le rideau backdrop, le mute et les timeouts sont mutualisés. L'ancien `YT.Player` reste le fallback de sécurité et continue d'alimenter la modal interactive de bande-annonce. Les toggles existants, l'ordre des trailers, les chemins vidéo directs et Android restent inchangés.

## v1.23.00 — August 2026

### Nouvelle série de version

Passage à la série 1.23.x. Aucun changement fonctionnel dans cette version.

## v1.22.61 — August 2026

### Cartes — iframe YouTube virtuelle 1080p

Les petites previews YouTube utilisent désormais un iframe brut dont le viewport logique reste réellement à `1920×1080`, puis un wrapper Movviz calcule via `ResizeObserver` un `transform: scale(...)` pour le réduire à la taille de la carte. Le scale applique `cover × 1.36`, ce qui conserve exactement le zoom/cadrage de la v1.22.60 tout en laissant YouTube croire qu'il dispose d'un grand lecteur desktop. L'objectif est double : éviter le layout compact du player et maximiser les chances que l'ABR YouTube sélectionne une qualité élevée ; la qualité 1080p reste toutefois décidée par YouTube et n'est pas officiellement forçable. Le bridge `postMessage`, `apiInterface`, `hideVideoInfo` si exposé, la boucle avant `ENDED`, le poster rideau et le fallback `YT.Player` restent inchangés. Si le viewport de carte ne peut pas être mesuré proprement, Movviz retombe automatiquement sur le rendu stable v1.22.60. Hero, fiches, modal et Android ne changent pas.

## v1.22.60 — August 2026

### Cartes — recadrage iframe YouTube

Les petites previews YouTube sont recentrées verticalement (`top: 50 %` au lieu de `46 %`) et reçoivent 15 % de zoom supplémentaire par rapport au cadrage précédent (`scale 1.18` → `scale 1.36`) afin de supprimer les bandes noires intégrées aux trailers. Le bridge `postMessage` et son fallback `YT.Player` utilisent exactement le même cadrage. Hero, fiches, modal, sélection des trailers et Android restent inchangés.

## v1.22.59 — August 2026

### Cartes — iframe YouTube brut piloté par postMessage

Essai en conditions réelles limité aux petites previews : le lecteur primaire des cartes est maintenant un iframe YouTube brut avec `enablejsapi=1` et `origin`, sans construction via `new YT.Player()`. Movviz lance le handshake `listening`, lit les capacités réellement annoncées dans `initialDelivery.info.apiInterface` / `infoDelivery`, et ne tente `hideVideoInfo` ou `hideControls` que lorsqu’elles sont explicitement exposées par ce player. Lecture, mute, états, `currentTime` et boucle pré-END passent par le bridge `postMessage`. Le poster reste opaque jusqu’à progression réelle de la vidéo puis 700 ms supplémentaires. En cas de chargement, handshake ou lecture défaillante, la carte détruit ce chemin et retombe automatiquement sur le `YT.Player` stable de v1.22.58. Hero, fiches, modal, Android TV et sélection/fallback des trailers restent inchangés.

## v1.22.58 — August 2026

### Cartes — poster rideau + vraie transition YouTube pause/reprise

Les petites previews ne perdent plus 650 ms avant de monter l’iframe : dès que la preview intentionnelle s’ouvre, YouTube démarre immédiatement derrière le poster, qui reste 100 % opaque. Au premier `PLAYING`, Movviz demande `pauseVideo()`, attend désormais l’événement `PAUSED` réellement confirmé, laisse cet état se stabiliser 450 ms, relance avec `playVideo()`, attend un second `PLAYING`, vérifie que `currentTime` avance réellement, puis conserve encore le poster 300 ms avant le fade vers la vidéo. Un timeout global de 2,5 s abandonne ce warm-up et retombe sur le settle historique de 1,5 s si YouTube ne suit pas la séquence. Hero, fiches, modal, Android TV, sélection et fallback des trailers restent inchangés.

## v1.22.57 — August 2026

### Cartes — warm-up invisible de l’iframe YouTube

Les petites previews démarrent désormais plus tôt sous le backdrop (650 ms au lieu de 1000 ms), puis effectuent une seule séquence cachée `PLAYING → pause → play`. Movviz attend ensuite que `currentTime` avance réellement après la reprise et applique un court délai de 180 ms avant de révéler la vidéo. Cette séquence reproduit l’état visuel propre observé après une reprise manuelle sans mouvement de souris, tout en gardant un fallback dur à 1500 ms si YouTube ignore une transition. Le hero, les fiches, la modal, Android TV, la sélection des trailers, la qualité et les fallbacks restent inchangés.

## v1.22.56 — August 2026

### Correction de version — preview YouTube des cartes

Republie le correctif de preview YouTube des petites cartes au-dessus de la `v1.22.55` déjà existante. Aucun changement fonctionnel par rapport au patch carte validé précédemment : iframe YouTube conservée, trafic direct YouTube → utilisateur, crop `scale 1.18`, centre à 46 %, masque supérieur proportionnel de 28 %, hero et vidéos de fiche inchangés.

## v1.22.54 — August 2026

### Cartes — iframe YouTube compact sans titre

Essai ciblé sur les previews des cartes uniquement : le hero et les vidéos de fiche restent inchangés. Les petites cartes conservent l'IFrame API YouTube et le trafic direct YouTube → utilisateur, mais utilisent un crop légèrement renforcé (`scale 1.18`, centre remonté à 46 %) et un masque supérieur proportionnel de 28 % pour cacher le chrome titre/channel du layout compact. `YOUTUBE_CHROME_SETTLE_MS=1500`, `LOOP_BEFORE_END_SEC=0.75`, la sélection des trailers et les fallbacks YouTube restent inchangés. Aucun Piped/Invidious/yt-dlp n'est ajouté.

Le revert 1.22.53 avait laissé des fichiers Piped/Invidious orphelins qui rendaient déjà `tsc --noEmit` invalide ; ces reliquats non référencés sont supprimés afin de terminer proprement le revert avant validation de cette version.

## v1.22.53 — August 2026

### Revert — 1.22.50 repoussée en 1.22.53

Pull de la `v1.22.50` (revert propre à `v1.22.27`) repoussée en `v1.22.53`.

## v1.22.50 — August 2026

### Revert — retour à la 1.22.27 stable

Retour propre à la `v1.22.27` suite aux régressions hover/zoom.

## v1.22.27 — August 2026

### Torrents bloqués

Une release précise peut maintenant être interdite depuis la file de téléchargements. Le blocage est lié à son info-hash : les autres releases du même film ou de la même série restent donc disponibles. Une page « Torrents bloqués » dans Gestion permet de consulter et débloquer chaque torrent.

## v1.22.26 — August 2026

### Bandes-annonces TMDb

Les spots, promos et autres vidéos promotionnelles ne peuvent plus devancer une véritable bande-annonce TMDb. Les aperçus du carrousel, des cartes et des fiches privilégient désormais la bande-annonce officielle complète dans tous les contextes.

## v1.22.25 — August 2026

### Workflow Docker

Correction de l’indentation YAML et ajout d’un nom de workflow explicite pour les publications Docker.

## v1.22.24 — August 2026

### Correctif publication Docker

Correction du workflow : les commentaires ne sont plus interprétés comme des tags Docker invalides.

## v1.22.23 — August 2026

### Publication Docker indépendante

L’image AMD64 publie désormais le tag `latest` dès que son build est terminé. Le build ARM64 reste parallèle sur son propre tag et le manifeste multi-architecture est assemblé ensuite, ce qui permet aux NAS AMD64 de se mettre à jour sans attendre ARM64.

## v1.22.22 — August 2026

### Bandes-annonces : priorité et validation

Les vidéos liées par TMDb sont désormais la seule source utilisée pour les aperçus ; l’ancien système de sources enrichies est neutralisé. Le fallback YouTube refuse tout résultat dont le titre et le type ne sont pas suffisamment validés, afin d’éviter les bandes-annonces d’un autre film.

## v1.22.21 — August 2026

### Fiche : jonction du dégradé

Le dégradé inférieur de la fiche recouvre désormais correctement le bord du panneau, supprimant la fine ligne visible entre le visuel et le contenu.

## v1.22.20 — August 2026

### Fallback vidéo : sélection fiable

Le fallback YouTube valide désormais le titre, la langue, la chaîne et le type de vidéo. Les spots, teasers, clips, récaps et interviews sont écartés au profit des bandes-annonces officielles. Les anciennes correspondances erronées sont invalidées par une nouvelle clé de cache.

## v1.22.19 — August 2026

### Cartes : aperçu stable et sans voile

L’aperçu vidéo des cartes apparaît sans déplacement ni fondu noir supérieur pendant son chargement. Le carrousel et les fiches conservent leur rendu inchangé.

## v1.22.18 — August 2026

### Cartes : aperçu vidéo unifié au flux Hero/fiche

L'aperçu au survol des cartes (`DashboardPosterCard`) utilise désormais exactement le même `TrailerHeader` que le Hero et la fiche (`trigger="immediate" enabled={videoPreviewEnabled}`) — même `backdrop`, mêmes `trailerKeys/enhancedSources`, même crossfade et même bouton mute. Seul le déclenchement reste à la souris (`videoReady` après 1s), le rendu vidéo est strictement identique.

## v1.22.17 — August 2026

### CI : correction du build Linux Release

Le step de vérification `tar -tzf | grep -qx` provoquait un SIGPIPE quand grep quittait prématurément après avoir trouvé une correspondance, tuant le pipeline sous `set -euo pipefail`. La vérification écrit désormais la liste des fichiers dans un fichier temporaire avant de grepper, éliminant le signal. Le runner est piné sur `ubuntu-22.04`.

## v1.22.16 — August 2026

### IA : dialogue dirigé, double Mistral et réponses factuelles complètes

Movviz distingue désormais une critique, une correction factuelle et une vraie provocation avant de répondre. La joute monte progressivement, évite les phrases recyclées et conserve une mini-scène Ghostface cohérente, une étape par message. Avec deux clés Mistral, deux réponses peuvent être évaluées en parallèle pour n'en afficher qu'une ; une seule clé continue de fonctionner normalement. Les filmographies et comptages acteur/réalisateur sont vérifiés contre TMDb et la bibliothèque, avec les titres possédés et des manquants pertinents, tandis que les questions de musique utilisent la recherche web factuelle.

## v1.22.15 — August 2026

### Hero 5 visuels garantis + IA profils étanches

Hero ne tombe plus à 2 visuels quand `minYear` filtre trop : les écartés reviennent triés par score pour toujours faire 5. IA : `getWatchStatus` + `getRecommendations` strictement par `userId` (Plex `accountId` vérifié, `rejectedForeignEntries` loggé), plus de film d'un autre profil.

## v1.22.14 — August 2026

### Recherche et liaison : Yellowstone corrigé + tri Tout/Films/Séries

La recherche ne bascule plus en filmographie d'un acteur homonyme (`Yellowstone` acteur 3 votes → `Yellowstone` série 73586 3298 votes conservée), docu `19355` non proposé à la place de la série, et la page Découverte gagne un tri `Tout | Films | Séries` + `Pertinence/Populaire/Récent/Notes` sans refetch, avec mise en avant du connu/récent. Liaison Plex `tvdb://85527` → `73586` si docu.

## v1.22.13 — August 2026

### IA : anti-répétition généralisée

Le contrôle ne dépend plus d'une suite ininterrompue d'insultes : toutes les réponses conversationnelles sont comparées aux formulations récentes. Les provocations courtes comme « petite frappe » restent correctement identifiées après une question normale, trois reformulations sont tentées avant tout repli, et une remarque explicite sur une répétition reçoit une réponse contextuelle plutôt qu'une réplique générique. La personnalité existante est conservée.

## v1.22.12 — August 2026

### IA : personnalité conservée, répétitions supprimées

L'assistant conserve son ton et sa personnalité, mais mémorise désormais les formulations récentes au-delà d'une interruption normale de la conversation. Les réponses qui recyclent la même structure avec quelques mots changés sont détectées puis régénérées ; les ouvertures, chutes et relances déjà utilisées servent aussi de liste noire temporaire. Les anciens replis trop reconnaissables ont été remplacés par des réponses courtes et variées.

## v1.22.11 — August 2026

### Android TV : crash accueil corrigé définitivement

`HomeScreen` `focusRequester` protégé (`runCatching + withFrameNanos` 8 frames), `heroIndex` garde anti-divide-by-zero, `AmbientTrailer` `availMem` 400Mo + `applicationContext` + pool `1` idle, plus de fuite WebView. D-pad `focusGroup`/`padding 80dp` stable.

## v1.22.10 — August 2026

### Retrait remaster HD + vignette statique + dashboard optimisé conservé

Retrait complet du système remaster HD (1.22.00) — trop de faux positifs — retour à `Apple/Netflix/Disney+/Prime/IMDb → TMDb` exactement comme avant, sans régression. Vignette hover : voile noir et zoom retirés, reste statique avant aperçu vidéo. Conservé : splash identique, D-pad, optimisation vitesse, logos SVG.

## v1.22.09 — August 2026

### Archive Linux complète et installable

La release Linux x64 contient désormais l'application précompilée, le moteur, `install.sh`, `uninstall.sh`, le service systemd et un guide Linux réorganisé. L'installateur crée lui-même le compte système `movviz`, installe les dépendances média disponibles, conserve les données lors des mises à jour et peut installer directement le bundle extrait. La CI vérifie le contenu de l'archive avant publication et fournit sa somme SHA-256.

## v1.22.08 — August 2026

### Aperçus vidéo fiables et métadonnées unifiées

La recherche « remastered » est retirée de tous les aperçus : elle pouvait associer une vidéo à un mauvais titre. Les sources améliorées fiables restent dans l’ordre Apple TV, Netflix, Disney+, Prime Video puis IMDb, avant le trailer TMDb. Les cartes desktop, mobile et TV affichent désormais des métadonnées plus sobres : durée et technique compactes, genres séparés par des points.

## v1.22.07 — August 2026

### Build Android TV réparé + hero/vignette clean + mobile aligné desktop

Build TV `focusGroup` import corrigé (`foundation` pas `ui.focus`), hero pause `||` masqué (`900→1500ms` + voile haut `z-10`), vignette survol seule vidéo comme hero, mobile palette `Void #05060B / Surface #0D1020` alignée desktop.

## v1.22.06 — August 2026

### Hero et vignettes : vidéo clean sans UI YouTube

Le `||` central du hero disparaît (délai `YOUTUBE_CHROME_SETTLE 450→900ms` pour couvrir le chrome YouTube) et la vignette au survol masque la barre titre/channel YouTube avec un voile haut, pour n'afficher que la vidéo comme le hero.

## v1.22.05 — August 2026

### Splash synchronisé aux images et D-pad TV

Le splash reste désormais jusqu'à ce que **toutes les images du dashboard** soient chargées (timeout 15s demandé) et pas seulement la bibliothèque — plus de splash qui disparaît avant les rangées. Correctifs Android TV : `NavRail` + `LazyColumn` avec `focusGroup`/`padding 80dp` anti-overlay, `focusRestorer` nu, `BringIntoViewSpec`, seuil mémoire WebView `4→2Go`.

## v1.22.04 — August 2026

### Dashboard instantané et logos SVG

Splash Movviz haute qualité au premier démarrage à froid uniquement (jamais à chaque clic) avec barre d'avancement intelligente, préchargement de Découverte en arrière-plan en optimisé (`requestIdleCallback` + `priority:low`), et correction des logos TMDb en `*.svg` qui restaient en 404 (`tmdbImageCache` autorise désormais `svg`).

## v1.22.03 — August 2026

### Amélioration du chat

## v1.22.02 — August 2026

### Aperçus de bande-annonce homogènes

Les cartes utilisent maintenant la même sélection de sources que le carrousel : bande-annonce HD restaurée, vidéo directe puis YouTube en dernier recours. Au démarrage YouTube reste brièvement masqué par l’illustration afin d’éliminer le gros bouton pause/play central, sur les cartes comme dans le carrousel.

## v1.22.01 — August 2026

### Amélioration du chat

## v1.22.00 — August 2026

### Bandes-annonces HD restaurées prioritaires

Nouveau réglage global **"Prioriser les bandes-annonces HD restaurées"** dans **Réglages → Informations, images et logos** (désactivé par défaut, réversible en un clic, actif pour tous quand l'admin l'active). Quand activé, Movviz tente en priorité des bandes-annonces restaurées/remasterisées/re-trailer en **Full HD/4K** issues de **5 chaînes YouTube de confiance** (Digital Ciné, HD Retro Trailers, Casu/Re-Trailer, FilmsActu, The Digital Theater) — whitelist stricte par `channelId`, résolution réelle sondée (≥1080p obligatoire, sinon rejet), matching titre ultra-conservateur (≥0,85) + année exacte/±1 (remakes homonymes jamais confondus), langue utilisateur prioritaire, providers en parallèle avec timeouts courts et deadline globale ~3s, ranking dédié, cache séparé (7j positif / 18h vide / pas de cache sur erreur transitoire), fallback immédiat vers le workflow actuel (Apple/IMDb/Prime → YouTube) à la moindre hésitation. Intégration web : `DashboardHero` (contexte carrousel : teaser > trailer) et `TitleContent` (contexte détails : trailer > teaser) via `TrailerHeader`/`TrailerModalPlayer` (`premiumSources` prépendu), `GET /api/trailers/remastered/resolve` vérifie le toggle AVANT toute requête réseau, Android TV/mobile : champ `premiumTrailerCandidates` optionnel (`= emptyList()`) — ancienne APK ignore, ancien backend sans champ ne crashe pas. Zéro régression garantie : toggle OFF = workflow exact inchangé.

## v1.21.17 — August 2026

### Fiches acteur : filmographie utile

Les talk-shows, late shows et cérémonies de promotion ne polluent plus les fiches acteur. Movviz exclut le genre TMDb « Talk » et les rares émissions mal catégorisées, sans changer la recherche, la Découverte ou les fiches de titre.

## v1.21.16 — August 2026

### Recommandations personnelles sur Android TV et mobile

Les applications Android reprennent désormais les suggestions de la bibliothèque déjà utilisées sur desktop. Les rangées « Suggestions pour vous », les titres les mieux notés et les sélections par genre sont calculées à partir des films et séries réellement présents, en préservant les rangées éditoriales de Découverte.

## v1.21.15 — August 2026

### Découverte : un titre "je n'aime pas" revenait après actualisation

Le 👎 sur une carte Découverte était bien enregistré, mais les rangées éditoriales (tendances, populaires, mieux notés...) ne le consultaient jamais — le même titre réapparaissait donc à chaque rechargement de page. Ces rangées excluent maintenant les titres marqués "je n'aime pas", de façon permanente.

### Films/Séries : logos manquants sur Reprendre et Épisodes récemment ajoutés

Sur les pages Films et Séries, les rangées "Reprendre" et "Épisodes récemment ajoutés" affichaient le titre en texte brut à la place du logo — ces cartes n'étaient jamais incluses dans la récupération groupée des logos. Corrigé. Ajout aussi d'un badge permanent en bas à droite de la carte ("S03 · E02") pour repérer l'épisode d'un coup d'œil, sans avoir à survoler.

### Amélioration du chat

### Amélioration du chat

### Aperçu carrousel : fine ligne noire sur les bandes-annonces

Un léger décalage d'arrondi entre la vidéo et son cadre laissait parfois apparaître une ligne noire d'un pixel sur un bord du lecteur (bandes-annonces MP4/HLS directes). Zoom minime ajouté pour la faire disparaître.

### Amélioration du chat

### Amélioration du chat

### Amélioration du chat

### Amélioration du chat

### Amélioration du chat

### Amélioration du chat

### Amélioration du chat

### Amélioration du chat

### Amélioration du chat

## v1.21.01 — August 2026

### Chat intelligent : mots courants confondus avec des titres

Testé en conditions réelles : répondre juste "bof" ou "crétin" au Chat intelligent le faisait dérailler sur un film obscur portant coïncidemment ce nom ("O Bofe", "Ce crétin de Malec") au lieu de comprendre la remarque. Liste de mots filtrés élargie (interjections courantes, insultes usuelles) pour ne plus jamais confondre un mot du quotidien avec la mention d'un titre.

## v1.21.00 — August 2026

### Installeur Linux nouvelle génération + mise à jour en un clic

L'installeur Linux (`packaging/linux/install.sh`) détecte désormais une installation existante et propose de la mettre à jour (conserve la bibliothèque), de tout réinstaller, ou de désinstaller — plus besoin de cloner le dépôt : `curl -fsSL .../install.sh | sudo bash` télécharge directement le bundle prêt à l'emploi de la dernière version. Et dans l'interface, le bouton "Mettre à jour en un clic" (Réglages → À propos), jusqu'ici réservé à Windows, fonctionne maintenant aussi sur une installation Linux native (service systemd) — les conteneurs Docker restent à jour via `docker pull`, comme avant.

## v1.20.12 — August 2026

### Aperçu au survol des cartes : zoom légèrement augmenté

Sur certains titres (RoboCop 2014 confirmé), un fin bandeau noir restait visible en haut/bas de l'aperçu vidéo au survol d'une carte — la bande-annonce elle-même intègre un léger letterbox. Zoom augmenté d'un cran, uniquement sur cet aperçu (le carrousel d'accueil et la fiche du titre ne sont pas concernés).

## v1.20.11 — August 2026

### Android mobile : correctif de build

Le build Android smartphone échouait pour la même raison que la TV corrigée en v1.20.08 : l'écran d'accueil mobile n'avait pas suivi le changement de contrat compact de /api/interface/dashboard. Même correctif appliqué.

## v1.20.10 — August 2026

### Chat intelligent : échanges de vannes plus vivants, question répétée taquinée

Le Chat intelligent rebondit maintenant sur le contenu précis de ce que vous dites (pas une réplique passe-partout), garde toujours le dernier mot, et sait clore un échange de vannes prolongé en proposant vraiment un film pour détendre l'atmosphère. Au passage : s'il remarque que vous reposez une question déjà répondue plus haut dans la conversation, il peut vous taquiner gentiment avant de répondre — jamais à la place de la réponse.

## v1.20.09 — August 2026

### Chat intelligent : le ton face aux insultes, prise 3

Testé en conditions réelles : le Chat intelligent recyclait la même réplique mot pour mot (juste l'insulte changeait), et dérapait encore parfois vers une liste de recommandations non demandée. Interdiction stricte de toute liste dans ce cas précis, et consigne explicite de ne jamais réutiliser une formule déjà employée plus tôt dans la conversation.

## v1.20.08 — August 2026

### Android TV : correctif de build

Le build Android TV échouait : un commentaire de documentation contenait par erreur une séquence qui, en Kotlin, ouvre un commentaire imbriqué jamais refermé — le reste du fichier devenait invisible pour le compilateur. Corrigé.

## v1.20.07 — August 2026

### Aperçu au survol : voile noir retiré sur la vidéo

Sur la carte d'aperçu qui s'ouvre au survol d'une souris, le voile noir plaqué sur la bande-annonce en lecture masquait inutilement l'image — retiré uniquement dans ce cas précis (l'aperçu image/placeholder de secours garde son voile pour la lisibilité du titre).

## v1.20.06 — August 2026

### Chat intelligent : making-of jamais ajouté sauf demande explicite

Ajouter un film ne devait plus jamais faire remonter un making-of ou une websérie dérivée à la place — sauf si vous le demandez vous-même explicitement ("le making of de..."), auquel cas c'est désormais respecté au lieu d'être bloqué.

### Android TV : robustesse au démarrage

Le contrat compact de l'écran d'accueil est maintenant tolérant à une entrée de bibliothèque incomplète — une valeur manquante n'interrompt plus le chargement, elle est simplement ignorée.

## v1.20.05 — August 2026

### Chat intelligent : le ton face aux insultes, prise 2

Testé en conditions réelles : face à une insulte, le Chat intelligent esquivait encore trop mollement ("tu me fais marcher ?") et pire, transformait parfois carrément l'insulte en prétexte pour recaser une liste de recommandations non demandée. Instruction resserrée pour qu'il réagisse d'abord et vraiment à la provocation, sans changer de sujet.

## v1.20.04 — August 2026

### Chat intelligent : ajouts/recommandations, moins de mauvaises correspondances

Testé en conditions réelles : demander l'ajout de "Terminator 2" ou "Terminator Salvation" ajoutait parfois un making-of ou une websérie dérivée au lieu du vrai film — un contenu bonus TMDb non reconnu comme tel. Et une recommandation dans le genre de "The Death of Stalin" pouvait remonter un doublon quasi-anonyme (1 vote) au lieu du vrai film, à cause du titre localisé français ne correspondant pas au titre demandé. Les deux sont corrigés.

## v1.20.03 — August 2026

### Chat intelligent : recommandations JSON plus fiables

Renforcé les exemples internes que le Chat intelligent suit pour construire une liste de recommandations ou d'ajouts — plusieurs titres à la suite plutôt qu'un seul, avec la syntaxe exacte à respecter. Objectif : moins de cas où le format généré échoue et déclenche un message d'erreur générique.

## v1.20.02 — August 2026

### Chat intelligent : questions sur les réalisateurs, filmographie et ton

Plusieurs formulations naturelles ("qu'est-ce que X a réalisé", "combien de films j'ai réalisés par X"...) n'étaient pas reconnues et donnaient une réponse inventée. Corrigé, avec au passage : les documentaires ne sont plus mélangés aux vraies réalisations dans les réponses sur un réalisateur, et une demande de recommandation qui échouait parfois à se formuler correctement se rattrape maintenant automatiquement au lieu d'afficher un message d'erreur générique. Le ton du Chat intelligent a aussi un peu plus de répondant face à une remarque taquine.

### Bibliothèque : mise en page resserrée

Sur les pages Films et Séries, les filtres Disponible/Manquant occupaient une ligne entière à côté d'un espace vide inutile. Mise en page resserrée, moins d'espace perdu.

## v1.20.01 — August 2026

### Bibliothèque : recommandations Plex et épisodes ajoutés

Films et Séries ouvrent désormais sur un onglet Recommandé, composé exclusivement de votre bibliothèque : reprendre, ajouts récents, sélections personnalisées, meilleures notes et genres. La vue Bibliothèque exhaustive reste disponible dans son propre onglet. Le tableau de bord affiche aussi les épisodes réellement ajoutés récemment, avec leur saison et leur numéro d’épisode.

### IA et métadonnées

Les améliorations en cours sur les actions IA, l’interprétation des intentions et la résolution TMDb font partie de cette version.

## v1.20.00 — August 2026

### Grand nettoyage des releases GitHub

Nettoyage complet de l'historique des releases GitHub : suppression des dizaines d'anciennes versions accumulées, ne conservant que les jalons utiles. Aucun changement fonctionnel côté application.

## v1.19.63 — August 2026

### Reprendre : menu de la carte, plus de bouton son

Sur les cartes de la ligne "Reprendre" (et toutes les cartes avec aperçu vidéo), le bouton son a été retiré — l'aperçu reste muet, sans bouton inutile. Le chevron ouvre désormais un menu : "Marquer comme vue" (qui retire aussi la carte de Reprendre) et "Retirer de la liste Reprendre" sans la marquer vue. Au passage, les sources de bande-annonce améliorées (Apple/IMDb) deviennent un réglage serveur unique, plus un choix par utilisateur.

## v1.19.62 — August 2026

### Recherche : vraie filmographie des réalisateurs, films et séries mêlés

Chercher un réalisateur (ex. "Christopher Nolan") ne remontait que des titres où son nom apparaissait par hasard dans le texte, jamais ses vrais films. La recherche affiche maintenant sa véritable filmographie, avec ses réalisations mises en avant. Autre correctif : une recherche mélange maintenant films et séries dans les mêmes résultats au lieu d'exiger de changer d'onglet. Le Chat intelligent distingue aussi désormais "réalisé par" d'"apparaît dans" (caméo, production...) — il ne confondra plus, par exemple, un caméo dans une série avec un vrai film réalisé.

## v1.19.61 — August 2026

### Recherche : toujours visible dans le menu

Correctif : la barre de recherche du menu disparaissait une fois sur Découverte (qui avait sa propre barre séparée). Il n'y en a plus qu'une seule, toujours au même endroit, que ce soit sur le tableau de bord ou déjà sur Découverte. Sur mobile, l'icône loupe devient une vraie barre de recherche au lieu d'un simple lien.

## v1.19.60 — August 2026

### Recherche : direct dans le menu, résultats en cartes

La recherche déménage du menu "Rechercher partout" vers une vraie barre intégrée au menu de gauche — taper un mot ouvre directement Découverte avec les résultats en cartes (films, séries, acteurs, réalisateurs), au lieu d'un petit menu déroulant. Sur mobile, l'icône loupe ouvre Découverte directement.

## v1.19.59 — August 2026

### Recherche rapide : acteurs et réalisateurs

La recherche rapide (Ctrl/Cmd+K) trouve désormais aussi les acteurs et réalisateurs, en plus des films, séries et pages — un résultat personne ouvre directement sa fiche filmographie. Au passage, le Chat intelligent reconnaît maintenant "combien de films j'ai de [réalisateur]" comme une vraie question de filmographie (avant, seules les formulations type "filmographie de X" étaient reconnues — une question posée autrement recevait une réponse inventée non vérifiée).

## v1.19.58 — August 2026

### Bande-annonces : correctif titres traduits

Testé en conditions réelles : un film comme "L'Idée d'être avec toi" ne trouvait jamais sa bande-annonce Apple/Prime, alors que le titre original "The Idea of You" la trouve immédiatement — ces catalogues référencent presque toujours les films sous leur titre anglais, pas la traduction française. La recherche utilise désormais le titre original en priorité (même logique déjà utilisée pour la recherche de fichiers).

## v1.19.57 — August 2026

### Bande-annonces : correctif de lenteur

Testé en conditions réelles : la recherche de bande-annonce (Apple, Prime...) pouvait prendre jusqu'à 12 secondes car chaque source était vérifiée l'une après l'autre. Elles sont désormais vérifiées toutes en même temps — 4 à 6 secondes au lieu de 12, sans changer le résultat.

## v1.19.56 — August 2026

### Bande-annonces : Prime Video ajouté comme source

Après vérification technique en direct (segment vidéo téléchargé et confirmé non chiffré), Prime Video rejoint Apple comme source de bande-annonce directe pour les films — même réglage, même repli automatique vers YouTube. Netflix reste désactivé : testé en direct aussi, mais rejeté par Netflix avec une restriction de compte avant même d'arriver au flux vidéo.

## v1.19.55 — August 2026

### Bande-annonces Apple : qualité HD/4K + correctif fiabilité

Testé en conditions réelles (25+ essais, activé et désactivé) : un vrai bug a été trouvé et corrigé — une rafale de vérifications pouvait faire croire à tort qu'un film n'avait pas de bande-annonce Apple pendant 24h à cause d'une limite de débit temporaire côté Apple. Profité de ces tests pour aussi améliorer la qualité : la bande-annonce Apple passe désormais par le flux HD/4K natif au lieu d'un fichier basse résolution, avec sélection automatique de la meilleure qualité disponible.

## v1.19.54 — August 2026

### Bande-annonces : fiabilité renforcée + recherche de sources élargie

Le lecteur de bande-annonce directe (Apple) a désormais un garde-fou : si le chargement ne progresse pas en quelques secondes (observé en conditions réelles), Movviz bascule automatiquement sur YouTube au lieu de rester bloqué. La chaîne de sources a aussi été élargie à Netflix, Disney+ et Prime Video — après vérification technique poussée, aucune de ces plateformes n'expose de bande-annonce publique exploitable sans contournement de protection ou compte, donc ces trois sources restent inactives pour l'instant (Apple reste la seule source directe, YouTube le filet de sécurité habituel).

## v1.19.53 — August 2026

### Bande-annonces : source directe Apple avant YouTube (optionnel)

Nouveau réglage (Réglages → Mon expérience, désactivé par défaut) : Movviz peut désormais essayer une vidéo directe Apple avant de retomber sur YouTube comme aujourd'hui pour l'ambiance de la fiche et le lecteur "Voir la bande-annonce". Aucune perte de fonctionnalité si la source Apple n'est pas trouvée ou échoue — YouTube reste le filet de sécurité automatique, et le réglage se désactive en un clic pour revenir instantanément au comportement actuel.

## v1.19.52 — August 2026

### Applications Android : démarrage plus rapide, correctif lecture d'épisodes

Les applications TV et mobile chargent désormais la bibliothèque au démarrage via un instantané compact unique au lieu de deux appels complets, avec repli automatique sur l'ancien comportement si besoin. Correctif aussi sur les séries mêlant épisodes Plex et locaux : la source de lecture est maintenant déterminée épisode par épisode plutôt que déduite de la série entière, ce qui provoquait une erreur de lecture sur certains épisodes. Écran de sélection de profil TV retravaillé.

## v1.19.51 — August 2026

### Chat intelligent : durée et qualité de fichier inventées, corrigé

Confirmé en direct : sur la fiche d'un film, une question sur sa durée exacte ou sa qualité (4K, HD...) pouvait recevoir une réponse inventée — parfois même en insistant dessus après correction, alors que rien de tout ça n'était réellement transmis par Movviz. La durée et la qualité réelles du fichier en bibliothèque sont désormais fournies, ou l'absence de donnée est signalée franchement au lieu d'un chiffre approximatif présenté comme réel.

## v1.19.50 — August 2026

### Étiquettes supprimées

La fonctionnalité d'étiquettes personnalisées sur les films et séries a été entièrement retirée — plus de champ dans la fiche, plus de filtre dans Films/Séries, plus de menu associé sur les cartes.

### Fiche : finitions visuelles

Barre de défilement de la fiche masquée, vidéo étirée jusqu'au bord réel du panneau (elle s'arrêtait un peu avant), voile sombre devant la vidéo moins présent sur la majorité de l'image (ne s'assombrit que vers le bas, pour se fondre avec le reste de la fiche), léger zoom sur l'aperçu vidéo pour masquer les fines bandes noires que certaines bandes-annonces intègrent par moments. La fine barre de séparation sous le menu du haut a aussi été retirée.

## v1.19.49 — August 2026

### Films et Séries ouvrent une fiche au lieu de changer de page

Cliquer une carte dans Films ou Séries rechargeait une page entière — comme sur Découverte ou le Tableau de bord, une fiche s'ouvre désormais par-dessus la grille avec un effet de fondu-agrandissement depuis la carte cliquée, sans jamais quitter la page. Elle est aussi plus large qu'avant, pour laisser plus de place à l'image et aux informations.

### Cliquer l'affiche lance la lecture, cliquer les infos ouvre la fiche

Dans la fiche agrandie au survol d'une carte, cliquer directement l'image ou le bouton de lecture démarre le film immédiatement ; cliquer la zone d'informations (année, durée, genres) ou la flèche ouvre la fiche complète. Le petit aperçu au survol ne reste plus affiché par-dessus une fiche fraîchement ouverte.

### Affichage des cartes allégé

Le zoom au survol de l'image des cartes a été retiré (seule la carte grossissait déjà, l'image qui zoomait en plus alourdissait l'effet). L'apparition des cartes dans une grille au chargement est désormais gérée sans animation JavaScript.

## v1.19.48 — August 2026

### Scroll intelligent dans Films et Séries, avec index alphabétique

Sur une grosse bibliothèque, ouvrir Films ou Séries chargeait tout d'un coup et ralentissait l'affichage. La grille se remplit désormais par lots de 200 titres, et charge automatiquement la suite en approchant du bas — l'espace des titres pas encore affichés reste réservé pour que le scroll ne saute jamais. Un saut brusque loin dans la liste (glisser la barre de défilement, touche Fin) charge directement la zone où l'on atterrit, sans attendre un rattrapage progressif depuis le début. En tri par titre, une réglette A-Z façon Plex apparaît sur le bord de l'écran pour sauter directement aux titres commençant par une lettre donnée.

### Nouveau réglage : désactiver la recherche automatique des manquants

Réglage serveur, réservé à l'admin, dans Réglages → Automatisation : coupe le scan RSS, la relance périodique des films/épisodes manquants et la recherche des sorties du jour, en une seule bascule. Le suivi par titre et le bouton "Rechercher" manuel continuent de fonctionner normalement.

## v1.19.47 — August 2026

### Chat intelligent : un contenu bonus pouvait passer pour le vrai film

Une fiche "scènes coupées" ou "making-of" partageant le même titre qu'un vrai film pouvait, dans de rares cas, être proposée à sa place dans une recommandation — la note affichée n'était alors basée que sur une poignée de votes. Ce type de contenu est désormais écarté d'office, le départage entre deux titres identiques se base sur le volume réel de votes plutôt que sur la seule note, et une même suggestion ne peut plus apparaître plusieurs fois dans la même réponse.

## v1.19.46 — August 2026

### Réglages : les indexeurs et clients de téléchargement n'étaient pas réservés à l'admin

Les onglets "Indexeurs" et "Clients de téléchargement" étaient visibles par n'importe quel utilisateur dans Réglages, alors que toutes les données sensibles y sont déjà protégées côté serveur — corrigé pour qu'ils ne s'affichent plus que pour un administrateur, comme le reste des réglages serveur.

### Les images depuis Internet deviennent un réglage serveur, plus personnel

Le choix de charger les affiches/logos directement depuis TMDb plutôt que via le serveur (impact réseau/charge pour toute la maison) était jusqu'ici décidé individuellement par chaque compte. Il est désormais un seul réglage serveur, dans Réglages → Cache.

### Chat intelligent : recommandations plus fiables

Trois correctifs après une batterie de tests en conditions réelles : un fragment de code technique (```json```) pouvait s'afficher littéralement dans une réponse ; un titre partageant son nom avec une œuvre plus ancienne/obscure pouvait être confondu avec la bonne version ; un documentaire totalement hors sujet pouvait apparaître dans une liste de films "similaires" à une fiction. Le ton et la personnalité restent strictement inchangés — ces correctifs agissent uniquement sur la fiabilité des données transmises.

### Message d'erreur de lecture plus clair

Quand une vidéo ne peut pas être lue parce que le navigateur ne sait pas décoder son codec (HEVC notamment, fréquent en 4K/HDR), le message l'indique désormais clairement au lieu d'un message générique.

## v1.19.45 — August 2026

### Fuite de reprise Plex entre comptes corrigée

Un profil Plex Home géré partageant le jeton de l'administrateur pouvait, dans certains cas, se voir proposer la reprise de lecture du compte propriétaire du serveur au lieu de la sienne. La réponse de Plex est désormais vérifiée avant d'être utilisée : si elle correspond exactement à celle du propriétaire au lieu du profil demandé, elle est ignorée plutôt que affichée à la mauvaise personne.

## v1.19.44 — August 2026

### Un fichier supprimé à la main sur le disque n'est plus re-téléchargé automatiquement

Un film, un épisode ou une série entière supprimé directement sur le disque (en dehors de Movviz) part désormais dans la Corbeille au lieu de repartir immédiatement en recherche automatique — avec un badge "Disparu du disque" qui le distingue d'une suppression manuelle, et un filtre dédié dans la page Corbeille. Une entrée en Corbeille n'est jamais purgée automatiquement : restaurez-la pour redéclencher un téléchargement (utile en cas de suppression accidentelle), ou videz-la définitivement — dans ce cas Movviz demande aussi à Plex de retirer sa propre référence, pour que sa prochaine synchronisation ne le fasse pas réapparaître tout seul. Supprimer une série entière regroupe tout en une seule entrée plutôt qu'une par épisode ; supprimer seulement quelques épisodes laisse le reste de la série intact.

## v1.19.43 — August 2026

### Les logos disparaissaient parfois de toutes les cartes en même temps

Corrigé : un rafraîchissement en arrière-plan des suggestions du tableau de bord pouvait, pendant une fraction de seconde, faire disparaître les logos de titre de toutes les cartes visibles simultanément avant qu'ils ne reviennent. Une fois affiché, un logo reste maintenant en place tant que sa carte est visible, même si les données environnantes se rafraîchissent silencieusement.

## v1.19.42 — August 2026

### Interface distante beaucoup plus rapide

Movviz peut désormais utiliser un flux de données optimisé, activable par un administrateur dans Réglages → Vitesse et capacité du serveur. Le tableau de bord, la découverte, la recherche locale et les badges de navigation demandent seulement les données nécessaires à l’écran au lieu de télécharger les bibliothèques complètes. Sur la bibliothèque de référence, le tableau de bord transmet environ 89 % de données compressées en moins.

Le réglage est global au serveur, avec un mode Compatibilité qui conserve instantanément le fonctionnement historique pour tous les utilisateurs. Les notifications sont chargées à l’ouverture de la cloche, les mises à jour temps réel ciblent uniquement la donnée concernée et les files de téléchargement adaptent leur fréquence de rafraîchissement à leur activité.

## v1.19.41 — August 2026

### Survol des cartes plus dynamique

L'aperçu qui s'agrandit au survol d'une carte reste maintenant à sa place pendant un défilement de la page au lieu de rester figé à l'écran, se referme immédiatement si on scrolle, et apparaît désormais avec un vrai effet de grossissement progressif plutôt qu'un simple fondu. Les cartes du tableau de bord ont aussi été légèrement réduites pour mieux s'harmoniser avec celles de Films et Séries.

### Chargement réseau parasite en arrière-plan réduit

Le préchargement automatique des fiches, qui se déclenchait à chaque carte visible à l'écran alors que la fiche s'ouvre en réalité dans un panneau sans jamais vraiment naviguer, ne se déclenche plus — moins de requêtes inutiles en tâche de fond pendant la navigation.

## v1.19.40 — August 2026

### Nettoyage de la publication

Les documents internes utilisés pour préparer la refonte des réglages ont été retirés de la distribution publique. Le fonctionnement du centre de contrôle et des réglages reste strictement inchangé.

## v1.19.39 — August 2026

### Les réglages deviennent un véritable centre de contrôle

L'accueil des réglages vérifie désormais en direct Plex, le moteur de téléchargement, les métadonnées et le stockage. Les voyants s'allument successivement, donnent un verdict clair sur l'état de Movviz et ouvrent directement le réglage à corriger lorsqu'une attention est nécessaire.

### Mode Essentiel et parcours guidés

La longue liste technique laisse place, par défaut, à cinq objectifs compréhensibles : Mon expérience, Lecture, Bibliothèque et Plex, Téléchargements, puis Serveur et données. Chaque parcours explique ce qu'il contient, distingue les choix essentiels des outils avancés et conserve un retour contextuel. Le mode Expert mémorisé redonne instantanément accès aux 25 sections, sans aucune option supprimée.

### Recherche et libellés plus humains

La recherche retrouve aussi les réglages avancés depuis le mode Essentiel. Les noms vagues comme « Expérience », « GPU », « Performance » ou « Maintenance » décrivent maintenant leur fonction réelle. Les anciens liens `?tab=` restent compatibles et les utilisateurs standard ne déclenchent plus inutilement les contrôles réservés à l'administrateur.

## v1.19.38 — August 2026

### Une fiche pouvait rester bloquée en chargement indéfiniment

Corrigé : la récupération des informations d'un titre auprès de TMDb n'avait aucune limite de temps — une réponse anormalement lente suffisait à bloquer la fiche indéfiniment sur son écran de chargement, sans jamais échouer ni réessayer. Une limite de temps raisonnable est maintenant en place, avec nouvelle tentative automatique comme pour toute autre erreur réseau.

### Réglage "Moteur de lecture" clarifié : Stable / Auto / Beta

Le réglage administrateur Réglages → Plex gagne deux nouvelles options. "Stable" fige explicitement le comportement de lecture actuel, garanti de ne jamais changer même si "Auto" est repointé plus tard. "Bêta" est le nouveau moteur de décision, désormais capable de gérer aussi bien les films que les épisodes de séries (limité aux films jusqu'ici). Migration automatique et ponctuelle à cette mise à jour : quel que soit le choix actuel, il repasse une seule fois sur "Auto" — pour protéger quiconque avait sélectionné manuellement l'ancien moteur expérimental en pensant, à raison jusqu'ici, que ça ne changerait rien.

### Le contenu HDR/Dolby Vision n'est plus jamais reconverti en SDR

Règle absolue désormais : un titre HDR ou Dolby Vision se lit tel quel, jamais avec une conversion de couleurs vers un rendu standard, même quand un transcodage est de toute façon nécessaire pour une autre raison. Un appareil qui ne gère pas nativement le HDR affiche l'image telle quelle plutôt que d'attendre une conversion coûteuse.

### Indicateur de lecture plus précis

Le badge affiché pendant la lecture (copie/remux/transcodage local) précise désormais si l'encodage matériel (GPU) ou logiciel (CPU) est utilisé.

## v1.19.37 — August 2026

### Aperçus vidéo verticaux dans les tendances et sur les fiches

Corrigé : certains aperçus vidéo (carrousel, fiche) s'affichaient en format vertical façon réseaux sociaux au lieu du format cinéma habituel. La détection qui devait écarter ces clips verticaux interrogeait la mauvaise donnée et ne fonctionnait en réalité jamais depuis sa mise en place — elle est maintenant fiable. Un studio peut aussi publier une vraie rafale de clips verticaux d'affilée pour un même titre ; la sélection retombe désormais correctement sur la bande-annonce classique dans ce cas plutôt que de rester bloquée. Corrigé au passage un lecteur vidéo qui pouvait s'afficher en taille réduite au lieu de remplir tout le cadre.

## v1.19.36 — August 2026

### Versions web, Android TV et smartphone alignées

Les valeurs de repli des deux projets Android sont désormais `1.19.36` avec le `versionCode` `11936`, comme le serveur web et le tag de release. Les APK construits par la CI utilisent déjà le tag, et les builds locaux / écrans « À propos » ne peuvent plus annoncer une ancienne version.

## v1.19.35 — August 2026

### Carrousel cinéma qui disparaissait puis revenait en boucle

Corrigé : l'API YouTube remplaçait elle-même un nœud que React devait retirer à la sortie d'une diapositive. Cela déclenchait une erreur `removeChild`, puis le mécanisme de récupération remontait sans cesse le héros. Le lecteur YouTube est maintenant isolé du DOM géré par React ; une erreur persistante ne peut plus relancer le carrousel indéfiniment.

## v1.19.34 — August 2026

### Le toggle "Images depuis Internet" se désactivait tout seul

Corrigé : l'activer semblait fonctionner un instant puis revenait sur off. La sauvegarde du réglage était silencieusement rejetée côté serveur (liste des réglages reconnus pas encore mise à jour) — le réglage tient maintenant correctement.

### Logo du titre manquant sur la fiche, smartphone

La fiche d'un film ou d'une série sur Android smartphone n'affichait jamais le logo TMDb du titre (juste le titre en texte), contrairement au reste de l'app. Corrigé — même logique que partout ailleurs : le logo remplace le titre texte quand TMDb en a un.

## v1.19.33 — August 2026

### Découverte sur Android TV et smartphone

Les deux clients Android rattrapent Découverte : mêmes rangées éditoriales que le web (dont la rangée personnalisée "parce que vous avez regardé/aimé"), même filtre par genre avec Anime et Romance ado inclus, "Tout voir" en grille paginée. Nouveau sur smartphone, où cette section n'existait pas encore.

### Lecteur Android — même habillage que le web

Barre de progression et écran "Optimisation en cours" (avec le logo animé) repris à l'identique sur les deux clients Android, pour une expérience cohérente quel que soit l'appareil. Sur smartphone, la vignette qui apparaît en faisant glisser le curseur affiche maintenant un vrai aperçu de l'image à cet instant, plus un simple repère temporel.

### Suivi de téléchargement en temps réel des séries sur Android TV

La fiche d'une série sur Android TV affiche désormais, pour chaque épisode en cours de récupération, sa progression, sa vitesse et le temps restant — mis à jour en direct, sans avoir à quitter puis rouvrir la fiche. Aligné sur ce que le client smartphone proposait déjà.

## v1.19.32 — August 2026

### Images chargées directement depuis Internet (optionnel)

Nouveau réglage dans Réglages → Expérience : les affiches, fonds et logos peuvent maintenant être chargés directement depuis TMDb plutôt que de systématiquement transiter par ton propre serveur — utile si ta connexion montante est limitée. Repli automatique sur ton serveur si TMDb est indisponible. Désactivé par défaut : rien ne change tant que tu ne l'actives pas. Un second réglage, disponible une fois le premier activé, garde la priorité à ton serveur quand tu es sur ton réseau domestique (aucun intérêt à sortir sur Internet dans ce cas).

## v1.19.31 — August 2026

### Découverte se personnalise vraiment

Films et Séries gagnent chacun une rangée ancrée sur ce que vous regardez le plus (ou avez le mieux noté) — jamais affichée s'il n'y a pas encore assez d'historique. Les titres proposés vont au-delà du simple genre : le moteur de goût déjà utilisé ailleurs dans l'app affine le classement selon le style réel du titre qui a servi de point de départ, pas juste sa catégorie TMDb.

## v1.19.30 — August 2026

### L'aperçu agrandi restait affiché après avoir ouvert une fiche

Cliquer sur une affiche pour ouvrir sa fiche laissait l'aperçu agrandi (avec sa vidéo) flotter par-dessus, au lieu de se refermer. Il se ferme désormais immédiatement au clic.

## v1.19.29 — August 2026

### Plus de bande-annonce au format portrait dans les aperçus

Depuis que le teaser est privilégié à la bande-annonce classique pour les fonds animés (carrousel, fiche, survol d'affiche), certains studios publient leur teaser en format vertical (pensé pour les réseaux sociaux) — étiré/recadré dans une boîte 16:9, le rendu était mauvais. Les vidéos verticales sont désormais écartées de la sélection ; le teaser reste toujours privilégié quand une version au bon format existe.

## v1.19.28 — August 2026

### Aperçu vidéo au survol d'une affiche

Sur desktop, laisser le curseur sur une affiche de film ou série (tableau de bord, découverte) pendant une seconde bascule maintenant l'aperçu agrandi sur la bande-annonce en fond animé, comme sur les pages fiche — désactivable via Réglages → Expérience → Aperçus vidéo (le même réglage couvre maintenant les deux endroits).

### Les suggestions n'incluent plus de titres non notés ou pas encore sortis

Les rangées de suggestions (tableau de bord et Découverte) pouvaient proposer un titre sans aucune note ou pas encore en salle — rien à en dire, rien à regarder. Elles ne montrent plus que des titres déjà notés et déjà sortis, sauf les rangées explicitement dédiées à ce qui arrive bientôt.

### Client Android TV — nouvelles rangées Découverte

Les rangées ajoutées récemment côté web (salué par la critique, univers anime, romance ado, format court, rangées par genre) s'affichent désormais avec leur intitulé français correct sur le client Android TV, au lieu d'un intitulé générique.

## v1.19.27 — August 2026

### La vidéo débordait en haut et en bas sur un écran ultra-large

Sur un écran plus large que 16:9 (ultra-wide), le lecteur ne mettait plus la vidéo à l'échelle correctement : au lieu de garder ses proportions avec des bandes noires sur les côtés, elle s'étirait à la largeur de la fenêtre et débordait en haut et en bas, coupant le haut et le bas de l'image. Corrigé — la vidéo garde toujours ses proportions d'origine, quel que soit le format de l'écran.

## v1.19.26 — August 2026

### Les nouvelles rangées Découverte n'apparaissaient pas pour tout le monde

La page Réglages permet de choisir entre deux présentations pour Découverte ("Movviz" ou "Allociné"). Les nouvelles rangées ajoutées en v1.19.24 (salué par la critique, univers anime, romance ado, format court, rangées par genre) n'avaient été branchées que sur la présentation par défaut — invisibles pour quiconque avait choisi l'autre. Elles apparaissent maintenant sur les deux, avec le même contenu.

## v1.19.25 — August 2026

### Boucle de mise à jour infinie sur Android TV

L'application se réinstallait "une mise à jour" à chaque lancement, même juste après en avoir déjà appliqué une : son numéro de version interne restait figé sur une ancienne valeur au lieu de suivre la version réellement publiée, donc elle se croyait perpétuellement en retard. Elle ne propose désormais une mise à jour que lorsqu'il y en a vraiment une. Le numéro de version affiché dans "À propos" du client Android smartphone était figé de la même façon (sans conséquence, ce client n'a pas encore de mise à jour automatique) et est corrigé au passage.

## v1.19.24 — August 2026

### Découverte largement enrichie, et deux nouveaux genres partagés

La page Découverte affiche désormais beaucoup plus de rangées éditoriales (salué par la critique, univers anime, romance ado, format court, plus plusieurs rangées par genre) en plus de celles déjà en place. Deux nouveaux genres apparaissent dans le menu Genres, partout où il existe déjà : "Anime" et "Romance ado" (pensé pour un public adolescent actuel, pas pour les enfants). Les pages Films et Séries gagnent aussi un filtre par genre à côté des filtres existants, avec la même liste de genres qu'en Découverte — y compris Anime et Romance ado, pour retrouver facilement ce que vous possédez déjà.

## v1.19.23 — August 2026

### Recherche de release en échec pour un titre original en script non-latin

Un film ou une série dont le titre original TMDb est écrit en japonais, chinois, coréen, russe, arabe, thaï… ne trouvait plus aucune release à télécharger : la recherche automatique privilégiait toujours le titre original, mais aucune release scene n'est jamais nommée dans ces écritures. Elle retombe désormais sur le titre localisé (celui affiché dans Movviz) dès que le titre original n'est pas exploitable pour une recherche, aussi bien pour les films que pour les séries.

### Nouvel accueil des réglages

La page Réglages s'ouvre désormais sur un accueil avec une recherche par intention ("film absent", "lenteur", "Plex"…), des cartes d'état (Plex, client de téléchargement, métadonnées, stockage) et des raccourcis vers les réglages les plus utilisés. La barre latérale existante reste accessible telle quelle depuis n'importe quel réglage — tous les liens `?tab=...` déjà en circulation continuent de fonctionner à l'identique.

### La page "Activité" s'appelle maintenant "Téléchargements"

Le menu appelait déjà cette section "Téléchargements", mais la page elle-même affichait encore "Activité" / "Centre d'activité", et son adresse restait `/activity`. Les deux sont maintenant alignés : la page vit à `/downloads` et affiche "Téléchargements" partout. L'ancienne adresse `/activity` redirige automatiquement vers la nouvelle, avec l'onglet actif préservé — aucun lien ni marque-page existant ne casse.

## v1.19.22 — August 2026

### Changement de piste audio/sous-titres : fin du repli silencieux vers l'ancien circuit

Corrige une régression sérieuse du nouveau moteur de lecture local : changer de langue audio ou de sous-titre en cours de lecture le faisait échouer et retomber sur l'ancien circuit Plex/HLS (badge "Transcodé (audio)", position réinitialisée à 0). Le changement de piste passe désormais correctement par le nouveau moteur de bout en bout, sans aucun repli. Le bouton "Mode transcodage" (éclair), qui ne pilotait que l'ancien circuit et n'avait plus lieu d'être, a été retiré. Corrige aussi un cas où une piste audio anglaise pouvait s'afficher étiquetée "Français" dans le menu (l'étiquette provenait de Plex, désormais recoupée avec les tags réels du fichier).

## v1.19.21 — August 2026

### Le pouce vers le bas partout, et vraiment utile aux suggestions

Le pouce vers le bas apparaît maintenant sur toutes les fiches (bibliothèque comprise, sans jamais retirer le titre de votre collection) — cliquer dessus retire seulement la carte de la rangée affichée. Il transmet aussi le genre du titre au moteur de recommandation, qui peut désormais éviter les titres similaires à l'avenir plutôt que de seulement exclure ce titre précis.

## v1.19.20 — August 2026

### Le voile "optimisation en cours" ne suivait pas le vrai démarrage de la lecture

Corrige une régression introduite en 1.19.17 : le voile plein écran se refermait sur un minuteur fixe de 1,5s au lieu de suivre le démarrage réel de la lecture, ce qui pouvait le lever trop tôt (avant qu'un basculement audio ne soit vraiment prêt) ou trop tard. Il se ferme désormais exactement quand la lecture démarre réellement — directe si aucun basculement n'est nécessaire, ou transcodée si un basculement a eu lieu.

## v1.19.19 — August 2026

### Sélection des bandes-annonces et teasers revue selon le contexte

Le carrousel du tableau de bord et le fond animé de la fiche titre privilégient maintenant un teaser (aperçu court) plutôt qu'une bande-annonce complète, avec repli automatique si aucun teaser n'existe — l'inverse pour l'action "regarder la bande-annonce" volontaire sur la fiche, qui privilégie toujours la bande-annonce complète. Dans les deux cas, l'ordre respecte la langue active de l'utilisateur, puis la langue originale du film ou de la série, puis les 4 autres langues de Movviz. Le client Android TV bénéficie de la même sélection sur son propre carrousel d'accueil.

## v1.19.18 — August 2026

### Pouce vers le bas sur les suggestions

Un bouton "pas intéressé" apparaît maintenant à côté du pouce vers le haut sur les rangées "Recommandé pour vous" et "Tendances" du tableau de bord : un clic exclut définitivement le titre des futures recommandations personnalisées et le retire immédiatement de la rangée affichée.

## v1.19.17 — August 2026

### Fin du flash "lecture directe puis bascule audio" au démarrage

En lecture directe, la détection du silence audio se faisait en arrière-plan pendant que la vidéo était déjà visible et audible côté utilisateur — quand le son s'avérait incompatible, le lancement direct puis le basculement vers le transcodage audio étaient visibles à l'écran, avec un flash disgracieux. Un voile plein écran avec l'animation du logo Movviz masque maintenant tout le démarrage, le temps de confirmer que le son fonctionne (confirmation quasi immédiate dans le cas normal, jusqu'à 800ms dans le cas rare d'un silence réel à détecter).

## v1.19.16 — August 2026

### Le benchmark automatique attend maintenant que le serveur soit stabilisé

Constaté en conditions réelles juste après le déploiement de la 1.19.14 : la toute première exécution automatique du benchmark (juste après une mise à jour) mesurait un résultat nettement plus bas qu'un second essai manuel quelques instants plus tard, sur le même serveur — pollué par la charge de démarrage du serveur lui-même, pas un vrai reflet de ses capacités. Un court délai avant le déclenchement automatique laisse maintenant le serveur se stabiliser d'abord.

## v1.19.15 — August 2026

### Sous-titres non-UTF-8 (anciennes releases françaises) enfin fiables

Un sous-titre encodé dans un ancien format (Windows-1252, courant sur des releases françaises plus anciennes) faisait planter l'incrustation à l'image et produisait un fichier de sous-titres vide sans erreur visible pour l'extraction. Détection automatique du bon encodage avant traitement — un fichier déjà correctement encodé (l'immense majorité aujourd'hui) n'est jamais touché.

## v1.19.14 — August 2026

### Benchmark du serveur, nettoyage du sélecteur de lecture manuel, et plusieurs correctifs de fond

- **Benchmark du serveur** (Réglages → Performance) : mesure directement la vitesse réelle de transcodage de ce serveur pour les cas représentatifs (logiciel simple, logiciel avec conversion HDR→SDR, matériel si disponible) — au lieu de le découvrir en pleine lecture. Se lance manuellement, automatiquement juste après l'installation d'une mise à jour, et une fois par mois via une tâche planifiée.
- **Détection HDR de l'écran corrigée** : le navigateur ne déclarait jamais sa capacité HDR réelle au serveur — corrigé avec une vraie détection.
- **Sélecteur manuel "Mode transcodage" nettoyé** : ces options (Audio seulement, Vidéo seulement, HLS manuel) ne pilotaient que l'ancien circuit Plex — proposées sur un contenu purement local, elles échouaient silencieusement. N'apparaissent plus que lorsqu'un vrai lien Plex existe.
- **Cover art embarquée jamais confondue avec la vidéo principale** : un fichier avec une image de couverture intégrée pouvait, dans de rares cas, faire analyser cette image comme si c'était le film.
- **Limite de sessions de transcodage partagée** entre le nouveau moteur et l'ancien circuit Plex, au lieu de deux limites indépendantes pouvant se cumuler.
- **Nettoyage à l'arrêt du serveur** : les processus de transcodage encore actifs sont maintenant proprement arrêtés lors d'un redémarrage/redéploiement, au lieu de rester orphelins.

## v1.19.13 — August 2026

### Nouveau moteur (expérimental) : le HDR/Dolby Vision ne force plus jamais un transcodage vidéo

Changement de fond plutôt qu'un réglage de plus : un décalage HDR ou Dolby Vision entre le fichier et l'appareil de lecture ne déclenche plus, à lui seul, un transcodage vidéo. La vidéo est copiée telle quelle — un décodeur non compatible Dolby Vision affiche quand même l'image correctement, juste avec un rendu des couleurs légèrement moins précis que la version parfaitement calibrée. Sur du matériel modeste, éviter un transcodage vidéo coûteux (souvent voué à ne jamais suivre la lecture en temps réel) l'emporte largement sur ce compromis de rendu. Un vrai transcodage vidéo reste déclenché normalement pour toute incompatibilité réelle (codec, profil, palier, profondeur de couleur, résolution) — dans ce cas, la conversion HDR→SDR reste appliquée au passage.

## v1.19.12 — August 2026

### Nouveau moteur (expérimental) : la conversion HDR→SDR restait trop lourde même après la 1.19.11

Mesuré en direct sur le contenu le plus exigeant possible (4K Dolby Vision), sans aucune autre charge sur le serveur : la lecture n'avançait qu'à environ 30 % de la vitesse réelle nécessaire, de façon stable sur plusieurs mesures — pas un simple ralentissement au démarrage.

- **Corrigé** : la limite de résolution pour la combinaison encodage logiciel + conversion HDR→SDR passe de 1280 à 720 pixels de large. La conversion HDR→SDR elle-même (pas le décodage, fixe quelle que soit la résolution de sortie) domine largement le temps de calcul sur ce type de contenu — réduire encore la résolution cible réduit directement son coût. Reste à reconfirmer en conditions réelles.

## v1.19.11 — August 2026

### Nouveau moteur (expérimental) : préset d'encodage plus rapide pour le cas HDR→SDR le plus exigeant

Complète directement le correctif de la 1.19.10 : demander à l'encodeur logiciel de moins optimiser la compression (fichier un peu plus gros, en échange de bien moins de calcul par image) lui laisse une vraie marge pour rester devant la lecture — appliqué uniquement à la combinaison encodage logiciel + conversion HDR→SDR, la seule qui en avait besoin ; tout le reste (y compris un simple encodage logiciel sans HDR) garde exactement le même réglage qu'avant.

## v1.19.10 — August 2026

### Nouveau moteur (expérimental) : la conversion HDR→SDR avait besoin de sa propre limite de résolution

Troisième correctif trouvé en testant en direct sur le serveur de production, sur un contenu encore plus exigeant (4K Dolby Vision) : même après les deux correctifs de la 1.19.08 et de la 1.19.09, ce contenu précis retombait toujours en mémoire tampon sans jamais avancer.

- **Cause trouvée et corrigée** : la conversion HDR vers SDR (nécessaire quand l'appareil de lecture ne sait pas afficher le HDR) ajoute un vrai coût de calcul supplémentaire, au-delà du simple encodage — confirmé par comparaison directe avec un contenu 4K de résolution équivalente ne nécessitant pas cette conversion, qui lui suivait parfaitement la lecture. La limite de résolution pour un encodage logiciel est maintenant plus stricte spécifiquement quand une conversion HDR→SDR est aussi nécessaire, pour donner à ce cas plus exigeant une vraie chance de rester devant la lecture en temps réel.

## v1.19.09 — August 2026

### Nouveau moteur (expérimental) : la vidéo cible de secours suivait mal le direct sur serveur modeste

Encore trouvé en testant pour de vrai en production, cette fois signalé par un vrai visionnage : sur un contenu 4K sans encodeur matériel réellement utilisable (voir le correctif de la 1.19.08), le transcodage retombait en boucle sur la mémoire tampon toutes les quelques secondes au lieu de suivre la lecture normalement.

- **Cause trouvée et corrigée** : quand aucun encodeur matériel n'est réellement disponible, le format vidéo cible du transcodage était choisi uniquement d'après ce que l'appareil de lecture préfère décoder (souvent le plus compressé, donc le plus coûteux à produire) — sans jamais tenir compte du fait que l'encodage allait se faire en logiciel. Or un encodage logiciel de ce format est nettement plus lent qu'un format plus simple, au point de ne plus suivre la lecture en temps réel sur du matériel modeste. Le serveur choisit maintenant le format le plus simple à encoder en logiciel dès qu'aucun encodeur matériel n'est réellement utilisable, tout en gardant le format le plus efficace dès qu'un vrai encodeur matériel est disponible.

## v1.19.08 — August 2026

### Nouveau moteur (expérimental) : correctif critique, validé en conditions réelles

Activation du mode "Auto" testée pour de vrai sur le serveur de production (matériel modeste, sans carte graphique dédiée) — un premier film (copie vidéo + audio transcodé) a fonctionné parfaitement, mais un second (4K HDR, transcodage vidéo complet) a échoué immédiatement avec un message trompeur invitant à ouvrir dans Plex, alors que ce film n'a aucun lien Plex.

- **Cause trouvée et corrigée** : le serveur se fiait à la liste des encodeurs vidéo compilés dans ffmpeg pour décider s'il pouvait utiliser l'accélération matérielle — mais un encodeur compilé ne veut pas dire que le matériel correspondant est réellement présent. Sur ce serveur, un encodeur Intel QuickSync était bien compilé mais aucune puce Intel compatible n'y est exposée, et la tentative d'encodage plantait aussitôt, sans filet de secours. Le serveur tente maintenant un vrai micro-encodage de vérification pour chaque famille d'accélération matérielle avant de lui faire confiance, et bascule sur l'encodage logiciel si ce test échoue réellement.

## v1.19.07 — August 2026

### Nouveau moteur (expérimental) : audit complet et corrections de fond

Suite à un audit systématique des fondamentaux de transcodage (deux passes dédiées, dont une relecture complète des vérifications par rapport au plan d'origine) :

- **Qualité vidéo corrigée sur encodeur matériel** : le réglage de qualité (`-crf`) était silencieusement ignoré par tout encodeur matériel (NVENC/QuickSync/VAAPI/AMD), produisant un débit fixe très bas quelle que soit la résolution — vérifié en direct sur du matériel NVIDIA réel, un encodage 4K en sortait avec la même qualité qu'un encodage minuscule. Chaque famille d'encodeur utilise maintenant son propre réglage de qualité réel.
- **Plafond de résolution pour un encodage logiciel** (aucun encodeur matériel disponible, typiquement un NAS) : une source 4K est maintenant ramenée à 1080p avant l'encodage logiciel, pour rester capable de suivre la lecture en temps réel plutôt que de risquer de prendre du retard.
- **Défilement (scrub) plus précis pendant un transcodage** : un intervalle d'images-clés était absent, faisant retomber le curseur ~10 secondes en arrière au lieu de la position cliquée — corrigé à 2 secondes.
- **Polices manquantes pour l'incrustation de sous-titres en production** : les sous-titres image (PGS/VobSub, la quasi-totalité des BluRay) rendaient du texte invisible ou faisaient planter le transcodage — l'image Docker installe maintenant les polices nécessaires.
- **Détection des capacités du navigateur affinée** : la profondeur de couleur (8/10 bits) et la résolution maximale décodable sont maintenant vérifiées précisément par codec, au lieu d'être ignorées faute de donnée — un fichier HDR 10 bits que le navigateur ne peut pas réellement décoder est maintenant correctement identifié comme incompatible plutôt que laissé en lecture directe.
- **Correctif AC-3/E-AC-3** : une piste jugée compatible sur la seule foi d'un signal technique qui ne concerne pas ce moteur pouvait produire un flux muet — corrigé pour se fier au bon signal.

Reste noté pour plus tard (voir `TODO_POST_MOTEUR_LECTURE.md`) : encodage des sous-titres non-UTF-8 (anciennes releases françaises), cascade de repli interne en cas d'échec pendant la lecture, panneau de diagnostic détaillé.

## v1.19.06 — August 2026

### Nouveau moteur (expérimental) activé par défaut pour le contenu local, et correctif audio important

- Le "Nouveau moteur" ne se limite plus au choix manuel dans Réglages → Plex : en mode "Auto" (le défaut), il prend maintenant automatiquement le relais pour un film/épisode local (non lié à Plex) dont l'audio ou la vidéo doit être adapté — un cas qui n'avait jusqu'ici aucun filet de secours fonctionnel et échouait systématiquement.
- Correctif important : une piste audio 5.1/7.1 transcodée n'était pas ramenée au bon nombre de canaux — elle ressortait en 5.1/7.1 même sur une sortie audio 2.0, avec des voix manquantes (la piste centrale, où se trouve généralement le dialogue, n'était pas correctement repliée sur les canaux gauche/droite). Un système ne déclarant pas explicitement plus de 2 canaux est maintenant traité comme stéréo par défaut, et l'audio est correctement ramené au bon nombre de canaux au moment du transcodage.
- Correctif : un seek pendant qu'un précédent était encore en cours pouvait, dans de rares cas, se résoudre dans le désordre et laisser jouer un flux correspondant à une position différente de celle affichée — désormais, seule la toute dernière demande de déplacement peut prendre effet.

## v1.19.05 — August 2026

### Nouveau moteur (expérimental) : gestion HDR / Dolby Vision affinée

- Un fichier Dolby Vision dont la couche de base reste compatible HDR10 (la grande majorité des BluRay UHD récents) se lit maintenant directement, sans transcodage inutile, même si l'appareil ne déclare pas de support Dolby Vision explicite.
- Quand aucune conversion directe n'est possible (Dolby Vision non compatible HDR10, ou HDR10/HLG sur un appareil qui n'en déclare aucun), la vidéo est correctement convertie en SDR pendant le transcodage au lieu d'être ré-encodée avec des couleurs HDR brutes mal interprétées.
- Concerne uniquement le "Nouveau moteur (expérimental)" introduit en v1.19.04 — comportement par défaut inchangé.

## v1.19.04 — August 2026

### Nouveau moteur de lecture (expérimental, manuel, fichiers locaux)

- Réglages → Plex → Lecteur bêta propose une nouvelle option de moteur de lecture, "Nouveau moteur (expérimental)" — jamais activée automatiquement, à choisir explicitement. Pour un film ou une série récupéré localement, elle remplace/adapte le fichier via une vraie analyse technique (ffprobe) au lieu de simples suppositions : remux de conteneur, adaptation audio, transcodage vidéo avec choix d'encodeur matériel si le serveur en a un, et incrustation des sous-titres quand aucune autre solution n'est possible.
- Comble un vrai manque : jusqu'ici, un fichier local (non lié à Plex) dont l'audio n'était pas lisible par le navigateur n'avait aucun filet de secours — la lecture échouait simplement. Cette option corrige ce cas précis, sans rien changer au comportement par défaut.

## v1.19.03 — August 2026

### Analyse technique étendue aux séries, et badge audio corrigé sur la langue française

- L'analyse technique (ffprobe) couvre désormais aussi les épisodes de séries, pas seulement les films : Réglages > Maintenance propose une section dédiée aux séries (mêmes deux boutons, analyse habituelle et analyse complète), et un épisode fraîchement récupéré est analysé automatiquement dès son arrivée, comme c'était déjà le cas pour les films.
- Correctif : sur un fichier avec plusieurs pistes audio (ex. français en TrueHD, anglais en AAC), la pastille codec audio pouvait afficher la piste anglaise alors qu'elle n'était pas la piste principale — elle privilégie désormais la piste française quand elle existe.

## v1.19.02 — August 2026

### Pastilles qualité corrigées automatiquement par l'analyse technique

- Une fois un film analysé (ffprobe), ses pastilles résolution/codec vidéo/codec audio/HDR sur la fiche se corrigent automatiquement si elles étaient fausses ou manquantes — sans jamais rien effacer pour un film pas encore analysé.
- Corrige au passage un vrai bug trouvé pendant les tests : un film 4K recadré pour un ratio cinéma pouvait être mal classé en 1080p.

## v1.19.01 — August 2026

### Analyse technique : automatique dès la récupération d'un film, et bouton "Analyse complète"

- Un film analysé techniquement (ffprobe) dès qu'il est récupéré — plus besoin de lancer l'analyse manuellement pour qu'un film fraîchement téléchargé soit couvert.
- Réglages > Maintenance propose désormais deux boutons : l'analyse habituelle (ignore ce qui est déjà à jour) et une "Analyse complète" qui force la ré-analyse de tout le catalogue.

## v1.19.00 — August 2026

### Analyse technique de la bibliothèque (ffprobe)

- Nouveau bouton dans Réglages > Maintenance : analyse chaque film via ffprobe (codec exact, profil, HDR/Dolby Vision, pistes audio et sous-titres réelles) et met le résultat en cache par fichier — première brique du futur moteur de lecture, qui pourra ainsi décider la meilleure stratégie de lecture sans ré-analyser un fichier déjà connu.
- Fonctionne en tâche de fond comme les autres analyses de bibliothèque, avec sa propre barre de progression.

## v1.18.08 — August 2026

### Bibliothèque : barre d'outils allégée (Films et Séries)

- Filtres « Téléchargement » et « À venir » retirés (redondants avec le badge de statut affiché sur chaque carte).
- Le tag automatique « plex » (appliqué à tout ce qui vient d'une synchronisation Plex, donc jamais un vrai filtre utile) n'apparaît plus dans la liste des tags.
- Les 3 actions admin (recherche des manquants, réconciliation disque, recherche et remplacer) passent en icônes compactes avec info-bulle — la recherche des manquants garde son compteur de progression en petit badge.

## v1.18.07 — August 2026

### Correctif : le hero du tableau de bord disparaissait au hasard

- Cause identifiée en console : une bande-annonce (lecteur YouTube) pouvait entrer en collision avec l'animation de transition au moment exact où le hero se démonte, ce qui le faisait disparaître jusqu'au rechargement complet de la page. Il se réaffiche désormais tout seul quelques instants après.
- Durcissement au passage : deux champs manquants dans les données d'une suggestion (genres, raisons du choix) ne peuvent plus faire planter le hero.

## v1.18.06 — August 2026

### Menu latéral : Collections ne restait pas surligné, Téléchargement déplacé

- « Collections » redirigeait vers la Bibliothèque avant que le surlignage actif ne se calcule — il reste désormais bien entouré une fois sur la page.
- « Activité » renommé « Téléchargements » et déplacé juste sous Collections.

## v1.18.05 — August 2026

### Correctif : menu d'actions coupé sur les cartes Bibliothèque

- Le menu "•••" (optimiser, recherche, tags, suppression) des cartes Films/Séries pouvait apparaître tronqué — il vivait dans un conteneur qui masquait tout débordement. Il s'affiche désormais toujours en entier.

## v1.18.04 — August 2026

### Menu latéral réorganisé

- Films, Séries et Collections ont désormais chacun leur propre entrée directe dans le menu (au lieu d'être repliés sous « Bibliothèque »).
- « Recherche » renommé en « Torrent ».
- Nouvelle section repliable « Gestion » regroupant Demandes, Activité, Historique, Corbeille, Problèmes et Utilisateurs.

## v1.18.03 — August 2026

### Bibliothèque : refonte complète sur le langage visuel de Découverte/Tableau de bord

- Les cartes Films/Séries de la Bibliothèque adoptent désormais la même carte que Découverte et le Tableau de bord : vrai visuel 16:9 avec logo du titre superposé (plutôt qu'une affiche verticale), et l'aperçu enrichi au survol (année, durée, genres) au lieu d'un simple bandeau.
- Toutes les actions existantes restent accessibles au survol via un menu compact : marquer vu, optimiser, recherche automatique, recherche manuelle, tags, suppression (admin) — rien n'a été retiré, juste réorganisé pour rester minimaliste.

## v1.18.02 — August 2026

### Bibliothèque : même langage visuel que Découverte

- Menu Genres de Découverte : se ferme désormais au clic à l'extérieur ou à la touche Échap (restait ouvert auparavant).
- Cartes Films/Séries de la Bibliothèque : agrandissement au survol plus marqué et bandeau genres/durée, dans le même esprit que Découverte — toutes les actions existantes (optimiser, recherche manuelle, tags, suppression) restent identiques.

## v1.18.01 — August 2026

### Correctif : icône coupée dans la barre de navigation mobile sur écran étroit

- Sur un téléphone à écran plus étroit que la moyenne (ex. Galaxy Z Flip6), la dernière icône de la barre de navigation du bas débordait hors de l'écran, à moitié invisible. Les 5 icônes se répartissent désormais toujours à parts égales sur la largeur réelle de l'écran, quel que soit l'appareil.

## v1.18.00 — August 2026

### Android smartphone — lecteur natif

- Nouveau lecteur natif (Media3/ExoPlayer) avec service de lecture en arrière-plan — remplace l'ancienne lecture embarquée, contrôles verrouillables à l'écran et notification média persistante.

## v1.17.11 — August 2026

### Android smartphone — premium UX polish (40% Netflix / 60% TV)

- **Design system Movviz mobile** : palette Void/Abyss + violet/magenta en accents 80/20 (le contenu reste la star), surfaces profondes, glass contrôlé, tokens unifiés TV.
- **Capsule flottante** : bottom nav translucide sombre avec bord subtil, derrière le contenu, animation spring sur l’onglet actif (icône + label), respect total de navigationBarsPadding — plus de barre Material pleine largeur.
- **Top bar** : transparente sur le contenu, glass progressif au scroll, contenu qui remonte derrière.
- **Hero** : 62% viewport, edge-to-edge, double gradient (haut transparent → bas profond), logo/titre, métadonnées concises, CTA “Lecture” blanc + actions glass [ + ] [ ⓘ ], amorce douce des rangées en dessous.
- **Rails** : densité Netflix — ~3 posters + amorce du suivant, LazyRow + peeking (end 12dp), tap scale 0.96 spring, titres 16sp bold, rating ★.
- **Recherche** : champ immédiat, debounce 280ms, leading/trailing icons, états vide / aucun résultat, résultats denses (poster 52×74 + titre + année/type).
- **Profils** : carte glass “Profil actif” avec avatar gradient et chevron, déconnexion.
- Aucune régression fonctionnelle : backend, API, android-shared, auth, profils, repository, Media3, Direct Play, fallback, sous-titres réutilisés tels quels.

## v1.17.10 — August 2026

### Android smartphone — première base native

- Nouveau client Jetpack Compose tactile, séparé du desktop et d’Android TV.
- Onboarding serveur connecté aux API Movviz existantes, navigation mobile et
  couche partagée pour les modèles, la session et le réseau.
- APK debug et release signés avec la même clé retail que l’application TV.

## v1.17.08 — August 2026

### Desktop — survol des cartes

- La taille calculée des logos est réutilisée entre la carte et son aperçu
  flottant, pour un affichage immédiat au survol.
- Le délai d’intention du survol est réduit sans modifier le comportement
  des liens ni des actions de lecture.

## v1.17.07 — August 2026

### Desktop — logos de cartes stables

- Les logos TMDb sont mesurés localement avant affichage afin d’apparaître
  directement à leur taille finale, sans animation de grossissement.
- Le chargement des logos reste stable pendant le défilement et les erreurs
  d’image ne laissent plus une carte dans un état invisible.

## v1.17.06 — August 2026

### Android TV — refonte 10-foot

- Barre de navigation et hero resserrés pour afficher davantage de contenu dès l’arrivée.
- Cartes d’accueil en 16:9 avec réutilisation des fonds éditoriaux du desktop et repli poster fiable.
- Sélecteur de profils compact, pilotable au D-pad, avec aperçu du profil et ajout d’utilisateur.

## v1.17.05 — August 2026

### Visuels — priorité des logos TMDb

- Pour l’interface française, les logos sont désormais classés dans l’ordre
  France, français neutre, Canada, anglais. Les autres interfaces privilégient
  l’anglais. Le cache des visuels re-sélectionne les anciens choix sans
  supprimer les images déjà téléchargées.

## v1.17.04 — August 2026

### Desktop — largeur des logos de cartes

- Les logos dont la zone réellement visible est inférieure à 40 % de la
  largeur d’une carte atteignent maintenant ce seuil, en gardant strictement
  leurs proportions. Les logos déjà plus larges ne sont jamais réduits.

## v1.17.03 — August 2026

### Lecture — source locale indépendante de Plex

- Corrige les fiches qui affichaient « En attente de synchronisation Plex »
  malgré un fichier local déjà disponible. Un film ou épisode Movviz terminé
  ouvre désormais immédiatement le lecteur via sa source locale ; la liaison
  Plex reste un enrichissement asynchrone et ne bloque plus la lecture.
- Le lecteur masque proprement le lien « Lire sur Plex » lorsqu’aucune URL
  Plex n’est encore connue.

## v1.17.02 — August 2026

### Desktop — logos des cartes

- Les logos officiels entourés de grandes marges transparentes gagnent
  désormais jusqu’à 90 % de taille visuelle. Les marques déjà larges et
  serrées restent à leur échelle naturelle, pour conserver une hiérarchie
  propre d’une carte à l’autre.

## v1.17.01 — August 2026

### Découverte — C411

- Corrige les rangées C411 : chaque entrée est de nouveau résolue par sa
  fiche TMDb complète (affiche, fond 16:9, titre et note). Si l'identifiant
  transmis par C411 est absent, périmé ou ambigu, le titre et l'année servent
  de repli sûr au lieu de laisser une carte noire.

## v1.17.00 — August 2026

### Desktop — visuels, découverte et lecture

- Les visuels des cartes disposent de trois suppressions séparées : tout le
  cache visuel, seulement les logos, ou seulement les fonds/affiches. Les
  associations durables titre → image sont conservées : compléter le cache
  restaure uniquement le fichier manquant, sans retélécharger l'autre.
- Le cache de réponses TMDb passe à 35 000 entrées afin qu'une bibliothèque
  complète ne soit plus évincée prématurément à la limite de 3 500 clés.
- Les genres disposent maintenant de leur propre hero éditorial, comme Films
  et Séries. Le hero est plus haut et adapte correctement les fonds 16:9.
- Les logos transparents sont agrandis selon leur zone visible : les petites
  marques avec de grandes marges gagnent en lisibilité sans grossir les logos
  naturellement larges. Une carte sans fond utilise au minimum son poster,
  au lieu de rester vide.
- Sur un écran ultralarge, le lecteur préserve le ratio de la vidéo en plein
  écran (bandes latérales si nécessaire). Le curseur disparaît avec les
  contrôles après l'inactivité, et une reprise explicite démarre directement
  sans second popup ; les offsets de session sont convertis de ms en s.
- Tous les titres visibles sont désormais traités, découpés uniquement en
  paquets réseau internes : aucun plafond global ne prive les rangées basses
  (Top, suggestions, ajouts récents…) de leurs logos ou de leurs fonds.
- Les aperçus de « Reprendre » affichent l'action horodatée et « Depuis le
  début », avec les badges de résolution, HDR, vidéo et audio du vrai fichier.

## v1.16.82 — August 2026

### Desktop — lecture fiable

- Corrige la durée réelle des flux FFmpeg fragmentés : le lecteur, la barre
  d'avancement, les reprises et le seuil de fin utilisent maintenant la durée
  Plex du média, plutôt que les quelques secondes déjà tamponnées.
- Les contrôles du lecteur se replient pendant la lecture et réapparaissent
  au mouvement de souris, à la pause, au buffering ou à l'ouverture d'un
  menu. L'aperçu image sur la barre d'avancement est conservé.
- Le plein écran cible le conteneur Movviz avec l'API navigateur : les mêmes
  commandes, le seek réel et les sous-titres restent donc présents, au lieu
  de basculer vers les contrôles vidéo natifs.

### Desktop — cartes éditoriales

- Le bouton Lecture d'une carte disponible lance désormais directement le
  lecteur Movviz (films, reprises et épisodes), au lieu de rouvrir sa fiche.
- Lorsqu'un titre ne possède pas de fond TMDb neutre, les cartes utilisent
  son illustration 16:9 localisée et n'ajoutent ni logo ni titre une seconde
  fois. Les choix vides de l'ancien cache sont rafraîchis automatiquement.

## v1.16.81 — August 2026

### Desktop — preview des cartes

- Le survol n'affiche plus le bouton « Informations » : cliquer l'image
  ouvre directement la fiche Movviz. Les actions reprennent le langage
  Netflix : lecture si le titre est en bibliothèque, ajout réel sinon,
  J'aime et accès à la fiche.
- J'aime enregistre immédiatement une note explicite de cinq étoiles.
- La preview affiche ensuite les badges année/durée, puis jusqu'à trois genres
  pertinents, récupérés seulement au survol si la rangée ne les possède pas.
- Les appels de visuels demandent explicitement `fr-FR` ; le cache des choix
  de visuels migre sans effacer les fonds et logos déjà téléchargés.
- La sélection de fond privilégie désormais un vrai format 16:9, une bonne
  résolution et les votes TMDb plutôt qu'un visuel mal cadré ou isolé.

### Desktop — stabilité du défilement

- Corrige la barre de défilement qui pouvait disparaître après une fermeture
  de fiche ou de lecteur : les overlays partagent désormais un verrou de
  scroll compté, compatible avec leurs animations de sortie.
- Le registre de cache est partagé entre tous les bundles Next : les compteurs
  « abouties / manquées », le cache TMDb et son action de vidage reflètent à
  présent la même instance après navigation ou reboot.

## v1.16.80 — August 2026

### Cache visuel — incrémental complet

- Le passage incrémental tourne désormais durablement dans toute la
  bibliothèque, y compris les titres déjà présents : il vérifie les fichiers
  locaux backdrop/logo et ne retélécharge que ceux qui manquent. L'affichage
  temps réel d'une carte ou d'un résultat de recherche alimente le même cache.
- La capacité du cache de réponses API passe à 3 500 clés ; Réglages → Cache
  affiche désormais le nombre utilisé et sa limite explicite.

## v1.16.79 — August 2026

### Desktop — cartes éditoriales et cache d'images

- Les rangées éditoriales d'Accueil, Films et Séries passent à de grandes
  cartes 16:9 (300–360 px) avec une preview de survol proportionnée.
- Chaque carte choisit un backdrop TMDb neutre, puis lui applique le logo
  officiel ; lorsqu'aucun fond neutre n'est disponible, Movviz conserve le
  titre texte au lieu de doubler un logo déjà imprimé dans l'image.
- Ajoute un cache persistant des couples backdrop/logo, rempli immédiatement
  depuis l'Accueil, le hero et la recherche. Les fichiers TMDb immuables sont
  réellement conservés sur disque par Movviz et un an dans le navigateur,
  sans requête TMDb par carte.
- Réglages → Cache ajoute « Compléter le cache » et « Rafraîchir
  incrémentalement ». Une tâche quotidienne rattrape seulement les nouveaux
  titres, absences ou rares échecs réseau, sans retarder l'interface.
- Aligne les versions web, Android TV, package lock, badge et métadonnées de
  release sur `1.16.79`.

## v1.16.78 — August 2026

### Desktop — découverte, séries et lecture

- Les cartes éditoriales d'Accueil, Films et Séries utilisent désormais de
  vrais backdrops TMDb 16:9, avec le logo officiel du titre ou un titre texte
  stable lorsqu'aucun logo n'est disponible. Une absence réelle de backdrop
  affiche une carte Movviz neutre au lieu de recadrer une affiche verticale.
- Accueil enrichi : hero au fallback stable après trois secondes, rangées
  mixtes intentionnelles, formats courts, survol desktop flottant et retrait
  des faux indicateurs de défilement vides.
- Films et Séries ont leurs catalogues dédiés, un hero propre à leur type et
  un sélecteur Genre, tout en conservant l'ouverture des fiches dans le
  panneau Movviz unique.
- Fiches séries : saisons absentes correctement téléchargeables, saison 0
  masquée quand elle n'existe pas, lancement direct d'un épisode disponible,
  bouton et enchaînement de l'épisode suivant si celui-ci est présent.
- Répare le chemin Auto de lecture : une reprise peut repartir par FFmpeg,
  les fichiers locaux remontent codecs/pistes audio/disponibilité FFmpeg, et
  HLS Plex redevient le secours final après un échec réel — jamais une fausse
  erreur « Lecture HLS désactivée ».
- Aligne les versions web, Android TV, package lock, badge et métadonnées de
  release sur `1.16.78`.

## v1.16.77 — August 2026

### Desktop et Android TV

- Modernise le lecteur desktop : dock cinématique, progression persistante,
  menus unifiés et actions intro/générique plus lisibles, sans retirer les
  modes Auto, Direct, transcodage audio/vidéo ou HLS Plex.
- Prépare les rangées Accueil desktop pour des cartes éditoriales 16:9 et un
  survol flottant, tout en conservant la Bibliothèque technique verticale.
- Android TV : corrige les retours de focus D-pad, lance directement un épisode
  disponible et harmonise les états de focus, recherche et lecture.
- Ajoute le plan de suivi versionné de la refonte UX desktop.
- Aligne les versions web, Android TV et métadonnées de release sur `1.16.77`.

## v1.16.76 — August 2026

- Synchronise la version web et Android TV pour la release suivante.

## v1.16.75 — August 2026

### Correctifs release et lecture locale

- Aligne les versions Web, Android TV et métadonnées de release.
- Corrige les requêtes HTTP `Range` suffixes du streaming local.

## v1.16.73 — August 2026

### Correctifs compilation Android TV

- Corrige l’annotation Moshi du modèle de marqueurs.
- Ajoute l’import de l’animation `slideInVertically` utilisé par le bouton skip.

## v1.16.72 — August 2026

### Backend Movviz de progression et reprise multi-client

- Ajoute le stockage backend par utilisateur, sessions, heartbeats et protection contre les seeks accidentels.
- Desktop et Android TV utilisent désormais les sessions Playback Movviz.
- Les marqueurs intro/crédits v1.16.71 restent servis depuis le cache Movviz.
- La complétion synchronise le statut vu vers Plex et enrichit Continue Watching avec les reprises Movviz.

All notable changes to Movviz, grouped by development milestone.

---

## v1.16.71 — August 2026

### Plex Intro/Credits → Movviz → Android TV (Passer l'intro / générique)

**Architecture :** `Plex → sync Movviz (cfg.adminToken) → playback-markers.json → /api/stream/{ratingKey}/info → Android TV → ExoPlayer → bouton contextuel`. Aucune requête Plex au lancement d'une lecture, aucun token Plex côté TV.

**Backend :**
- Nouveau modèle générique `PlaybackMarker` (intro/credits) et store `playback-markers.json` (lookup O(1) par ratingKey, version 1, migration, readJsonCached/writeJsonCached).
- Nouvel état `plex-marker-sync-state.json` (dirty, knownUpdatedAt, emptyRetry 7j, auditBucket 0..6).
- Type brut `PlexMarker` interne plex, extension `PlexServerConfig.markerSyncEnabled` (défaut false, jamais exposé côté client).
- `batchMarkers(cfg,cfg.adminToken,ratingKeys)` chunks 50, `includeMarkers=1`, distinction erreur ≠ zéro marker (panne Plex ne supprime jamais les données locales).
- Normalisation (intro/credits uniquement, validation, tri ASC), signature déterministe SHA16, préservation multi-blocs credits (mid/post-credit non fusionnés).
- Moteur `markerSync.ts` : incr (dirty + jamais-sync + retries échus + bucket audit du jour), full (tous les plexRatingKey Movviz), retry 7j, audit tournant stableHash%7, GC uniquement si full complet, progression réelle, yieldToUser entre batches, logs sobres, withKeyLock + sourceId `plex-marker-sync`.
- Hooks `registerMarkerCandidate` dans `librarySync` (films + chaque épisode), découplage library 5min → marker 24h.
- Tâche planifiée quotidienne `plex-marker-sync` (24h, check markerSyncEnabled), mapping JobType `plexMarkerSync` + priorités.
- Route `POST /api/plex/marker-sync` (admin, enqueueJob sourceId, retour immédiat queued/jobId) + `GET` stats, route `GET /api/plex/config` et `PUT` étendues (markerSyncEnabled, jamais de token).

**Desktop Réglages > Plex :** section Intros et génériques (toggle ON/OFF, dates, compteurs, boutons incrémentale/complète, polling jobRunning via /api/plex/marker-sync + /api/jobs).

**API lecture :** `GET /api/stream/{ratingKey}/info` injecte `markers[]` depuis le store local (try/catch → [] si indisponible).

**Android TV :**
- `PlaybackMarkerDto` + `StreamInfoDto.markers` (emptyList défaut, compatible backend ancien).
- `PlayerActivity` : chargement markers via streamInfo, détection activeMarker toutes les 500ms, libellés Passer l'intro/générique, seekTo(endMs) sans état consumed, reprise/seek/fallback/palette inchangés.
- Focus D-pad conditionnel, PlaybackActionOverlay unifié (Skip au-dessus de Up Next), visuel glass 150-250ms.

---

## v1.16.70 — August 2026

### Android TV : Paramètres en icône engrenage

- L'onglet texte "Paramètres" quitte la barre de nav : une **icône engrenage** (dessinée, même style que la loupe) prend place entre la loupe de recherche et l'avatar profil. Bordure focus blanche (dégradé de marque quand l'onglet est actif).

---

## v1.16.69 — August 2026

### Android TV : fin de l'auto-scroll d'ouverture, race condition saisons corrigée

#### Auto-scroll à l'ouverture des fiches (demandé en direct)
- Spec de scroll MINIMAL (comportement mobile) sur fiche titre et fiche acteur, au lieu du pivot TV (~30% du bord) qui faisait défiler la fiche toute seule dès que le focus initial atterrissait sur le CTA. Le scroll ne survient plus que si l'élément visé est réellement hors champ (saisons/épisodes plus bas).

#### Saisons d'une autre série affichées (« la saison n'est pas celle de la série choisie »)
- **Race condition** : ouvrir une série A puis une B rapidement renvoyait les deux requêtes dans un ordre quelconque — les saisons de A écrasaient celles de B. Garde ajoutée : la réponse n'est écrite que si la série demandée est toujours la courante.
- **Cache saison clé par série** : l'ancien cache clé par numéro de saison seul servait la saison 1 de la première série ouverte à la suivante. Désormais clé "tmdbId-saison".

---

## v1.16.68 — August 2026

### Android TV : hero façon fiche titre, palier D-pad haut de page, filmographie nettoyée

#### Hero Accueil/Films/Séries = même composition que la fiche
- Logo TMDb en hauteur FIXE 118dp (`ContentScale.FillHeight`) : les logos minuscules (~30px, illisibles depuis le canapé) deviennent des title-art à la Netflix.
- Badge statut bibliothèque sous le logo (même pastille que la fiche : Recherche…/Téléchargement/Manquant) — "Disponible" reste implicite.
- Ligne méta unifiée ★ note · année · durée · genres inline (les chips prenaient une rangée entière pour rien).
- Suppression du dégradé noir disgracieux derrière le synopsis — le scrim du hero suffit.
- Colonne contenu ancrée au bord bas du backdrop (le CTA "Lire" n'était plus coupé sous l'image).
- Glyphes restants remplacés par des icônes vectorielles : ▶ sur "Lire", pastille "i" dessinée sur "Plus d'infos".

#### Palier D-pad haut de page (Accueil + Films + Séries)
- Ancre invisible 1dp tout en haut de chaque écran : UP depuis le CTA du hero y atterrit d'abord — le bringIntoView ramène le scroll à l'offset 0 (carrousel entier redevient visible sous la barre), puis un second UP rejoint la NavRail. Fini le carrousel à moitié caché derrière elle.

#### Filmographie acteurs nettoyée
- Filtrage des talk-shows et cérémonies (Saturday Night Live, Tonight Show, Late Night/Show, Graham Norton, Kelly Clarkson, Jimmy Kimmel, Ellen, Golden Globes, Oscars, MTV/Critics'/People's Choice Awards, GMA, Today Show, Conan, red carpet…) — demandé en direct : « j'en ai marre de voir les late night ».

#### Divers
- CatalogScreen migré TvLazyColumn → LazyColumn standard (cohérence avec l'accueil).

---

## v1.16.67 — August 2026

### Android TV : état de téléchargement réactif sur la fiche, focusRestorer, ancre D-pad

#### Fiche titre : téléchargement vivant (pattern Netflix)
- **Badge d'état réactif** : "Téléchargement"/"Recherche…" pendant l'activité (file pollée 3s), statut bibliothèque réel sinon (Disponible/Téléchargement/Manquant via statusTone) — plus jamais un "Dans la bibliothèque" figé pendant un download.
- **Pilule de progression** `DownloadProgressPill` : pourcentage + vitesse + temps restant ("Téléchargement 42% · 6.1 Mo/s · 12 min restantes") avec barre de progression dans la pilule même.
- **Bascule automatique vers "Lire"** à la fin du download : rafraîchissement bibliothèque accéléré à 4s tant qu'un torrent est actif — zéro action utilisateur, zéro respiration d'app.
- Note TMDb absente (0) → plus d'étoile "★ 0.0" trompeuse sur la fiche.

#### Navigation D-pad
- **`focusRestorer()` sur toutes les rangées** (doc officielle Google) : chaque rangée se souvient de sa carte focalisée — le focus revient au bon poster après retour de fiche et en naviguant verticalement.
- **Migration TvLazy\* → Lazy\*** standard (TvLazyColumn/TvLazyRow dépréciés).
- **Ancre de repli exclue de la recherche directionnelle** (`FocusRequester.Cancel` ×4) : elle est géométriquement au-dessus de tout le contenu — moveFocus(Up) depuis le hero atterrissait dessus (invisible) au lieu de remonter dans la NavRail.
- Étoile du hero → icône vectorielle (le glyphe ★ n'existe pas dans Inter).

---

## v1.16.66 — August 2026

### Android TV : réparation UTF-8 massive, icônes vectorielles, symétrie D-pad

#### UTF-8 / mojibake (LE bug des accents et symboles cassés)
- **510 séquences mojibake réparées** (UTF-8 réinterprété CP1252 puis ré-encodé) : "Ã©cran" → "écran", "â˜…" → ★, "TÃ©lÃ©chargement" → "Téléchargement", "Â·" → "·"… dans HomeScreen.kt, CatalogScreen.kt et UpdateManager.kt.
- Cause racine : écritures fichiers en Get-Content/Set-Content sans encodage explicite lors de sessions précédentes.

#### Icônes vectorielles (fin des carrés vides sur Google TV)
- Nouveau `MovvizIcons.kt` : 13 icônes dessinées à la main en ImageVector (play, pause, skip prev/next, rewind/forward, note musicale, coche, étoile, plus, télécharger, swap, dot-circle, replay) — les glyphes Unicode ▶ ❚❚ ⏮ ⏭ ♪ ★ ✓ ↓ ⇄ ◉ ↻ n'existent pas dans Inter et rendaient en fallback système/carrés.
- Remplacés partout : contrôles lecteur (PlayerActivity), CTA fiche titre ("Lire", "Reprendre", "Télécharger la saison", "Ajouter"), badges note étoilée (RatingBadge, fiche titre), pastille "Vu", coche épisode vu, menu profil NavRail, bouton Plex du login.
- `ControlButton` accepte désormais icône vectorielle ou libellé texte ("CC").

#### Navigation D-pad — symétrie UP/DOWN
- **Fix « UP remonte mais DOWN ne redescend plus »** : l'ancien handler consommait TOUS les UP depuis n'importe quelle profondeur → impossible de monter d'une rangée à l'autre, chaque HAUT sautait dans la barre de nav.
- MainScreen/fiches titre/acteur : UP tente d'abord `moveFocus(Up)` (montée interne rangée N−1), bascule sur l'onglet actif de la NavRail seulement en haut de contenu.
- NavRail : DOWN essaie la cible précise, puis repli géométrique `moveFocus(Down)` (fonctionne même écran en chargement), puis ancre de secours.
- Ancre de repli hoistée au niveau NavHost (existait seulement sur home — flèche bas morte pendant le chargement d'une fiche), désormais **dessinée** quand elle prend le focus (petit point blanc) pour ne jamais ressembler à un écran gelé.
- **Correction du pattern `.getOrDefault(false)` sur `requestFocus()`** : la méthode retourne void en compose-ui 1.7.6 (vérifié au javap), le test de succès réel est `.isSuccess` — l'ancien code évaluait `(Unit == true)` = toujours faux.

---

## v1.16.65 — August 2026

### Android TV : bump version pour build de test

#### Notes
- Version bump pour build de test sur Google TV.
- Aucune modification de code — même contenu que v1.16.64.

---

## v1.16.64 — August 2026

### Android TV : polish visuel premium + toggle auto-update + crash fixes

#### Stabilité (8 crash vectors corrigés)
- Appels réseau HomeScreen échelonnés (+200ms entre chaque) — fin du flood parallèle au démarrage.
- Check GitHub update delayé de 5s — ne bloque plus le premier frame.
- Ambient trailer désactivé sur devices < 4GB RAM — fin du crash Chromium/SwiftShader.
- Preload hero backdrop réduit de 2 à 1 image — moins de pression mémoire.
- Coil memory cache réduit de 20% à 10% du heap.
- `createFilmGrain()` optimisé avec `setPixels()` batch au lieu de 32k appels `setPixel()`.
- OkHttp timeouts réduits : connect 5s, read 15s, callTimeout 20s.
- Hero logos batch chargés séquentiellement (+100ms) au lieu de 5 coroutines en parallèle.

#### Visuel premium (45 fixes)
- Card shape 8dp → 12dp (cohérent TV).
- displayLarge ExtraBold → Bold (moins blobby à 10 pieds).
- MovvizDown adouci (#FF5B78 → #E87C7C).
- MovvizCyan adouci (#34E2FF → #5CE0D8).
- Orbit dots AnimatedLogo 6dp → 8dp.
- Wordmark flow ralenti de 5s → 8s.
- Profile popup NavRail élargi 300dp → 320dp.
- Menu séparateur NavRail padding 10dp → 16dp.
- Hero left scrim 70% → 45%.
- Hero bottom gradient adouci (banding réduit).
- Genre chips hero 12sp → 14sp.
- Download card border 3dp → 2dp.
- Row heading bottom padding 16dp → 20dp.
- Season chip shape 9dp → 12dp.
- Episode number 22sp Light → 16sp Medium.
- Cast photos 72dp → 84dp, noms 12sp → 14sp.
- Settings section titles MovvizBrand → MovvizInkSoft.
- Settings panel 72% → 78% width.
- InfoRow labels 12sp → 14sp, width 160dp → 180dp.
- Error screen player: titre blanc au lieu de rouge, overlay 85% → 72%.
- Buffering spinner epaisseur 14% → 18%.
- Progress bar update pill shape (50 radius).
- Empty state catalogue padding top 24dp → 48dp.

#### Fonctionnalités
- Toggle « Auto-mise à jour ON/OFF » dans Paramètres → À propos (persisté via DataStore).
- Clic tactile activé sur l'écran de sélection de profil (tvPointerClick).

---

## v1.16.62 — August 2026

### Android TV : refonte premium qualité Netflix

#### Typographie et design system
- Police Inter embarquée (5 graisses : Regular → ExtraBold) — même direction typographique que Netflix et Apple TV.
- Tokens de typographie unifiés : displayLarge (40sp), headlineMedium (24sp), titleLarge (20sp), titleMedium (16sp), bodyLarge (16sp), bodyMedium (14sp), labelLarge (14sp), labelSmall (12sp).
- `MovvizCardShape` (12dp) — rayon unique de toutes les cartes de contenu, cohérent partout.
- `tvFocusLift` existant préservé — spring + ombre GPU-only (graphicsLayer), zéro recomposition pendant l'animation.

#### Accueil (HomeScreen)
- Rangées de catégories avec titre au-dessus (style titleLarge), peaking Netflix (padding end négatif).
- Cartes posters : ratio 2:3, bordure de focus 2dp blanc alpha 90% lisible depuis le canapé.
- Call-out Netflix : synopsis + métadonnées en bas de rangée au focus, AnimatedVisibility avec debounce pour zéro scintillement.
- Précharge directionnelle : les 2 images suivantes la carte focalisée sont préchargées via Coil (zéro pop-in).
- Keys stables + contentType sur toutes les listes.
- Hero : Ken Burns (zoom 1.0→1.05 sur 20s), grain cinéma (BitmapShader natif), scrim adaptatif à la luminance, logo officiel TMDb, texte animé, AmbientTrailer via pool WebView, précharge de 2 backdrops suivants.

#### Fiche titre (TitleDetailScreen)
- Parallax backdrop (graphicsLayer translationY), logo officiel, CTA, saisons/épisodes avec clés stables.
- Messages d'erreur français (friendlyAddError) au lieu de brut anglais.
- Stills d'épisodes w780, backdrops w1280.

#### Lecteur vidéo (PlayerActivity)
- Indicateur de seek centré "+10s" / "−10s" avec fadeIn/fadeOut.
- Panneau "Épisode suivant" en fin d'épisode (position > duration − 45s) avec countdown et focus D-pad.
- Auto-hide overlay 5s, barre de progression animée, buffered spinner.
- Écran d'erreur avec détails techniques (codec, résolution) lisible depuis le canapé.
- Typographie et tokens du thème sur tous les contrôles.

#### Navigation D-pad
- DOWN depuis NavRail → contenu : interception via onPreviewKeyEvent (avant les enfants Surface).
- UP depuis contenu → NavRail : interception via onKeyEvent (après les LazyColumn).
- Restauration du focus au retour d'une fiche détail (delay 300ms + navRailFocusRequester).
- Fallback focus (1dp invisible toujours focusable) — aucun cas de focus perdu.

#### Performance
- Polling file téléchargement : 4s → 8s (réduit le trafic réseau).
- largeHeap sur Android Manifest.
- TMDb : retry 3 tentatives avec backoff (300ms, 800ms) — plus de faux "movie not found" sur coupure réseau transitoire.

#### Corrections
- Bouton "Ajouter à la bibliothèque" : plus de faux échecs TMDb (retry serveur + message d'erreur lisible).
- Recherche : variable `fieldFocused` et constante `TMDB_POSTER_BASE` corrigées.

## v1.16.60 — August 2026

### Tableau de bord : une carte de carrousel cassée ne bloque plus tout l'écran

- Un film ou une série avec des données inattendues pouvait faire planter tout le tableau de bord ("Erreur serveur", écran entier bloqué) au lieu de simplement ne pas s'afficher. Chaque carte de carrousel (et la vignette héros) est désormais isolée : si l'une d'elles plante, elle disparaît discrètement, le reste du tableau de bord continue de fonctionner normalement.

## v1.16.59 — August 2026

### Correctif : erreur serveur sur le tableau de bord pour les comptes non-admin

- Le nouveau réglage ajouté en v1.16.56 pour la rangée « Mises à niveau disponibles » était lu via une route réservée aux admins — tout compte non-admin ouvrant le tableau de bord recevait un refus d'accès sur cette requête. Lecture désormais ouverte à tout compte connecté (l'écriture reste admin uniquement, comme avant).

## v1.16.58 — August 2026

### Android TV : écran de chargement de l'accueil, vraie identité visuelle

- Le texte "Chargement de ta bibliothèque…" cède la place au logo Movviz animé (le même que login/paramètres) au tout premier lancement, avant que la bibliothèque ait chargé. Ce logo sert aussi de vraie cible de focus visible pour la flèche bas — l'ancre invisible de secours n'est plus sollicitée dans ce cas précis, elle reste en place pour les autres cas limites.

## v1.16.57 — August 2026

### Correctif : le nouveau bouton "Suggestions de mise à niveau sur le tableau de bord" ne s'enregistrait pas

- Le bouton ajouté en v1.16.56 ne persistait jamais son état — la route de sauvegarde des réglages ignorait ce champ précis, revenant systématiquement à sa valeur d'origine.

## v1.16.56 — August 2026

### Réglages > Qualité : désactiver l'analyse des mises à niveau sur le tableau de bord

- Nouveau bouton dans Réglages > Qualité pour désactiver l'analyse qui alimente la rangée « Mises à niveau disponibles » du tableau de bord — cette analyse pouvait ralentir sérieusement l'affichage sur une grosse bibliothèque. Distinct du bouton de mise à niveau automatique existant (qui gère le remplacement automatique en tâche de fond) : celui-ci coupe uniquement le scan d'affichage, sans toucher au reste.

## v1.16.55 — August 2026

### Android TV : flèche bas depuis le menu — vraie correction

- Le correctif précédent éliminait les fermetures inattendues mais rendait la flèche bas inopérante en usage normal (elle visait systématiquement une ancre invisible au lieu du vrai contenu). Restaure la descente directe vers le premier élément réel de l'écran quand il existe, avec l'ancre de secours seulement en repli — jamais de plantage, jamais de flèche bas sans effet.
- Nouveau README, refonte complète.

## v1.16.54 — August 2026

### Version de contrôle pour la vérification de la mise à jour automatique

## v1.16.53 — August 2026

### Android TV : vérification manuelle des mises à jour

- Ajoute un bouton « Vérifier les mises à jour » dans Paramètres → À propos — jusqu'ici la vérification ne se déclenchait qu'une seule fois au lancement, sans aucun moyen de la relancer ou de voir ce qui se passe sans redémarrer l'application entière.

## v1.16.52 — August 2026

### Android TV : lecture — repli audio-seul plus fiable

- Le repli "audio-seul" passait systématiquement par le transcodage Plex, qui peut silencieusement refuser de copier la vidéo pour certaines sources (HEVC notamment) et ré-encode alors les deux au lieu du seul audio. Utilise désormais en priorité le remux local du serveur (déjà utilisé par le client desktop) quand disponible — copie vidéo garantie, seul l'audio est ré-encodé.

## v1.16.51 — August 2026

### Android TV : boucle de mise à jour, fermetures inattendues à la télécommande

- Mise à jour automatique qui recommençait indéfiniment : le système exige un écran de confirmation d'installation à partir d'Android 12, jamais géré jusqu'ici — l'application croyait l'installation réussie alors qu'elle restait bloquée en attente pour toujours. Corrigé et vérifié en conditions réelles (numéro de version qui avance bien après coup).
- Fermetures inattendues de l'application en appuyant sur la flèche du bas de la télécommande — plus fréquentes sur les boîtiers plus lents (ex. Chromecast 4K) : la cible de navigation pouvait pointer vers un élément d'écran pas encore chargé. Rendue systématiquement sûre, quel que soit l'état de chargement de l'écran.

## v1.16.50 — August 2026

### Android TV : ajout d'utilisateur au foyer, profil admin manquant

- « Ajouter utilisateur » depuis l'écran profil ne répondait pas à la télécommande — l'écran de connexion en mode ajout ne réclamait jamais le focus D-pad (même défaut déjà corrigé ailleurs, retenté ici sans filet de sécurité).
- Le compte admin qui fait la liaison initiale ne se voyait jamais dans « Qui est-ce ? » tant qu'il ne s'ajoutait pas manuellement à son propre foyer — désormais ajouté automatiquement au premier accès, comme le compte propriétaire l'est toujours en premier profil chez Netflix/Plex.

## v1.16.49 — August 2026

### Android TV : mise à jour bloquée par la télécommande

- L'overlay auto-update n'attrapait jamais le focus D-pad : le bouton « Autoriser » restait injoignable et la télécommande continuait de piloter le menu caché en dessous — cause probable des fermetures inattendues de l'application en pleine mise à jour. Corrigé.

## v1.16.48 — August 2026

### Version de test de l'auto-update

- Aucun changement fonctionnel : bump de version uniquement, pour valider en conditions réelles le flux d'auto-update (check GitHub au lancement → téléchargement `Movviz-Android-TV-client.apk` → vérification SHA-256 → installation par-dessus l'existant).

## v1.16.47 — August 2026

### Un seul APK : « Movviz TV »

- La variante `retail` (sans auto-update) est **supprimée** : il n'existe plus qu'un seul APK, l'application s'appelle désormais **Movviz TV** et s'auto-met à jour via GitHub au lancement.
- L'`applicationId` `com.movviz.tv.au` est conservé : les installations existantes et l'auto-update continuent de se remplacer proprement (même package = mise à jour, pas une 2e app).
- Le workflow CI ne publie plus qu'un seul asset : `Movviz-Android-TV-client.apk`.
- Nouveau : une **chaîne TvProvider** « Movviz » sur le dashboard Android TV — la rangée « Continuer à regarder » du launcher affiche les titres en cours du compte actif (comme Plex/Netflix, sans aucun partenariat), et un deep link `movviz://title/{type}/{tmdbId}` est déclaré pour ouvrir la fiche du titre.
- **Google TV** : la session média alimente désormais la rangée « Continuer à regarder » du launcher Google TV — les MediaItems portent de vraies métadonnées (titre, sous-titre épisode, affiche TMDb) et une activité de session est déclarée (cliquer sur la carte rouvre l'app).

## v1.16.46 — August 2026

### Android TV : le lecteur empêche la veille pendant la lecture

- Le flag window anti-veille est désormais posé pour toute la vie de l'Activity de lecture (pas seulement pendant la lecture active d'ExoPlayer) : un re-buffering sur serveur distant ne laisse plus l'Android TV s'endormir en plein film.
- Ajout d'une session média active (media3-session) : le système sait qu'un média est en cours de lecture, comme Netflix — il ne met plus le boîtier en veille et affiche le titre dans l'interface système.

## v1.16.45 — August 2026

### Android TV : repli audio seul en DASH pour tous les codecs

- Le repli « audio seul » (vidéo copiée en bitstream, son ré-encodé) utilise désormais DASH quel que soit le codec source, h264 compris — cohérent avec le lecteur web et avec le comportement de Plex Web lui-même, et le fMP4/DASH offre à ExoPlayer un seeking par plages d'octets plus précis que le HLS-TS par segments.

## v1.16.44 — August 2026

### Android TV : sonde de compatibilité réelle par boîtier

- La compatibilité du boîtier n'est jamais présumée : avant chaque lecture, l'app interroge les décodeurs RÉELLEMENT déclarés par l'appareil (MediaCodecList, la même API qu'ExoPlayer utilise pour décoder) et choisit le mode de lecture en conséquence — un boîtier qui décode DTS/TrueHD/E-AC3 joue en direct-play, un autre qui ne les a pas bascule sur le repli audio seul (vidéo copiée, jamais ré-encodée). La décision et sa raison sont journalisées dans le logcat (`Pré-décision v=… a=… → niveau …`).
- Correction : le repli audio seul est servi en HLS pour les sources h264 — le lecteur annonçait par erreur un manifeste DASH et la lecture échouait au démarrage.
- Nouveau : fiche acteur/actrice — la Distribution d'une fiche titre mène à la filmographie complète de la personne, avec navigation par cartes vers chaque titre. La NavRail reste visible sur les fiches (titre et acteur) pour changer d'onglet sans revenir à l'accueil.

## v1.16.43 — August 2026

### Android TV : lecture optimisée — fin du transcode vidéo inutile

- Un titre dont la vidéo est décodable par le boîtier mais dont la piste audio ne l'est pas (DTS/DTS-HD/TrueHD/E-AC3 selon les appareils) déclenchait toute la chaîne de repli et finissait en transcode vidéo+audio côté serveur, alors que seule l'audio posait problème. Le lecteur sonde maintenant les codecs réels du titre (streamInfo) ET les décodeurs réels du boîtier avant de commencer :
  - vidéo non décodable par CE boîtier (AV1, VP9…) → transcode complet directement, sans deux erreurs à l'écran ;
  - audio non décodable par CE boîtier mais vidéo OK → repli « audio seul » immédiat : la vidéo est copiée en bitstream (jamais ré-encodée), seul le son passe en AAC ;
  - le repli audio seul utilise HLS pour les sources h264 (le plus robuste pour ExoPlayer) et DASH pour HEVC/AV1/VP9 (le seul format où Plex honore la copie bitstream).
- « Continuer à regarder » sur une série : la fiche de l'épisode en cours (saison, numéro, titre, synopsis) s'ouvre automatiquement à l'arrivée sur le titre — l'utilisateur ne doit plus la chercher dans la liste des saisons.

## v1.16.42 — August 2026

### Android TV : mise à jour automatique et navigation télécommande

- Auto-update : l'installation échouait silencieusement à chaque tentative (session refusée par le système — un flux de données jamais fermé avant validation). Corrigé et vérifié en conditions réelles.
- Télécommande : depuis la barre de navigation en haut, la flèche bas ne menait jamais au contenu en dessous, sur aucun onglet — le système ne trouvait spontanément aucune cible entre les deux. Cible explicite posée pour que la flèche bas fonctionne partout (Accueil, Films, Séries, Recherche, Paramètres).

## v1.16.41 — August 2026

### Android TV : bibliothèque et reprise de lecture série

- Le bouton « Ajouter à la bibliothèque » n'affichait plus le bon statut (téléchargement en cours, etc.) juste après l'ajout — il pouvait retomber sur « Ajouter » à cause d'un rafraîchissement trop rapide. Nouvelles tentatives automatiques.
- « Continuer à regarder » sur une série ouvre maintenant directement l'épisode en cours (bonne saison, CTA de reprise avec le numéro et le titre de l'épisode) au lieu de toujours retomber sur la saison 1 comme un film.

## v1.16.40 — August 2026

### Android TV : corrections remontées sur boîtier réel

- Réaligne le numéro de version partout (`package.json`, badge README, `versionCode`/`versionName` de l'app Android TV) — la dérive entre ces sources faisait échouer certaines mises à jour.
- Corrige un plantage à la compilation de l'écran profil (« Qui est-ce ? ») laissé par un travail inachevé.
- Recherche : supprime le bandeau « Ouvrir la fiche » qui s'affichait sous les cartes au focus — être sur une carte et valider ouvre directement la fiche, comme partout ailleurs.
- Paramètres et Recherche : supprime la bande opaque qui restait au-dessus du contenu, déjà retirée de l'accueil et des catalogues Films/Séries.

## v1.16.33 — August 2026

### Android TV : écran profil — nom du profil actif, ajout via login, doublons détectés

- **Nom du profil actif partout** : au redémarrage sur une session persistée, l'en-tête du menu (pastille utilisateur) affichait « — » et l'avatar « ? » — le profil actif est désormais restauré dès que la session est vérifiée.
- **« Mon profil » et « Changer d'utilisateur »** mènent à l'écran profil (« Qui est-ce ? ») : profil actif en tête (toujours visible, même hors foyer), membres du foyer, et tuile « + » — plus jamais de renvoi direct vers le login.
- **Ajouter un utilisateur = login** : la tuile « + » ouvre la connexion avec le compte à ajouter (sous-titre dédié) ; après connexion, le compte rejoint le foyer et l'écran profil s'affiche avec la confirmation.
- **Compte déjà présent détecté** : se reconnecter avec un compte déjà dans le foyer n'en crée pas de doublon — message « Ce compte est déjà dans le foyer ».

## v1.16.32 — August 2026

### Hermétisme des profils affiné : chacun garde SES vues, rien ne se mélange

- **Correctif de la 1.16.31** : les comptes amis importés possèdent leurs propres comptes Plex (l'admin ne fait qu'un import dans Utilisateurs, rien d'autre) — ils doivent donc récupérer **leur** historique, leurs reprises et leurs préférences, pas rester vides.
- **Garde anti-fuite dans les données** : Plex peut renvoyer l'historique du serveur (celui du compte de liaison) au lieu de celui du compte demandé. L'empreinte (films + épisodes) de chaque historique est comparée à celle du compte de liaison : identique → refus d'écrire + données antérieures contaminées vidées ; différente → c'est bien le sien, synchronisation normale. Aucune activité d'un profil ne fuit vers un autre, et aucun profil n'est privé de ses vraies données.

## v1.16.31 — August 2026

### Profils hermétiques + mémoire IA étendue + réinitialisation du contexte

- **Barrière hermétique entre profils (correctif majeur)** : le contexte IA de chaque ami importé affichait l'activité du compte de liaison (294 films vus, Les Simpson 714 ép…). Plex renvoie l'historique du serveur pour les comptes amis, quel que soit le compte demandé — l'historique n'est désormais synchronisé que pour le compte authentifié avec son propre token ; tous les autres profils (amis, Home) restent strictement vides, et les données contaminées sont détectées et vidées. Chaque profil n'a que ses propres vues — les siennes, jamais celles d'un autre.
- **Mémoire conversationnelle continue** : chaque message discuté avec l'assistant (goûts, ressentiments, préférences, habitudes, prénom…) est extrait et mémorisé en parallèle de la réponse (aucune latence ajoutée), au-delà des seuls marqueurs que le modèle émettait jusque-là. Plafond de faits retenus porté de 30 à 100.
- **Bouton « Réinitialiser le contexte »** dans Profil, à côté de « Créer le contexte » : confirmation en deux clics, le contexte appris est effacé (votes et notes conservés).

## v1.16.30 — August 2026

### Android TV : auto-update réparée (échec d'installation)

- L'installation échouait silencieusement au `commit()` : sur Android 15+, le status receiver doit venir d'un PendingIntent **mutable** — `FLAG_IMMUTABLE` provoquait `IllegalArgumentException` et la session était abandonnée (l'app restait sur l'ancienne version après la barre de chargement).
- Le PendingIntent du commit est désormais `FLAG_MUTABLE` : la mise à jour s'applique et l'app redémarre automatiquement sur la nouvelle version.

## v1.16.29 — August 2026

### Android TV : fiche série — fin du clignotement et du retour forcé à la saison 1

- Le rafraîchissement périodique de la fiche (3 s) vidait les saisons avant de les recharger : l'écran clignotait et la sélection D-pad était réinitialisée (retour à la saison 1 après chaque poll).
- Les saisons ne sont plus vidées que lors d'un CHANGEMENT de série ; un simple rafraîchissement conserve l'affichage en place.
- La saison par défaut n'est choisie qu'à l'ouverture de la fiche : un rafraîchissement n'écrase plus jamais le choix de l'utilisateur.

## v1.16.28 — August 2026

### Android TV : menu profil retravaillé + navigation

- Menu profil aux couleurs de Movviz (fond sombre profond, bordure discrète, focus clair, dégradé de marque) avec en-tête « Profil actif » (avatar + nom).
- Corrige le clic de « Changer d'utilisateur » : les items du menu ne répondaient pas au clic pointeur (il manquait `tvPointerClick`) — le clic souris/télécommande fonctionne désormais partout.
- Supprime l'onglet « Recherche » de la barre de navigation : la loupe existe déjà et ouvre la recherche depuis l'accueil.

## v1.16.27 — August 2026

### Android TV : correctifs auto-update

- Corrige l'installation : `fsync(OutputStream)` ferme lui-même le stream sur l'API 35 — le `close()` supplémentaire abandonnait la session et l'APK ne s'installait jamais (l'app semblait « se fermer » après la mise à jour).
- Corrige le plantage du bouton « Autoriser » (ouverture des réglages de sources inconnues sans `FLAG_ACTIVITY_NEW_TASK` — AndroidRuntimeException sur contexte application).
- Ajoute des logs (`MovvizUpdate`) pour suivre l'installation et le redémarrage automatique.

## v1.16.26 — August 2026

### Android TV : menu profil style Netflix

- Remplace le texte « MOVVIZ TV » en haut à droite par l'avatar du profil actif, toujours visible.
- Au clic : menu style Netflix avec « Changer d'utilisateur » (→ écran « Qui est-ce ? » : choix d'un profil du foyer ou ajout d'un membre), les profils du foyer en raccourci et « + Ajouter un utilisateur ».
- Un compte invité qui choisit « Changer d'utilisateur » repasse par le login (il n'a pas de foyer).

## v1.16.25 — August 2026

### Android TV : auto-update améliorée

- L'installation se fait désormais en arrière-plan (PackageInstaller session API) : plus d'écran système qui fait « fermer » l'app — elle reste affichée avec une barre de chargement pendant l'installation, puis l'application redémarre automatiquement sur la nouvelle version (receiver `MY_PACKAGE_REPLACED`).
- Retire l'installeur système `ACTION_VIEW` (FileProvider devenu inutile pour ce flux).

### Android TV : bande noire du catalogue

- Corrige la bande noire au-dessus du hero des onglets Films et Séries : le contenu passe désormais sous la barre de navigation en verre comme sur l'Accueil (le `padding` de 80 dp n'est conservé que pour la Recherche et les Paramètres).

## v1.16.24 — August 2026

### Android TV : foyer de profils côté serveur

- Les profils du foyer sont désormais stockés sur le serveur (`/api/tv-profiles`), pas seulement sur l'appareil : un APK fraîchement installé ne montre plus les profils locaux de l'appareil précédent.
- Gestion du foyer 100 % admin : seul l'admin voit la liste des comptes et peut ajouter/retirer un membre (choix parmi les comptes existants, sans mot de passe). Un compte invité qui se connecte depuis un APK ne voit jamais le foyer et ne peut rien y ajouter.
- L'écran « Ajouter un membre au foyer » remplace le login pour alimenter le foyer depuis le sélecteur et le menu de navigation.
- Les sessions restent locales à chaque appareil (séparées par serveur et compte).

### Android TV : entête du catalogue

- Supprime le bandeau de titre noir au-dessus du hero des onglets Films et Séries : le hero démarre désormais tout en haut, comme sur l'Accueil.

## v1.16.23 — August 2026

### Android TV : lecture

- Ajoute le module Media3 DASH manquant afin d’éviter le plantage lors du repli de lecture.

## v1.16.22 — August 2026

### Android TV : compilation profils

- Corrige la résolution de l’hôte serveur utilisée pour sauvegarder et restaurer les sessions de profil.

## v1.16.21 — August 2026

### Android TV : correctifs du menu profils

- Corrige la compilation retail/AU du sélecteur et du menu de profils.
- Conserve les sessions séparées et les avatars synchronisés.

## v1.16.20 — August 2026

### Android TV : profils synchronisés

- Ajoute le sélecteur de profils au démarrage après le choix du serveur.
- Réutilise les comptes Movviz existants, leurs avatars Plex et leurs sessions persistantes.
- Ajoute l’ajout d’un profil et le changement de profil depuis le menu TV.
- Aucun profil jeunesse ni droit spécial n’est introduit.

## v1.16.19 — August 2026

### Android TV : auto-update sans magasin (variante AU)

- Nouvelle variante d'APK **AU** (« auto-update ») à côté du retail : au lancement, elle interroge les releases GitHub publiques de Movviz, compare la version et affiche « Mise à jour, veuillez patienter… » avec une barre de progression pendant le téléchargement.
- SHA-256 vérifié contre le digest publié sur GitHub avant installation — un fichier corrompu ou falsifié n'est jamais installé.
- Installation via l'installeur système (FileProvider) ; autorisation « sources inconnues » gérée au premier lancement, reprise automatique au retour des réglages.
- Le retail reste sans auto-update ; les deux APK partagent la même signature — l'AU se met à jour par-dessus sans perte de données.
- Le CI publie désormais les deux APK (`Movviz-Android-TV-client-retail.apk` et `Movviz-Android-TV-client-AU.apk`) sur chaque release.

## v1.16.18 — August 2026

### Android TV : lecture en 3 niveaux — direct > ffmpeg audio seul > HLS

- Lecture directe (octets bruts) tant qu'ExoPlayer décode tout nativement — aucun transcodage.
- Dès qu'un format n'est pas décodable (souvent l'audio : DTS/AC3/TrueHD), bascule sur un transcodage audio seul : la vidéo est copiée en bitstream (x264/x265 ne sont jamais ré-encodés) et seul le son est ré-encodé en aac, via DASH (seul format où Plex honore le copy bitstream, HEVC compris).
- Si la vidéo copiée n'est toujours pas décodable (AV1 par exemple), dernier recours : transcodage complet h264/aac servi en HLS.
- Chaque niveau n'est tenté qu'une fois par item, reprise à la même position, aucune boucle.

## v1.16.17 — August 2026

### Navigation dans le panneau titre

- Depuis le panneau, tout clic sur un titre similaire, un acteur ou une collection met à jour le panneau au lieu d'ouvrir une page entière.
- Les vues acteur et collection partagent désormais strictement le même composant que leurs pages dédiées (`PersonContent`, `CollectionContent`) — aucune variante dédiée au panneau.

### Android TV : carrousels par type

- Le carrousel Films ne propose désormais que des films.
- Le carrousel Séries ne propose désormais que des séries.
- Le carrousel mixte de l'accueil général reste inchangé.

## v1.16.15 — August 2026

### Android TV : catalogue enrichi et lecture plus fluide

- Réutilise les rangées éditoriales existantes du dashboard (`/api/metadata/rows`) dans l'accueil, Films et Séries.
- Ajoute un cache vidéo Media3 partagé de 1,5 Go et un tampon de lecture élargi pour limiter les rechargements.
- Conserve les pistes audio et sous-titres Media3 ainsi que le fallback de transcodage existant.

## v1.16.14 — August 2026

### Android TV : version retail et connexion Plex

- Corrige le crash de démarrage de la release minifiée et tolère les anciens comptes Plex sans champ `status`.
- Conserve la clé retail locale hors dépôt et laisse les builds sans keystore fonctionner sans exposer de secret.

## v1.16.13 — August 2026

### Android TV : diagnostic de liaison Plex

- Affiche désormais l’erreur renvoyée par le serveur lors du polling PIN Plex (`no_plex_access`, compte Plex inaccessible, etc.) au lieu d’un message générique.
- Conserve le flux desktop inchangé.

## v1.16.12 — August 2026

### Android TV : logos de titres

- Corrige un décalage systématique qui poussait le logo du film ou de la série hors de l'écran à gauche, à l'accueil comme sur la fiche titre, pour tout logo n'ayant pas la même marge que celui utilisé pour calibrer le réglage.
- Corrige le bouton du menu actif ("Accueil") qui devenait un bloc blanc opaque illisible dès qu'il gardait le focus télécommande.

## v1.16.11 — August 2026

### Versionnement Android TV

- Aligne enfin la version native de l’APK Android TV sur la version Movviz publiée (`1.16.11`) et incrémente son `versionCode`.

## v1.16.10 — August 2026

### Android TV : liaison Plex

- Autorise explicitement la nouvelle route PIN TV dans le proxy d’authentification afin que l’émulateur et les appareils Android TV puissent l’appeler sans session.

## v1.16.9 — August 2026

### Android TV : liaison Plex

- Ajout d’une route dédiée au code court Plex pour les appareils TV, sans modifier le flux Plex desktop existant.
- Android TV affiche et utilise le PIN de liaison court via `plex.tv/link`.
- Le lien discret de changement de serveur efface proprement la configuration locale avant de revenir à l’assistant.

## v1.16.8 — August 2026

### Chat desktop : continuité et goût

- Les notes explicites données en conversation sont désormais enregistrées sans dépendre d’un marqueur du modèle ; une note sur « tout » un univers reste une préférence globale, sans être réduite à un seul film.
- Après une offre de recommandations, « ok », « vas-y » ou « donne » poursuit la sélection et ne peut plus être interprété comme un titre à rechercher.
- Si le modèle annonce une sélection sans renvoyer de cartes, Movviz redemande une réponse structurée de recommandations.

## v1.16.7 — August 2026

### Android TV : identité visuelle Movviz

- Le mark animé TV reprend les géométries exactes de l’icône `Clapperboard` Lucide employée sur le desktop, via un VectorDrawable natif.
- Halo aurora multicolore violet, magenta et cyan renforcé autour du logo animé comme de la tuile statique, sans changer la navigation TV.

## v1.16.6 — August 2026

### Android TV : navigation et bibliothèque salon

- Refonte des fiches TV : logo officiel TMDb, badges sous le logo, reprise et redémarrage séparés, et retour du lecteur vers la fiche.
- Les séries proposent un sélecteur de saisons sans bonus S0, une fiche illustrée par épisode et la recherche d'une saison manquante depuis la télévision.
- Dashboard amélioré : navigation Movviz animée, tuiles sans visuel avec halo de marque fixe, et cartes de téléchargement cliquables avec progression lisible.

## v1.16.5 — August 2026

### Correctif : worker de matching embarqué dans les installations standalone

- Le nettoyage du bundle standalone supprimait les fichiers `*Worker.mjs` après le build : les recherches automatiques pouvaient donc échouer juste après la lecture du cache RSS sur les installations packagées depuis v1.16.1.
- Le build copie maintenant explicitement tous les workers dans le runtime standalone et les pools les résolvent depuis cet emplacement. Le matching parallèle fonctionne à nouveau ; le repli local de sécurité reste actif.

## v1.16.4 — August 2026

### Correctif : demandes et auto-recherche découplées

- Une demande approuvée est désormais enregistrée dès que le film ou la série entre dans la bibliothèque, avant la recherche automatique. Une erreur d'indexeur ou de matching ne peut donc plus créer un média sans le faire apparaître dans **Demandes**.
- Les erreurs non prévues pendant une recherche de film, saison ou épisode deviennent un résultat contrôlé et explicite dans le journal de diagnostic, au lieu d'une erreur 500 ou d'un statut « recherche » restauré sans cause.

## v1.16.3 — August 2026

### Correctif : ajout automatique fiable, même sans worker disponible

- L'ajout d'un film ou d'une série ne s'interrompt plus avec une erreur 500 si le worker de matching n'est pas chargé par une installation packagée : Movviz applique alors les mêmes règles de correspondance directement dans le processus principal et poursuit la recherche automatique.
- Le pool de workers défaillant est arrêté proprement au lieu de se relancer en boucle, ce qui évite de maintenir le serveur en erreur permanente.
- La fiche ne présente plus une réponse HTTP en échec comme un ajout réussi : l'erreur est affichée et l'état réel de la bibliothèque est rechargé.

### Android TV : identité Movviz et parcours de découverte

- L'écran TV reprend désormais l'identité visuelle Movviz : logo clap officiel, navigation en verre sur le hero, cartes et fiche titre adaptées à la télécommande.
- La connexion avec Plex et les actions de bibliothèque sont intégrées au parcours TV, avec retour immédiat de l'état de téléchargement.

## v1.16.2 — August 2026

### Nouveau : bibliothèque dissociée — pages dédiées Films et Séries

- La bibliothèque est désormais scindée en **trois pages fixes** : `/library` (Tout, les deux types mélangés), `/movies` (films uniquement) et `/series` (séries uniquement) — accessibles depuis le sous-menu « Bibliothèque » de la sidebar.
- Les pages Films et Séries n'ont plus de boutons de filtrage par type (c'est leur nature fixe) ; tri, filtre de statut et tags restent disponibles. Les anciens liens `?type=movie|series` redirigent automatiquement vers les nouvelles pages.

## v1.16.1 — August 2026

### Nouveau : sous-menu Bibliothèque dans la sidebar (desktop)

- Le menu « Bibliothèque » se déplie désormais sous trois entrées : **Tout**, **Films** et **Séries** — un chevron ouvre/ferme le sous-menu, et l'entrée active est mise en évidence. Les filtres, tri et tags déjà appliqués sont conservés quand on bascule entre les trois vues.

### Correctif : le build échouait par manque d'espace disque

- **Cause racine identifiée** : le build Turbopack de Next.js 16 ignorait les exclusions de tracing et copiait les dossiers de développement (`dta/`, `.movviz-data/`) — jusqu'à ~480 Go — dans le bundle standalone, jusqu'à saturer le disque. Le build repasse en webpack (où les exclusions fonctionnent) et un script `clean-standalone` purge ce qui doit rester hors du bundle : le standalone final passe de ~480 Go à ~64 Mo.

## v1.16.0 — August 2026

### Nouveau : client Android TV

- **Premier client natif Movviz** pour Android TV / Fire TV (télécommande, clavier et souris tous pris en charge) : connexion à un serveur Movviz existant, bibliothèque Films/Séries, fiche titre, lecture des épisodes, recherche, réglages — se télécharge en APK depuis les Releases GitHub, à côté de l'installeur Windows.
- Session conservée entre les lancements, comme sur Plex ou Netflix — plus besoin de se reconnecter à chaque fois.

## v1.15.17 — August 2026

### Correctif : une simple interpellation prise pour un titre de film

- **Cause racine confirmée en direct** : écrire « hep » pour attirer l'attention déclenchait une recherche, et Movviz enchaînait sur un obscur film tchèque de 2013 comme si c'était le sujet de la conversation. La liste des salutations et interjections reconnues comme telles (hep, hé, eh, ho, wesh, hmm, bref, ciao…) a été nettement élargie — les vrais titres courts comme « 300 » ou « Up » restent bien reconnus.

## v1.15.16 — August 2026

### Correctif : un mauvais titre pouvait être ajouté quand film et série se ressemblent

- **Cause racine confirmée en direct** : demander « télécharge Lanterns » ajoutait « Human Lanterns » (film de 1982 sans aucun rapport) alors que la série « Lanterns » (2026) était pourtant le tout premier résultat de la recherche. L'assistant avait supposé qu'il s'agissait d'un film, et cette supposition écartait d'office toutes les séries — y compris la correspondance exacte. Un titre qui correspond nettement mieux l'emporte désormais sur cette supposition, qu'il s'agisse d'un film ou d'une série.
- Quelques mots courants supplémentaires (« de », « en », « et »…) ne peuvent plus être pris pour un prénom.

## v1.15.15 — August 2026

### Correctif : un mot ordinaire pouvait être enregistré comme ton prénom

- **Cause racine confirmée en direct** : écrire une phrase du type « je l'ai pas vu, c'est avec DiCaprio ? » faisait enregistrer « Avec » comme prénom, en écrasant le vrai. Le détecteur prenait n'importe quel mot suivant un « c'est » au fil d'une phrase. Cette forme n'est désormais reconnue qu'en tout début de message (la réponse « c'est Seb » à la question du prénom reste captée), et une liste élargie de mots courants ne peut plus jamais devenir un prénom.

### Correctif : une notation réussie s'affichait comme un échec

- **Cause racine confirmée en direct** : sur une demande du type « mets 5 étoiles à X, Y et Z », les notes étaient bien enregistrées mais la réponse affichée était « j'ai un vrai blocage » — l'assistant n'avait produit aucune phrase autour de ses notes. La confirmation est maintenant construite à partir des notes réellement enregistrées, avec la liste des titres et leur note.

## v1.15.14 — August 2026

### Correctif : les notes annoncées en lot n'étaient pas réellement enregistrées

- **Cause racine confirmée en direct** : après avoir passé en revue les titres vus un par un, répondre "j'ai adoré, mets 5 étoiles à tous" affichait une liste soignée ("Solo Leveling : 5/5", "Jurassic Park : 5/5"…) et annonçait "voici les notes mises à jour" — alors qu'**aucune note n'était enregistrée**. Deux causes cumulées : un plafond interne de 2 notes maximum par réponse rendait la notation groupée structurellement impossible, et rien n'empêchait d'annoncer des notes sans les poser réellement.
- La notation en lot accepte désormais jusqu'à 10 titres d'un coup, et toute réponse qui annonce des notes sans les enregistrer réellement est détectée et corrigée automatiquement — plus jamais de note annoncée mais absente.

## v1.15.13 — August 2026

### Movviz AI — le sujet de la conversation est désormais suivi explicitement

- **Cause racine identifiée à l'audit** : en dehors d'une fiche film/série ouverte, rien n'indiquait à l'assistant de quel titre vous étiez en train de parler — il devait le deviner en relisant l'historique, ce qui échouait sur les enchaînements naturels ("Solo Leveling" → "j'adore" → "le top c'est contre X") et pouvait relancer une recherche inutile au troisième message. Le titre en cours de discussion est maintenant mémorisé dès qu'il a été réellement identifié, et rappelé à chaque message suivant : les réactions courtes, les références implicites et les noms de personnages se rapportent par défaut à ce titre, sans repartir en recherche.

## v1.15.12 — August 2026

### Movviz AI — filmographie et notes croisées pour prioriser un titre manquant

- Quand une recherche de filmographie révèle des titres manquants et que l'utilisateur a des notes attribuées, l'assistant peut désormais croiser les deux pour suggérer lequel des titres manquants a le plus de chances de plaire, en s'appuyant sur des caractéristiques réellement partagées (ton, genre, structure) — jamais une intuition inventée.

## v1.15.11 — August 2026

### Movviz AI — hiérarchie de décision unifiée

- Les nombreuses règles ajoutées séparément (réponses courtes, corrections, mentions de titre, avis ponctuel...) sont désormais rassemblées sous un ordre de priorité explicite et unique, pour éviter que des règles isolées se contredisent : réaction à la conversation en cours > référence au sujet actif (un personnage, une scène, "le deuxième"...) > correction de la réponse précédente > intention conversationnelle > œuvre déjà connue > œuvre potentiellement nouvelle > recherche externe en dernier recours.
- L'avis sur un personnage précis (ex. "Beru est clairement le meilleur") est désormais traité comme les avis sur une scène/un acteur/une fin déjà couverts : mémorisé pour ce qu'il est, jamais transformé en note globale du titre.

## v1.15.10 — August 2026

### Movviz AI — badge discret au lieu d'une ouverture forcée

- Quand Movviz relance spontanément la conversation après une absence, le chat ne s'ouvre plus automatiquement — le bouton flottant affiche désormais un badge numéroté avec une brève pulsation, jusqu'à ce que l'utilisateur l'ouvre lui-même.

## v1.15.9 — August 2026

### Movviz AI — la relance spontanée peut désormais porter sur une note

- Quand Movviz relance spontanément la conversation après une absence (mécanisme déjà existant, avec son propre temps d'attente), il peut désormais, à l'occasion, demander directement la note d'un titre vu mais jamais évalué plutôt qu'une question générique — jamais deux fois via deux canaux différents dans la même fenêtre de temps.

## v1.15.8 — August 2026

### Correctif : une note ne mettait pas à jour le contexte en temps réel

- **Cause racine confirmée en direct** : contrairement à toute autre activité réelle (vue, retour 👍/👎, import Netflix), poser une note — via le widget étoiles ou en conversation — ne déclenchait pas la mise à jour du contexte consolidé ("Ce que Movviz AI sait de toi"). Il fallait cliquer manuellement sur "Régénérer le contexte" pour que les notes soient prises en compte. Une note se propage désormais automatiquement, comme le reste.

### Movviz AI — question occasionnelle sur un titre vu mais jamais noté

- De temps en temps, quand la conversation s'y prête naturellement, l'assistant peut désormais demander la note d'un titre entièrement vu mais jamais évalué — jamais systématique (limité à une occasion toutes les quelques heures, jamais imposé si le moment ne convient pas).

### Panneau profil — retirer un retour 👍/👎

- Chaque titre apprécié/rejeté du panneau "Ce que Movviz AI sait de toi" a maintenant un bouton pour le retirer du contexte (utile pour un vote posé par erreur).

## v1.15.7 — August 2026

### Movviz AI — un titre déjà rejeté n'est plus jamais reproposé

- Un titre marqué "mauvaise recommandation" (👎) est désormais définitivement exclu des futures recommandations — jusqu'ici, seule une pénalité légère s'appliquait aux titres au ton similaire, ce qui n'empêchait pas le titre exact déjà rejeté de revenir.

## v1.15.6 — August 2026

### Movviz AI — distinction entre un avis ponctuel et une note globale

- Un commentaire sur un élément précis ("j'adore cette scène", "cet acteur est excellent", "la fin est ratée") ne fait plus déduire une note globale du titre entier — seul un avis exprimé sur l'ensemble du film ou de la série est traduit en note.

## v1.15.5 — August 2026

### Movviz AI — identité de compagnon cinéphile renforcée

- L'assistant raisonne désormais explicitement comme un compagnon cinéphile qui cherche à comprendre l'utilisateur (pourquoi il aime un titre, pas seulement quel genre) plutôt qu'un moteur de recherche avec du texte autour.
- Les réponses courtes ("pourtant si", "celui-là", "je l'ai déjà vu"...) ne déclenchent plus jamais de recherche inutile — elles sont désormais reconnues comme des réactions/corrections à comprendre par rapport au message précédent, jamais comme un nouveau titre à chercher.
- Quand la conversation est une simple discussion cinéphile, la collecte de préférences et les relances passent au second plan au profit de l'échange naturel.
- Formulations d'assistant générique ("Voulez-vous que je vous aide ?"...) explicitement bannies.

## v1.15.4 — August 2026

### Correctif : garantie renforcée contre la ligne technique brute (suite du correctif précédent)

- **Cause racine confirmée en direct** : le correctif v1.15.3 reposait sur une nouvelle tentative de réponse de Movviz, qui pouvait reproduire la même ligne technique au lieu d'une vraie phrase. Une reformulation automatique déterministe (sans dépendre d'une nouvelle tentative du modèle de langage) est désormais en place pour garantir qu'aucune ligne technique brute n'atteint jamais l'utilisateur.

## v1.15.3 — August 2026

### Correctif : mention d'un titre parfois répondue par une ligne technique au lieu d'une vraie phrase

- **Cause racine confirmée en direct** : le correctif v1.15.2 empêchait bien l'ajout silencieux, mais dans certains cas l'assistant répondait quand même par une seule ligne au format "• Déjà dans la bibliothèque — Titre (année)" — une imitation du format technique utilisé en interne pour les résultats d'ajout, recopiée par erreur au lieu d'une vraie réaction naturelle. Ce format mécanique est désormais détecté et corrigé automatiquement pour toujours obtenir une vraie phrase.

## v1.15.2 — August 2026

### Correctif : mention d'un titre parfois traitée comme un ajout silencieux

- **Cause racine confirmée en direct** : la vérification ajoutée en v1.15.1 (bibliothèque/historique/note avant de réagir à un titre mentionné) ne se déclenchait en réalité jamais dans certains cas, car l'assistant interprétait parfois une simple mention de titre ("Hurlevent", "the nice guys") comme une demande d'ajout implicite — résultat : une ligne technique ("Déjà dans la bibliothèque — X") sans aucune réaction, au lieu d'une vraie réponse. Corrigé : une mention de titre sans verbe d'action explicite (ajoute, mets, télécharge...) ne déclenche plus jamais d'ajout silencieux et passe désormais bien par la réponse naturelle attendue.

## v1.15.1 — August 2026

### Correctif : Movviz AI ne consultait pas ce qu'il savait déjà avant de répondre

- **Cause racine confirmée en direct** : à la simple mention d'un titre ("zootopie 2"), l'assistant demandait "tu veux l'ajouter ?" pour un titre déjà présent, ou "tu l'as vu ?" alors que l'historique le savait déjà — il n'avait tout simplement aucune vérification réelle à consulter pour une mention casuelle (seules les questions explicites en déclenchaient une). Il consulte désormais systématiquement la bibliothèque, l'historique de visionnage et la note existante avant de réagir à un titre mentionné, et ne repose plus une question dont il connaît déjà la réponse.
- Quand un titre mentionné est vu mais jamais noté, l'assistant en profite naturellement pour demander l'avis, en une phrase, sans en faire un interrogatoire.
- Correctif d'une promesse sans suite : l'assistant pouvait répondre "je vais vérifier ça tout de suite !" puis ne jamais revenir avec la réponse — une conversation n'ayant pas de second temps automatique, ce genre de promesse est désormais bannie ; soit la vérification a lieu dans le message même, soit l'assistant dit honnêtement qu'il ne peut pas vérifier.
- Personnalité resserrée : usage plus régulier du prénom connu, emojis plus présents mais sans excès, réaction avant question plutôt que l'inverse.
- Filet de sécurité supplémentaire pour qu'un format technique interne ne s'affiche jamais tel quel dans une réponse.

## v1.15.0 — August 2026

### Notes 1 à 5 étoiles (nouveau)

- Chaque film et série peut désormais recevoir une note de 1 à 5 étoiles, directement depuis sa fiche — une seule note par titre et par utilisateur, jamais partagée entre comptes.
- Movviz AI comprend aussi une note donnée en conversation ("j'ai adoré", "quelle déception", "je lui mets 4 étoiles") et l'enregistre automatiquement, sans jamais deviner quand ce n'est pas assez clair — une note posée manuellement sur la fiche prime toujours sur une note déduite d'une phrase.
- Ces notes affinent à la fois les recommandations du chatbot et les suggestions de la page Découverte, qui partagent désormais la même compréhension de tes goûts au lieu de deux logiques séparées.
- Le panneau « Ce que Movviz AI sait de toi » (page Profil) affiche désormais tes notes récentes, en distinguant celles posées à la main de celles déduites d'une conversation.

## v1.14.48 — August 2026

### Correctif : bouton corbeille visible par tout le monde dans la bibliothèque

- **Cause racine confirmée en direct** : le bouton de suppression d'un film (carte bibliothèque et fiche film) s'affichait pour n'importe quel utilisateur, alors que le serveur, lui, refusait déjà correctement la suppression aux comptes non-administrateurs — aucune donnée n'était donc en danger, mais un utilisateur normal voyait un bouton qui échouait silencieusement au clic. Le bouton n'apparaît désormais que pour les comptes administrateur, comme partout ailleurs dans l'app.

## v1.14.47 — August 2026

### Correctif : rangée « Continuer à regarder » vidée à tort

- **Cause racine confirmée en direct** : la double vérification ajoutée en v1.14.44 (par précaution, sans certitude que c'était nécessaire) comparait chaque titre "en cours" avec l'historique de vue déjà synchronisé — historique qui ne se met à jour que toutes les 2 heures. Un titre commencé récemment n'y figure pas encore, donc il disparaissait à tort de la rangée alors qu'il t'appartenait bien. Résultat : la rangée est passée de 10 titres réels à seulement 3. Cette double vérification est retirée ; la protection d'origine (le jeton propre à chaque compte) reste en place.

### Correctif : Movviz AI et l'accès web (suite)

- **Cause racine confirmée en direct, deux fois** : malgré le correctif de la version précédente, Movviz AI continuait parfois à nier catégoriquement tout accès à internet même quand la recherche web était bien activée dans les réglages — la consigne seule ne suffisait pas à empêcher ça de façon fiable. Movviz AI détecte désormais ce déni erroné et se corrige immédiatement avant d'afficher quoi que ce soit, la même approche que pour les autres corrections automatiques déjà en place.

## v1.14.46 — August 2026

### Correctif : Movviz AI et l'accès web

- **Cause racine confirmée** : Movviz AI répondait "je n'ai pas accès à internet" comme une impossibilité technique fixe, sans jamais tenir compte du réglage "Recherche web" réellement activé ou non sur le compte (section IA des Réglages). Il connaît désormais l'état réel de ce réglage : s'il est désactivé, il l'explique comme un choix de configuration réversible plutôt qu'une limite définitive ; s'il est activé, il ne prétend plus n'avoir aucun accès alors qu'une vraie recherche a bien lieu pour certaines fonctionnalités précises (comme retrouver une scène mémorable). Pour rappel, ce réglage prend effet immédiatement au prochain message, sans recharger la page ni se reconnecter.

## v1.14.45 — August 2026

### Nouveauté : Movviz AI peut enfin répondre à "donne-moi la filmographie de X"

- **Cause racine confirmée en direct** : demander la filmographie d'un acteur ou réalisateur ("donne-moi la filmographie de Brad Pitt") recevait toujours le même refus, mot pour mot, même en insistant plusieurs fois de suite — Movviz AI n'avait tout simplement aucune donnée réelle pour ce type de question précis, contrairement à "qu'est-ce qu'il me manque de X" qui, lui, était déjà branché sur une vraie recherche. Une vraie recherche de la personne sur TMDb (avec sa filmographie réelle, croisée avec ta bibliothèque) est désormais déclenchée pour cette question précise.
- Movviz AI ne répète plus une réponse mot pour mot d'un message à l'autre dans la même conversation — la formulation varie toujours, même quand la réponse de fond reste la même.

## v1.14.44 — August 2026

### Correctif : deuxième filet de sécurité pour « Continuer à regarder »

- La rangée « Continuer à regarder » vérifie désormais, en plus des données renvoyées par Plex, que le titre concerné figure réellement dans l'historique de vue propre au compte qui consulte la page avant de l'afficher — un titre sans aucune trace dans cet historique n'est jamais montré, quoi que Plex ait pu renvoyer. Cette double vérification protège contre une éventuelle confusion de compte côté Plex, indépendamment de la cause exacte.

## v1.14.43 — August 2026

### Correctif majeur : isolation des comptes utilisateurs

- **Cause racine confirmée** : sur un appareil partagé, se déconnecter puis se reconnecter avec un autre compte ne réinitialisait jamais les données déjà affichées en mémoire (vues, préférences, demandes, tout ce qui est personnel) — un correctif précédent n'avait réinitialisé qu'un seul élément technique (l'état de connexion), pas le reste. Résultat : le compte suivant pouvait voir un instant, ou parfois durablement, les données du compte précédent avant qu'elles ne se rafraîchissent d'elles-mêmes. Toutes les données personnelles sont désormais intégralement réinitialisées à chaque connexion et déconnexion — plus aucune fuite d'un compte à l'autre.
- **Deuxième cause trouvée en creusant** : un profil Plex secondaire (compte "maison"/enfant rattaché par l'admin, sans connexion Plex qui lui soit propre) ne voyait jamais ses films/épisodes vus se synchroniser depuis Plex — la tâche de fond ignorait purement et simplement ces profils. Corrigé : chaque profil, y compris les profils secondaires, a maintenant ses propres vues synchronisées indépendamment.

## v1.14.42 — August 2026

### Correctif : rangée « Optimisations disponibles » en erreur

- **Cause racine confirmée en direct** (panneau Réglages > Performance) : même après le correctif précédent, la rangée « Optimisations disponibles » du tableau de bord échouait systématiquement au bout d'une minute — elle lançait, à chaque ouverture du tableau de bord, jusqu'à 50 recherches en direct sur les indexeurs (une par film/épisode concerné), l'une après l'autre, largement de quoi dépasser le délai d'attente du serveur. Cette rangée se limite désormais au cache déjà en mémoire, rapide par nature ; la recherche complète en direct reste entièrement disponible dans le panneau « Rechercher et remplacer », déclenchée volontairement.

## v1.14.41 — August 2026

### Correctif : lenteur générale de l'application

- **Cause racine confirmée en direct** (panneau Réglages > Performance) : la recherche d'optimisations disponibles (rangée « Optimisations disponibles » du tableau de bord, et le panneau « Rechercher et remplacer ») réanalysait l'intégralité des releases en cache pour CHAQUE film et CHAQUE épisode de la bibliothèque, au lieu de le faire une seule fois puis réutiliser le résultat — sur une grosse bibliothèque, ce travail répété saturait le serveur pendant plusieurs dizaines de secondes et ralentissait TOUTES les autres pages en même temps (chargement du tableau de bord, de la bibliothèque, des demandes...), même sans rapport avec les optimisations. Le calcul se fait désormais une seule fois, avec un résultat strictement identique.

## v1.14.40 — August 2026

### Correctif : Movviz AI

- **Cause racine confirmée en direct** : une demande de recommandation ("surprends-moi") pouvait recevoir une réponse qui annonce une liste ("Voici ce qui devrait te surprendre...") sans qu'aucun titre ne suive — une promesse jamais tenue, sans carte de recommandation ni message d'erreur. Movviz AI détecte désormais ce cas et redemande immédiatement une vraie liste avant d'afficher quoi que ce soit.

## v1.14.39 — August 2026

### Correctif : rangée « Continuer à regarder »

- **Cause racine confirmée en direct** : Plex mélange dans sa liste « on deck » deux choses différentes — ce qui est vraiment en pause en cours de lecture, et le prochain épisode d'une série jamais commencé mais mise en avant parce qu'un épisode précédent a été vu. La rangée affichait donc des dizaines de vignettes avec une barre de progression à 0%, jamais réellement démarrées. Seul le contenu réellement repris s'affiche désormais.

## v1.14.38 — August 2026

### Nouveauté : rangée « Continuer à regarder »

- Le tableau de bord affiche désormais une rangée « Continuer à regarder », entre « Tendances Movviz » et « Suggestions adaptées » — les films et épisodes en cours, avec la barre de progression réelle, qu'ils aient été repris depuis une appli Plex classique ou directement depuis le lecteur intégré de Movviz. Activable/désactivable dans Réglages comme les autres rangées.
- **Cause racine corrigée en même temps** : le lecteur intégré de Movviz signalait bien sa progression à Plex à chaque lecture, mais un paramètre technique manquant faisait que Plex ignorait silencieusement ce signal — la progression n'était donc jamais réellement prise en compte côté serveur. Corrigé, avec en prime l'attribution au bon compte quand plusieurs utilisateurs partagent le même Plex.

## v1.14.37 — August 2026

### Correctif : Movviz AI

- **Cause racine confirmée en direct** : chaque recommandation affichait un message d'excuse générique ("j'ai un vrai blocage...") juste au-dessus des suggestions, alors même que la recommandation avait parfaitement réussi — un vrai problème de confiance sur le chemin le plus utilisé de la fonctionnalité. La phrase d'accompagnement d'une recommandation n'était en réalité jamais construite, et retombait donc par défaut sur le message d'erreur générique. Une vraie phrase d'introduction s'affiche désormais à chaque recommandation.

## v1.14.36 — August 2026

### Correctif : Movviz AI

- **Cause racine confirmée en direct** : demander « tu te souviens de mon prénom ? » pouvait recevoir un « je ne sais pas encore » alors que Movviz AI l'avait pourtant déjà utilisé quelques messages plus tôt dans la même conversation — le prénom était bien retenu, mais la réponse le niait quand même. Movviz AI détecte désormais ce genre de faux déni et se corrige immédiatement avant d'afficher quoi que ce soit.

## v1.14.35 — August 2026

### Correctif : Movviz AI

- **Cause racine confirmée en direct, après le correctif de la version précédente** : la consigne seule ne suffisait pas à empêcher certains modèles de recopier telle quelle la note technique interne au lieu de la reformuler — le problème persistait malgré une consigne renforcée. Movviz AI détecte désormais lui-même quand ça arrive et redemande immédiatement une vraie reformulation avant d'afficher quoi que ce soit ; si même cette relance échoue, la note est nettoyée automatiquement de tout ce qui la trahissait comme technique. Le libellé interne ne peut plus apparaître dans une réponse, quel que soit le modèle utilisé.

## v1.14.34 — August 2026

### Movviz AI

- **Cause racine confirmée en direct** : quand une vérification réelle était faite pour répondre à une question précise (possession, visionnage, casting, statut d'une série, ce qu'il manque d'une franchise), Movviz AI recopiait parfois telle quelle la note technique interne au lieu de formuler une vraie phrase — une réponse qui sonnait comme un extrait de base de données plutôt qu'une conversation. Corrigé : les faits vérifiés restent exacts, mais sont désormais toujours reformulés naturellement.
- Personnalité renforcée de façon plus générale : consigne explicite pour ne plus jamais laisser transparaître de formatage ou de structure technique interne dans une réponse, quel que soit le type de question.
- **Cause racine confirmée en direct** : une recommandation ou un ajout un peu long pouvait, sur certains modèles, être coupé en plein milieu avant la fin — jusqu'ici, la moindre coupure faisait tout perdre et affichait un message d'erreur générique à la place. Movviz AI récupère désormais les éléments déjà complets d'une réponse coupée au lieu de tout jeter.

## v1.14.33 — August 2026

### Correctif : import Netflix

- **Cause racine confirmée sur un vrai export** : deux bugs de reconnaissance faisaient rater une grosse partie des titres. D'abord, un numéro d'épisode isolé (« Épisode 24 ») était pris à tort pour un numéro de saison — recherché comme "saison 24" d'une série qui n'en a que 2 ou 3, forcément introuvable. Ensuite, une série sans étiquette de saison du tout (juste « Série : Titre d'épisode ») pouvait être mal aiguillée pendant la recherche et perdre l'épisode précis au passage.
- Les libellés « Partie N » et « Volume N » sont maintenant reconnus comme des saisons au même titre que « Saison N ».

## v1.14.32 — August 2026

### Movviz AI

- Movviz AI vérifie désormais réellement, avant de répondre, quatre types de questions sur un titre précis plutôt que de deviner à partir de sa seule mémoire : si tu possèdes déjà un titre ("est-ce que j'ai Alien ?"), si tu l'as déjà vu (en entier ou seulement en partie), qui joue dedans et qui l'a réalisé, et si une série est terminée ou toujours en cours. Quand la question ne peut pas être vérifiée de façon fiable (titre introuvable), il le dit clairement au lieu d'inventer une réponse.

## v1.14.31 — August 2026

### Correctif

- **Cause racine confirmée en direct** : quand tu demandes ce qui te manque d'un acteur, d'un réalisateur ou d'une franchise ("il me manque quel film de..."), Movviz AI pouvait encore inventer une réponse fausse ("tu n'as aucun film Pokémon") malgré un correctif précédent sur ce même type d'erreur — la consigne seule ne suffisait pas à empêcher ça de façon fiable. Pour cette formulation précise, Movviz AI lance désormais une vraie recherche dans le catalogue et vérifie réellement, titre par titre, ce qui est déjà dans ta bibliothèque avant de répondre, au lieu de deviner.

## v1.14.30 — August 2026

### Movviz AI

- Movviz AI sait désormais depuis quand tu n'as rien regardé et à quel rythme tu regardes en ce moment (nombre de visionnages sur les 7 et 30 derniers jours) — un signal réel, basé sur tes vues datées, pour des réponses mieux ajustées à ton activité récente plutôt que de simples compteurs bruts. Ces informations sont aussi visibles dans le panneau « Ce que Movviz AI sait de toi » du profil.

## v1.14.29 — August 2026

### Correctif

- **Cause racine confirmée en direct** : le bouton « Forcer la synchronisation Plex » demandait bien à Plex de rescanner, mais enchaînait immédiatement la synchronisation Movviz — avant que Plex ait fini son propre scan en arrière-plan. Résultat : le bouton affichait un succès sans jamais résoudre le blocage « en attente de synchronisation Plex ». Corrigé : un vrai délai est respecté avant de vérifier, avec une seconde vérification automatique quelques secondes plus tard pour les bibliothèques plus lentes à scanner.

## v1.14.28 — August 2026

### Movviz AI

- Quand tu corriges l'assistant parce qu'il a affirmé à tort qu'un titre n'est pas dans ta bibliothèque, cette correction est désormais retenue — si la même erreur se reproduit plusieurs fois, l'assistant devient nettement plus prudent avant d'affirmer une absence, plutôt que de répéter la même erreur à chaque conversation.

## v1.14.27 — August 2026

### Movviz AI

- Le contexte consolidé (« ce que Movviz AI sait de toi ») se met désormais à jour près de chaque action réelle (film/épisode marqué vu, vote 👍/👎, import Netflix terminé) plutôt que seulement en ouvrant le chat — toujours au plus un seul calcul à la fois, jamais un traitement continu.

## v1.14.26 — August 2026

### Correctifs Movviz AI

- **Cause racine confirmée en direct** : quand le modèle de langage répondait sans une seule vraie phrase (par exemple parce que toute sa réponse ne servait qu'à mémoriser une information en interne), le chat Movviz renvoyait un « D'accord ! » complètement hors sujet — y compris face à une remarque directe de l'utilisateur ou à une vraie question comme « quoi d'autre ? ». Une nouvelle vérification détecte ce cas et redemande aussitôt une vraie réponse avant de l'afficher, sans que ça se voie ni ne ralentisse la conversation ; en dernier recours seulement, un message reconnaît honnêtement la difficulté au lieu d'un « D'accord ! » incongru.
- **Cause racine confirmée en direct** : demander « qu'est-ce qu'il me manque de [tel humoriste/acteur/réalisateur] ? » pouvait produire une liste de titres complètement inventés, présentée à tort comme vérifiée dans la bibliothèque (« d'après ton historique ») — au point d'affirmer qu'un titre manquait alors qu'il était déjà présent. Ce type de question n'a désormais plus le droit d'inventer une liste : le chat explique honnêtement qu'il ne peut pas vérifier ça de façon fiable ici et oriente vers la recherche Movviz, où chaque titre affiche vraiment s'il est déjà dans la bibliothèque.

## v1.14.25 — August 2026

### Correctif Movviz AI

- **Cause racine confirmée en direct** : répondre en un seul mot (« Seb ») à sa propre question « comment tu t'appelles ? » ne suffisait pas — le prénom n'était jamais retenu, alors qu'il continuait à l'utiliser normalement dans la conversation en cours. Résultat : il pouvait affirmer « tu ne m'as pas donné ton prénom » tout en l'utilisant dans la même phrase. Corrigé : une réponse courte à sa propre question sur le prénom est désormais bien reconnue et retenue.

## v1.14.24 — August 2026

### Correctifs Movviz AI

- **Cause racine confirmée en direct** : coller une longue liste de titres (ex. copiée depuis un historique Netflix) faisait échouer la réponse en boucle, quelle que soit la reformulation — la réponse générée dépassait la limite de longueur autorisée et arrivait tronquée, donc invalide. Limite relevée, et un ajout de plus de 25 titres à la fois se limite désormais proprement aux 25 premiers au lieu d'essayer (et d'échouer) sur tout d'un coup.
- Un titre collé au format « Série : Titre d'épisode » (typique d'un export Netflix, ex. « Sakamoto Days: L'assassin légendaire ») était cherché tel quel et ne trouvait jamais rien — reconnu maintenant comme la série seule, ET l'épisode précis est retrouvé et marqué vu (plus seulement la série ajoutée).
- Nouveau : demander la liste des épisodes d'une série (en étant sur sa fiche) renvoie la vraie liste depuis Movviz, avec le statut vu — plus de refus ni d'invention.

## v1.14.23 — August 2026

### Nouveau

- Un titre bloqué sur « En attente de synchronisation Plex » (fichier présent mais pas encore repéré par Plex) propose maintenant un bouton pour forcer la synchronisation immédiatement (admin), au lieu d'attendre le prochain passage automatique (jusqu'à 5 minutes).

## v1.14.22 — August 2026

### Correctif : import Netflix

- **Cause racine confirmée en direct** (export réel de 3217 lignes) : l'import tenait dans une seule requête HTTP, qui expirait avant la fin sur un historique volumineux — chaque titre/épisode nécessite une recherche en ligne, et un historique de plusieurs années en accumule des centaines.
- **Corrigé** : l'import tourne maintenant en arrière-plan sur le serveur avec une barre de progression directement dans le bouton — tu peux quitter la page Réglages pendant l'import, il continue et reprend son affichage si tu reviens dessus.
- Deux bugs de reconnaissance corrigés au passage : la date d'un visionnage était mal interprétée (jour/mois inversés selon les exports), et les séries dont le titre contient lui-même un « : » (ex. minisérie) étaient mal découpées.

## v1.14.21 — August 2026

### Netflix

- Réglages → Netflix propose maintenant un lien direct vers ta page d'activité de visionnage Netflix (bouton « Télécharger tout »), pour ne plus avoir à chercher où trouver le fichier à importer.

## v1.14.20 — August 2026

### Nouveau : intégration Netflix

- Réglages → Netflix : importe ton historique Netflix (fichier téléchargé depuis ton propre compte Netflix, aucun mot de passe requis) pour marquer ces films et épisodes vus dans Movviz — strictement propre à chaque compte.
- Le statut « Vu » coché manuellement, ou importé depuis Netflix, est désormais répercuté vers ton compte Plex lié (film, série, saison, épisode) — jusqu'ici la synchronisation ne marchait que dans l'autre sens (Plex vers Movviz).

## v1.14.19 — August 2026

### Correctif

- Le popup « nouveautés » affichait parfois du texte non traduit pour les interfaces non françaises — la traduction par langue de ce popup avait cessé d'être maintenue depuis plusieurs versions sans que le mécanisme de repli s'en aperçoive. Simplifié : une seule source de vérité, en français, cohérente avec le reste du dépôt.

## v1.14.18 — August 2026

### Movviz AI

- L'assistant s'adapte maintenant au style de chacun (direct, familier, avec humour...) au lieu d'un ton figé, et varie ses formulations pour ne jamais se répéter.
- Quand tu reviens sur Movviz après un moment d'absence, l'assistant peut ouvrir la conversation tout seul avec une question sur le cinéma — jamais plus d'une fois toutes les quelques heures.
- Nouveau bouton « Créer le contexte » sur ta page de profil : une analyse de ton activité réelle (vues, demandes, retours) construit une compréhension durable de tes goûts — le mécanisme qui te plaît, pas juste le genre — et continue de s'enrichir toute seule au fil de l'usage, sans jamais tourner en continu.
- Les recommandations reconnaissent mieux la logique de franchise : le prochain épisode non vu d'une saga passe désormais en priorité, et plusieurs pistes peuvent être proposées (continuer la saga / même énergie ailleurs / encore plus extrême) plutôt qu'un seul choix imposé.
- Nouveau, optionnel et désactivé par défaut : recherche web (via Mistral uniquement) pour évoquer avec parcimonie une scène marquante d'un titre déjà vu — jamais de spoiler sur une série en cours, activable dans Réglages.
- L'assistant peut retenir qu'un titre a été vu simplement en te lisant le dire en conversation, sans devoir passer par sa fiche.
- Plusieurs affinages du moteur de recommandation (confiance pondérée sur les goûts appris, légère lassitude après un enchaînement du même type de contenu) et une consigne claire : ne jamais demander de reformuler, toujours essayer de comprendre.

## v1.14.17 — August 2026

### Movviz AI

- Deux audits complets ont trouvé et corrigé 7 bugs réels de compréhension : le moteur d'ambiance comparait des noms de traits qui ne correspondaient plus toujours d'une analyse à l'autre, une série était exclue des recommandations dès un seul épisode vu (au lieu de toute la série), un excès de contradictions internes dans les instructions de conversation, et une poignée d'autres corrections plus discrètes autour de la mémoire.
- Nouveau : « Ce que Movviz AI sait de toi », un panneau sur ta page de profil qui montre en clair (jamais du code brut) ce que l'assistant a retenu — faits, activité, recommandations aimées ou rejetées.

## v1.14.16 — August 2026

### Movviz AI

- Correction d'un bug sérieux : une recommandation citant un mot entre guillemets pouvait s'afficher en JSON brut au lieu de cartes — corrigé à la racine, plus aucun risque de fuite quoi qu'il arrive.
- Les conversations survivent maintenant à un redémarrage du serveur — seul le bouton corbeille les vide.
- Poster et titre d'une recommandation sont cliquables et ouvrent la fiche.
- Ajouter une recommandation déclenche maintenant une vraie réaction de l'assistant sur ce titre.
- Nouveaux modes de recommandation reconnus : « plus sombre », « moins violent », « propose-moi un truc » sans référence précise, ou volontairement méconnu.
- Les recommandations tiennent compte de tes retours 👍/👎 passés de façon plus fine (ce qui a plu ET ce qui a été rejeté, pas juste un des deux) et de l'appartenance à une même franchise que ce que tu regardes.
- Un besoin exprimé clairement dans l'instant ("là j'ai besoin de plus léger") passe désormais devant tes habitudes générales plutôt que d'être ignoré.
- L'assistant comprend mieux les demandes qui sortent du genre évident (« comme tel film, mais sans tel élément ») et pose une question ciblée plutôt que deviner au hasard quand ta demande est vraiment ambiguë.

### Réglages

- Nouvel onglet « Expérience » (vidéo sur les fiches, épisodes spéciaux) séparé du Tableau de bord.
- Nouveau réglage : les épisodes spéciaux ne comptent plus dans le statut « série vue complètement » (désactivé par défaut), et une saison pas encore sortie ne bloque plus ce statut non plus.

## v1.14.15 — August 2026

### Movviz AI

- Correction d'une dernière subtilité de mémoire : l'assistant ne dit plus « je vais noter ça » sans le faire réellement dans le même message — soit il utilise directement ce qu'il sait déjà, soit il dit clairement qu'il ne le sait pas encore.

## v1.14.14 — August 2026

### Movviz AI

- Nouveau bouton corbeille directement dans le chat sur une entrée « déjà présente » : si c'est en fait la mauvaise entrée, tu peux la supprimer toi-même en deux clics sans quitter la conversation (réservé aux admins, comme partout ailleurs dans Movviz — l'assistant ne supprime jamais rien lui-même).
- Ton prénom reste fixe une fois connu — il ne le redemande plus, et ne le change que si tu lui en donnes explicitement un autre.
- L'assistant peut désormais accorder naturellement ses phrases selon ton prénom, avec prudence et sans jamais insister si le contexte suggère autre chose.

## v1.14.13 — August 2026

### Movviz AI

- Correction d'un bug où l'assistant pouvait ajouter le mauvais film en cas de faux ami entre langues (ex. « un homme un vrai » ajoutait un film espagnol sans rapport) — il vérifie désormais la vraie ressemblance du titre avant d'ajouter quoi que ce soit, et préfère dire « introuvable » plutôt que de se tromper de film.

## v1.14.12 — August 2026

### Fiches film/série

- Retiré le doublon d'année à côté du titre — l'année reste affichée une seule fois, à côté de la durée.

## v1.14.11 — August 2026

### Movviz AI

- Nouvelle source de suggestions : en plus de ses propres idées, Movviz AI puise maintenant aussi dans les recommandations TMDb pour le titre que tu regardes — les deux sources passent par le même tri final (qualité, mood, historique, retours).
- Les recommandations ne s'affichent plus comme un bloc de cartes silencieux : chaque suggestion est maintenant introduite par une petite phrase différente ("Tiens, je pense que ça devrait te plaire", "Sinon il y a ça"...), pour une vraie sensation d'échange plutôt qu'une liste brute.

## v1.14.10 — August 2026

### Movviz AI

- L'humour de l'assistant s'adapte maintenant à n'importe quel genre (pas seulement l'horreur) et ne réutilise jamais la même blague deux fois.
- Les anecdotes restent désormais toujours courtes — une phrase glissée naturellement, jamais un pavé.

## v1.14.9 — August 2026

### Movviz AI

- Correction d'un bug de fond : un prénom donné en conversation ne survivait pas à un « vider la conversation » — une erreur de calcul faisait que la détection de première conversation ne se déclenchait en réalité jamais correctement.
- Le prénom d'un utilisateur est maintenant aussi capté directement au niveau du code (plusieurs formulations reconnues), sans dépendre uniquement de la bonne volonté du modèle de langage à le noter.
- Correction d'une fuite d'affichage où un texte technique interne pouvait apparaître en clair dans une réponse, et d'un cas où l'assistant notait une absence d'information comme si c'était un souvenir.
- Movviz AI demande maintenant explicitement le prénom dès la première conversation si tu ne le lui as pas donné, et relance naturellement tant qu'il ne le connaît pas.
- Il évite désormais de reposer la même question d'ouverture à chaque message.

## v1.14.8 — August 2026

### Movviz AI

- Panneau « Je me souviens de toi » retiré du chat.
- Correction d'un bug où l'assistant répondait par de simples points de suspension au lieu d'une vraie réponse — notamment quand tu réagissais à une recommandation déjà proposée (une question, une blague) au lieu d'en demander une nouvelle.
- L'assistant ne prétend plus avoir mémorisé quelque chose qu'il n'a en réalité jamais reçu (ex. ton prénom avant que tu l'aies donné).

## v1.14.7 — August 2026

### Movviz AI

- Pour une demande vague ou générale ("un truc de nana", "un film pour toute la famille"...), Movviz AI se base désormais explicitement sur le vécu réel de la personne qui demande (ses propres vues, ses propres demandes — jamais celles d'un autre compte du foyer) plutôt que sur un cliché générique ; sans indice exploitable, il pose une question plutôt que de deviner au hasard.

## v1.14.6 — August 2026

### Movviz AI

- Nouveau mode « Surprends-moi » : demande explicitement d'être surpris ou de sortir de tes habitudes, et l'assistant privilégie des titres compatibles avec ton goût mais volontairement différents du choix évident — en te disant pourquoi.
- L'assistant nuance désormais ses recommandations : il distingue ce dont il est sûr de ce qui est plus exploratoire, plutôt que de présenter chaque suggestion comme une certitude.

## v1.14.5 — August 2026

### Réglages

- Bouton « Enregistrer » de Movviz AI dupliqué en haut du panneau : après avoir activé l'IA ou collé une clé API, plus besoin de faire défiler toute la liste des fournisseurs pour sauvegarder.

### Movviz AI

- Correction : le champ de message du chat rognait le bas du texte d'exemple (placeholder) au lieu de l'afficher en entier sur deux lignes.

## v1.14.4 — August 2026

### Movviz AI

- Nouveau moteur de mood : quand tu demandes une recommandation depuis une fiche, Movviz analyse le ton profond du titre de référence et de chaque candidat (humour, énergie, tonalité...) pour classer les suggestions selon la vraie proximité d'ambiance, pas juste le genre TMDb.
- Première conversation avec l'assistant : il se présente et pose jusqu'à 3 petites questions (prénom, ce que tu aimes regarder en ce moment...) pour commencer à te connaître — jamais plus, jamais un formulaire.
- Personnalité affirmée : toujours content de te retrouver, une pointe d'humour bien placée (ex. un film d'horreur), et parfois une anecdote sur un titre — toujours formulée avec prudence, jamais présentée comme une certitude absolue.
- Garde-fou permanent : l'assistant ne peut et ne pourra jamais supprimer quoi que ce soit dans Movviz, quelle que soit la façon dont on le lui demande.

## v1.14.3 — August 2026

### Découverte

- Correction du fond : la rangée « Plateformes » utilisait une correspondance approximative par nom sur le catalogue TMDb, qui pouvait accrocher un service obscur au lieu du bon (ex. un module complémentaire méconnu au lieu du vrai service attendu). Remplacée par une liste fixe et vérifiée des 10 plateformes les plus utilisées en France, avec leurs vrais logos en meilleure qualité.
- Suppression de la rangée « Diffuseurs », qui faisait doublon avec « Plateformes » (mêmes marques, en moins bien : limitée aux séries).
- Sur mobile, les tuiles Plateformes/Studios passent en icônes rondes et compactes au lieu du grand format rectangulaire pensé pour desktop.

### Movviz AI

- L'assistant retient maintenant les faits que tu lui donnes en conversation (prénom, préférence explicite…) d'une session à l'autre, en plus de ses souvenirs déjà existants (titres ajoutés, recommandations acceptées).
- Nouveau retour 👍/👎 sur chaque recommandation — sert de base à un classement plus pertinent des futures suggestions.
- Le modèle propose maintenant davantage de candidats en coulisses ; Movviz les filtre et les classe lui-même (qualité, nouveauté, retours passés, déjà demandé) avant de n'afficher que les meilleurs — et exclut désormais purement et simplement tout titre déjà entièrement vu.

## v1.14.2 — August 2026

### Découverte

- Les filtres de plateforme de streaming (Prime Video, Netflix, Disney+, etc.) sont maintenant de vraies plateformes reconnues par TMDb, valables pour films ET séries à la fois — aucune clé API supplémentaire requise.
- Correctif : choisir une plateforme repassait de force sur « Séries » même en étant sur « Films », et rebasculer sur « Films » supprimait le filtre plateforme en revenant au tableau de bord. Le filtre reste maintenant actif quel que soit le type parcouru.
- Nouvelle rangée « Plateformes » sur la page Découverte.

### Movviz AI

- Correction : l'assistant confondait le nombre de films vus par l'utilisateur avec le nombre total de films dans la bibliothèque, donnant des réponses fausses sur la taille de la collection.

### Fiabilité

- Correctif d'un plantage aléatoire du carrousel du tableau de bord (Hero) et des fiches à vidéo d'ambiance : deux animations de transition imbriquées pouvaient entrer en conflit pour retirer les mêmes éléments de la page au même moment, provoquant occasionnellement une erreur générale de l'application.

## v1.14.1 — August 2026

### Movviz AI

- Correction : le bouton de chat n'apparaissait qu'après un rechargement complet de la page une fois Movviz AI activé dans Réglages — il apparaît maintenant immédiatement.
- Nouveau journal (Réglages → Movviz AI, admin) : historique des derniers appels au chat avec fournisseur utilisé, succès/échec, latence — pour comprendre ce qui s'est passé sans deviner.
- Chaque fournisseur affiche maintenant où obtenir une clé API gratuite directement dans Réglages.
- Détection de quota/clé invalide élargie (403 en plus de 429) pour une bascule plus fiable entre les clés d'un même fournisseur.
- Nouvelle étape, entièrement optionnelle, pour activer Movviz AI et ajouter une clé dès la première configuration de Movviz.
- Le fond et le logo personnalisés d'une fiche privilégient maintenant la langue de l'interface (logo français si disponible pour un utilisateur en français, etc.) plutôt que la simple popularité.
- Le logo s'affiche aussi dans le carrousel Hero du tableau de bord, pas seulement sur la fiche.

### Fiabilité et confirmations

- Suppression d'une fiche (bouton corbeille) et suppression définitive depuis la Corbeille : une confirmation est désormais toujours demandée, plus aucune suppression accidentelle en un clic.
- Synchronisation Plex accélérée après un téléchargement : Movviz déclenche sa propre synchro quelques secondes après un import au lieu d'attendre jusqu'à 5 minutes.
- Correctif de plein écran : le conteneur du lecteur avait des classes CSS de mise en page inertes (variante non enregistrée), remplacées par une logique fiable.
- Éditeur d'image de fiche fusionné avec « Modifier la fiche » (un seul bouton crayon) — la personnalisation d'image reste ouverte à tout utilisateur, les réglages structurels restent réservés aux admins.
- Sous-titres YouTube désormais bien désactivés sur les vidéos d'ambiance (fiches et carrousel).

## v1.14.0 — August 2026

### Movviz AI — chatbox intelligente (nouveau)

- Nouvel assistant conversationnel (bulle flottante, désactivé par défaut) : comprend les demandes en langage naturel, ajoute des films/séries à la bibliothèque, recommande dans le même ton (« après Scary Movie, propose Naked Gun » plutôt qu'une comédie au hasard), répond aux questions courantes.
- Multi-fournisseur (Mistral, OpenRouter, Gemini) avec plusieurs clés par fournisseur, rotation automatique en cas de quota atteint, et bascule vers le fournisseur suivant si besoin — configurable depuis Réglages (admin).
- Mémoire par utilisateur : l'assistant se souvient des titres ajoutés et des recommandations acceptées, et connaît un résumé chiffré de l'activité (films/séries/épisodes vus, demandes, séries les plus regardées) — strictement isolée par compte, jamais mélangée entre utilisateurs.
- N'appelle jamais le modèle de langage sans une demande explicite de l'utilisateur : aucune analyse en arrière-plan, aucun impact sur le fonctionnement normal de Movviz si l'IA reste désactivée.

### Suivi « vu » enrichi

- Les fiches film/série et les épisodes affichent désormais un historique daté (« vu hier », « il y a 3 jours »…), combinant Plex et la lecture directe depuis Movviz.
- Nouveau bouton « marquer comme vu / non vu » manuel sur les films, les saisons et les épisodes — complète Plex pour tout ce qui a été regardé ailleurs.

### Fiches film/série

- Bouton de reprise repensé : quand une lecture est en cours, la fiche propose directement « Reprendre à HH:MM:SS » (avec l'avancement visible) au lieu d'un bouton « Lire » générique — le choix « reprendre ou recommencer » reste toujours proposé à l'ouverture du lecteur.
- Nouveau réglage (Réglages → Expérience) pour désactiver la bande-annonce en fond animé sur les fiches et garder une image fixe.
- Le fond et le logo d'une fiche peuvent maintenant être personnalisés : un nouveau bouton ouvre un sélecteur d'images alternatives issues de TMDb (tout utilisateur peut ajuster, comme pour les tags).

### File d'attente

- Nouvel état « En attente » et « Vérification » dans le suivi des téléchargements, pour mieux distinguer une recherche qui traîne d'un import en cours de contrôle.

### Fiabilité

- Correction d'un bug de configuration de build qui pouvait, sur une machine de développement, faire gonfler démesurément la sortie de compilation — sans impact sur les images Docker/l'installeur Windows.

## v1.13.92 — August 2026

### Téléchargement manuel : la règle des mots interdits ne s'applique plus

- **Cause** : le contrôle « terme interdit » post-téléchargement (`checkPostImportBlockedWord`) s'appliquait à TOUS les imports, y compris ceux lancés manuellement par l'utilisateur. Un téléchargement manuel dont le nom contenait un mot interdit (ex. VOSTFR) était supprimé et la bibliothèque remise en « missing » au lieu d'être renommé/déplacé.
- **Correctif** : un grab manuel (page recherche, fiche film, panneau « Ajouter une version ») marque désormais son infoHash comme manuel (`manualGrab.ts`, mémoire TTL 6 h) dès que le moteur l'accepte. À l'import, ce torrent est exempté du contrôle des mots interdits : il est renommé, déplacé et importé normalement. Seuls les grabs automatiques gardent la règle.
- Première acquisition automatique, séries, épisodes : comportement inchangé.

## v1.13.91 — August 2026

### « Mise à jour par qualité » ne crée plus de doublons (2) (3) (4)

- **Cause** : la décision « remplacer la vidéo existante » n'était marquée que par le flux « Ajout de version » (LOT6). Tous les autres chemins de grab d'un film déjà disponible — bouton loupe de la fiche (recherche qualité), upgrade automatique 6 h, upgrade-candidates, recherche manuelle — ne marquaient aucune intention : le moteur renommait le nouveau fichier avec un suffixe de collision « (2) »/« (3) » dès que le nom final était occupé par l'ancien fichier, qui n'était jamais supprimé.
- **Correctif** : toute nouvelle version grabée pour un film déjà disponible (`movie.file`) marque désormais une intention « replace » sur l'infoHash avant le grab (`autoGrab`, `searchAndReplace`, route grab avec recherche manuelle). À l'import, l'ancien fichier primaire est supprimé du disque (gardes de sécurité : racine moteur validée, profondeur ≥ 2, nom assaini, unlink non-récursif) puis le nouveau fichier est renommé vers son nom final — plus aucun doublon « (n) » dans Plex.
- Première acquisition, séries et épisodes : comportement inchangé.

## v1.13.90 — August 2026

### « Année minimale des carrousels » enfin respectée partout

- **Cause** : le réglage `minYear` (Réglages → Expérience dashboard) n'était appliqué qu'aux rangées « Découverte » et « Recommandé pour toi » du dashboard — le Hero cinématique, « Récemment ajoutés », « Prochainement », les upgrades, et TOUTE la page Découverte (carrousels + « Tout voir ») ignoraient le filtre : un film de 1931 pouvait apparaître malgré une limite à 1985.
- **Correctif** : le filtre est maintenant appliqué partout de façon uniforme :
  - Hero cinématique : `buildHeroSlides` reçoit `minYear` et n'inclut aucun slide sorti avant.
  - Dashboard : toutes les rangées (Découverte, Recommandé, Récemment ajoutés, Prochainement, Upgrades) passent par le même filtre.
  - Découverte : carrousels TMDb + rangées C411 + pages « Tout voir » filtrés ; une recherche explicite (ou un filtre année manuel) reste non filtrée.

## v1.13.89 — August 2026

### Plus jamais de crash « removeChild » (erreur d'affichage globale)

- **Cause** : `NotFoundError: Failed to execute 'removeChild' on 'Node'` envoyait l'app entière dans l'écran d'erreur global. Le déclencheur : le menu utilisateur ouvert (dropdown framer-motion/AnimatePresence) au clic « Déconnexion » — la navigation vers `/login` démontait le shell pendant que l'animation de fermeture était encore en cours, et framer-motion/React se disputaient le même noeud DOM pendant la phase de commit.
- **Correctif 1 (cause)** : `UserMenu.logout` ferme le dropdown immédiatement et laisse son exit animation se terminer (~300 ms) avant le fetch de déconnexion et la navigation — le shell n'est plus jamais démonté avec une animation en vol.
- **Correctif 2 (filet)** : nouvel `AppErrorBoundary` (React error boundary) autour de tout l'arbre AppShell — une erreur de commit (manipulation DOM externe concurrente : hls.js/dash.js/YouTube pendant un unmount) ne peut plus tuer la session dans le global-error par défaut : écran de récupération + remontage propre via « Réessayer ».
- Testé en Edge headless : login → logout avec dropdown ouvert → redirection `/login` sans aucune erreur console.

## v1.13.88 — August 2026

### Déconnexion : la redirection vers /login fonctionne enfin

- **Cause** : dans `UserMenu.logout`, `router.refresh()` était appelé immédiatement après `router.push("/login")`. Un refresh émis juste après une navigation vers une autre page annule la navigation en cours (il re-synchronise la page courante) — la requête RSC de `/login` partait, répondait 200, mais l'URL ne changeait jamais. Reproduit en Edge headless : cookie de session bien supprimé, back sain, mais l'utilisateur restait sur le dashboard jusqu'au rechargement manuel.
- **Correctif** : plus de `router.refresh()` après le push dans les 3 navigations de fin de session (`UserMenu.logout`, `PendingApprovalScreen.logout` et le factory reset d'`AboutPanel` — même pattern, même risque). La page de login revalide déjà `/api/auth/me` elle-même au montage, le refresh était inutile.
- **Bonus** : `destroySession()` comparait le cookie complet (`raw.sig`) aux sessions stockées (`raw`) — la session n'était jamais réellement supprimée de `sessions.json` (elle moisissait jusqu'à l'expiration). Il extrait maintenant le `raw` comme `resolveSession()`.
- Photos des acteurs en carrés arrondis (cohérent avec les posters, au lieu des ronds).

## v1.13.87 — August 2026

### « Rechercher et remplacer » : les remplacements de codec (x264 → x265/AV1) enfin suggérés

- **Cause** : les upgrades de codec et de formats personnalisés n'étaient cherchées que dans le cache RSS (~50-150 releases les plus récentes) — seule l'upgrade de langue déclenchait une recherche directe chez les indexeurs. Avec un cache ne couvrant presque jamais le catalogue (710 films en x264 alors que x265/AV1 sont préférés, constaté sur les données réelles), le panneau affichait « Aucun remplacement suggéré » alors que des versions meilleures existent — et que le bouton « Remplacer » en trouvait une.
- **Correctif** : les scans films et épisodes répliquent maintenant le fallback du grab — si le cache ne contient aucun candidat et que le film/épisode peut gagner au score de codec (score inférieur au meilleur codec configuré), une recherche directe bornée (25 par run, même budget que le fallback langue) est lancée sur les indexeurs non rate-limités. Les épisodes gagnent aussi les upgrades par score de codec (jusqu'ici réservées aux films), sans nécessiter `preferredVideoCodec`.
- Le bouton « Remplacer » est inchangé : il refait sa propre recherche directe, comme avant.

## v1.13.86 — August 2026

### Priorité au clic : désormais garantie côté client

- **Cause** : le marquage d'activité au re-rendu du layout serveur ne couvrait pas les navigations client — l'App Router ne re-rend pas les layouts à chaque navigation (ils sortent du cache routeur). Un clic de lien restait donc invisible de l'arrière-plan, qui ne cédait pas la main pendant le chargement de la page.
- **Correctif** : un nouveau composant client (UserActivityPing) écoute chaque clic réel (pointerdown en phase capture, limité à ~1/s, keepalive) et envoie un ping POST à `/api/activity/ping` qui marque l'activité dans le processus serveur. L'arrière-plan cède maintenant dès le clic, quel que soit le chemin de navigation — clic, chargement de page et recherche restent prioritaires pendant les scans, bulk et téléchargements.

### Ré-téléchargement : l'ancienne version est réellement remplacée

- **Cause** : la lecture est résolue via Plex (ratingKey → version primaire du film). Après un ré-téléchargement, l'ancien fichier restait sur disque → Plex conservait deux versions du même film et servait toujours l'ANCIENNE (observé en direct : Alita en SBS, version non-SBS téléchargée, lecture encore en SBS).
- **Correctif** : tout import de remplacement (sélection manuelle, mise à niveau qualité) supprime l'ancien fichier du disque dès qu'un fichier primaire existait — sauf choix explicite « Ajouter comme version supplémentaire ». Suppression gardée (jamais le fichier importé lui-même, jamais hors racine bibliothèque) ; Plex rescanne ensuite et ne voit plus qu'une seule version : la lecture sert la nouvelle.

### Réinitialisation d'usine — plus de dossier config, retour au wizard

- **Problème** : supprimer le dossier config à chaud ne servait à rien — le serveur en cours d'exécution régénère les fichiers depuis sa mémoire (cache globalThis, écritures coalescées 300 ms) et la session cookie reste valide ; l'app continuait de s'afficher normalement, sans wizard.
- **Correctif 1 — détection automatique** : si plus aucun compte n'existe (dossier config supprimé), l'AppShell redirige automatiquement vers le wizard (`/setup`) au lieu d'afficher une app cassée.
- **Correctif 2 — bouton « Réinitialisation complète »** dans Réglages → À propos (admin) : purge tous les caches mémoire du serveur, supprime le dossier config (suppression validée : chemin absolu + profondeur), efface le cookie de session, puis ouvre le wizard au rechargement.

## v1.13.85 — August 2026

### Correction : le plafond de 10 cartes ne concerne que la rangée tendance à classement

- **Rappel du problème** : seule la rangée « Tendances Movviz » (celle avec les chiffres du top 10) affichait plus de 10 cartes — les autres rangées fonctionnaient parfaitement avec leur longueur d'origine.
- **Correctif v1.13.84 ajusté** : la limite de 10 cartes est restreinte à la seule rangée tendance fusionnée (tendances ∪ populaires), à la source. Toutes les autres rangées — recommandé pour toi, nouveautés, kids, etc. — reprennent exactement leur longueur d'origine ; aucune régression d'affichage sur les rangées qui n'étaient pas concernées.

## v1.13.84 — August 2026

### Rangées « Tendances Movviz » : toujours 10 cartes maximum

- **Cause** : la rangée fusionnée « tendances ∪ populaires » n'était pas plafonnée — contrairement à la rangée « Tendances » simple (10 max) — et le Dashboard affichait la liste complète (jusqu'à ~40 cartes) dès que la fusion dépassait 10. Résultat : des rangées surchargées avec cartes sans rang, chargement lourd et affichage problématique (observé notamment sur Mac ARM).
- **Correctif** : toutes les rangées de `/api/metadata/rows` sont désormais plafonnées à 10 cartes (même règle que « Tendances »), et le Dashboard applique aussi la limite en ceinture de sécurité. Le bouton « Voir tout » ouvre toujours la version paginée complète.

## v1.13.83 — August 2026

### Priorité absolue au clic et au chargement de page

- **Navigation et chargement marquent désormais l'activité utilisateur** : le layout racine (re-rendu serveur à chaque navigation App Router) marque l'activité dès qu'une session est présente — avant, une navigation pure (sans appel API derrière) restait invisible du système de priorité, et l'arrière-plan ne cédait pas la main pendant le chargement de la page. Chaque clic de lien fait donc céder l'arrière-plan immédiatement (yieldToUser), qui reprend 4 s après la dernière interaction.
- **Le sync Plex cède maintenant la main** : c'était le dernier gros consommateur sans cession — ses boucles (films, séries, sections) faisaient des centaines de fetch Plex/TMDb séquentiels sans jamais s'interrompre pendant que vous cliquiez. `yieldToUser("sync Plex films/séries")` est désormais appelé à chaque item et à chaque section ; une navigation le met en pause jusqu'à 30 s, puis il reprend.
- **Recherches manuelles plafonnées** : la recherche en direct (fallback indexeurs) lançait `Promise.all` sur tous les indexeurs sans aucune limite — 3 onglets + un grab pendant une bulk = des dizaines de sockets ouverts, et tout le serveur (clics inclus) ralentissait. Un sémaphore global limite à **2 recherches directes simultanées** (la suivante attend un slot ≤ 15 s puis passe quand même) : le chargement de page reste fluide pendant les pics.
- **Rappel** : le reste du mécanisme était déjà en place — lanes (`runBackground`), rate-limit indexeur avec réserve garantie à l'utilisateur (5 slots/hôte + 10 global), file de jobs avec watchdog 10 min et concurrency réduite pendant les téléchargements.

## v1.13.82 — August 2026

### Logs de diagnostic sous-titres (mode ffmpeg)

- Le démarrage du remux logue la sortie WebVTT ajoutée (`[remux] sortie WebVTT piste=0:s:N`) ; la route des sous-titres logue le chemin emprunté à chaque demande (`[subtitle] FAST PATH fichier=...` vs `[subtitle] pas de session live — extraction dédiée`). Permet de trancher immédiatement dans `docker logs` si le lecteur instantané est utilisé.

## v1.13.81 — August 2026

### Sous-titres mode ffmpeg : quasi instantanés (0,5 s au lieu de ~1 min)

- **Nouveau fast path** : le process de remux (qui lit déjà le fichier pour produire la vidéo) écrit **aussi** la piste de sous-titres texte en WebVTT dans un fichier temp, en sortie secondaire — au rythme de la lecture du film, sans aucune lecture disque/réseau supplémentaire. La route des sous-titres tail-e ce fichier et streame les cues au lecteur : **le premier cue arrive en ~0,4 s** (vérifié par reproduction locale), au lieu d'attendre qu'une extraction séparée relise tout le fichier depuis le début (~1 min sur NAS).
- **Bascule automatique de session** : au seek, au changement de qualité ou d'audio, le remux redémarre avec un nouveau fichier temp — le stream de sous-titres bascule seul dessus (temps absolus identiques, aucun trou dans les cues), sans interruption pour le lecteur. En pause, l'extraction suit la vidéo (backpressure) et reprend seule.
- **Fallback conservé** : piste texte non pré-extraite (autre langue que la piste par défaut) → extraction ffmpeg dédiée comme avant ; pistes image (PGS/VobSub) → repli transcode Plex (HLS) inchangé.
- **Sécurité** : fichiers WebVTT temporaires supprimés à la mort de la session (unlink ciblé, nom restreint dans le répertoire temp système uniquement — jamais de suppression récursive).

## v1.13.80 — August 2026

### Sous-titres mode ffmpeg : 2e bug racine — le parseur ne comprenait pas le format de ffmpeg

- **Corrigé** : les sous-titres restaient invisibles même après le fix du double-annulation — cause confirmée par reproduction locale de l'extraction : le muxer WebVTT de ffmpeg écrit les lignes de timing en `MM:SS.mmm` quand les heures valent 0 (film de moins d'1h → **aucun** cue parsé ; film plus long → seulement les cues après la 1ère heure). Le parseur exigeait `HH:MM:SS.mmm` : les heures sont désormais optionnelles dans la regex, les deux formats sont acceptés et les temps restent corrects (0h36m12s → 2172s).
- **Vérifié par reproduction** : fichier MKV de test avec 3 cues (1s, 5.5s, 1h02m) → ancienne regex : 1 cue sur 3 ; nouvelle regex : 3 sur 3, secondes exactes.

## v1.13.79 — August 2026

### Sous-titres du mode ffmpeg : bug racine corrigé (ils ne chargeaient jamais)

- **Corrigé** : en mode ffmpeg, les sous-titres textes (SRT/ASS/SSA/WebVTT) ne s'affichaient jamais — cause racine confirmée en direct : au chargement d'une piste, la fonction de nettoyage annulait le fetch de sous-titres qu'on venait tout juste de lancer (double `abort()` sur le même AbortController), et le gestionnaire d'erreur considérait cette annulation volontaire comme un cas normal → retour silencieux, aucun repli, aucun message. Les pistes sont désormais chargées sans être sabotées : extraction WebVTT locale (méthode Plex : sous-titres servis à part et rendus par le client, jamais incrustés dans la vidéo), rendu via la balise `<track>` native, temps réels du film (décalage `seekBase` recalculé à chaque seek).
- **Amélioré** : le track est construit **immédiatement** au chargement de la piste — les sous-titres apparaissent au fil de l'arrivée des paquets d'extraction au lieu d'attendre la fin de lecture du fichier entier (long sur NAS, ffmpeg lit tout le film pour extraire la piste).
- **Rappel** : pistes image (PGS/VobSub, non convertibles en texte) → bascule automatique sur le transcode Plex (HLS) comme avant.

## v1.13.78 — August 2026

### Plein écran : les contrôles Movviz restent maîtres

- **Corrigé** : le bouton plein écran passait le `<video>` seul en fullscreen natif → le navigateur imposait ses propres contrôles, qui affichaient le temps du **flux** (repart de 0, relatif au seek) au lieu de la position réelle du film, et dont le seek natif ne rechargeait pas la session serveur — le « temps du buffer au lieu du film, impossible d'avancer » signalé en plein écran. Le plein écran s'applique désormais au **conteneur du player** : nos contrôles (barre de progression avec `seekBase + currentTime`, menus, header, double-tap, gestes) restent affichés et fonctionnels, fond noir cinématique. iPhone conservé sur le plein écran natif du `<video>` (la Fullscreen API n'existe pas sur un conteneur iOS — limite navigateur, inévitable).

## v1.13.77 — August 2026

### Transcode vidéo optimisé NAS + crash serveur corrigé

- **Optimisé — transcode vidéo local pensé pour le NAS** : l'encodeur passe de `veryfast` à **`ultrafast` + `zerolatency`** (frames livrées dès encodées, pas de lookahead) — sur un NAS ARM/SoC, le premier buffer arrive ~2× plus vite et les reprises après rebuffer repartent immédiatement. Le **GOP est raccourci à 2 s** (`g 48`) : un seek ou un changement de qualité re-synchronise en moins de 2 s au lieu d'attendre un keyframe tiré au hasard (souvent 10 s+ — c'est ce qui donnait « le transcode vidéo rame »). Profil `main` pour un décodage hardware garanti sur tous les clients. Débits sobres inchangés (10/6,5/4/2,2 Mb/s) — la qualité reste correcte, c'est la latence qui chute.
- **Corrigé — crash serveur « Invalid state: Controller is already closed »** : quand le client abandonnait une session de transcode vidéo (seek, changement de qualité, fermeture du lecteur), la course entre la propagation asynchrone du cancel HTTP et l'arrêt de ffmpeg pouvait détruire un flux dont le controller Web était déjà fermé → exception non rattrapée qui tuait le process serveur (503 généralisé). Les flux abandonnés sont désormais marqués dès l'abort de la requête et ne sont plus jamais détruits avec erreur ; l'erreur reste propagée pour les vrais échecs d'encodage (repli HLS intact).

## v1.13.76 — August 2026

### Smartphone : lecteur niveau Netflix, option « année minimale » pour les carrousels

- **Nouveau — Réglages → Dashboard → Hero → Année minimale des carrousels** : choisis l'année à partir de laquelle les films sont affichés dans les carrousels « Découverte » et « Recommandé pour toi » — fini les vieilleries de 1955. « Toutes les années » par défaut, aucune modification de bibliothèque, filtrage uniquement à l'affichage.
- **Nouveau — lecteur smartphone (375px/768px)** : double-tap gauche/droite sur la vidéo = recul/avance rapide ±10 s avec retour haptique et toast (comme Netflix), le tap simple affiche les contrôles sans jamais couper la lecture, la barre de contrôles ne déborde plus (boutons transcode/lecture directe repliés sur tablette+, volume réservé au desktop où son curseur apparaît au survol).
- **Corrigé — iPhone** : bouton plein écran fonctionnel (webkitEnterFullscreen), respect des zones de sécurité (notch et barre d'accueil), surface tactile du slider agrandie (32px), plus de rebond élastique parasite.
- **Corrigé — mode clair** : boutons du header, badges d'état et menus du lecteur sont désormais forcés en sombre cinématique (noir translucide) — fini les icônes blanches sur fond blanc ; l'auto-masquage des contrôles ne ferme plus un menu en cours de lecture.
- **Perf mobile** : flou de l'ambiance réduit sur petit GPU (max-sm:blur-2xl), Ken Burns conservé.

## v1.13.75 — August 2026

### Lecteur : HLS devient une option manuelle, profils de compression ffmpeg, design premium

- **Nouveau — stratégie de lecture** : le transcode HLS (Plex) n'est plus choisi automatiquement. En mode « Auto », la lecture passe par la **lecture directe ou le remux FFmpeg local** ; si aucun moteur local ne peut lire le fichier, une erreur explicite s'affiche au lieu de basculer silencieusement sur le transcode Plex. HLS reste disponible **manuellement** dans Réglages → Plex → Moteur de lecture (« HLS (transcode Plex) — manuel ») pour les situations où il reste utile (sous-titres image PGS/VobSub, piste audio exotique, réseau limité).
- **Nouveau — profils de compression ffmpeg** : le menu Qualité du lecteur propose désormais **Original / 4K / 2K / FHD / HD** avec un véritable transcode local (libx264 très rapide, CRF 23, débits sobres pensés NAS : 10 / 6,5 / 4 / 2,2 Mb/s, downscale sans jamais dépasser la source). « Original » conserve la copie bit-exacte actuelle (zéro CPU). Le changement de qualité recharge la session ffmpeg à la position courante ; sur une leg directe/MSE, le lecteur bascule sur le transcode local.
- **Nouveau — design premium du lecteur** : scrim dégradé en bas de l'écran (fini le bandeau opaque), barre de progression fine qui s'épaissit au survol avec fill dégradé lumineux et vignette de scrub qui zoome, bouton lecture/pause central géant, menus en verre dépoli avec coche sur l'élément actif, toast de feedback sur les skips ±10 s, anneau de chargement à la marque, carte de reprise et écran d'erreur redessinés, header en surimpression dégradée en mode plein écran, vignette cinématique et respiration Ken Burns de l'ambiance, curseur masqué quand les contrôles disparaissent.

## v1.13.74 — August 2026

### Lecteur : position de lecture correcte en mode ffmpeg, sous-titres 100 % locaux sans Plex

- **Corrigé** : en mode ffmpeg, la barre de progression se remettait au début après un clic au milieu de la vidéo (le contenu, lui, se positionnait bien). Le flux remuxé est un MP4 fragmenté sans index : le navigateur repart de zéro à chaque seek/rechargement, même si le serveur cherche à la bonne position. Le lecteur affiche et sauvegarde désormais `seekBase + currentTime` (position du dernier seek + temps rejoué), et le repère est aussi conservé quand on change de piste audio ou qu'on coupe le lecteur.
- **Nouveau** : les sous-titres fonctionnent maintenant **sans passer par Plex** en mode ffmpeg — Movviz extrait lui-même la piste de sous-titres du fichier brut via ffmpeg (conversion en WebVTT) et la rend via la balise `<track>` native du navigateur, avec un décalage recalculé à chaque seek. La vidéo reste copiée bit-exacte, aucun transcode vidéo n'est nécessaire. Les pistes **texte** (SRT, ASS, SSA, WebVTT, mov_text…) restent sur le moteur ffmpeg ; les pistes **image** (PGS/VobSub des remux Blu-ray, non convertibles en texte) basculent sur la leg HLS comme avant. Retirer les sous-titres ne quitte plus le mode ffmpeg.

## v1.13.73 — August 2026

### Lecteur : moteur ffmpeg respecté, détection de son en moins d'une seconde, choix de piste audio en mode ffmpeg

- **Corrigé** : quand le moteur **ffmpeg** est sélectionné dans Réglages → Plex, le lecteur relançait parfois une lecture directe au lieu du remux local — le choix du moteur n'entrait pas dans le calcul de stratégie. Désormais, moteur ffmpeg = remux ffmpeg pour tout fichier (le bouton ⚡ relance aussi le remux plutôt qu'une lecture directe), avec HLS en dernier recours si ffmpeg est indisponible.
- **Amélioré** : la veille de silence de la lecture directe détecte désormais une piste audio muette en **moins d'une seconde** (fenêtre 800 ms) au lieu de 6 s, puis escalade vers le **remux ffmpeg local** (son transcodé en AAC, vidéo copiée) avant de retomber sur le transcodage Plex. Le verdict ne tombe qu'une fois le décodage réellement commencé, pour ne jamais confondre un démarrage lent avec un vrai silence (aucune régression pour les vidéos compatibles).
- **Nouveau** : les menus piste audio / sous-titres sont maintenant disponibles quand le moteur ffmpeg est actif — changement de langue audio direct (session remux rechargée avec la bonne piste, position conservée), et bascule automatique vers la leg HLS (Plex) quand un sous-titre est demandé (le remux local ne grave aucun sous-titre).

## v1.13.72 — August 2026

### Nouveau : réglage de langue audio préférée pour le lecteur

- **Nouveau** : Réglages → Plex propose désormais une langue audio préférée pour le choix de piste par défaut à la lecture (français, anglais, espagnol, allemand, italien, néerlandais) — sur "Automatique" (par défaut), suit la langue de l'interface comme avant ; un compte qui utilise Movviz en français mais préfère l'audio anglais peut désormais le dire explicitement, sans que ça change son interface.

## v1.13.71 — August 2026

### La piste audio dans la langue de l'interface était choisie... puis silencieusement écrasée par une autre piste du même codec

- **Cause racine confirmée en direct** (Jurassic Park 499959, deux pistes AC-3 français/anglais) : la piste française était correctement choisie — à la fois par la nouvelle règle de langue et par le "selected" de Plex lui-même — mais un mécanisme de repli plus ancien (pensé pour fuir un codec vraiment indécodable, ex. DTS → AC-3) ne vérifiait jamais si la piste de secours avait un codec réellement différent. Les deux pistes de ce film étant toutes les deux en AC-3, ce repli "réussissait" en basculant vers l'autre piste (anglaise) simplement parce qu'elle n'était pas exclue — sans apporter la moindre compatibilité supplémentaire, écrasant silencieusement le bon choix français.
- **Corrigé** : le repli exige désormais un codec réellement différent de celui de la piste déjà rejetée.

## v1.13.40 – v1.13.70 — August 2026

### Lecture vidéo : chaîne de secours multi-niveaux, remux ffmpeg local, lecteur mis à niveau

- **Nouveau** : la lecture d'un fichier passe désormais par une chaîne de secours à plusieurs niveaux, chacun essayé automatiquement selon ce que le navigateur peut réellement décoder — lecture directe → MSE (copie bit-exacte, parseur MP4 maison) → **remux ffmpeg local** (nouveau moteur, prend le relais pour tout conteneur/codec que le parseur MSE ne gère pas, MKV en particulier) → DASH/HLS (transcodage Plex, dernier recours). Le remux ffmpeg récupère le fichier source brut directement chez Plex et le remuxe lui-même (copie vidéo à coût CPU nul, audio copié ou transcodé en AAC selon le codec) — zéro dépendance à la décision de transcodage de Plex, qui s'est révélée être une heuristique interne non documentée et non influençable de l'extérieur (refus de copier le bitstream HEVC en HLS quel que soit le paramètre envoyé côté client, quelle que soit la variante testée).
- **Corrigé** : le protocole DASH est désormais utilisé pour toute source HEVC/AV1 ou toute session de transcodage — c'est le seul protocole où Plex honore la copie du bitstream HEVC (le HLS ré-encode systématiquement ces sources, y compris en mode "audio seul", ce qui était la vraie cause du lag ressenti). Le profil client déclaré à Plex ("Plex Web") couvre désormais HEVC/AV1 pour HLS ET DASH, et les deux modes "Transcodé (audio)"/"Transcodé (vidéo)" du menu — un temps inversés — pointent vers le bon comportement Plex.
- **Corrigé** : plusieurs pièges de décodage audio identifiés et résolus en conditions réelles — l'AC-3 copié dans un MP4 progressif n'est pas décodé nativement par Chrome/Edge (contexte différent du transmux hls.js/MSE, corrigé en restreignant la copie du remux aux codecs universellement décodables et en transcodant le reste en AAC), et Dolby Digital(+) ne peut pas être observé par la veille de silence (elle se base sur le graphe Web Audio, hors de portée pour ces codecs) — chacun de ces cas est maintenant détecté ou évité correctement plutôt que de produire une lecture silencieuse sans erreur visible.
- **Corrigé** : robustesse du pipeline durcie au fil de tests en conditions réelles — conditions de course dans le moteur MSE et dans les sessions ffmpeg (buffers, seek, arrêt propre du flux serveur quand le client abandonne, y compris un cas qui pouvait faire planter tout le serveur), durée et position de lecture fiabilisées pour le flux ffmpeg (conteneur fragmenté sans durée connue à l'avance côté navigateur).
- **Nouveau** : le lecteur choisit désormais la piste audio par défaut selon la langue de l'interface Movviz (même règle que le badge audio), n'active des sous-titres automatiquement que si aucune piste audio ne correspond à cette langue, affiche une vignette d'aperçu au survol de la barre de progression (relayée depuis Plex, qui la génère déjà pour son propre lecteur), et gère de nouveaux raccourcis clavier (volume, saut direct par pourcentage) en plus des raccourcis existants (lecture, ±10s, plein écran, muet, fermer).

## v1.13.65 — August 2026

### Le Hero épinglait toujours les mêmes titres

- **Corrigé** : les pools sans ordre naturel (suggestions personnalisées, découverte, jamais regardés) sont désormais mélangées avec une graine déterministe par jour et par utilisateur — rotation toutes les 24 h au lieu des mêmes 2-3 titres épinglés indéfiniment ; les pools chronologiques (recentlyAdded, upcoming, recentActivity) ne sont pas touchés.

## v1.13.63 — August 2026

### Une série avec un seul épisode "à venir" s'affichait comme manquante — la carte série ignorait le statut "upcoming"

- **Cause racine confirmée** : `LibrarySeriesCard` calculait l'exhaustivité d'une série avec `available === monitored.length`, en comptant les épisodes non encore diffusés ("à venir") comme s'ils devaient déjà être disponibles — une série entièrement téléchargée avec un seul épisode pas encore diffusé retombait donc sur le badge ambre "manquant", alors que `SeasonAccordion`, `TitleContent` et la page Bibliothèque traitent déjà correctement "disponible OU à venir" comme complet.
- **Corrigé** : la carte série applique désormais la même règle que partout ailleurs dans l'app.

### « Rechercher et remplacer » proposait de remplacer un fichier par un fichier quasi identique quand la langue actuelle était inconnue

- **Cause racine confirmée en direct** : quand la langue du fichier possédé n'est pas connue (non détectée), toute release en cache dans la langue cible (VF) était proposée comme "amélioration", sans jamais vérifier si elle apportait quoi que ce soit de réel — la même résolution, le même codec (x264≈H.264, x265≈HEVC affichés différemment mais identiques) et une taille quasi identique déclenchaient quand même une proposition de remplacement. Le garde-fou existant (`isMeaningfulUpgrade`, écart de taille ≥ 10 %) était explicitement contourné pour ce cas précis ; côté séries, ce garde-fou n'existait tout simplement pas.
- **Corrigé** : les propositions basées sur la langue exigent désormais le même écart de taille minimum (10 %) que les autres types d'amélioration, côté films comme côté épisodes — les suggestions de résolution/codec réels ne sont pas affectées.

## v1.13.39 — August 2026

### Added an opt-in toggle for YouTube trailer search — off by default explains why trailers stayed in English

- **Added**: the YouTube search fallback for trailers (used whenever TMDb has none in the viewer's language) is a page scrape, not an official API — it depends on YouTube not rate-limiting the server's IP, and a single silent failure gets cached for 24h, so it was always off by default. That default is why trailers kept showing in English despite the mechanism existing and working correctly when tested directly. A new toggle in Réglages → Tableau de bord ("Bandes-annonces") turns it on — off by default still, but now an explicit, visible choice instead of a silent one.

### Titles stuck "searching" gave the "Downloading" tile a nonzero count with nothing there to explain it

- **Added**: instead of just no longer counting "searching" items as downloading (last release), they now get their own dedicated "Recherche en cours" dashboard tile — so that number doesn't just disappear, it moves to where it actually belongs.

---

## v1.13.36 — August 2026

### The "Downloading" dashboard tile could show a nonzero count with nothing actually downloading

- **Fixed**: the tile counted episodes/movies still "searching" (actively looking for a release, no torrent grabbed yet) as if they were downloading. Confirmed live: a whole season stuck in "searching" with no active torrent inflated the count to 9 while zero downloads were actually running. The tile now only counts items with a real active download.

### A title's play button could disappear entirely with no explanation

- **Fixed**: the watch button on a title page was gated entirely on Plex having already linked the file — a file Movviz already has ready, but that Plex hasn't scanned into its own library yet (a normal async timing gap), showed no button at all instead of something explaining the wait. It now shows a clearly disabled placeholder with a tooltip instead of vanishing.

### Two unrelated title-page buttons shared the exact same icon

- **Fixed**: "manage versions" and "view saga/collection" both used the same stack icon, confusing on a title that has both. The collection link now uses a visually distinct icon.

---

## v1.13.34 — August 2026

### The same notification could keep firing for content that had been available for days

- **Fixed**: notifications were never deduplicated — a scheduled job re-scanning content it couldn't fully clean up after import could re-emit the exact same "now available" notification every run, confirmed live with a season-available notification repeating every ~30 minutes for a title that had actually been available for a week. The same notification kind with the same details now only fires once within a one-hour window; a genuine repeat further out (e.g. days later) still comes through normally.

### The "Classic" dashboard mode was reworked to match "Cinema" minus the hero

- **Changed**: Classic mode now reuses everything Cinema mode offers — the compact stat pills and the full row layout (Tendances, Suggestions adaptées, Ajouts récents, etc.) — just without the large hero banner at the top, per feedback. It previously fell back to a bare stat-tile grid and a flat "recently added" list with none of Cinema's rows.

---

## v1.13.33 — August 2026

### Added a manual seed toggle for completed downloads

- **Added**: a completed download in the queue now has a dedicated button to start or stop seeding it, independent of the pause/resume controls used for active downloads. Turning it off genuinely halts upload activity rather than just hiding a status — for the default download engine this fully detaches the torrent from peers; turning it back on re-establishes it, rebuilding the original file layout as needed if the files were already moved into the library, without ever touching or re-downloading the library copy.

### Poster row titles weren't centered under their cards

- **Changed**: the title under each poster card in the dashboard rows (Tendances, Suggestions, Ajouts récents) is now centered under the poster, per feedback — previously it could sit off-center, especially in the ranked Top-10 row.

---

## v1.13.32 — August 2026

### Downloads never showed a time remaining

- **Fixed**: the queue's "temps restant" (ETA) field was only ever computed by two of the three download-engine backends — the default one (the engine actually used day to day) never passed a `timeRemaining` value through at all, so the field was always empty in the queue view. It's now computed the same way the other backends already do (remaining bytes over current speed), so an active download shows a real estimate.

---

## v1.13.31 — August 2026

### A working file path could get silently overwritten by Plex's own view of the filesystem

- **Fixed**: on every Plex sync, an already-correct, working file path for a movie or episode could be overwritten by whatever path Plex itself reports for that file. When Plex and Movviz run in separate containers with different volume mounts for the same physical media, Plex's reported path doesn't exist from Movviz's own filesystem view — so a perfectly good, working path silently turned into a broken one, flooding "Réparer les chemins" with false positives for titles that were never actually broken. Movviz now learns the correspondence between Plex's path layout and its own automatically — by comparing, for a title it already tracks correctly, its own verified working path against what Plex reports for that exact same title — and translates future Plex reports through that learned mapping instead of trusting them blindly. No settings screen, no manual configuration: it deduces the mapping itself from data it already knows for certain. A path is only ever written if it's independently verified to exist on disk first — a wrong or stale mapping can at worst produce a false "missing" flag (recoverable by hand), never a silently lost reference to a real file.

---
## v1.13.30 — August 2026

### "Réparer les chemins" could suggest hundreds of completely unrelated files as candidates

- **Fixed**: when a broken episode file couldn't be found by its exact recorded filename, the last-resort fallback matched it against every video file in the whole library sharing the same season/episode numbers — regardless of which show it actually belonged to. Confirmed live: a single broken episode could come back with 500+ "candidates" that were really just every other show's own episode 1, episode 2, etc. This fallback now only offers files that plausibly belong to the actual series (by filename or folder name), so the suggestion list is short and relevant again. Present since v1.12.86 — not something changed in this recent batch of fixes, and no other matching path (exact filename, expected-path, or the duplicate-conflict warning) was touched.

### Trending row's Top-10 numerals overlapped too much of the poster

- **Changed**: the ranking numeral behind each Top-10 card in the "Tendances" row sat too far under the poster, leaving only a sliver visible to the left. It now overlaps far less — most of the number is visible to the left of the card, with just its trailing edge tucked behind, per feedback.
- **Changed**: the "Tendances" row now shows first on the dashboard, above "Ajouts récents", per feedback.

### Collection "download missing" could grab the wrong title instead of the actually missing one

- **Fixed**: two compounding bugs, both confirmed live across several collections. First, the button computed which titles were missing from a shared, app-wide cached library/collection snapshot that could be stale with nothing visibly wrong on screen — both the library and the collection's part list are now re-fetched fresh right before downloading. Second, and the more consequential one: a duplicate-detection guard meant to catch TMDb listing the same released film under two ids used fuzzy title matching with no real year requirement — it could silently reuse an unrelated, already-owned entry for an unconfirmed franchise placeholder, or confuse a real film with a same-franchise featurette a year off with an extra title suffix. That guard now requires an exact normalized title AND an exact, confirmed release year on both sides before ever trusting a match.

### Friend accounts were all getting the server owner's own Plex watch history

- **Fixed**: every linked friend account carried a genuinely distinct Plex identity and token, yet all of them synced the exact same watch counts as the account that owns the server. Root cause confirmed against Plex's own documented behavior: the endpoints used to sync watch status report `viewCount` from the server owner's perspective only, regardless of which valid account's token makes the request — no request header can change that. Watch-status sync now uses Plex's session-history endpoint instead, queried with the admin token and filtered by each account's own Plex id — the way Plex actually tracks per-account viewing — working the same for friend accounts and Home-managed profiles now, instead of two separate paths.

## v1.13.22 — August 2026

### "For you" recommendations are strictly per-account again, and a Plex watch-sync failure no longer looks like "watched nothing"

- **Changed**: reverted v1.13.21's household-blending — after more feedback, "For you" is back to being built ONLY from an account's own Plex watch history, with no signal from any other account, even a small one. An account with just a couple of watched titles now gets a personalized row from those alone, instead of needing a minimum before anything shows.
- **Fixed**: the Plex watch-status sync silently swallowed every error (network hiccup, expired token, unreachable section) and saved an empty result regardless — indistinguishable from "this account genuinely hasn't watched anything," and capable of quietly erasing real watch history on a transient failure. It now leaves existing data untouched when a sync can't reach any library section, and every sync attempt — success or failure, and for which account — is logged to Réglages → Journaux, so a silently-failing account is finally visible instead of just looking empty.

### "For you" recommendations can now draw on the whole household's Plex history, not just your own

- **New**: when an account's own Plex watch history is thin or empty, its "For you" row now also blends in what other accounts on the same instance have watched (weighted lower than the account's own history) — so someone without their own Plex link can still get a real, personalized row instead of the flat generic "top rated" fallback. This only kicks in once at least two other accounts have real watch data of their own — a single other account's taste is never used as a stand-in "household" signal, to avoid quietly cloning one person's picks onto someone else. Each account's own row stays exactly as personal as before; this only ever adds a broader signal on top, never replaces the account's own history when it's already there.

### Episode titles and descriptions always came back in French, regardless of the interface language

- **Fixed**: the season/episode data call (thumbnails, titles, descriptions — added in v1.13.12 and extended to owned series in v1.13.19) never told TMDb which language to answer in, so it silently defaulted to French for every user, even with English (or any other) selected as the interface language. This was the exact same bug already fixed once for title detail pages — just never applied to this specific call. It now follows the app's selected language like everywhere else.

### Episode thumbnails and descriptions now show up everywhere, not just for series you don't own yet

- **Fixed**: v1.13.12 added a thumbnail and short description to each episode row, but only for series not yet in your library — episodes of series you already own showed as plain text rows with no preview at all. Both views now pull from the same live TMDb data, so a downloaded/available episode shows exactly the same preview as one you haven't grabbed yet — with none of the existing quality badges, watched marker, status pill, or search buttons removed.
- **Fixed**: episode air dates in that same list rendered in your browser's own locale format regardless of Movviz's selected language (e.g. showing the US month/day order even with French selected) — now consistently follows the app's language, like every other date in Movviz.

### Retrying a partially-imported season pack could try to rename its leftover .nfo into an episode file

- **Fixed**: once every real video file in a season pack had already been matched and moved on an earlier partial run, a retry would find zero video files left and fall back to treating any remaining file — including the release's `.nfo` — as "the episode to import," attempting to rename it to something like `S03E02.nfo` and failing outright once that didn't match what was actually on disk. Leftover `.nfo`/`.txt`/image/checksum files are never episode content and are already cleaned up automatically once import finishes — they're now excluded from that matching entirely instead of causing a failed, user-visible import error.

## v1.13.17 — August 2026

### The slowdown logs you were told about now actually show up in Settings → Logs

- **Fixed**: the search-diagnostics log could fill up its 2000-line buffer in a few minutes during heavy background passes (each episode search writes ~10 lines, several of them debug), silently pushing out the important info lines — including the new background-slowdown lines. The buffer now holds 4000 lines, so `priority.yield` entries survive the noise.
- **New**: the log panel in Settings → Logs now tails live — it refreshes every 5 seconds while the tab is visible, so lines written by background work appear as they happen instead of only after a manual refresh. No re-render when nothing changed.
- **Fixed**: all log sources now live in one place — the transcode log panel moved from the Diagnostics tab to Settings → Logs, which now shows search/diagnostic, engine, resolver and transcode logs together.
- **Changed**: background-slowdown log lines now get their own color in the panel, so "Arrière-plan bridé [bulk manquants]…" entries stand out at a glance.

## v1.13.16 — August 2026

### Background slowdowns are now visible in the logs — with the user responsible

- **New**: background work (the manual "search everything missing" bulk, scheduled RSS matching, quality upgrades, missing-release retries) now pauses whenever you're actively using the app and resumes a few seconds after you stop — you never feel it. Every time such a slowdown actually happens, the diagnostics search log records it in one clean, readable line: which background task was bridled, which user was active (name + id), and how long the wait lasted (e.g. "Arrière-plan bridé [bulk manquants] pendant 12.3s par l'utilisateur actif admin (id:1)").
- **Fixed**: silent frontend polling no longer counts as user activity. The status polls (engine torrents every 500ms, jobs every 2s, perf metrics every 5s, Plex activity every 5s, playback progress every 10s…) kept the app marked as "active" forever as soon as a single page was left open — so background work never properly resumed. Only real interactions count now (navigation, searches, clicks): leave the app open and background resumes a few seconds after your last click.
- **Changed**: the manual bulk search now runs in the background lane like the scheduled tasks — it inherits the reduced indexer quota (your own searches keep priority) and yields between items.

## v1.13.15 — August 2026

### Top nav stayed solid after scrolling back to the top

- **Fixed**: the transparent-to-solid top navigation bar added in v1.13.12 correctly turned solid once you scrolled down, but scrolling back up to the very top never reverted it back to transparent. Switched to a more reliable detection method so it now correctly reflects scroll position in both directions.

## v1.13.14 — August 2026

### Dashboard rows can now open a full grid — "See all" was never actually wired up

- **Fixed**: the dashboard's carousels ("For you", "Recently added", "Coming soon", "Trending") had a "See all" affordance built into the row component itself, but no dashboard row was ever passing it a destination — so it silently never appeared, on any row, since this part of the dashboard was first built. Rows stay exactly as compact horizontal strips; "See all" now opens the full set as a real, filterable grid (Discover for recommendation/trending rows, your Library — pre-filtered to match — for rows drawn from what you already own).

## v1.13.13 — August 2026

### Beta player is now a personal choice per account, off by default

- **Changed**: previously the Beta player had a single on/off switch for the whole instance — one admin turning it on silently switched playback behavior for every account. There are now two layers: an admin toggle in Settings that just makes the feature available at all, and a personal toggle in each user's own Profile page that actually turns it on for their account — off by default, regardless of what the admin has set.

## v1.13.12 — August 2026

### Six browsing improvements, picked from a design review

- **New**: rows now show a thin scroll-position indicator and hover-revealed edge arrows, and scroll by a full page instead of free-dragging.
- **New**: the "Tendances" row now highlights its top 10 with a numbered ranking treatment, using the same real popularity order the row was already sorted by.
- **New**: hovering a poster card (desktop) now briefly shows year, runtime, and genre tags when available, instead of nothing.
- **Changed**: the top navigation bar is now transparent at the very top of the page and becomes solid as soon as you scroll.
- **Changed**: the episode list for a title not yet in your library now shows a thumbnail and a short description per episode, not just a bare row. (Episodes for titles already in your library don't have this yet — that needs new data collected at import time, tracked separately.)
- **New**: on mobile, the dashboard hero now uses dedicated portrait artwork instead of a cropped-down version of the desktop banner.

## v1.13.11 — August 2026

### Display personalization now follows your account, not just your browser

- **Changed**: GPU performance profile, animations, theme (light/dark/auto), interface language, and library view density were all saved to the browser only — switching devices or browsers reset every one of them back to default. They're now saved to your account and follow you anywhere you sign in, while still applying instantly on the device you're on.
- **Moved**: the "Animations" toggle now lives in Settings → Performance GPU, next to the profile it actually affects, instead of under Dashboard.

## v1.13.10 — August 2026

### Mobile bottom nav buttons that only worked when tapped above the icon

- **Fixed, confirmed live**: on mobile, tapping the Calendrier/Demandes/Plus tab buttons directly often did nothing — but tapping just above them worked. Root cause: the toast-notification container is mounted everywhere and stays in the page at all times, even with zero notifications showing. Its mobile layer spans the full width of the screen, sits right on top of the bottom tab bar, and is invisible — but an invisible element still blocks clicks underneath it unless explicitly told not to. Taps landing in that overlap silently hit nothing instead of reaching the tab button.
- The invisible container no longer blocks anything underneath it; only an actual visible notification (which is rare and brief) is still tappable/dismissible, exactly as before.

## v1.13.09 — August 2026

### The Blood+ matching fix from v1.13.06 never actually took effect — found the real reason

- **Fixed, confirmed live**: v1.13.06 fixed the title-matching function to treat "+" as the word "plus" (so "Blood+" wouldn't be confused with unrelated shows). But manual search still showed "Blood Of Zeus", "Dexter New Blood", "Blood-C" and others as valid candidates for "Blood+" — because a completely different, earlier step (the one that turns a search box query into the actual text sent to indexers) was stripping the "+" before the fixed matching function ever got to see it, silently undoing that fix for every real search. A search for "Blood+" was arriving at the matcher as the bare word "Blood", which of course matches nearly anything with "Blood" in the title.
- That earlier step now preserves "+" and "&" as words too, the same way the matching function already did — closing the actual gap, not just the one function that looked like the source of the problem.

## v1.13.08 — August 2026

### Accordéon saisons — épisodes visibles même sans bibliothèque

- **Amélioré — liste d'épisodes disponible pour les séries non suivies** : l'accordéon des saisons affichait "Pas encore en bibliothèque" quand la série n'était pas dans la bibliothèque. Les épisodes (numéro, titre, date de diffusion) sont désormais chargés depuis TMDb à la demande (lazy, mis en cache par SWR) dès qu'une saison est ouverte — sans aucun impact sur les séries déjà en bibliothèque dont le rendu reste identique. Un squelette de chargement s'affiche pendant la requête.

---

## v1.13.07 — August 2026

### Correction changelog v1.13.05

- Retrait d'une entrée incorrecte : le carré rouge visible dans le screenshot ARM était une annotation dessinée par l'utilisateur pour indiquer la zone problématique, pas un bug visuel réel de l'UI.

---

## v1.13.06 — August 2026

### Correctif matching — titres avec `+` (Blood+, C+C Music Factory…)

- **Corrigé — faux positif de matching sur les titres contenant `+`** : le `+` était supprimé par la normalisation (seuls `a-z0-9` sont conservés), réduisant par exemple `Blood+` à `blood`. Ce mot seul étant contenu dans `Blood of Zeus` → `blood of zeus`, la série obtenait un score de 0.85 (au-dessus du seuil de 0.72) lors d'une recherche manuelle pour Blood+. Le `+` est maintenant converti en ` plus ` avant le nettoyage dans `normalizeTitle`, rendant `Blood+` → `blood plus` et `Blood of Zeus` → `blood of zeus` — deux chaînes distinctes qui ne se confondent plus. Les releases nommées `Blood Plus` matchent correctement `Blood+`. Fix appliqué dans `matching.ts` et `releaseMatchWorker.mjs`. Test de non-régression ajouté.

---

## v1.13.05 — August 2026

### Correctif accordéon saisons — compatibilité navigateur ARM

- **Corrigé — accordéon bloqué sous ARM Docker (deuxième passe)** : la transition `gridTemplateRows` CSS n'est pas supportée dans tous les navigateurs ARM. Remplacement par `max-height: 0 → 9999px` avec `overflow: hidden`, technique universelle supportée depuis IE9 — fonctionne sans ResizeObserver, sans JS d'animation, sans Framer Motion.

---

## v1.13.04 — August 2026

### Correctif accordéon saisons ARM Docker (investigation approfondie)

- **Corrigé — accordéon des saisons bloqué sous ARM Docker** : Framer Motion interprète et anime `gridTemplateRows` via JS, ce qui peut échouer sur des runtimes ARM. L'animation est désormais entièrement gérée par le moteur CSS du navigateur : transition inline sur `gridTemplateRows` + `opacity`, sans aucune dépendance JS externe. L'inner div reçoit `min-h-0` pour garantir que la row CSS Grid collapse réellement à 0. Le contenu est toujours présent dans le DOM (masqué par la grid), ce qui élimine aussi le cas où `libSeason` undefined rendait l'expansion silencieusement vide — quand une série n'est pas en bibliothèque, un message localisé est affiché à la place.

## v1.13.03 — August 2026

### Correctif accordéon saisons ARM/QEMU

- **Corrigé — accordéon des saisons bloqué sous ARM Docker** : l'animation d'ouverture des saisons reposait sur `height: "auto"` via Framer Motion, qui mesure la hauteur via `ResizeObserver`. Sous ARM Docker (Mac Apple Silicon / QEMU), `ResizeObserver` retourne 0 au premier rendu, rendant l'animation invisible et la liste d'épisodes inaccessible. L'animation passe désormais sur `gridTemplateRows: "0fr" → "1fr"`, une interpolation CSS pure sans mesure DOM — fonctionne identiquement sur x64 et ARM.

---

## v1.13.02 — August 2026

### Information 2FA C411

- **Ajouté — avertissement 2FA dans le formulaire C411** : les comptes c411.org avec double authentification (2FA) activée ne peuvent pas utiliser les listes Découvrir (chaque nouvelle session demanderait un code). Une note informative est désormais affichée sous les champs identifiant/mot de passe pour signaler cette limitation. 5 locales.

---

## v1.13.01 — August 2026

### Correctifs animations et TVDB

- **Corrigé — mode cinéma désactivé par le toggle animations** : désactiver les animations dans Réglages → Tableau de bord coupait aussi la lecture vidéo du mode cinéma (hero cinematique + en-tête de titre). Les deux paramètres sont désormais indépendants : couper les animations supprime les transitions/effets décoratifs sans jamais bloquer la lecture de la vidéo d'ambiance, qui est contrôlée uniquement par son propre toggle d'autoplay.
- **Corrigé — badge d'état TVDB absent dans l'onglet Animé** : après le déplacement de la clé TVDB vers l'onglet Métadonnées en v1.13.00, le badge « TVDB configuré / non configuré » avait disparu de l'onglet Animé — le toggle semblait inactif sans aucun retour visuel sur l'état de la clé. Le badge est restauré dans l'onglet Animé (lecture seule), avec un renvoi vers l'onglet Métadonnées pour saisir ou modifier la clé.

---

## v1.13.00 — August 2026

### Historique refonte, matching années, TVDB dans Métadonnées, event loop, bottom nav mobile

- **Refonte — page Historique** : timeline groupée par date (Aujourd'hui / Hier / Cette semaine / Ce mois / Plus ancien), cartes avec bordure colorée selon le statut, entrées d'échec en rouge avec message d'erreur affiché directement (sans clic), animations décalées à l'entrée, état vide illustré, compteur d'événements, rafraîchissement automatique toutes les 10 secondes. Traduit intégralement en 5 langues (labels de statut, groupes de dates, système, score, détails).
- **Corrigé — matching : tolérance d'année étendue à ±2** : les releases physiques (Blu-ray/DVD) publiées jusqu'à deux ans après la sortie cinéma originale étaient rejetées par le filtre d'année (ex. Tafiti, film allemand 2024 avec release française Blu-ray 2026). La tolérance passe de ±1 à ±2 dans `releaseMatchWorker.mjs` et `matching.ts`, ce qui active aussi le bonus de containment déjà présent pour les titres tronqués par les releases scène.
- **Déplacé — clé API TVDB de l'onglet Animé vers l'onglet Métadonnées** : regroupement logique avec TMDb et OMDb. L'onglet Animé conserve les deux bascules (utiliser TVDB / épisodes spéciaux) et le panneau de synchronisation. Les hints de navigation des deux onglets sont mis à jour. 5 locales.
- **Simplifié — texte event loop dans Performance** : remplacé par une phrase claire en une ligne (latence du thread principal, vert = OK, rouge = surchargé). 5 locales.

---

## v1.12.98 — August 2026

### Correction mobile — hitbox barre de navigation inférieure

- **Corrigé — boutons non cliquables en bas de la barre de navigation mobile** : sur iPhone avec indicateur d'accueil (zone safe-area ≈ 34 px), le `paddingBottom` safe-area était appliqué sur le conteneur `nav` plutôt que sur chaque bouton. Avec `items-stretch`, les enfants ne remplissent que la zone de contenu du nav (hors padding) — la zone safe-area en bas était visuellement couverte par le fond de la barre mais n'appartenait à aucun élément cliquable. Le padding est désormais porté par chaque bouton avec `max(0.5rem, env(safe-area-inset-bottom))`, ce qui étend la hitbox jusqu'en bas de l'écran tout en conservant l'icône et le libellé centrés dans la partie visible.

---

## v1.12.97 — August 2026

### Correction C411 collision d'ID TMDb + amélioration matching releases scène

- **Corrigé — collision d'espace d'ID TMDb dans les listes C411** : TMDb utilise deux espaces d'identifiants distincts (films et séries) qui se chevauchent — le même numéro peut désigner à la fois un film et une série différente. Jusqu'ici, le premier résultat trouvé (côté film) était retenu sans vérification, ce qui pouvait afficher la fiche d'un film sans rapport à la place d'une série. La résolution passe maintenant par un **hint titre + année** fourni par C411 : quand un ID existe des deux côtés, le titre et l'année stockés dans la liste permettent de choisir le bon espace. Le cache est versionné (v2) ; les anciennes entrées sans version sont ignorées et recalculées pour éviter qu'un verdict erroné survive les 30 jours de TTL.
- **Amélioré — matching releases scène avec sous-titre tronqué** : les releases de scène omettent souvent le sous-titre officiel (ex. « Tafiti » au lieu de « Tafiti - Ab durch die Wüste »), ce qui les pénalisait à 0,50 sous le seuil de matching. Un bonus de containment ramène le score à 0,85 quand le titre de la release est entièrement contenu dans le titre officiel **et** que l'année est compatible — les films différents homonymes publiés une autre année restent rejetés.

---

## v1.12.96 — August 2026

### Découvrir — libellé de la section recommandations affiné

- **Affiné — section recommandations** : le libellé de la première ligne de la page Découvrir passe de « Pour vous & meilleurs » à **« Sélection pour vous »** — plus lisible, plus propre, sans conjonction maladroite. Traduit en 5 langues.

---

## v1.12.95 — August 2026

### Désinstalleur Windows réparé, conteneur Docker réparé, wizard complété, login C411 clarifié

- **Corrigé — conteneur Docker en boucle de redémarrage** : au démarrage avec PUID/PGID différents des valeurs par défaut de l'image (le cas standard d'un NAS), le `docker-entrypoint.sh` supprimait le groupe `movviz` **avant** son utilisateur — busybox refuse de supprimer un groupe qui est le groupe principal d'un utilisateur existant (« group in use »), l'`addgroup` qui suivait échouait donc aussi et le conteneur mourait en boucle avec « addgroup: group 'movviz' in use » répété à chaque tentative. L'ordre est corrigé (utilisateur avant groupe, à chaque étape) et le script libère désormais proprement l'UID et le GID demandés, même quand le groupe cible est verrouillé par son utilisateur propriétaire. L'image amd64+arm64 publiée est régénérée avec ce correctif.
- **Corrigé — désinstalleur Windows en panne** : l'installation se terminait par une erreur d'exécution « Cannot call CreateInputOptionPage » au lancement de la désinstallation (cette fonction n'existe pas dans le runtime du désinstalleur d'Inno Setup, uniquement dans celui de l'installeur — elle avait été introduite avec la question « supprimer les données personnelles ? » en v1.12.91). La question est désormais posée via une boîte de confirmation native à la fin de la désinstallation, **par défaut NON** : rien n'est jamais effacé sans confirmation explicite, toujours en 5 langues, et les données (ProgramData) restent conservées par défaut pour permettre une réinstallation complète.
- **Nouveau — wizard** : l'étape finale affiche une carte « Activation des comptes » qui explique que le compte administrateur est déjà actif et que les prochains comptes (inscription ou Plex) devront être approuvés dans Réglages → Utilisateurs.
- **Clarifié — indexeurs C411** : le libellé « Identifiants du site » précise désormais entre parenthèses que le login est optionnel (il ne sert qu'aux listes Découvrir, la recherche fonctionne sans).

---

## v1.12.94 — August 2026

### Découvrir refondu — listes fusionnées, séries et films strictement séparés

- **Corrigé — mélange séries/films** : les listes c411.org (Populaires / Uploads récents / Sorties du jour) affichaient un mélange de films et de séries dans les deux onglets. Elles sont désormais filtrées par l'onglet actif (Films ou Séries), à l'affichage comme dans « Tout voir ».
- **Nouveau — listes fusionnées** : les sections de la page Découvrir sont regroupées avec dédoublonnage (un titre n'apparaît plus deux fois) :
  - « Pour vous & meilleurs » (suggestions + mieux notés)
  - « Tendances & populaires » (layout Movviz)
  - « En salles » (à l'affiche + box office) et « Prochainement & VOD » (layout Allociné, films)
  - « Nouvelles & renouvelées » (layout Allociné, séries)
  - De 11 à 7 sections en layout Movviz, de 14 à 9 en layout Allociné (films) et de 11 à 7 (séries). Chaque section fusionnée a son « Tout voir » paginé (cache 10 min).
- **Supprimé — tuiles Genres** : la rangée de tuiles genres (doublon du filtre genre de la barre) a été retirée.
- **Nouveau — builds Docker multi-arch** : les images publiées sur Docker Hub sont de nouveau construites pour `linux/amd64` **et** `linux/arm64` (QEMU + buildx réactivés).

---

## v1.12.93 — August 2026

### Indexeurs — statut réel, clé en mémoire et diagnostic de connexion

- **Nouveau — diagnostic C411** : la section « Identifiants du site » du crayon C411 affiche désormais le vrai statut serveur (listes actives ou inactives, avec le login concerné) et un bouton « Tester la connexion C411 » qui exécute un vrai login avec les identifiants enregistrés. En cas de config incomplète, un diagnostic détaillé indique exactement ce qui manque (listes / identifiant / mot de passe). L'échec silencieux « j'ai saisi mes identifiants mais rien ne s'affiche » devient donc visible et identifiable.
- **Nouveau — clé en mémoire** : le bouton « Afficher les catégories » d'un indexeur déjà configuré ne demande plus de resaisir la clé API — elle est reprise automatiquement depuis le serveur (le navigateur ne la voit jamais), et une mention « Clé enregistrée — utilisée automatiquement » l'indique. Fonctionne aussi pour le mode identifiants.
- **Nouveau — bouton « Tester la connexion »** sur chaque indexeur : vérifie l'URL et les identifiants en une seconde et affiche le résultat (OK ou l'erreur de l'indexeur).
- **Corrigé — sauvegarde silencieuse** : le formulaire n'accepte plus d'échouer en silence — si l'enregistrement échoue côté serveur, l'erreur est affichée et le formulaire reste ouvert.
- **Corrigé** : la clé du catalogue (ex. `c411`) est désormais aussi enregistrée lors d'une modification, pas seulement à l'ajout.

---

## v1.12.92 — August 2026

### Crayon C411 : identifiants du site modifiables

- **Corrigé** : au crayon, la section « Identifiants du site (listes Découvrir) » (login, mot de passe, toggle des listes) ne s'affichait jamais sur un indexeur C411 déjà configuré — l'identité « C411 » se perdait à l'enregistrement : seuls `kind: "torznab"` et l'URL étaient conservés, et le formulaire ne reconnaissait l'indexeur que par son `kind`.
- **Nouveau** : la clé du catalogue (ex. `c411`) est désormais persistée sur l'indexeur à l'ajout, et les indexeurs existants sont reconnus par leur URL de catalogue (repli). La section identifiants apparaît donc aussi en édition, et le toggle « listes Découvrir » n'est plus perdu à l'ajout (il est maintenant enregistré dès le POST initial).

---

## v1.12.91 — August 2026

### Intégration c411.org à la page Découvrir

- **Nouveau** : trois listes issues du site c411.org s'affichent dans l'onglet Découvrir — « Populaires sur C411 », « Uploads récents sur C411 » et « Sorties du jour sur C411 » (catégorie films/vidéos uniquement). Les identifiants du compte s'enregistrent dans Réglages → Indexeurs → C411 (section « Identifiants du site »), et chaque liste peut être activée ou désactivée indépendamment.
- Session gérée automatiquement (connexion avec CSRF, TTL 25 min, repli sur un second essai), requêtes espacées pour ne pas se faire bloquer, et résolution TMDb des releases avec cache 30 jours : un titre n'est proposé qu'à partir d'un score minimum (titre exact ou année + type), zéro faux positif.
- **Corrigé — parsing des noms de releases** : les underscores devenaient des points avant l'analyse des tags, « AD » n'est reconnu qu'en majuscules (les films comme « Ad Astra » ne sont plus mutilés), les canaux « 5.1 » et les groupes de release sont ignorés, « 10.bits » devient 10BIT.

### Crayon de modification sur tous les indexeurs

- **Nouveau** : chaque indexeur configuré (Torznab, C411…) dispose d'un crayon pour éditer ses réglages sans le recréer — le formulaire affiche les secrets existants masqués et ne les écrase pas si le champ est laissé vide.

### Désinstallateur Windows — choix de suppression des données personnelles

- **Nouveau** : la désinstallation demande explicitement, via une case à cocher, si toutes les données personnelles (bibliothèques, historique, téléchargements, réglages — stockées dans ProgramData) doivent être effacées. Décochée par défaut : une réinstallation conserve tout, comme avant. Si cochée, une confirmation supplémentaire protège contre toute suppression accidentelle. Écran en 5 langues.

### Mode cinéma — option « au survol » retirée

- **Nettoyage** : le déclenchement de la bande-annonce « au survol » du Hero cinématique ne fonctionnait pas de manière fiable ; l'option a été retirée des réglages (il ne reste que « Désactivé » et « Automatique ») et la logique de survol du hero a été supprimée.

---

## v1.12.90 — August 2026

### Séries à saison unique découpées en « parties » (ordre DVD) — assemblé automatiquement

- **Corrigé** : les releases d'une série à UNE seule saison découpée dans l'ordre DVD en plusieurs parties (ex. Disjointed : 1 saison de 20 épisodes, sortie en « S01.PART.01 » + « S02.S01.PART.02 », ou simplement « S01 » + « S02 ») n'étaient jamais matchées — le numéro de saison annoncé (S02) ne correspondait à aucune saison de la bibliothèque, donc les épisodes 11-20 restaient introuvables sur les indexeurs.
- **Nouveau** : détection du marqueur « PART.N » dans le nom de la release (`S01.PART.02`, `Partie 2`…) et repli pour les séries à saison unique : une release S02 (ou part 2) couvre les épisodes de la seconde moitié de la saison (11-20 pour 20 épisodes). La sélection des fichiers du moteur et l'import sont traduits dans la même numérotation, pour que les fichiers `S02E01…E10` atterrissent bien sur S1E11-20.
- **Garde-fous** : uniquement les séries à une seule saison ; toute série multi-saisons garde son matching exact inchangé (une vraie saison 2 n'est jamais réinterprétée comme une partie). Les films ne sont pas concernés.

---

## v1.12.89 — August 2026

### Épisodes TBA traités comme « à venir » — les séries avec une saison annoncée mais non datée sont complètes

- **Corrigé** : un épisode sans date de sortie mais au titre placeholder « TBA » (TVDB/TMDb pré-créent ces épisodes pour les saisons annoncées, ex. Gachiakuta S2) était traité comme sorti → `missing` → recherché sans fin sur les indexeurs. Règle désormais en deux conditions distinctes : date future → « à venir » ; pas de date **et** titre TBA → « à venir » aussi. Un épisode sans date au titre réel garde le comportement historique (recherchable).
- **Corrigé — calculs de statut série/saison** : une série dont tout ce qui reste est « à venir » (TBA ou dates futures) est désormais **complete** (« disponible ») partout — page bibliothèque, détail, découverte, demandes, calendrier — et disparaît naturellement des recherches des manquants (search all, retries 6h, RSS). Une série entièrement « à venir » reste affichée « à venir ».
- Appliqué partout : création de série (TMDb + TVDB anime), backfill saison 0, réparation des saisons TMDb, sync Plex (création + mise à jour), tâche quotidienne de transition des dates.

---

## v1.12.88 — August 2026

### Diagnostic Plex enrichi + GUIDs externes demandés explicitement à Plex

- **Ajouté** — `GET /api/plex/diagnostic?title=...` affiche maintenant le GUID brut et le tableau `Guid[]` tels que rapportés par la liste ET par le détail (`/library/metadata/{ratingKey}`), plus le tmdbId résolu par la logique du sync — permet d'expliquer pourquoi un média n'est pas lié.
- **Amélioré — sync Plex** : les requêtes de liste incluent désormais `includeExternalMedia=1`, le paramètre Plex qui peuple le tableau `Guid[]` (tvdb://, imdb://, tmdb://) directement dans les réponses `/all`.

---

## v1.12.87 — August 2026

### Liaison Plex étendue aux GUIDs legacy + diagnostic Plex

- **Corrigé — sync Plex** : les GUIDs au format legacy (`com.plexapp.agents.thetvdb://80741?lang=fr`, agents d'avant 2021) n'étaient pas lus — seul le tableau `Guid[]` moderne l'était. Ces séries ne pouvaient jamais être liées, même avec la résolution `/find` de la v1.12.86. Le champ `guid` legacy est désormais parsé lui aussi (`thetvdb`/`imdb`/`tmdb`).
- **Ajouté — route diagnostic** `GET /api/plex/diagnostic?title=...` (admin) : affiche pour chaque titre Plex correspondant le type, le ratingKey, le GUID brut, le tableau `Guid[]` et le tmdbId résolu par la même logique que le sync — permet d'expliquer pourquoi un média n'est pas lié.

---

## v1.12.86 — August 2026

### Liaison Plex corrigée pour les médias sans GUID TMDb + outil de liaison enrichi

- **Corrigé — sync Plex** : la résolution des identifiants ne lisait que les GUID `tmdb://` rapportés par Plex. Les médias matchés par l'agent Plex uniquement en `tvdb://`/`imdb://` (séries canadiennes, anciens agents, etc.) étaient **silencieusement ignorés** — fichiers présents sur le disque et visibles dans Plex, jamais liés dans Movviz, et l'outil de liaison ne trouvait rien à réparer (aucun chemin n'était enregistré). **Corrigé** : les GUID `imdb://`/`tvdb://` sont désormais résolus vers TMDb via `/find` (mis en cache comme les autres appels TMDb), et en cas de doublons TMDb pour un même titre, l'entrée déjà présente dans la bibliothèque Movviz est prioritaire. Confirmé en production sur « Le cœur a ses raisons » : le GUID `tvdb://80741` se résout vers tmdb 2903 (2005), présent dans la bibliothèque.
- **Amélioré — liaison de fichiers** (`repair-paths`) : quand le nom de fichier enregistré n'existe plus nulle part sur le disque, l'outil propose désormais aussi les fichiers dont le nom contient le même `SxxEyy` (candidats à confirmation manuelle — jamais de reliaison automatique sur ce critère).
- **Docs** : plan d'architecture « Movviz Federation » archivé dans `docs/federation-plan.md`.

---

## v1.12.85 — August 2026

### Bug de renommage moteur corrigé + isolation de la recherche des manquants (quotas + annulation)

- **Corrigé — moteur** (`AbstractBackend.mjs`) : bug de renommage des packs — l'objet d'informations partagé (`releaseInfo`) était muté par la résolution du fichier cible, et pour tout fichier sans numéro d'épisode dans le nom, ce même objet était réutilisé pour les suivants : le PREMIER fichier apparié imposait alors son épisode à tous les autres. Confirmé en production sur un pack Trigun intégrale : 25 fichiers renommés `S01E03` (puis `S01E04` au 3ᵉ import), E1 toujours écrasé. **Corrigé** : l'objet est désormais cloné par fichier (`{ ...info }`) — reproduit localement avec les 28 vrais noms de fichiers du pack, chaque fichier obtient son propre épisode (E01-E26, uniques). Le moteur redéployé ne re-renommera plus jamais un pack entier vers le même épisode.
- **Quotas indexeurs (anti-429)** : quotas par indexeur réactivés (`c411.org` = 15 req/min documentées, 20 req/min par défaut pour tout hôte) + nouveau plafond global de 40 req/min (fenêtre glissante 60 s). Appliqués AVANT l'envoi de chaque requête (`fetchXml`), les quotas documentés ne sont donc jamais dépassés. La recherche groupée « rechercher les manquants » ne peut plus s'auto-infliger des 429 (mesuré en production : ~35 requêtes en ~35 s déclenchait déjà un 429).
- **Annulation des jobs** : nouvelle route `POST /api/jobs/[id]/cancel` (admin) + `requestCancelJob()`/`isJobCancelled()` dans la file + nouveau statut `"cancelled"` (settle propre via `JobCancelledError`, drapeau purgé à la fin). Points de contrôle coopératifs à tous les niveaux de la recherche groupée : entre items du lot, entre saisons, entre épisodes — les épisodes non encore cherchés restent simplement « manquants » et seront retentés au prochain passage. Un job en file est retiré immédiatement ; un job en cours s'arrête à son prochain point de contrôle (quelques secondes).
- **UI** : le panneau File d'attente affiche les jobs annulés (icône dédiée + libellés `jobs.statusCancelled` dans les 5 langues).

---

## v1.12.84 — August 2026

### Import fiabilisé des packs de saison/intégrale — plus jamais de "S01E" vide ni de fichiers écrasés

- **Contexte (confirmé en production)** : un pack de saison Noblesse (20,3 Go) téléchargé à 100 % n'a importé que 2 épisodes sur 13. Le grab n'avait pas de `episodeTargets` — le moteur importait alors TOUS les fichiers à l'aveugle, et chaque fichier dont le numéro d'épisode n'était pas identifiable était renommé avec un épisode VIDE (`Noblesse - S01E.mkv`). Plusieurs fichiers d'un même pack arrivaient alors sur le même chemin de destination et s'**écrasaient mutuellement** (le dernier remplaçait les précédents), les épisodes jamais importés restant "manquants".
- **Corrigé — moteur** (`AbstractBackend.mjs`) : quand le numéro d'épisode reste inconnu après tous les fallbacks (nom de fichier, release, dossier), le fichier garde désormais son nom d'origine au lieu du template `S{season:00}E{episode:00}` vide — nom unique par fichier, plus de collision ni d'écrasement, et fichier toujours découvrable par l'outil de renommage. `avoidCollision()` s'applique maintenant aussi aux séries (comme aux films).
- **Corrigé — grab manuel** (`/api/indexers/grab`) : un grab depuis une fiche série/saison passe maintenant `episodeTargets` au moteur (épisodes monitorés "manquant"/"recherche"), exactement comme un grab automatique — le moteur ne télécharge/importe alors que les épisodes ciblés.
- **Précision** : l'import côté bibliothèque n'a pas changé — un fichier sans numéro d'épisode n'est jamais attribué à tort à un épisode ("missing" tant que le lien n'est pas résolu).

---

## v1.12.83 — August 2026

### Mots autorisés — un terme présent dans le titre annule le mot interdit

- **Nouveau** : dans Réglages → Qualité, une section "Mots autorisés" vient s'ajouter à "Mots interdits". Si un mot autorisé est présent dans le titre d'une release, le mot interdit correspondant est annulé. Cas typique résolu : un debile a uploadé un épisode marqué "VOSTFR" alors que c'est en réalité un multi — `Arrow.S01E01.MULTi.VOSTFR+FRENCH.1080p...` avec "VOSTFR" interdit + "FRENCH" autorisé est désormais accepté, tandis qu'un simple VOSTFR reste rejeté.
- **Application** : la logique vit dans `matchesBlockedWord()` (`releaseRules.ts`), donc toutes les entrées la respectent — recherche auto (torznab), garde de décision, import de fichiers, récupération de téléchargements.
- **Match** : en sous-chaîne insensible à la casse, comme les mots interdits (note : "TRUEFRENCH" contient "FRENCH").
- Tests : 6 nouveaux cas dans `scripts/allowed-words.test.ts` (23/23 verts).

---

## v1.12.82 — August 2026

### Release 1.12.82 — encodage vérifié, pipeline CI relancé sur un commit sain

- **Contexte** : le premier push de la v1.12.81 a été réalisé avec un `package.json` corrompu par un BOM UTF-8 (`U+FEFF`) introduit par un écriture PowerShell — le build CI (`next build` via `build.ps1`) a échoué avec `package.json is not parseable: invalid JSON: expected value at line 1 column 1`.
- **Corrigé** : l'encodage de tous les fichiers concernés (`package.json`, `README.md`, `CHANGELOG.md`, `autoGrabSeries.ts`, `torznab.ts`, `autoGrab.ts`, `mediaMap.ts`, `rssCache.ts`) a été vérifié octet par octet — aucun BOM, UTF-8 propre. Le commit corrigé de la v1.12.81 contenait déjà le code exact sans BOM ; la v1.12.82 repart d'une base saine et relance le pipeline complet (installateur Windows + image Docker) sur le bon commit.
- **Rappel** : les fichiers source ne doivent JAMAIS être écrits via PowerShell 5.1 (`Set-Content`, redirections) — ses encodages par défaut corrompent l'UTF-8 ou ajoutent un BOM.

---

## v1.12.81 — August 2026

### Search/matching audit (TR4KER vs C411), link-before-download, Seerr notification flood, and a discovered engine-token mismatch

- **Fixed, confirmed live**: a series like "Ma vie avec les Walter Boys" (tmdbId 199001) could never be grabbed: the French localized title was used for both the indexer query and local release matching, while scene releases are always named after the ORIGINAL title ("My.Life.With.The.Walter.Boys.S03...") — every indexer returned 0 hits. Search and matching now prefer `originalTitle` (the localized title stays as an alias), and the daily metadata refresh backfills `originalTitle`/`tvdbId`/`imdbId` on pre-existing entries. TR4KER also only declares tvdb search (`tvSearchTvdb`, no tmdb) — the tvdbid was never sent to it because the field didn't exist; `searchTv` now sends `tvdbid` (TR4KER) / `tmdbid` (C411) as the indexer supports.
- **Fixed**: a failing ID-mode search (indexer-side error or HTTP 5xx) silently swallowed the whole search — the text fallback never ran. Both `searchMovie`/`searchTv` now always fall back to the text query.
- **Fixed**: the hourly RSS refresh silently showed "C411:0" — indexer errors were caught and discarded. Errors are now logged per indexer (`rss_refresh.indexer_error`) and a cycle with 0 releases while others return plenty warns with the indexer's caps (`rss_refresh.indexer_empty`).
- **Fixed**: linking a release before downloading failed with "Impossible d'ajouter ce titre à la bibliothèque" when the title was already in the library — the server's `alreadyInLibrary` response now carries the existing item so the picker can link straight to it. A duplicate-library guard (`libraryEntriesMatch`, title/originalTitle/aliases + compatible year) also stops TMDb duplicate entries from creating a second library record.
- **Fixed**: the `[seerr] mediaId not found` log flood — unknown tmdbIds are now cached as misses for 1 hour (warn at most once/hour each) with bounded pagination, and "processing" notifications are deduped to one per title per pass (`notifySeerrProcessingOnce`).
- **Fixed, environment**: the diagnostic log showed every grab rejected with `{"error":"unauthorized"}` — the web app and the download engine were using different `engine-token.json` files (dev vs Windows service install). Token files aligned; an explicit "TOKEN MOTEUR INVALIDE" hint now appears in the diagnostic log when the engine rejects a grab with unauthorized.

---

## v1.12.80 — August 2026

### "Récupérer téléchargements" crashed on large download folders — now batched, and the queue/history tabs no longer freeze with thousands of rows

- **Fixed, confirmed live**: the maintenance action processed every file in one synchronous request. With hundreds of files (big packs, long-running backlog) the request could time out or take minutes, and the response rendered every recovered/failed/duplicate entry at once — the page froze or crashed outright. The scan now runs in batches of 20 files per request: the panel re-invokes automatically with the paths already attempted (the server is idempotent per path, so a permanently-failed file is reported once and never retried within the same run), shows progress as batches complete, and caps the rendered list at 30 entries per section with a "+N more" note — the full data stays available for the delete-duplicates/unmatched actions.
- **Fixed**: the Queue tab rendered every torrent row (downloading, seeding, completed...) on every 500 ms poll — hundreds of completed items painted thousands of DOM nodes, freezing the tab. It now paints the first 50 rows immediately (active items sort first, so the live queue stays visible), grows the rest in idle time, and offers a "Show more" button. Same progressive rendering applied to the Activity history tab, which holds up to 2000 entries.
- Both changes are rendering/perf-only: filters, bulk actions, counters and cleanup buttons behave exactly as before.

---

## v1.12.79 — August 2026

### Hardened the previous fix after independent review

- An independent review of v1.12.78's recovery fix caught two real gaps before they could bite: the new "trust the original download's own record" resolution could have let it override a file's own explicit, disagreeing season number — meaning a mislabeled release could have been silently misfiled into the wrong season folder. It now only fills in a season/episode the file's own name didn't already provide, never overrides one it did. Also, one remaining spot (a movie bundled inside a series-category pack) was still on the old guess-only path while every other case had already been upgraded — now consistent across all of them.

## v1.12.78 — August 2026

### Root cause of downloads recovery couldn't relink either — recovery was discarding information it already had

- **Fixed, confirmed live**: investigated a specific case (Wakfu) where the download-recovery tool couldn't find a match for completed files even though the show was already correctly in the library. Root cause: recovery was re-guessing each file's show purely from its file name and folder path, even for files whose original download already knew — with certainty, from the moment it was grabbed — exactly which series and season it belonged to. That authoritative information was being discarded before the per-file matching ran, forcing every file through a fuzzy filename guess instead. For a show organized as `ShowName/Saison 01/episode.avi` with an episode file whose own name carries no recognizable season marker, that guess fell back to reading the season folder itself ("Saison 01") as the show's title — sharing no words at all with the real name, so it never matched.
- Recovery now resolves a file's show/season directly from its original download's own record when available, instead of guessing — and when it does have to fall back to reading folder names, it now checks one level higher whenever the closer folder turns out to be a bare season marker with no real title in it, rather than stopping at the first folder regardless of what it actually contains. Both fixes are generic — they apply to any show organized this way, not the one that surfaced the bug.

## v1.12.77 — August 2026

### Theater Mode was letting the page underneath bleed through visibly

- **Fixed, confirmed live**: the previous fix made the player's own background transparent so the color ambience could show through — but nothing behind it was actually fully opaque (the page-dim layer is only ~80% black through a blur, and the color layers themselves stack several partial-opacity effects with no solid base). The real library page ended up visibly readable through the letterbox bars — worse than the flat black it replaced. Added a permanent, fully opaque base layer underneath everything else, so the page can never show through again, with or without a title's artwork available for the color extraction.

## v1.12.76 — August 2026

### Theater Mode's content-adaptive backdrop was invisible — fixed, and rebalanced for real visual impact

- **Fixed, confirmed live**: the color ambience extracted from each title's own artwork was structurally hidden — the actual video player's own background was fully opaque, painted on top of the ambience layer, so the color only ever flashed for an instant during the opening animation before disappearing completely for the entire time spent watching. On top of that, the ambience layer itself carried a second near-opaque black scrim stacked directly on the color gradient, crushing what little showed through during that instant to almost nothing. Net effect: flat black regardless of the title's artwork.
- The player's background is now transparent where it's meant to show the backdrop through, and the scrim/gradient balance was reworked so the extracted color is actually visible in the letterboxed areas around the video — a bright, colorful poster now visibly tints the theater, a dark one stays moody, instead of everything looking identical.

## v1.12.75 — August 2026

### Root cause of a completed season-pack download that never showed up in the library

- **Fixed, confirmed live**: investigated a specific case (an anime whose season packs had fully downloaded — the queue showed them "completed" — but none of the episodes ever became available). The root cause: some season-pack releases name their episode files after the show in a heavily abbreviated or non-standard form the title parser can't recognize (in the confirmed case, an acronym sharing no words with the real title) — so when the completed download's files failed to match any tracked episode, they were correctly *not* deleted, but the recovery pass that's supposed to catch exactly this case only recorded the miss in a value nothing ever read, so the files sat there indefinitely with zero visibility.
- The recovery pass now records these the same way a truly-unlinked manual download already does: they show up in Activité → Non liés, where they can be manually pointed at the right title — generically, for any release whose name the parser can't confidently map, not specific to the one show that surfaced it.

## v1.12.74 — August 2026

### Matching bug that could grab the wrong show, and a job-queue stall that could silently freeze all background searches

- **Fixed, confirmed live**: the title-matching score treated two titles as near-identical based on raw character distance alone, even when they differed by one completely different word — confirmed live with "How I Met Your Father" (an unrelated spin-off) scoring ~91% similar to a search for "How I Met Your Mother" and getting grabbed in its place. The scorer now also checks word-by-word: a wholesale different word (not a spelling variant) is disqualifying regardless of how close the overall character count looks.
- **Fixed, confirmed live**: a single stuck background task (in this case a slow Plex sync) could occupy a job-queue slot indefinitely, silently blocking every other queued job behind it — including scheduled and manual searches — for as long as it stayed stuck, with no error or indication anything was wrong. This is what could leave a monitored, correctly-added title never actually searched. The queue now frees a job's slot after 10 minutes if it hasn't finished, so a single hung task can no longer starve everything behind it.

## v1.12.73 — August 2026

### Beta player — direct play now starts the way the manual "lightning bolt" retry always worked

- **Fixed**: the player used to decide whether to attempt direct play by pre-checking codec support with browser APIs that are known to lie for common cases (AC-3/E-AC-3 always reporting "unsupported" on Chrome/Edge, some containers reporting decodable video as unsupported) — routing many files to a transcode or WebCodecs fallback that direct play would actually have handled fine. Confirmed live: the manual retry button, which always attempted direct unconditionally with no such pre-check, worked noticeably better.
- Direct play is now the unconditional first attempt on every video, exactly matching what the manual retry already did — the two are now literally the same code path, sharing the same automatic recovery (falls back to the other playback mode on a real playback error or on genuinely silent audio, unchanged from before).
- The manual retry button now benefits from that same automatic recovery too, and resumes from the current position instead of restarting from zero.
- Removed the now-fully-unused WebCodecs playback path this pre-check used to route into — it was strictly a worse, redundant version of what direct play + the existing fallback chain already cover.

## v1.12.72 — August 2026

### Theater Mode — a real immersive player, not a video in a modal

- **New**: the Beta player now opens in a full "Theater Mode" — the current page stays exactly where it was behind it (scroll position, state, everything), the player expands from the button you clicked with a genuine geometric transition (not a fade), and the page behind dims and blurs progressively rather than just disappearing.
- Any ambient trailer or preview playing anywhere on screen stops the instant the real player opens — never two videos playing at once.
- The player's backdrop now takes on a subtle color ambience extracted from the title's own artwork (dominant tones, brightness-aware) instead of being flat black — analyzed once per title and cached, never during playback.
- "Lire dans Plex" now reads "Lire" wherever the Beta player will actually handle playback, and stays "Lire sur Plex" wherever it's a genuine hand-off to Plex — consistent across every title card, the title page, the episode page, and the dashboard hero (which previously had no Beta player integration at all).
- The three separate copies of this trigger logic across the app are now one shared implementation, closing the gap where a future fix could land in one place and be missed in the others.

### In-app "what's new" now follows your interface language

- Release notes are now localized per UI language (falling back to English for anything not yet translated), instead of a single fixed-language file.
- **Fixed**: the release notes were silently missing on both the Docker and Windows builds — the file they're read from was never actually included in either packaged build, so the "what's new" popup had nothing to show.

## v1.12.70 — August 2026

### Download engine — root cause of permanently unlinked downloads

- **Fixed, confirmed live**: removing a torrent from the download engine reported success and wiped its own tracking (including which library title it belonged to) even when the underlying download client silently failed to actually remove it — the torrent kept running and seeding untouched, but the engine had no record of it anymore. This is what produced downloads that could never be linked back to a title no matter how many times a recovery scan ran. The engine now only clears its own bookkeeping once removal is independently confirmed; otherwise the torrent stays tracked and can be retried instead of turning into a permanent orphan.

## v1.12.51 – v1.12.69 — August 2026

Matching accuracy and engine reliability pass: complete-series pack detection (season-range terms, false-positive guards), stuck-download recovery hardened to atomic no-overwrite moves with a reliable import callback, per-series/movie write locking to close a race that could drop a completed episode's status, and duplicate-download reconciliation so a re-grabbed file no longer leaves the library stuck on the wrong status. User guide refreshed to cover recently shipped features (title editing, movie versions, unlinked-download linking, anime settings).

## v1.12.24 – v1.12.50 — August 2026

Complete-series pack search (single-query, season-range aware), download recovery reliability (folder scan, orphaned-file matching, duplicate cleanup), secured duplicate deletion, and a small automated test suite for the release-matching core.

## v1.10.90 – v1.12.23 — July–August 2026

Quality-upgrade workflow (Optimize / Ignore, meaningful-upgrade detection), a redesigned resolution/codec badge system, GPU/animation performance profiles, and engine stabilization across the interchangeable download backends (crash fixes, anti-stall rule, per-series search locking).

## v1.10.39 – v1.10.89 — July 2026

Download engine rewrite with interchangeable backends (native/aria2, WebTorrent, libtorrent), a maintenance "recover downloads" tool for orphaned files, a premium toast notification system, audio-codec badges, and beta in-app playback improvements (direct play, transcode logging).

## v1.10.12 – v1.10.17 — July 2026

Language-detection accuracy pass: audio-track language read from Plex, French-variant tags (VF/VFQ/VFF/TRUEFRENCH) correctly satisfying quality profiles, duplicate-episode cleanup, and a fix for premature torrent abandonment.

## v1.10.1 – v1.10.6 — July 2026

Decision Guard (pre-grab blocklist enforcement), franchise/collection detection, a redesigned download queue and diagnostics dashboard, and trailer/calendar refinements.

## v1.8.0 – v1.9.9 — July 2026

Unified title panel (single component for the slide-in and full-page views), a trash/recycle-bin safety net for removed titles, mobile responsiveness pass, and a fix for a memory leak in the metadata cache.

## v1.4.5 – v1.7.9 — July 2026

Security hardening (path traversal, database protections, CodeQL alerts), the trash system's final protections, a live in-app player, real-time updates across the UI, Plex activity monitoring, and collections support.

## v1.1.67 – v1.4.4 — July 2026

In-app player with automatic Plex transcode fallback, third-party request import (Seerr-compatible), multi-architecture Docker builds, and a reduction of the settings navigation from 26 tabs down to 18.

## v1.1.50 – v1.1.66 — July 2026

Initial public release: TMDb discovery, Torznab/Newznab indexer search, unified movie/series library, multi-user requests, the built-in BitTorrent engine, and Plex sync — plus early stability and security fixes (session handling, library deduplication, dependency upgrades).
