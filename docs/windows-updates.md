# Mises à jour Windows

L'installateur enregistre deux services Windows automatiques sous SYSTEM :

- **Movviz** : interface web, API et démarrage des moteurs.
- **Movviz Update** (`MovvizUpdate`) : attend une demande de mise à jour. Il ne recherche et n'installe aucune release spontanément.

Le réglage de mise à jour automatique conserve son fonctionnement : désactivé,
seul un clic sur Installer déclenche une demande. L'interface attend le chargement
de ce réglage et le serveur le vérifie à nouveau pour les demandes automatiques.
Les demandes manuelles restent disponibles indépendamment de ce réglage.

L'API administrateur dépose uniquement une version dans
`%ProgramData%\MovvizUpdater`, accessible en écriture à SYSTEM et aux
administrateurs. Le service récupère la release officielle correspondante,
refuse les rétrogradations, vérifie la taille et l'empreinte SHA256 GitHub
(trois tentatives), puis exécute l'installateur silencieux depuis son propre
arbre de processus. Si le service est arrêté, Movviz le relance au clic.

## Un remplacement réversible

L'installateur n'efface jamais le programme en place :

1. il copie la nouvelle version dans `{app}\new` pendant que Movviz tourne ;
2. `updater\apply-update.ps1` arrête Movviz et ses processus restants, puis
   échange les dossiers par renommage : l'ancien programme passe dans
   `{app}\old`, le nouveau prend sa place ;
3. Movviz redémarre et doit répondre avec la version exacte attendue ;
4. alors seulement `{app}\old` est supprimé.

À la moindre erreur, l'ancienne version est remise en place et relancée. Le
fichier `{app}\swap.json` n'existe que pendant l'échange : après une coupure de
courant, Movviz Update le trouve au démarrage et restaure l'ancienne version.

Situations prévues : fichier ouvert brièvement par un antivirus (nouvelles
tentatives pendant une minute), fichier gardé ouvert par un programme (retour en
arrière, le programme est nommé), `ffmpeg` encore actif, console ouverte dans le
dossier, fenêtre Services ouverte. Le service Movviz n'est plus désinscrit
pendant une mise à jour : Windows le gardait « marqué pour suppression » tant
qu'un outil le regardait, et il ne pouvait plus être recréé.

Un port, un dossier de médias ou de configuration modifié à la main dans
`service\movviz-service.xml` est reporté dans la nouvelle version.

Cette logique est dans l'installateur : elle profite donc aussi aux versions déjà
installées (à partir de la 1.27.07), dont le service de mise à jour plus ancien
télécharge et lance simplement le nouvel installateur.

Le wrapper `updater\movviz-updater.exe` porte un nom distinct, reste hors des
dossiers remplacés et n'est pas écrasé tant qu'il existe. Quand ses scripts ont
changé, le service se relance de lui-même une fois la mise à jour terminée.

## Ce que voit la personne

Téléchargement (avec pourcentage), installation, redémarrage, puis rechargement
de la page. En cas d'échec : la raison, l'assurance que la version actuelle
fonctionne toujours, « Réessayer » et le téléchargement de l'installateur. L'état
est retrouvé après un rechargement de la page. Le mode automatique ne retente pas
une version que ce PC vient de refuser, sauf si seul le téléchargement a échoué ;
un clic reste toujours accepté.

## Diagnostic

`status.json`, `last-install.json`, les journaux WinSW et les dix derniers
`setup-<version>-<date>.log` restent dans `%ProgramData%\MovvizUpdater`.
Codes de sortie de l'installateur : 0 installé, 20 ancienne version remise en
place, 21 aucune version utilisable. Les données de `%ProgramData%\Movviz` ne
sont jamais touchées.

Pour une installation antérieure à la 1.27.07, ou laissée sans Movviz par une
mise à jour ratée d'une ancienne version, relancer une fois l'installateur à la
main : il répare le programme et conserve les données.

## Vérifications

- `windows-update-payload.test.ps1` : échange réversible sur de vrais fichiers
  verrouillés, avec interruption à chaque étape ;
- `windows-update-worker.test.ps1` : téléchargement, empreinte, délais, raisons ;
- `windows-update-service.test.ts` : file, API et suivi dans le navigateur ;
- `windows-update-real.ps1` et `windows-install-real.ps1` : vraies installations
  sur un Windows jetable de GitHub (mise à jour depuis une version publiée,
  première installation, réparation, désinstallation) ;
- `windows-update-e2e.ps1` : mise à jour vers l'installateur publié.
