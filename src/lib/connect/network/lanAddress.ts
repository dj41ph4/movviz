import { networkInterfaces } from "node:os";

/**
 * Adresses HTTP du serveur sur le réseau local, pour les téléviseurs DLNA : le
 * protocole ne prévoit que le HTTP et beaucoup de modèles (LG webOS en tête)
 * refusent l'adresse HTTPS publique. Seule la vidéo passe par là, avec son
 * jeton de 256 bits.
 */

export interface LanInterface { address: string; netmask: string }

const toInt = (ip: string) => ip.split(".").reduce((n, part) => ((n << 8) | Number(part)) >>> 0, 0);

const isPrivate = (ip: string) => /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(ip);

function interfaces(): LanInterface[] {
  return Object.values(networkInterfaces()).flat()
    .filter((a) => !!a && !a.internal && a.family === "IPv4" && isPrivate(a.address))
    .map((a) => ({ address: a!.address, netmask: a!.netmask }));
}

const port = () => Number(process.env.PORT) || Number(process.env.MOVVIZ_WEB_PORT) || 9810;

/** Adresse du serveur sur le même sous-réseau que `host`, ou null. */
export function sameSubnetAddress(host: string, list: LanInterface[]): string | null {
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return null;
  const target = toInt(host);
  return list.find((i) => { const mask = toInt(i.netmask); return ((toInt(i.address) & mask) >>> 0) === ((target & mask) >>> 0); })?.address ?? null;
}

/** Toutes les adresses possibles (ponts Docker compris) : l'appareil qui demande essaie et garde celle qui répond. */
export function lanHttpBases(): string[] {
  return interfaces().slice(0, 6).map((i) => `http://${i.address}:${port()}`);
}

/** Adresse HTTP joignable par le téléviseur `host`, vérifiée ; null = garder l'adresse publique. */
export async function lanHttpBaseFor(host: string): Promise<string | null> {
  const address = sameSubnetAddress(host, interfaces());
  if (!address) return null;
  const base = `http://${address}:${port()}`;
  const ok = await fetch(`${base}/api/healthz`, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);
  return ok ? base : null;
}
