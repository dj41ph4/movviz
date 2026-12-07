#!/bin/bash
#
# Movviz — préparation d'un disque externe (macOS). Installé par install.sh
# dans /usr/local/libexec/movviz/prepare-disk (root:wheel, 755) ; le compte du
# service ne peut lancer en root QUE ce script (/etc/sudoers.d/movviz).
#
# Efface entièrement un disque PHYSIQUE EXTERNE et le reformate en un seul
# volume (Mac OS étendu journalisé sur disque dur, APFS sur SSD). Ne fait confiance à rien de ce que dit l'appelant : chaque
# garde-fou est revérifié ici.
#
#     sudo -n /usr/local/libexec/movviz/prepare-disk disk4 "Movviz"
#
# Sortie : dernière ligne « MOUNT=<point de montage> » en cas de succès.
set -euo pipefail
export PATH=/usr/bin:/bin:/usr/sbin:/sbin

fail() { echo "ERROR=$1" >&2; exit 1; }

[[ $EUID -eq 0 ]] || fail "not_root"
[[ $# -eq 2 ]] || fail "usage"
DISK="$1"
NAME="$2"
[[ "$DISK" =~ ^disk[0-9]+$ ]] || fail "invalid_disk"
[[ "$NAME" =~ ^[A-Za-z0-9][A-Za-z0-9\ _-]{0,26}$ && "$NAME" != *" " ]] || fail "invalid_name"

value() { # value <plist-json-key> <diskutil args...>
  local key="$1"; shift
  diskutil info -plist "$@" | plutil -extract "$key" raw -o - - 2>/dev/null || true
}

[[ "$(value WholeDisk "/dev/$DISK")" == "true" ]] || fail "not_whole_disk"
[[ "$(value VirtualOrPhysical "/dev/$DISK")" != "Virtual" ]] || fail "virtual_disk"
# Disque branché : macOS déclare souvent un boîtier Thunderbolt « interne »,
# mais il reste éjectable / « support amovible ou périphérique externe ».
# Le SSD intégré n'est rien de tout ça. (Le disque de démarrage est exclu à part.)
if [[ "$(value Internal "/dev/$DISK")" != "false" \
      && "$(value Ejectable "/dev/$DISK")" != "true" \
      && "$(value RemovableMediaOrExternalDevice "/dev/$DISK")" != "true" \
      && "$(value RemovableMedia "/dev/$DISK")" != "true" ]]; then
  fail "internal_disk"
fi

# Jamais un disque qui porte déjà des volumes Mac (sauvegarde Time Machine,
# copie démarrable…) : seuls les disques NTFS / exFAT / FAT32 sont préparés.
LIST="$(diskutil list -plist "/dev/$DISK")"
i=0
while content="$(printf '%s' "$LIST" | plutil -extract "AllDisksAndPartitions.0.Partitions.$i.Content" raw -o - - 2>/dev/null)"; do
  case "$content" in
    Apple_APFS|Apple_HFS|Apple_APFS_Container|Apple_APFS_ISC|Apple_APFS_Recovery|Apple_Boot) fail "mac_volume_present" ;;
  esac
  i=$((i + 1))
done

# Jamais le disque de démarrage ni le support physique de son conteneur APFS.
BOOT_PARENT="$(value ParentWholeDisk /)"
[[ "$DISK" != "$BOOT_PARENT" ]] || fail "startup_disk"
i=0
while store="$(value "APFSPhysicalStores.$i.APFSPhysicalStore" /)" && [[ -n "$store" ]]; do
  [[ "${store%%s[0-9]*}" != "$DISK" ]] || fail "startup_disk"
  i=$((i + 1))
done

# Jamais un disque qui porte Movviz lui-même (application ou données).
for keep in /opt/movviz /Users/Shared/Movviz; do
  if [[ -e "$keep" ]]; then
    [[ "$(value ParentWholeDisk "$keep")" != "$DISK" ]] || fail "holds_movviz"
  fi
done

# Le service tourne sous SUDO_USER : le nouveau volume lui appartient.
OWNER="${SUDO_USER:-}"
[[ -n "$OWNER" && "$OWNER" != "root" ]] || fail "no_owner"

# Un nom déjà monté donnerait « /Volumes/NOM 1 » : on refuse plutôt que de deviner.
[[ ! -e "/Volumes/$NAME" ]] || fail "name_in_use"

# APFS est conçu pour le flash : sur un disque dur à plateaux, il fragmente
# et énumère lentement les gros dossiers. Mac OS étendu (journalisé) y reste
# le format conseillé ; APFS pour un SSD ou une clé.
if [[ "$(value SolidState "/dev/$DISK")" == "true" ]]; then FORMAT="APFS"; else FORMAT="JHFS+"; fi

diskutil eraseDisk "$FORMAT" "$NAME" GPT "/dev/$DISK" >/dev/null 2>&1 || fail "erase_failed"

MOUNT="/Volumes/$NAME"
for _ in 1 2 3 4 5 6 7 8 9 10; do
  [[ -d "$MOUNT" ]] && break
  sleep 1
done
[[ -d "$MOUNT" && "$(value ParentWholeDisk "$MOUNT")" != "$BOOT_PARENT" ]] || fail "not_mounted"
# Les volumes externes ignorent les propriétaires par défaut : on les applique,
# sinon le service n'aurait pas de droits stables sur ses fichiers.
diskutil enableOwnership "$MOUNT" >/dev/null 2>&1 || true
chown "$OWNER" "$MOUNT"
echo "FORMAT=$FORMAT"
echo "MOUNT=$MOUNT"
