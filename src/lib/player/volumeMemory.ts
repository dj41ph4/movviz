/**
 * Mémoire du volume du lecteur web.
 *
 * Le lecteur est remonté à chaque changement d'épisode (`key={ratingKey}` dans
 * PlayerProvider) : un `<video>` neuf repart du volume par défaut du navigateur
 * (100 %). Le volume et la coupure du son sont donc gardés sur l'appareil — le
 * bon niveau dépend des enceintes et du casque de l'appareil, pas du compte — et
 * réappliqués au nouvel élément avant qu'une source n'y soit branchée.
 */

export const VOLUME_STORAGE_KEY = "movviz:player:volume";

export interface VolumeMemory {
  volume: number;
  muted: boolean;
}

/** Lit une valeur enregistrée ; null si absente ou illisible. */
export function parseVolumeMemory(raw: string | null): VolumeMemory | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<VolumeMemory>;
    if (typeof v.volume !== "number" || !Number.isFinite(v.volume)) return null;
    return { volume: Math.max(0, Math.min(1, v.volume)), muted: v.muted === true };
  } catch {
    return null;
  }
}

export function readVolumeMemory(): VolumeMemory | null {
  try {
    return parseVolumeMemory(localStorage.getItem(VOLUME_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeVolumeMemory(value: VolumeMemory): void {
  try {
    localStorage.setItem(VOLUME_STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* stockage plein ou interdit : le volume reste simplement celui de la session */
  }
}
