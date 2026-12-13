#!/usr/bin/env bash
#
# Movviz — installateur macOS.
#
# Détecte une installation existante et propose : mise à jour, réinstallation
# complète ou désinstallation. Installe le bundle pré-construit si le script
# vient du .tar.gz, sinon télécharge la dernière release GitHub.
#
# Choix propres au Mac (voir README-MACOS.md) :
#   - Movviz tourne dans la session de l'utilisateur (LaunchAgent), pas comme
#     démon système : macOS ne peut demander aucune autorisation à un démon,
#     et les disques externes ne sont montés qu'à l'ouverture de session.
#     L'installateur aide donc à activer l'ouverture de session automatique.
#   - Node.js officiel (nodejs.org, signé et notarisé) est embarqué : son
#     identité stable fait survivre les autorisations à ses mises à jour, ce
#     que le Node de Homebrew ne permet pas.
#   - FFmpeg vient de Homebrew (VideoToolbox : transcodage sur la puce du Mac).
#   - Chaque autorisation macOS est guidée : accès complet au disque, veille,
#     redémarrage après coupure, pare-feu, réseau local.
#
# Usage :
#     sudo ./packaging/macos/install.sh
#
set -euo pipefail

LABEL="com.movviz.server"
APP_DIR="/opt/movviz"
DATA_DIR="/Users/Shared/Movviz"
MEDIA_DIR="$DATA_DIR/data"
WEB_PORT="9810"
REPO="dj41ph4/movviz"
ASSET="movviz-macos.tar.gz"
VERSION_FILE="$APP_DIR/.movviz-version"
NODE_MAJOR="22"
NODE_DIR="$APP_DIR/runtime/node"
NODE="$NODE_DIR/bin/node"
HELPER_DIR="/usr/local/libexec/movviz"
HELPER="$HELPER_DIR/prepare-disk"
SUDOERS="/etc/sudoers.d/movviz"
STATUS_FILE="$DATA_DIR/.macos-permissions.json"

# --- Style --------------------------------------------------------------
if [[ -t 1 ]]; then
  P=$'\033[38;5;135m'; M=$'\033[38;5;213m'; C=$'\033[38;5;51m'
  G=$'\033[38;5;114m'; Y=$'\033[38;5;220m'; GR=$'\033[38;5;244m'
  R=$'\033[0m'; B=$'\033[1m'
else
  P=""; M=""; C=""; G=""; Y=""; GR=""; R=""; B=""
fi

ok()   { echo -e "${G}[✓]${R} $1"; }
info() { echo -e "${C}[i]${R} $1"; }
warn() { echo -e "${Y}[!]${R} $1"; }
step() { echo -e "${Y}[…]${R} $1"; }
die()  { echo -e "${Y}[✗]${R} $1" >&2; exit 1; }
title() { echo; echo -e "${P}${B}$1${R}"; }
pause() { read -rp "   Appuie sur Entrée quand c'est fait… " _; }

# `readlink -m` n'existe pas sur macOS : chemin physique d'un dossier existant.
physical_dir() { ( cd -- "$1" 2>/dev/null && pwd -P ); }

safe_remove_tree() {
  local target="$1" expected="$2" resolved
  [[ -e "$target" ]] || return 0
  resolved="$(physical_dir "$target")"
  [[ "$resolved" == "$expected" || "$resolved" == "/private$expected" ]] || die "Suppression refusée : chemin inattendu (${resolved})."
  [[ "$resolved" != "/" ]] || die "Suppression refusée : chemin racine."
  rm -rf -- "$resolved"
}

banner() {
  echo -e "${P} __  __   ___   __     __  __     __  ___   _____${R}"
  echo -e "${P}|  \\/  | / _ \\  \\ \\   / /  \\ \\   / / |_ _| |__  /${R}"
  echo -e "${P}| |\\/| || | | |  \\ \\ / /    \\ \\ / /   | |    / / ${R}"
  echo -e "${P}| |  | || |_| |   \\ V /      \\ V /    | |   / /_ ${R}"
  echo -e "${P}|_|  |_| \\___/     \\_/        \\_/    |___| /____|${R}"
  echo -e "${GR}                    installateur macOS${R}"
  echo -e "${GR}                    v${1} · by ${M}${B}DJ41PH4${R}"
  echo
}

[[ "$(uname -s)" == "Darwin" ]] || die "Cet installateur est réservé à macOS."
[[ $EUID -eq 0 ]] || die "Cet installateur doit être lancé avec sudo."
MACOS_MAJOR="$(sw_vers -productVersion | cut -d. -f1)"
[[ "$MACOS_MAJOR" -ge 13 ]] || die "macOS 13 Ventura ou plus récent est requis (version détectée : $(sw_vers -productVersion))."

# Movviz tourne sous le compte de la personne qui lance sudo.
RUN_USER="${SUDO_USER:-}"
[[ -n "$RUN_USER" && "$RUN_USER" != "root" ]] || die "Lance l'installateur avec sudo depuis ton compte utilisateur (pas depuis root)."
RUN_UID="$(id -u "$RUN_USER")"
RUN_GROUP="$(id -gn "$RUN_USER")"
RUN_HOME="$(dscl . -read "/Users/$RUN_USER" NFSHomeDirectory | sed -E '1s/^NFSHomeDirectory:[[:space:]]*//' | tr -d '\n' | sed -E 's/^[[:space:]]+//')"
[[ -d "$RUN_HOME" ]] || die "Dossier personnel introuvable pour ${RUN_USER}."
LOG_DIR="$RUN_HOME/Library/Logs/Movviz"
PLIST="$RUN_HOME/Library/LaunchAgents/$LABEL.plist"

# Ouvre une page (Réglages, Finder) dans la session graphique de l'utilisateur.
as_user_gui() { launchctl asuser "$RUN_UID" sudo -u "$RUN_USER" "$@" >/dev/null 2>&1 || true; }
gui_session() { launchctl print "gui/$RUN_UID" >/dev/null 2>&1; }

# --- Version à installer --------------------------------------------------
SRC_DIR="$(physical_dir "$(dirname "${BASH_SOURCE[0]}")/../.." || true)"
FROM_BUNDLE=false
if [[ -n "$SRC_DIR" && -f "$SRC_DIR/server.js" && -d "$SRC_DIR/.next" && -f "$SRC_DIR/package.json" \
      && "$SRC_DIR" != "$(physical_dir "$APP_DIR/.next/standalone" || true)" ]]; then
  FROM_BUNDLE=true
  TARGET_VERSION="$(sed -nE 's/^[[:space:]]*"version":[[:space:]]*"([^"]+)".*/\1/p' "$SRC_DIR/package.json" | head -n 1)"
else
  # The newest release whose macOS archive is already published: the Mac
  # build finishes last, so for a few minutes after a release the newest tag
  # has no archive yet — installing the previous one beats failing on a 404.
  TARGET_VERSION=""
  TAGS="$(curl -fsSL "https://api.github.com/repos/$REPO/releases?per_page=10" | grep '"tag_name"' | sed -E 's/.*"v?([0-9.]+)".*/\1/')" \
    || die "Impossible de joindre GitHub (réseau ?)."
  for tag in $TAGS; do
    if curl -fsIL -o /dev/null "https://github.com/$REPO/releases/download/v${tag}/${ASSET}"; then
      TARGET_VERSION="$tag"
      break
    fi
  done
  [[ -n "$TARGET_VERSION" ]] || die "Aucune version macOS publiée trouvée (réseau ?)."
fi

banner "${TARGET_VERSION:-?}"

CURRENT_VERSION=""
[[ -f "$VERSION_FILE" ]] && CURRENT_VERSION="$(cat "$VERSION_FILE" 2>/dev/null || true)"

# --- Menu -----------------------------------------------------------------
ACTION="install"
if [[ -n "$CURRENT_VERSION" ]]; then
  warn "Installation existante détectée : ${M}v${CURRENT_VERSION}${R}"
  info "Version disponible          : ${G}v${TARGET_VERSION}${R}"
  echo
  echo -e "  ${P}1)${R} Mettre à jour   ${GR}(conserve la bibliothèque et la config)${R}"
  echo -e "  ${P}2)${R} Réinstaller     ${GR}(efface tout, repart de zéro)${R}"
  echo -e "  ${P}3)${R} Vérifier les autorisations macOS"
  echo -e "  ${P}4)${R} Désinstaller Movviz"
  echo -e "  ${P}5)${R} Annuler"
  echo
  read -rp "Ton choix [1-5] : " CHOICE
  case "$CHOICE" in
    1) ACTION="update" ;;
    2) ACTION="reinstall" ;;
    3) ACTION="permissions" ;;
    4) ACTION="uninstall" ;;
    *) echo "Annulé."; exit 0 ;;
  esac
else
  echo "Installer Movviz v${TARGET_VERSION} dans ${APP_DIR} (lancé dans la session de ${RUN_USER}) ?"
  echo
  echo -e "  ${P}1)${R} Oui, installer"
  echo -e "  ${P}2)${R} Annuler"
  echo
  read -rp "Ton choix [1-2] : " CHOICE
  [[ "$CHOICE" == "1" ]] || { echo "Annulé."; exit 0; }
fi
echo

stop_service() {
  if launchctl print "gui/$RUN_UID/$LABEL" >/dev/null 2>&1; then
    step "Arrêt du service"
    launchctl bootout "gui/$RUN_UID/$LABEL" 2>/dev/null || true
  fi
}

start_service() {
  if gui_session; then
    local err
    if ! err="$(launchctl bootstrap "gui/$RUN_UID" "$PLIST" 2>&1)" \
        && ! launchctl kickstart -k "gui/$RUN_UID/$LABEL" >/dev/null 2>&1; then
      warn "Le service n'a pas pu démarrer : ${err:-erreur inconnue}"
      info "Relance l'installateur, ou ouvre une session puis : launchctl kickstart -k gui/$RUN_UID/$LABEL"
      return 0
    fi
    launchctl enable "gui/$RUN_UID/$LABEL" || true
    ok "Movviz démarré dans la session de ${RUN_USER}"
  else
    warn "${RUN_USER} n'a pas de session ouverte à l'écran : Movviz démarrera à sa prochaine ouverture de session."
  fi
}

# --- Désinstallation --------------------------------------------------------
uninstall() {
  local wipe_data="$1"
  stop_service
  /usr/libexec/ApplicationFirewall/socketfilterfw --remove "$NODE" >/dev/null 2>&1 || true
  rm -f "$PLIST" "$SUDOERS"
  rm -rf -- "$HELPER_DIR"
  step "Suppression de ${APP_DIR}"
  safe_remove_tree "$APP_DIR" "/opt/movviz"
  if [[ "$wipe_data" == "yes" ]]; then
    step "Suppression de ${DATA_DIR}"
    safe_remove_tree "$DATA_DIR" "/Users/Shared/Movviz"
    rm -rf -- "$LOG_DIR"
  else
    ok "Bibliothèque conservée dans ${DATA_DIR}"
  fi
  echo
  echo -e "${G}${B}Movviz désinstallé.${R} Merci d'avoir utilisé Movviz !"
  echo -e "${GR}L'autorisation « Accès complet au disque » de node peut être retirée dans Réglages Système.${R}"
}

if [[ "$ACTION" == "uninstall" ]]; then
  echo "Cette action va supprimer Movviz. La bibliothèque"
  echo "(${DATA_DIR}) peut être conservée ou effacée."
  echo
  echo -e "  ${P}1)${R} Désinstaller, garder la bibliothèque"
  echo -e "  ${P}2)${R} Désinstaller, tout effacer"
  echo -e "  ${P}3)${R} Annuler"
  echo
  read -rp "Ton choix [1-3] : " CHOICE
  case "$CHOICE" in
    1) uninstall "no" ;;
    2)
      read -rp "Confirme : taper OUI en majuscules pour tout effacer définitivement : " CONFIRM
      [[ "$CONFIRM" == "OUI" ]] || { echo "Annulé."; exit 0; }
      uninstall "yes"
      ;;
    *) echo "Annulé."; exit 0 ;;
  esac
  exit 0
fi

if [[ "$ACTION" == "reinstall" ]]; then
  read -rp "Confirme : taper OUI en majuscules pour tout effacer et repartir de zéro : " CONFIRM
  [[ "$CONFIRM" == "OUI" ]] || { echo "Annulé."; exit 0; }
  uninstall "yes"
  echo
fi

# --- Node.js officiel -------------------------------------------------------
install_node() {
  local arch sums line file expected tmp
  # The Mac's real processor: a Terminal running under Rosetta reports
  # x86_64 on Apple Silicon, which would install a slower Intel Node.
  if [[ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" == "1" ]]; then
    arch="arm64"
  elif [[ "$(uname -m)" == "x86_64" ]]; then
    arch="x64"
  else
    die "Processeur non pris en charge : $(uname -m)."
  fi
  sums="$(curl -fsSL "https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/SHASUMS256.txt")" || die "Impossible de joindre nodejs.org."
  line="$(printf '%s\n' "$sums" | grep -E "  node-v${NODE_MAJOR}\.[0-9]+\.[0-9]+-darwin-${arch}\.tar\.gz$" | head -n 1)"
  [[ -n "$line" ]] || die "Aucune version Node.js ${NODE_MAJOR} pour macOS ${arch} sur nodejs.org."
  expected="${line%% *}"
  file="${line##* }"
  if [[ -x "$NODE" && "$("$NODE" --version 2>/dev/null)" == "$(echo "$file" | sed -E 's/^node-(v[0-9.]+)-.*/\1/')" ]]; then
    ok "Node.js $("$NODE" --version) déjà à jour"
    return 0
  fi
  step "Téléchargement de Node.js officiel (${file})"
  tmp="$(mktemp -d)"
  curl -fsSL "https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/${file}" -o "$tmp/$file" || die "Téléchargement de Node.js échoué."
  [[ "$(shasum -a 256 "$tmp/$file" | awk '{print $1}')" == "$expected" ]] || die "Empreinte SHA-256 de Node.js invalide : téléchargement refusé."
  mkdir -p "$tmp/node"
  tar -xzf "$tmp/$file" -C "$tmp/node" --strip-components 1
  mkdir -p "$APP_DIR/runtime"
  safe_remove_tree "$NODE_DIR" "/opt/movviz/runtime/node"
  mv "$tmp/node" "$NODE_DIR"
  rm -rf -- "$tmp"
  if codesign -dv --verbose=2 "$NODE" 2>&1 | grep -q "Authority=Developer ID Application"; then
    ok "Node.js $("$NODE" --version) installé (signature Developer ID vérifiée)"
  else
    warn "Node.js $("$NODE" --version) installé, mais sans signature Developer ID : l'accès complet au disque pourrait devoir être réaccordé après ses mises à jour."
  fi
}

# --- FFmpeg (Homebrew) --------------------------------------------------------
BREW=""
for candidate in /opt/homebrew/bin/brew /usr/local/bin/brew; do
  [[ -x "$candidate" ]] && { BREW="$candidate"; break; }
done
# Homebrew's default prefix for this processor, used until Homebrew is installed.
if [[ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" == "1" ]]; then BREW_PREFIX="/opt/homebrew"; else BREW_PREFIX="/usr/local"; fi
if [[ -n "$BREW" ]]; then
  prefix="$("$BREW" --prefix 2>/dev/null || true)"
  [[ -n "$prefix" ]] && BREW_PREFIX="$prefix"
fi
# ffmpeg-full, not ffmpeg: the plain formula has no zimg (zscale, HDR→SDR tone
# mapping) and no libass (subtitle burn-in). ffmpeg-full is keg-only, so it
# lives under opt/ and never clashes with an ffmpeg the user already has.
FFMPEG="$BREW_PREFIX/opt/ffmpeg-full/bin/ffmpeg"
FFPROBE="$BREW_PREFIX/opt/ffmpeg-full/bin/ffprobe"

install_ffmpeg() {
  if [[ ! -x "$FFMPEG" || ! -x "$FFPROBE" ]]; then
    if [[ -n "$BREW" ]]; then
      step "Installation de FFmpeg (Homebrew) — peut prendre 5 à 10 minutes"
      sudo -u "$RUN_USER" -H "$BREW" install ffmpeg-full || warn "Homebrew n'a pas pu installer FFmpeg (voir ci-dessus)."
    else
      warn "Homebrew absent : FFmpeg ne peut pas être installé automatiquement."
      info "Installe Homebrew (https://brew.sh) puis relance l'installateur pour activer le transcodage."
      return 0
    fi
  fi
  # Read the whole list first: grep -q stops early, and under pipefail the
  # SIGPIPE it sends ffmpeg would turn a match into a failure.
  local encoders=""
  [[ -x "$FFMPEG" ]] && encoders="$("$FFMPEG" -hide_banner -encoders 2>/dev/null || true)"
  local filters=""
  [[ -x "$FFMPEG" ]] && filters="$("$FFMPEG" -hide_banner -filters 2>/dev/null || true)"
  [[ -x "$FFMPEG" && "$filters" != *zscale* ]] && warn "FFmpeg sans zscale : la conversion HDR → SDR sera indisponible."
  [[ -x "$FFMPEG" && "$filters" != *" subtitles "* ]] && warn "FFmpeg sans libass : l'incrustation des sous-titres sera indisponible."
  if [[ "$encoders" == *videotoolbox* ]]; then
    ok "FFmpeg avec VideoToolbox (transcodage sur la puce du Mac)"
  elif [[ -x "$FFMPEG" ]]; then
    ok "FFmpeg installé"
  else
    warn "FFmpeg reste introuvable : le remux et le transcodage locaux seront indisponibles."
  fi
}

# --- Autorisations macOS --------------------------------------------------------
read_fda_status() { # → true | false | (vide si inconnu)
  [[ -f "$STATUS_FILE" ]] || return 0
  sed -nE 's/.*"fullDiskAccess":(true|false).*/\1/p' "$STATUS_FILE"
}

wait_for_status() { # attend que le serveur fraîchement relancé réécrive son état
  local before="$1" i
  for i in $(seq 1 30); do
    if [[ -f "$STATUS_FILE" && "$(stat -f %m "$STATUS_FILE")" -gt "$before" ]]; then return 0; fi
    sleep 1
  done
  return 1
}

restart_and_check_fda() {
  gui_session || return 1
  local before=0
  [[ -f "$STATUS_FILE" ]] && before="$(stat -f %m "$STATUS_FILE")"
  launchctl kickstart -k "gui/$RUN_UID/$LABEL" >/dev/null 2>&1 || return 1
  wait_for_status "$before" || return 1
  [[ "$(read_fda_status)" == "true" ]]
}

setup_permissions() {
  title "Autorisations macOS"
  echo -e "${GR}macOS protège beaucoup de choses par défaut. Chaque point ci-dessous est vérifié,${R}"
  echo -e "${GR}et seuls ceux qui manquent te sont demandés.${R}"

  # 1. Veille, redémarrage après coupure de courant, réveil réseau.
  title "1. Rester allumé"
  local sleep_now restart_now
  sleep_now="$(pmset -g | awk '$1 == "sleep" {print $2; exit}')"
  restart_now="$(pmset -g | awk '$1 == "autorestart" {print $2; exit}')"
  if [[ "$sleep_now" == "0" && "${restart_now:-1}" == "1" ]]; then
    ok "Veille désactivée et redémarrage après coupure de courant actif"
  else
    echo "Un Mac en veille ne répond plus : lectures et téléchargements s'arrêtent."
    echo "Après une coupure de courant, il doit aussi se rallumer tout seul."
    read -rp "   Empêcher la veille et rallumer après une coupure (l'écran peut toujours s'éteindre) ? [O/n] : " ANSWER
    if [[ ! "$ANSWER" =~ ^[nN] ]]; then
      pmset -a sleep 0 disksleep 0 womp 1 >/dev/null
      pmset -a autorestart 1 >/dev/null 2>&1 || warn "Ce Mac refuse le redémarrage automatique après coupure (réglage absent sur ce modèle)."
      ok "Veille de l'ordinateur désactivée, réveil par le réseau actif"
    fi
  fi

  # 2. Ouverture de session automatique : Movviz vit dans la session.
  title "2. Ouverture de session automatique"
  local auto_user
  auto_user="$(defaults read /Library/Preferences/com.apple.loginwindow autoLoginUser 2>/dev/null || true)"
  if [[ "$auto_user" == "$RUN_USER" ]]; then
    ok "Session de ${RUN_USER} ouverte automatiquement au démarrage"
  elif fdesetup status 2>/dev/null | grep -q "FileVault is On"; then
    warn "FileVault est activé : macOS interdit alors l'ouverture de session automatique."
    echo "   Après chaque redémarrage (mise à jour de macOS, coupure), il faudra ouvrir la session"
    echo "   de ${RUN_USER} une fois pour que Movviz démarre. Pour l'éviter : Réglages Système →"
    echo "   Confidentialité et sécurité → FileVault → Désactiver, puis relance l'option 3 de cet installateur."
  else
    echo "Movviz démarre à l'ouverture de la session de ${RUN_USER}. Pour qu'il redémarre seul"
    echo "après une mise à jour de macOS ou une coupure, la session doit s'ouvrir automatiquement."
    echo "   → Dans la fenêtre qui s'ouvre : « Ouvrir une session automatiquement » → ${RUN_USER},"
    echo "     puis saisis ton mot de passe quand macOS le demande."
    as_user_gui open "x-apple.systempreferences:com.apple.Users-Groups-Settings.extension"
    pause
    auto_user="$(defaults read /Library/Preferences/com.apple.loginwindow autoLoginUser 2>/dev/null || true)"
    [[ "$auto_user" == "$RUN_USER" ]] && ok "Ouverture de session automatique activée" || warn "Toujours inactive : tu pourras y revenir avec l'option 3 de cet installateur."
  fi

  # 3. Accès complet au disque : disques externes, réseau, tous les dossiers.
  title "3. Accès complet au disque"
  if [[ "$(read_fda_status)" == "true" ]]; then
    ok "Movviz a l'accès complet au disque"
  elif ! gui_session; then
    warn "À faire depuis l'écran du Mac (session ouverte) : relance l'option 3 de cet installateur."
  else
    echo "Sans cette autorisation, macOS empêche Movviz de lire et d'écrire sur tes disques"
    echo "externes, et parfois sans aucun message. Elle se donne une seule fois."
    echo "   → Réglages Système s'ouvre sur « Accès complet au disque », et le Finder montre « node »."
    echo "   → Fais glisser « node » du Finder dans la liste (ou bouton +), puis active-le."
    as_user_gui open "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles"
    as_user_gui open -R "$NODE"
    pause
    step "Redémarrage de Movviz pour appliquer l'autorisation"
    if restart_and_check_fda; then
      ok "Accès complet au disque accordé"
    else
      warn "Autorisation non détectée. Vérifie que « node » est bien activé dans la liste, puis relance l'option 3."
    fi
  fi

  # 4. Pare-feu : les appareils du réseau (TV, téléphones) doivent joindre Movviz.
  title "4. Pare-feu"
  local fw=/usr/libexec/ApplicationFirewall/socketfilterfw
  if "$fw" --getglobalstate 2>/dev/null | grep -qi "enabled"; then
    "$fw" --add "$NODE" >/dev/null 2>&1 || true
    "$fw" --unblockapp "$NODE" >/dev/null 2>&1 || true
    ok "Pare-feu actif : connexions entrantes autorisées pour Movviz"
  else
    ok "Pare-feu inactif : rien à faire"
  fi

  # 5. Réseau local (macOS 15 et plus) : demandé par macOS lui-même.
  title "5. Réseau local"
  if [[ "$MACOS_MAJOR" -ge 15 ]]; then
    echo "La première fois que Movviz contacte un appareil du réseau (Plex, NAS…), macOS"
    echo "affiche « node souhaite trouver des appareils sur votre réseau local » : clique ${B}Autoriser${R}."
    echo -e "${GR}   (Réglable ensuite dans Réglages Système → Confidentialité et sécurité → Réseau local.)${R}"
  else
    ok "Aucune autorisation réseau local sur cette version de macOS"
  fi
}

if [[ "$ACTION" == "permissions" ]]; then
  setup_permissions
  echo
  exit 0
fi

# --- Dépendances --------------------------------------------------------------
stop_service
mkdir -p "$APP_DIR/.next"
install_node
install_ffmpeg

# --- Récupération du bundle -------------------------------------------------
if [[ "$FROM_BUNDLE" == true ]]; then
  step "Copie du bundle pré-construit v${TARGET_VERSION}"
  safe_remove_tree "$APP_DIR/.next/standalone" "/opt/movviz/.next/standalone"
  mkdir -p "$APP_DIR/.next/standalone"
  cp -R "$SRC_DIR/." "$APP_DIR/.next/standalone/"
else
  step "Téléchargement du bundle v${TARGET_VERSION}"
  TMP_DIR="$(mktemp -d)"
  DOWNLOAD_URL="https://github.com/$REPO/releases/download/v${TARGET_VERSION}/${ASSET}"
  curl -fsSL "$DOWNLOAD_URL" -o "$TMP_DIR/$ASSET" || die "Téléchargement échoué (${DOWNLOAD_URL})."
  step "Extraction"
  tar -xzf "$TMP_DIR/$ASSET" -C "$TMP_DIR"
  [[ -f "$TMP_DIR/movviz/server.js" ]] || die "Archive inattendue (server.js absent)."
  safe_remove_tree "$APP_DIR/.next/standalone" "/opt/movviz/.next/standalone"
  mv "$TMP_DIR/movviz" "$APP_DIR/.next/standalone"
  rm -rf -- "$TMP_DIR"
fi
# Fichiers téléchargés : sans ceci, Gatekeeper peut refuser les binaires du moteur.
xattr -dr com.apple.quarantine "$APP_DIR" 2>/dev/null || true
echo "$TARGET_VERSION" > "$VERSION_FILE"

# --- Dossiers et droits -------------------------------------------------------
# Le compte de l'utilisateur possède l'application : la mise à jour en un clic
# remplace ses fichiers sans sudo, puis launchd (KeepAlive) la relance.
mkdir -p "$MEDIA_DIR" "$LOG_DIR" "$(dirname "$PLIST")"
chown -R "$RUN_USER:$RUN_GROUP" "$APP_DIR" "$DATA_DIR" "$LOG_DIR"
chown "$RUN_USER:$RUN_GROUP" "$(dirname "$PLIST")"

# --- Préparation de disque (assistant de premier démarrage) -----------------
# Seul ce script peut tourner en root depuis Movviz. Il est COPIÉ hors de
# l'application (qui appartient à l'utilisateur) et reste root:wheel : Movviz
# ne peut donc pas le modifier pour élargir ses droits.
step "Installation de l'outil de préparation de disque"
HELPER_SRC="$APP_DIR/.next/standalone/packaging/macos/prepare-disk.sh"
[[ -f "$HELPER_SRC" ]] || die "Outil de préparation introuvable (${HELPER_SRC})."
install -d -o root -g wheel -m 755 "$HELPER_DIR"
install -o root -g wheel -m 755 "$HELPER_SRC" "$HELPER"
SUDOERS_TMP="$(mktemp)"
printf '%s ALL=(root) NOPASSWD: %s\n' "$RUN_USER" "$HELPER" > "$SUDOERS_TMP"
if visudo -cf "$SUDOERS_TMP" >/dev/null; then
  install -o root -g wheel -m 440 "$SUDOERS_TMP" "$SUDOERS"
else
  warn "Règle sudo refusée : la préparation de disque depuis Movviz sera indisponible."
fi
rm -f -- "$SUDOERS_TMP"

# --- Service (LaunchAgent de session) ----------------------------------------
step "Installation du service"
TEMPLATE="$APP_DIR/.next/standalone/packaging/macos/$LABEL.plist"
[[ -f "$TEMPLATE" ]] || die "Modèle de service introuvable (${TEMPLATE})."
esc() { printf '%s' "$1" | sed -e 's/[&|\\]/\\&/g'; }
sed -e "s|@APP_DIR@|$(esc "$APP_DIR")|g" \
    -e "s|@BREW_BIN@|$(esc "$BREW_PREFIX/bin")|g" \
    -e "s|@DATA_DIR@|$(esc "$DATA_DIR")|g" \
    -e "s|@MEDIA_DIR@|$(esc "$MEDIA_DIR")|g" \
    -e "s|@LOG_DIR@|$(esc "$LOG_DIR")|g" \
    -e "s|@FFMPEG@|$(esc "$FFMPEG")|g" \
    -e "s|@FFPROBE@|$(esc "$FFPROBE")|g" \
    "$TEMPLATE" > "$PLIST"
# Older Intel Macs cap open files per process below 65536: launchd would
# fail to apply the limit, so ask for no more than the system allows.
MAX_FILES="$(sysctl -n kern.maxfilesperproc 2>/dev/null || echo 65536)"
if [[ "$MAX_FILES" =~ ^[0-9]+$ ]] && (( MAX_FILES < 65536 )); then
  sed -i '' -e "s|<integer>65536</integer>|<integer>${MAX_FILES}</integer>|" "$PLIST"
fi
chown "$RUN_USER:$RUN_GROUP" "$PLIST"
chmod 644 "$PLIST"
plutil -lint "$PLIST" >/dev/null || die "Fichier de service invalide (${PLIST})."
start_service

setup_permissions

echo
if [[ "$ACTION" == "update" ]]; then
  ok "Bibliothèque et configuration conservées"
  echo -e "${G}${B}Movviz mis à jour vers v${TARGET_VERSION}.${R}"
else
  echo -e "${G}${B}Movviz v${TARGET_VERSION} installé.${R}"
fi
echo "  Interface    : http://localhost:${WEB_PORT}"
echo "  Logs         : tail -f \"${LOG_DIR}/movviz.log\""
echo "  Statut       : launchctl print gui/${RUN_UID}/${LABEL}"
echo "  Autorisations: sudo ./packaging/macos/install.sh  → option 3"
