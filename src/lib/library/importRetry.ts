import { pathsCaseInsensitive } from "@/lib/library/pathCase";
import fsp from "node:fs/promises";
import path from "node:path";
import { getSeries, getMovie } from "@/lib/library/store";
import type { ImportedFile } from "@/lib/library/applyImportedFiles";
import type { LibraryRef } from "@/lib/library/types";

/** Le moteur peut rejouer un callback dont la réponse HTTP a été perdue.
 *  Après remplacement, le chemin entrant n'existe plus : seul le même
 *  infoHash, une entrée disponible et le fichier final de bonne taille
 *  permettent d'acquitter ce rejeu. */
export async function alreadyAppliedEpisodeImport(
  seriesId: string, seasonNumber: number, episodeNumber: number,
  infoHash: string | undefined, file: ImportedFile | undefined,
): Promise<boolean> {
  if (!infoHash || !file) return false;
  const ep = getSeries(seriesId)?.seasons.find((s) => s.seasonNumber === seasonNumber)?.episodes.find((e) => e.episodeNumber === episodeNumber);
  const finalPath = ep?.file?.diskPath ?? ep?.file?.path;
  if (ep?.status !== "available" || ep.lastImportedInfoHash !== infoHash || !finalPath || ep.file?.size !== file.size) return false;
  const finalFile = await fsp.stat(finalPath).catch(() => null);
  return !!finalFile?.isFile() && finalFile.size === file.size;
}

export async function alreadyAppliedMovieImport(movieId: string, infoHash: string | undefined, file: ImportedFile | undefined): Promise<boolean> {
  if (!infoHash || !file) return false;
  const movie = getMovie(movieId), finalPath = movie?.file?.diskPath ?? movie?.file?.path;
  if (movie?.lastImportedInfoHash !== infoHash || !finalPath || movie.file?.size !== file.size) return false;
  const stat = await fsp.stat(finalPath).catch(() => null);
  return !!stat?.isFile() && stat.size === file.size;
}

/** Fichier de la bibliothèque installé depuis un torrent donné. */
export interface LibraryFileFromTorrent { path: string; size: number; season: number | null; episode: number | null }

const sameDiskPath = (a: string, b: string) => {
  const x = path.resolve(a), y = path.resolve(b);
  return pathsCaseInsensitive() ? x.toLowerCase() === y.toLowerCase() : x === y;
};

/** Fichiers que la bibliothèque tient de ce torrent (même infoHash, entrée disponible,
 *  fichier présent sur le disque à la bonne taille), dédoublonnés : un fichier qui couvre
 *  deux épisodes (épisodes doubles) n'est listé qu'une fois. Sert au moteur pour adopter
 *  un torrent dont la source a été déplacée dans la bibliothèque par un autre chemin. */
export async function libraryFilesImportedFrom(ref: LibraryRef, infoHash: string): Promise<LibraryFileFromTorrent[]> {
  const candidates: LibraryFileFromTorrent[] = [];
  if (ref.kind === "movie") {
    const movie = getMovie(ref.movieId);
    const p = movie?.file?.diskPath ?? movie?.file?.path;
    if (movie?.lastImportedInfoHash === infoHash && p && movie.file?.size) candidates.push({ path: p, size: movie.file.size, season: null, episode: null });
  } else {
    for (const season of getSeries(ref.seriesId)?.seasons ?? []) {
      for (const ep of season.episodes) {
        const p = ep.file?.diskPath ?? ep.file?.path;
        if (ep.status !== "available" || ep.lastImportedInfoHash !== infoHash || !p || !ep.file?.size) continue;
        if (candidates.some((c) => sameDiskPath(c.path, p))) continue;
        candidates.push({ path: p, size: ep.file.size, season: season.seasonNumber, episode: ep.episodeNumber });
      }
    }
  }
  const present: LibraryFileFromTorrent[] = [];
  for (const c of candidates) {
    const st = await fsp.stat(c.path).catch(() => null);
    if (st?.isFile() && st.size === c.size) present.push(c);
  }
  return present;
}

/** Rejeu d'un callback déjà entièrement appliqué : chaque fichier envoyé par le moteur
 *  est déjà, à ce chemin (ou à son nom final `stagedFor`), le fichier d'une entrée
 *  disponible importée depuis ce même torrent. Rien à refaire — et surtout rien à
 *  « remplacer » : la bibliothèque a pu regrouper ces fichiers depuis (épisodes doubles,
 *  Les Sisters S02 : 26 fichiers pour 52 segments TMDb) et le rejeu y voyait un conflit,
 *  répondu en erreur 500 au moteur toutes les 5 s, sans fin. Renvoie les chemins finals. */
export async function alreadyAppliedImport(ref: LibraryRef, files: ImportedFile[], infoHash: string | undefined): Promise<{ from: string; to: string }[] | null> {
  if (!infoHash || files.length === 0) return null;
  const installed = await libraryFilesImportedFrom(ref, infoHash);
  const seedPaths: { from: string; to: string }[] = [];
  for (const f of files) {
    if (!f.path) return null;
    const hit = installed.find((i) => (sameDiskPath(i.path, f.path) || (!!f.stagedFor && sameDiskPath(i.path, f.stagedFor))) && i.size === f.size);
    if (!hit) return null;
    seedPaths.push({ from: f.path, to: hit.path });
  }
  return seedPaths;
}
