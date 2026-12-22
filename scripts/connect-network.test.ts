import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeMessage, encodeMessage } from "../src/lib/connect/network/castv2.ts";
import { parseRendererDescription } from "../src/lib/connect/network/ssdp.ts";
import { buildQuery, receiversFrom } from "../src/lib/connect/network/mdns.ts";
import { didl, hms, parseHms } from "../src/lib/connect/network/dlna.ts";
import { CAST_TOKEN_RE, createCastMedia, getCastMedia } from "../src/lib/connect/castMedia.ts";
import { DEVICE_ID_RE } from "../src/lib/connect/types.ts";
import { NETWORK_ID_RE } from "../src/lib/connect/network/manager.ts";

test("CASTV2 : un message encodé se relit à l'identique", () => {
  const frame = encodeMessage("sender-movviz", "receiver-0", "urn:x-cast:com.google.cast.receiver", { type: "LAUNCH", appId: "CC1AD845", requestId: 7 });
  assert.equal(frame.readUInt32BE(0), frame.length - 4);
  const decoded = decodeMessage(frame.subarray(4));
  assert.equal(decoded.source, "sender-movviz");
  assert.equal(decoded.destination, "receiver-0");
  assert.equal(decoded.namespace, "urn:x-cast:com.google.cast.receiver");
  assert.deepEqual(decoded.data, { type: "LAUNCH", appId: "CC1AD845", requestId: 7 });
  // Une charge de plus de 127 octets : longueur sur plusieurs octets (varint).
  const long = encodeMessage("a", "b", "c", { text: "x".repeat(400) });
  assert.equal((decodeMessage(long.subarray(4)).data as { text: string }).text.length, 400);
});

test("DLNA : la description d'un téléviseur donne son nom et l'URL AVTransport", () => {
  const xml = `<?xml version="1.0"?><root xmlns="urn:schemas-upnp-org:device-1-0"><device>
    <friendlyName>[TV] Salon &amp; Co</friendlyName><modelName>QE55</modelName><UDN>uuid:abc-123</UDN>
    <serviceList>
      <service><serviceType>urn:schemas-upnp-org:service:RenderingControl:1</serviceType><controlURL>/rc</controlURL></service>
      <service><serviceType>urn:schemas-upnp-org:service:AVTransport:1</serviceType><controlURL>/upnp/control/AVTransport1</controlURL></service>
    </serviceList></device></root>`;
  const r = parseRendererDescription(xml, "http://192.168.1.20:9197/dmr");
  assert.ok(r);
  assert.equal(r.name, "[TV] Salon & Co");
  assert.equal(r.udn, "uuid:abc-123");
  assert.equal(r.avTransportUrl, "http://192.168.1.20:9197/upnp/control/AVTransport1");
  assert.equal(r.avTransportType, "urn:schemas-upnp-org:service:AVTransport:1");
  // Sans AVTransport (simple serveur de médias), ce n'est pas un lecteur.
  assert.equal(parseRendererDescription(xml.replace(/AVTransport/g, "ContentDirectory"), "http://x/"), null);
});

test("DLNA : temps et fiche DIDL échappée", () => {
  assert.equal(hms(3725), "01:02:05");
  assert.equal(parseHms("01:02:05"), 3725);
  assert.equal(parseHms("0:00:07.250"), 7);
  assert.equal(parseHms("NOT_IMPLEMENTED"), 0);
  const meta = didl("http://h/a?b=1&c=2", "Tom & Jerry <3", "video/x-matroska", null);
  assert.match(meta, /Tom &amp; Jerry &lt;3/);
  assert.match(meta, /http:\/\/h\/a\?b=1&amp;c=2/);
  assert.doesNotMatch(meta, /<3/);
});

/** Paquet mDNS de réponse comme en envoie un Chromecast (PTR + SRV + TXT + A). */
function chromecastPacket(): Buffer {
  const name = (n: string) => Buffer.concat([...n.split(".").map((l) => Buffer.concat([Buffer.from([Buffer.byteLength(l)]), Buffer.from(l)])), Buffer.from([0])]);
  const rr = (owner: string, type: number, data: Buffer) => {
    const head = Buffer.alloc(10);
    head.writeUInt16BE(type, 0); head.writeUInt16BE(1, 2); head.writeUInt32BE(120, 4); head.writeUInt16BE(data.length, 8);
    return Buffer.concat([name(owner), head, data]);
  };
  const instance = "Chromecast-abc._googlecast._tcp.local";
  const srvData = Buffer.concat([Buffer.from([0, 0, 0, 0, 0x1f, 0x49]), name("abc.local")]);
  const txtEntries = ["id=abc123def", "fn=TV du salon", "md=Chromecast", "ca=201221"].map((e) => Buffer.concat([Buffer.from([Buffer.byteLength(e)]), Buffer.from(e)]));
  const header = Buffer.from([0, 0, 0x84, 0, 0, 0, 0, 1, 0, 0, 0, 3]);
  return Buffer.concat([
    header,
    rr("_googlecast._tcp.local", 12, name(instance)),
    rr(instance, 33, srvData),
    rr(instance, 16, Buffer.concat(txtEntries)),
    rr("abc.local", 1, Buffer.from([192, 168, 1, 42])),
  ]);
}

test("mDNS : un Chromecast est reconnu avec son nom, son adresse et son port", () => {
  const query = buildQuery();
  assert.equal(query.readUInt16BE(4), 1);
  const [r] = receiversFrom([chromecastPacket()]);
  assert.ok(r);
  assert.equal(r.name, "TV du salon");
  assert.equal(r.host, "192.168.1.42");
  assert.equal(r.port, 8009);
  assert.equal(r.model, "Chromecast");
  assert.equal(r.video, true);
  // Paquet tronqué ou vide : aucune exception, aucun appareil.
  assert.deepEqual(receiversFrom([Buffer.alloc(5), chromecastPacket().subarray(0, 40)]), []);
});

test("Liens de lecture : jeton de 256 bits, un seul fichier, inconnu = refusé", () => {
  const token = createCastMedia({ userId: "u1", path: "/media/film.mkv", mode: "direct", title: "Film", transcodeAudio: false, durationSec: 100 });
  assert.match(token, CAST_TOKEN_RE);
  assert.equal(getCastMedia(token)?.path, "/media/film.mkv");
  assert.equal(getCastMedia("0".repeat(64)), null);
  assert.equal(getCastMedia("../../etc/passwd"), null);
});

test("Identifiants des écrans réseau compatibles avec le contrat des appareils", () => {
  for (const id of ["cast_0123456789abcdef01234567", "dlna_0123456789abcdef01234567"]) {
    assert.match(id, NETWORK_ID_RE);
    assert.match(id, DEVICE_ID_RE);
  }
});

test("Même réseau : les écrans du salon ne sont proposés qu'à la maison", async () => {
  const { isSameNetwork, v6Prefix64 } = await import("../src/lib/connect/network/sameNetwork.ts");
  const home = { publicV4: "91.86.41.92", v6Prefixes: ["2a01:cc00:ca42:0"] };
  // Chez soi par le nom de domaine public : la box voit sa propre adresse publique.
  assert.equal(isSameNetwork("91.86.41.92", home), true);
  assert.equal(isSameNetwork("::ffff:91.86.41.92", home), true);
  assert.equal(isSameNetwork("10.0.1.23", home), true);
  // En 4G ou chez un ami : autre adresse publique.
  assert.equal(isSameNetwork("37.165.12.8", home), false);
  // IPv6 : même /64 que le serveur, quelle que soit l'écriture.
  assert.equal(v6Prefix64("2a01:cc00:ca42::8906:6431:8efd:43d"), "2a01:cc00:ca42:0");
  assert.equal(isSameNetwork("2a01:cc00:ca42:0:1111:2222:3333:4444", home), true);
  assert.equal(isSameNetwork("2a04:cec0:1000:5::1", home), false);
  // Dans le doute (aucune adresse, box muette) : liste complète, comme avant.
  assert.equal(isSameNetwork(null, home), true);
  assert.equal(isSameNetwork("37.165.12.8", { publicV4: null, v6Prefixes: [] }), true);
  assert.equal(isSameNetwork("2a04:cec0:1000:5::1", { publicV4: null, v6Prefixes: [] }), true);
});

test("Profil Cast : le Nest Hub reçoit du H.264 + AAC, un Google TV garde la source", async () => {
  const { castProfileFor, remuxArgs } = await import("../src/lib/connect/castMedia.ts");
  const uhd = { videoCodec: "hevc", bitDepth: 10, width: 3840, hdr: true, audioCodec: "eac3" };
  // Vérifié sur un vrai Nest Hub : HEVC/E-AC3 en copie = erreur, il faut recoder.
  // Conversion HDR→SDR coupée (réglage, ou banc d'essai < 3×) : jamais de tonemap, simple passage en 8 bits.
  const hub = castProfileFor("Google Nest Hub", uhd);
  assert.deepEqual(hub.video, { width: 1280, toneMap: false, preset: "ultrafast", fastDecode: true });
  const fast = remuxArgs("/m/f.mkv", 0, hub);
  assert.ok(fast.indexOf("-skip_loop_filter") >= 0 && fast.indexOf("-skip_loop_filter") < fast.indexOf("-i"));
  assert.ok(!remuxArgs("/m/f.mkv", 0, hub).join(" ").includes("tonemap"));
  // Autorisée : 720 px, comme le moteur de lecture.
  assert.deepEqual(castProfileFor("Google Nest Hub", { ...uhd, toneMapAllowed: true }).video, { width: 720, toneMap: true, preset: "ultrafast", fastDecode: true });
  assert.equal(hub.transcodeAudio, true);
  assert.deepEqual(castProfileFor("Google Nest Hub", { ...uhd, hdr: false, width: 1920 }).video, { width: 1280, toneMap: false, preset: "veryfast" });
  // Chromecast avec Google TV : HEVC HDR et E-AC3 passent tels quels.
  const gtv = castProfileFor("Chromecast with Google TV", uhd);
  assert.equal(gtv.video, null);
  assert.equal(gtv.transcodeAudio, false);
  // H.264 1080p + AAC : copie partout, aucun recodage inutile.
  assert.deepEqual(castProfileFor("Chromecast", { videoCodec: "h264", bitDepth: 8, width: 1920, audioCodec: "aac" }), { video: null, transcodeAudio: false });
  // Modèle inconnu, source inconnue : profil sûr.
  assert.ok(castProfileFor(null, {}).video);
  const args = remuxArgs("/m/film.mkv", 90, hub);
  assert.ok(args.includes("libx264"));
  assert.ok(args.join(" ").includes("scale=min(1280\\,iw):-2:flags=fast_bilinear"));
  assert.deepEqual(args.slice(args.indexOf("-ss"), args.indexOf("-ss") + 2), ["-ss", "90.00"]);
  assert.ok(remuxArgs("/m/a.mp4", 0, { transcodeAudio: false, video: null }).includes("copy"));
});

test("DLNA : adresse du serveur sur le réseau du téléviseur, flux MPEG-TS pour LG", async () => {
  const { sameSubnetAddress } = await import("../src/lib/connect/network/lanAddress.ts");
  const list = [{ address: "172.17.0.1", netmask: "255.255.0.0" }, { address: "192.168.1.10", netmask: "255.255.255.0" }];
  assert.equal(sameSubnetAddress("192.168.1.42", list), "192.168.1.10");
  assert.equal(sameSubnetAddress("192.168.2.42", list), null);
  assert.equal(sameSubnetAddress("tv.local", list), null);
  const { remuxArgs } = await import("../src/lib/connect/castMedia.ts");
  const ts = remuxArgs("/m/a.mkv", 0, { transcodeAudio: true, video: null, container: "ts" });
  assert.deepEqual(ts.slice(-3), ["-f", "mpegts", "pipe:1"]);
  assert.ok(!ts.includes("-movflags"));
  assert.ok(remuxArgs("/m/a.mkv", 0, { transcodeAudio: true, video: null }).includes("-movflags"));
});

test("Même endroit : jamais une TV restée à la maison pour un téléphone en déplacement", async () => {
  const { isSamePlace } = await import("../src/lib/connect/network/sameNetwork.ts");
  const home = { publicV4: "203.0.113.9", v6Prefixes: ["2001:db8:1:0"] };
  // TV à la maison, téléphone ailleurs (IPv4 ou IPv6) : non.
  assert.equal(isSamePlace("198.51.100.8", "192.168.1.30", home), false);
  assert.equal(isSamePlace("2001:db8:9::1", "203.0.113.9", home), false);
  // Les deux à la maison, par des chemins différents : oui.
  assert.equal(isSamePlace("203.0.113.9", "192.168.1.30", home), true);
  assert.equal(isSamePlace("2001:db8:1::5", "192.168.1.30", home), true);
  // Les deux chez le même ami : oui ; deux endroits différents : non.
  assert.equal(isSamePlace("198.51.100.8", "198.51.100.8", home), true);
  assert.equal(isSamePlace("198.51.100.8", "198.51.100.77", home), false);
  // Dans le doute : on ne cache rien.
  assert.equal(isSamePlace(null, "192.168.1.30", home), true);
  assert.equal(isSamePlace("198.51.100.8", "2001:db8:9::1", home), true);
  assert.equal(isSamePlace("198.51.100.8", "192.168.1.30", { publicV4: null, v6Prefixes: [] }), true);
});

test("Lire sur… : son et image partent du même point à la reprise", async () => {
  const { remuxArgs } = await import("../src/lib/connect/castMedia.ts");
  const recode = { width: 1920, toneMap: false, preset: "veryfast" as const };
  // Vidéo copiée : elle repart de l'image clé, le son réencodé doit faire pareil.
  const copied = remuxArgs("/f.mkv", 1200, { video: null, transcodeAudio: true });
  assert.ok(copied.indexOf("-noaccurate_seek") >= 0 && copied.indexOf("-noaccurate_seek") < copied.indexOf("-i"));
  // Vidéo recodée : position exacte, donc le son n'est jamais copié depuis l'image clé.
  const recoded = remuxArgs("/f.mkv", 1200, { video: recode, transcodeAudio: false });
  assert.ok(!recoded.includes("-noaccurate_seek"));
  assert.equal(recoded[recoded.indexOf("-c:a") + 1], "aac");
  // Son réencodé continu ; départ forcé à 0 seulement quand l'image part de 0.
  const af = (args: string[]) => args[args.indexOf("-af") + 1];
  assert.match(af(recoded), /first_pts=0/);
  assert.doesNotMatch(af(copied), /first_pts/);
  // Depuis le début : rien à aligner, le son compatible reste copié.
  const start = remuxArgs("/f.mkv", 0, { video: recode, transcodeAudio: false });
  assert.equal(start[start.indexOf("-c:a") + 1], "copy");
  // Dolby copié dans un MP4 : sans delay_moov, ffmpeg refuse d'écrire l'en-tête.
  assert.match(start[start.indexOf("-movflags") + 1], /delay_moov/);
});

test("Lire sur… : l'écran reçoit la langue du téléphone, pas la première piste", async () => {
  const { pickCastAudioTrack } = await import("../src/lib/connect/castAudio.ts");
  const { remuxArgs } = await import("../src/lib/connect/castMedia.ts");
  const { parseCommand } = await import("../src/lib/connect/types.ts");
  const tracks = [{ language: "eng", default: true }, { language: "fre" }, { language: "jpn" }];
  assert.equal(pickCastAudioTrack(tracks, "fr"), 1);
  assert.equal(pickCastAudioTrack(tracks, "en"), 0);
  // Choix à la main dans le lecteur : prioritaire ; position inconnue : ignorée.
  assert.equal(pickCastAudioTrack(tracks, "fr", 2), 2);
  assert.equal(pickCastAudioTrack(tracks, "fr", 9), 1);
  // Langue absente : piste par défaut du fichier, sinon la première.
  assert.equal(pickCastAudioTrack([{ language: "jpn" }, { language: "eng", default: true }], "fr"), 1);
  assert.equal(pickCastAudioTrack([], "fr"), 0);
  assert.ok(remuxArgs("/f.mkv", 0, { video: null, transcodeAudio: true, audioTrack: 1 }).includes("0:a:1?"));
  assert.ok(remuxArgs("/f.mkv", 0, { video: null, transcodeAudio: true }).includes("0:a:0?"));
  const play = { kind: "play", title: "F", mediaType: "movie", tmdbId: 1 };
  assert.deepEqual(parseCommand({ ...play, audioTrack: 1 }), { ...play, audioTrack: 1 });
  assert.deepEqual(parseCommand({ ...play, audioTrack: "1" }), play);
});

/** Élément EBML (taille sur 8 octets) et boîte MP4, pour des fichiers minimaux. */
const ebml = (id: number[], ...data: Uint8Array[]) => { const body = Buffer.concat(data); const size = Buffer.alloc(8); size.writeBigUInt64BE(BigInt(body.length)); size[0] = 1; return Buffer.concat([Buffer.from(id), size, body]); };
const box = (type: string, ...data: Uint8Array[]) => { const body = Buffer.concat(data); const size = Buffer.alloc(4); size.writeUInt32BE(body.length + 8); return Buffer.concat([size, Buffer.from(type), body]); };

test("DLNA : le téléviseur ne voit que la bonne piste audio, sans changer la taille du fichier", async () => {
  const { singleAudioPatches } = await import("../src/lib/connect/castAudio.ts");
  const { patchedFileStream } = await import("../src/lib/playback/mkvLayout.ts");
  const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "movviz-audio-"));
  const served = async (path: string, keep: number, size: number) => {
    const patches = await singleAudioPatches(path, keep, 2);
    assert.ok(patches);
    const chunks: Buffer[] = [];
    for await (const c of patchedFileStream(path, 0, size - 1, patches)) chunks.push(c as Buffer);
    return Buffer.concat(chunks);
  };
  try {
    const track = (type: number, def: number) => ebml([0xae], ebml([0x83], Uint8Array.of(type)), ebml([0x88], Uint8Array.of(def)));
    const mkvOf = (a: Buffer, b: Buffer, crcId: number) => Buffer.concat([
      ebml([0x1a, 0x45, 0xdf, 0xa3], Buffer.from("x")),
      ebml([0x18, 0x53, 0x80, 0x67], ebml([0x16, 0x54, 0xae, 0x6b], ebml([crcId], Buffer.alloc(4)), track(1, 1), a, b, track(17, 1)), ebml([0x1f, 0x43, 0xb6, 0x75], Buffer.alloc(50, 7))),
    ]);
    const mkv = mkvOf(track(2, 1), track(2, 0), 0xbf);
    const mkvPath = join(dir, "a.mkv");
    writeFileSync(mkvPath, mkv);
    // Deuxième piste gardée : la première devient une piste « contrôle » (ignorée), la gardée devient « par défaut ».
    assert.deepEqual(await served(mkvPath, 1, mkv.length), mkvOf(track(0x20, 1), track(2, 1), 0xec));

    const trak = (type: string, tag: number, enabled: number, name = "trak") => box(name, box("tkhd", Uint8Array.of(0, 0, 0, enabled, tag)), box("mdia", box("hdlr", Buffer.alloc(8), Buffer.from(type), Buffer.alloc(13))));
    const mp4Of = (first: Buffer, second: Buffer) => Buffer.concat([box("ftyp", Buffer.from("isom")), box("mdat", Buffer.alloc(100, 1)), box("moov", trak("vide", 1, 1), first, second)]);
    const mp4 = mp4Of(trak("soun", 2, 1), trak("soun", 3, 0));
    const mp4Path = join(dir, "a.mp4");
    writeFileSync(mp4Path, mp4);
    assert.deepEqual(await served(mp4Path, 1, mp4.length), mp4Of(trak("soun", 2, 1, "free"), trak("soun", 3, 1)));

    // Une seule piste : rien à corriger ; nombre de pistes inattendu ou format non géré : on ne touche à rien.
    assert.deepEqual(await singleAudioPatches(mkvPath, 0, 1), []);
    assert.equal(await singleAudioPatches(mkvPath, 0, 3), null);
    assert.equal(await singleAudioPatches(join(dir, "a.avi"), 1, 2), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
