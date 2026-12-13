#!/usr/bin/env bash
#
# Movviz — désinstallateur macOS. Arrête et retire le service et l'application.
# Les données de /Users/Shared/Movviz sont conservées sauf avec --purge.
#
#     sudo ./packaging/macos/uninstall.sh [--purge]
#
set -euo pipefail

LABEL="com.movviz.server"

if [[ $EUID -ne 0 ]]; then
  echo "Ce désinstallateur doit être lancé avec sudo." >&2
  exit 1
fi
RUN_USER="${SUDO_USER:-}"
if [[ -z "$RUN_USER" || "$RUN_USER" == "root" ]]; then
  echo "Lance le désinstallateur avec sudo depuis ton compte utilisateur." >&2
  exit 1
fi
RUN_UID="$(id -u "$RUN_USER")"
RUN_HOME="$(dscl . -read "/Users/$RUN_USER" NFSHomeDirectory | sed -E '1s/^NFSHomeDirectory:[[:space:]]*//' | tr -d '\n' | sed -E 's/^[[:space:]]+//')"

echo "Arrêt et retrait du service Movviz…"
launchctl bootout "gui/$RUN_UID/$LABEL" 2>/dev/null || true
/usr/libexec/ApplicationFirewall/socketfilterfw --remove /opt/movviz/runtime/node/bin/node >/dev/null 2>&1 || true
rm -f "$RUN_HOME/Library/LaunchAgents/$LABEL.plist" /etc/sudoers.d/movviz
rm -rf /usr/local/libexec/movviz

echo "Suppression de l'application…"
rm -rf /opt/movviz

if [[ "${1:-}" == "--purge" ]]; then
  read -rp "Supprimer aussi la bibliothèque et la configuration de /Users/Shared/Movviz ? Tape OUI pour confirmer : " CONFIRM
  if [[ "$CONFIRM" != "OUI" ]]; then
    echo "Données conservées dans /Users/Shared/Movviz."
    echo "Movviz désinstallé."
    exit 0
  fi
  echo "Suppression des données…"
  rm -rf /Users/Shared/Movviz "$RUN_HOME/Library/Logs/Movviz"
else
  echo "Données conservées dans /Users/Shared/Movviz (--purge pour les supprimer)."
fi

echo "Movviz désinstallé."
