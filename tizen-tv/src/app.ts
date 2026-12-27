interface TvDictionary { [key: string]: string | TvDictionary }
interface TvAvPlay {
  open(url: string): void; close(): void; stop(): void; play(): void; pause(): void;
  getState(): string; getCurrentTime(): number; getDuration(): number;
  setDisplayRect(x: number, y: number, w: number, h: number): void;
  setDisplayMethod(method: string): void;
  setStreamingProperty(key: string, value: string): void;
  setListener(listener: { oncurrentplaytime: (ms: number) => void; onstreamcompleted: () => void; onerror: (error: string) => void; onbufferingstart: () => void; onbufferingcomplete: () => void }): void;
  prepareAsync(success: () => void, error: (error: unknown) => void): void;
  seekTo(ms: number, success?: () => void, error?: (error: unknown) => void): void;
}
interface Window {
  qrcode: (version: number, level: string) => { addData(value: string): void; make(): void; getModuleCount(): number; isDark(row: number, col: number): boolean };
  MovvizLocales: Record<string, TvDictionary>; MOVVIZ_VERSION: string;
  webapis?: { avplay: TvAvPlay };
  tizen?: { tvinputdevice: { registerKey(key: string): void }; application: { getCurrentApplication(): { exit(): void } } };
}

(() => {
  type MediaType = "movie" | "series";
  type SeriesPart = "original" | "tybw";
  interface Media {
    id?: string; tmdbId: number; type?: MediaType; title: string; overview?: string; addedAt?: number; latestAvailableAt?: number; firstAvailableAt?: number;
    posterPath?: string; backdropPath?: string; year?: number; rating?: number;
    plexRatingKey?: string; playbackSource?: string; status?: string; file?: unknown;
    seasonNumber?: number; episodeNumber?: number; similar?: Media[]; runtime?: number; genres?: string[]; logoPath?: string;
    cast?: { id: number; name: string; character: string; profilePath?: string }[];
    seasons?: { seasonNumber: number; name: string; posterPath?: string; episodeCount?: number }[];
    progress?: number; positionMs?: number; durationMs?: number; episodeTitle?: string; releaseDate?: string | null; vfReleaseDate?: string | null;
    seriesPart?: SeriesPart; bleachRepairRequired?: boolean;
  }
  interface Episode { seasonNumber: number; episodeNumber: number; title: string; status: string; file?: { resolution?: string; hdr?: string; videoCodec?: string; audioCodec?: string; source?: string }; playbackSource?: string; plexRatingKey?: string; stillPath?: string; runtime?: number; overview?: string; rating?: number; airDate?: string }
  interface Series extends Media { seasons: { seasonNumber: number; name: string; episodes: Episode[]; bleachPart?: number; episodeOffset?: number; displaySeasonNumber?: number }[] }
  function seriesPartOf(item: Media, type: MediaType = item.type || "series"): SeriesPart | undefined {
    return type === "series" && item.tmdbId === 30984 ? item.seriesPart || (item.seasonNumber === 17 ? "tybw" : "original") : undefined;
  }
  function partQuery(item: Media, type?: MediaType) { const part = seriesPartOf(item, type); return part ? `&seriesPart=${part}` : ""; }
  function presentationSeasons(show: Series): Series["seasons"] {
    if (show.seriesPart !== "tybw") return show.seasons.filter(s => s.seasonNumber >= 0 && s.seasonNumber <= 16);
    const canonical = show.seasons.find(s => s.seasonNumber === 17);
    if (!canonical) return [];
    return [[0, 13, "The Blood Warfare"], [13, 13, "The Separation"], [26, 14, "The Conflict"], [40, 10, "The Calamity"]].map(([offset, count, name], i) => ({
      ...canonical, name: String(name), bleachPart: i + 1, displaySeasonNumber: i + 1, episodeOffset: Number(offset),
      episodes: canonical.episodes.filter(e => e.episodeNumber > Number(offset) && e.episodeNumber <= Number(offset) + Number(count)),
    }));
  }
  function episodeLabel(season: Series["seasons"][number], episode: Episode) { return episode.episodeNumber - (season.episodeOffset || 0); }
  interface Track { index: number; language?: string; title?: string; codec: string; channels?: number; forced?: boolean; profile?: string }
  interface Prepared { sessionId: string; media: { durationMs?: number }; plan: { mode: string }; stream: { url: string; protocol: string }; tracks: { audio: Track[]; subtitle: Track[] }; selection?: { subtitle: number | null } }
  interface Session { sessionId: string; resumeOffsetMs: number | null }
  interface SkipMarker { type: string; startMs: number; endMs: number }
  interface PublicUser { id: string; username: string; role: string; autoApproveRequests?: boolean }
  interface Saved { server: string; session: string; cookieName: string; user: PublicUser; locale: string }
  // Admin, ou utilisateur en acceptation automatique : peut relancer la recherche de ce qui MANQUE (film, saison,
  // épisode). Les autres n'ont que la demande ; le serveur refuse de toute façon.
  const canCompleteMissing = (): boolean => !!saved && (saved.user.role === "admin" || saved.user.autoApproveRequests === true);
  interface Page { title: string; content: HTMLElement; focusId: string; scroll: number }
  interface DeckEntry extends Omit<Media, "type"> { type: "movie" | "episode"; progressPercent: number; offsetMs: number; episodeStillPath?: string; movvizId?: string }
  function normalizeDeck(entries: DeckEntry[]): Media[] { return entries.map(e => ({ ...e, type: e.type === "episode" ? "series" : "movie", id: e.movvizId, backdropPath: e.episodeStillPath || e.backdropPath, progress: e.progressPercent, positionMs: e.offsetMs })); }
  const app = document.getElementById("app")!;
  const toastNode = document.getElementById("toast")!;
  let saved: Saved | null = null;
  try { saved = JSON.parse(localStorage.getItem("movviz.tv.connection") || "null") as Saved | null; } catch { /* setup below */ }
  let locale = saved?.locale || "fr";
  let movies: Media[] = [], series: Media[] = [];
  let content: HTMLElement, heading: HTMLElement;
  let generation = 0, focusCounter = 0, toastTimer = 0;
  const history: Page[] = [];
  let activePlayer: { position: number; duration: number; progressId: string; engineId: string; sequence: number; timer: number; closing: boolean; page: Page; frame: Node[]; prepared: Prepared; base: number; media: Media; type: MediaType; episode?: Episode; audio?: number; subtitle: number | null; changing: boolean; markers: SkipMarker[]; hasNext: boolean; autoSkipped?: string } | null = null;
  // Enchaînements automatiques du profil (désactivés par défaut) : lus au lancement du lecteur.
  let autoPlayback = { autoSkipIntro: false, autoSkipCredits: false, autoNextEpisode: false };
  let startingPlayer = false;
  let libraryType: MediaType = "movie";
  const libraryFilters = { movie: { query: "", sort: "title" }, series: { query: "", sort: "title" } };
  let progressQueue: Promise<unknown> = Promise.resolve();
  function progressCall(path: string, body: unknown) {
    const pending = progressQueue.catch(() => {}).then(() => call(path, body)); progressQueue = pending; return pending;
  }
  let closeModal: (() => void) | null = null;
  let lastContentFocus: HTMLElement | null = null;
  // Épisodes enchaînés seuls depuis la dernière touche de télécommande.
  const STILL_WATCHING_AFTER_EPISODES = 2;
  const HOME_HERO_GRACE_MS = 800;
  let autoAdvancesWithoutInput = 0;
  let loginServer = saved?.server || localStorage.getItem("movviz.tv.server") || "";
  function remember() {
    if (!saved?.session) return;
    localStorage.setItem("movviz.tv.connection", JSON.stringify(saved));
    let profiles = readProfiles();
    profiles = profiles.filter(p => !(p.server === saved!.server && p.user.id === saved!.user.id));
    profiles.push(saved); localStorage.setItem("movviz.tv.profiles", JSON.stringify(profiles));
  }
  function readProfiles(): Saved[] {
    try { const list = JSON.parse(localStorage.getItem("movviz.tv.profiles") || "[]"); return Array.isArray(list) ? list.filter(p => typeof p?.session === "string" && p.session && typeof p?.user?.id === "string" && typeof p?.server === "string") : []; } catch { return []; }
  }
  function savedProfiles(): Saved[] { return readProfiles().filter(p => p.server === loginServer); }

  function t(key: string): string {
    let value: string | TvDictionary = window.MovvizLocales[locale] || window.MovvizLocales.fr;
    for (const part of key.split(".")) {
      if (typeof value === "string") return key;
      value = value[part];
      if (value === undefined) return key;
    }
    return typeof value === "string" ? value : key;
  }
  function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = ""): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag); node.textContent = text; node.className = className; return node;
  }
  function toast(message: string) {
    toastNode.textContent = message; toastNode.style.display = "block";
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => { toastNode.style.display = "none"; }, 6000);
  }
  function report(error: unknown) { toast(error instanceof Error ? error.message : t("tizen.requestFailed")); }
  function button(label: string, action: () => void | Promise<void>, className = "") {
    const node = el("button", label, className); node.type = "button"; node.dataset.focusId = String(++focusCounter);
    node.onclick = () => { Promise.resolve().then(action).catch(report); }; return node;
  }
  /** Admins uniquement : relance la recherche en ignorant les mots interdits (VOSTFR…). Icône seule, sans libellé. */
  function unrestrictedButton(path: string, body: Record<string, unknown> = {}) {
    const node = button("", async () => { node.disabled = true; try { await call(path, { ...body, unrestricted: true }); toast(t("discover.searchingRelease")); } finally { node.disabled = false; if (node.isConnected && document.activeElement === document.body) node.focus(); } }, "icon-only");
    node.setAttribute("aria-label", "Télécharger sans restriction");
    node.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.6V9M9 6.4l3 3 3-3M6.8 14h10.4v6.6H6.8zM9.2 14v-1.4q0-1.4 1.4-1.4h2.8q1.4 0 1.4 1.4M12 16.9v.7"/></svg>';
    return node;
  }
  function field(label: string, type: string, initial = "") {
    const wrapper = el("label", label); const input = el("input"); input.type = type; input.value = initial;
    input.dataset.focusId = String(++focusCounter); wrapper.append(input); return { wrapper, input };
  }
  async function call<T>(path: string, body?: unknown, method?: "GET" | "POST" | "PATCH"): Promise<T> {
    if (!saved) throw new Error(t("tizen.signIn"));
    const controller = new AbortController(); const timeout = window.setTimeout(() => controller.abort(), path.includes("prepare") ? 90000 : path === "/api/tv/status" ? 8000 : 30000);
    try {
      const response = await fetch(`${saved.server}/api/tv/client`, {
        method: "POST", credentials: "omit", signal: controller.signal,
        headers: { "Content-Type": "application/json", ...(saved.session ? { Authorization: `Bearer ${saved.session}` } : {}) },
        body: JSON.stringify({ path, method: method || (body === undefined ? "GET" : "POST"), body }),
      });
      const data = await response.json() as T & { error?: string };
      if (!response.ok) throw new Error(response.status === 401 ? t("tizen.sessionExpired") : `${t("tizen.requestFailed")} (${data.error || response.status})`);
      return data;
    } finally { window.clearTimeout(timeout); }
  }
  function imageUrl(path?: string) {
    if (!path) return "icon.png";
    // Fan-Kai posters (fan versions of anime) are not on TMDb's CDN: the server serves them.
    if (/^\/fankai-[0-9a-f]{16}\.(?:png|jpg|webp)$/.test(path) && saved?.server) return `${saved.server}/tmdb/w500${path}`;
    if (path.startsWith("/")) return `https://image.tmdb.org/t/p/w500${path}`;
    try { const url = new URL(path); return /^https?:$/.test(url.protocol) ? url.href : "icon.png"; } catch { return "icon.png"; }
  }
  function card(item: Media, type: MediaType, landscape = false) {
    const node = button("", () => title(item, type), landscape ? "card resume-card" : "card"); node.setAttribute("aria-label", item.title); const image = el("img");
    image.src = imageUrl(landscape ? item.backdropPath || item.posterPath : item.posterPath); image.alt = ""; image.loading = "lazy";
    image.onerror = () => { image.onerror = null; image.src = "icon.png"; };
    node.append(image, el("span", item.title || String(item.tmdbId), "card-caption"));
    if (landscape) {
      const percent = item.durationMs ? (item.positionMs || 0) / item.durationMs * 100 : (item.progress || 0);
      const progress = el("progress"); progress.max = 100; progress.value = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0; node.append(progress);
    }
    return node;
  }
  function row(label: string, items: Media[], type?: MediaType, parent: HTMLElement = content) {
    if (!items.length) return;
    const section = el("section", "", "media-section"); section.append(el("h2", label)); const list = el("div", "", "row");
    items.filter(Boolean).forEach(item => list.append(card(item, type || item.type || "movie", label === t("tizen.continueWatching")))); section.append(list); parent.append(section);
  }
  function focusFirst() { content?.querySelector<HTMLElement>("button:not(:disabled), input, select")?.focus(); }
  function snapshot(): Page { return { title: heading.textContent || "", content, focusId: (document.activeElement as HTMLElement)?.dataset.focusId || "", scroll: window.scrollY }; }
  function restore(page: Page) {
    generation++; content.replaceWith(page.content); content = page.content; heading.textContent = page.title;
    heading.style.display = content.classList.contains("detail-page") || content.classList.contains("season-page") ? "none" : "";
    document.querySelector(".shell")?.classList.toggle("home-shell", content.classList.contains("home-page"));
    window.scrollTo(0, page.scroll); content.querySelector<HTMLElement>(`[data-focus-id="${page.focusId}"]`)?.focus();
  }
  function begin(label: string, push = false): number {
    if (push) history.push(snapshot());
    const next = el("div", "", "page-content"); content.replaceWith(next); content = next; heading.textContent = label; window.scrollTo(0, 0);
    heading.style.display = "";
    document.querySelector(".shell")?.classList.remove("home-shell");
    return ++generation;
  }
  function back() {
    if (closeModal) { closeModal(); return; }
    if (activePlayer) { void stopPlayer(false).catch(report); return; }
    const previous = history.pop();
    if (previous) restore(previous);
    else if (document.querySelector(".login")) void setup();
    else document.querySelector<HTMLElement>("nav button.active")?.focus();
  }
  function episodePlayable(episode: Episode) { return episode.status === "available" && Boolean(episode.file || episode.plexRatingKey); }
  function episodeStatus(episode: Episode) {
    if (episodePlayable(episode)) return t("status.available");
    if (episode.status === "downloading") return t("status.downloading");
    if (episode.status === "searching") return t("status.searching");
    return t(episode.status === "upcoming" ? "status.upcoming" : "status.missing");
  }
  function timeLabel(ms: number) { const seconds = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
  function brand(size = "") {
    const node = el("div", "", `brand ${size}`); const mark = el("img"); mark.src = "icon.png"; mark.alt = "";
    node.append(mark, el("span", "Movviz", "wordmark")); return node;
  }
  /** Vrai pour une adresse qui ne sort pas du réseau de l'utilisateur (IP privée, VPN Tailscale, nom sans domaine). */
  function isLocalHost(host: string) {
    if (host.startsWith("[")) return host === "[::1]" || /^\[(f[cd]|fe[89ab])/.test(host);
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      const [a, b] = host.split(".").map(Number);
      return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
    }
    return !host.includes(".") || /\.(local|lan|home|internal|home\.arpa)$/.test(host);
  }
  /** Adresses à essayer dans l'ordre, mêmes règles que ServerAddress.kt (Android) : HTTP d'office sur le réseau local, HTTPS seulement pour Internet. */
  function serverUrlCandidates(input: string): string[] {
    const typed = input.replace(/\s+/g, ""), match = /^(https?):\/\//i.exec(typed), scheme = match?.[1].toLowerCase();
    const address = match ? typed.slice(match[0].length) : typed;
    if (!address || address.includes("://")) return [];
    let url: URL; try { url = new URL(`http://${address}`); } catch { return []; }
    if (url.username || url.password || url.search || url.hash || address.split("/")[0].endsWith(":")) return [];
    const local = isLocalHost(url.hostname), authority = address.split("/")[0].toLowerCase(), hasPort = /:\d+$/.test(authority);
    const http = `http://${authority}`, https = `https://${authority}`, movvizPort = `http://${authority}:9810`;
    if (scheme === "https") return [https];
    if (scheme === "http") return local && !hasPort ? [http, movvizPort] : [http];
    if (!local) return [https];
    return hasPort ? [http, https] : [movvizPort, http, https];
  }
  async function setup() {
    generation++; app.replaceChildren(); history.length = 0;
    const screen = el("div", "", "auth-screen"), box = el("form", "", "setup"); box.append(brand("auth-brand"), el("div", "MEDIA CORE", "tagline"), el("p", t("tizen.serverQuestion"), "muted"));
    const server = field(t("tizen.server"), "text", loginServer); server.input.inputMode = "url"; server.input.autocapitalize = "off"; server.input.placeholder = "192.168.1.42:9810";
    const submit = button(t("tizen.continue"), () => {} , "primary"); submit.type = "submit";
    box.append(server.wrapper, submit);
    box.onsubmit = event => {
      event.preventDefault();
      void (async () => {
        const candidates = serverUrlCandidates(server.input.value);
        if (!candidates.length) throw new Error(t("tizen.invalidServer"));
        submit.disabled = true;
        try {
          let failure: unknown = null, found = false;
          for (const candidate of candidates) {
            loginServer = candidate; saved = { server: candidate, session: "", cookieName: "", user: { id: "", username: "", role: "" }, locale };
            try {
              const status = await call<{ service: string; deviceAuth: number }>("/api/tv/status");
              if (status.service !== "movviz" || status.deviceAuth !== 1) throw new Error(t("tizen.invalidServer"));
              found = true; break;
            } catch (error) { failure = failure || error; }
          }
          if (!found) { loginServer = candidates[0]; throw failure; }
          localStorage.setItem("movviz.tv.server", loginServer); await loginScreen();
        } finally { submit.disabled = false; }
      })().catch(report);
    };
    screen.append(box); app.append(screen); server.input.focus();
  }
  async function loginScreen() {
    generation++; app.replaceChildren();
    saved = { server: loginServer, session: "", cookieName: "", user: { id: "", username: "", role: "" }, locale };
    const screen = el("div", "", "auth-screen"), box = el("form", "", "login"); box.append(brand("auth-brand"), el("p", t("auth.welcomeTitle"), "welcome muted"));
    const user = field(t("auth.username"), "text"), password = field(t("auth.password"), "password");
    const submit = button(t("auth.login"), () => {}, "primary"); submit.type = "submit";
    const plex = button(t("auth.loginWithPlex"), plexLogin, "plex-button");
    box.append(user.wrapper, password.wrapper, submit, el("div", t("auth.or").toUpperCase(), "divider"), plex, el("p", `${t("auth.noAccount")} ${t("auth.switchToRegister")}`, "register-hint muted"), button(t("tizen.changeServer"), setup, "text-button"));
    box.onsubmit = event => {
      event.preventDefault(); submit.disabled = true;
      void call<{ user: PublicUser; session: string; cookieName: string }>("/api/auth/login", { username: user.input.value.trim(), password: password.input.value }).then(async data => {
        saved = { ...saved!, ...data }; password.input.value = ""; remember(); await profilesScreen();
      }).catch(report).finally(() => { submit.disabled = false; });
    };
    screen.append(box); app.append(screen); user.input.focus();
  }
  async function plexLogin() {
    if (closeModal) return;
    const pin = await call<{ id: number; code: string; authUrl: string; challenge: string }>("/api/auth/plex/tv-pin", {});
    const overlay = el("div", "", "modal plex-overlay"), box = el("section", "", "plex-dialog");
    box.append(el("h2", t("tizen.plexConnection")), el("p", t("tizen.plexHint"), "muted"));
    const body = el("div", "", "plex-code-body"), canvas = el("canvas"); canvas.width = canvas.height = 270; canvas.setAttribute("aria-label", t("tizen.plexHint"));
    const qr = window.qrcode(0, "M"); qr.addData(pin.authUrl); qr.make(); const count = qr.getModuleCount();
    const ctx = canvas.getContext("2d")!; ctx.fillStyle = "white"; ctx.fillRect(0, 0, 270, 270); ctx.fillStyle = "black";
    const size = 270 / (count + 2); for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) if (qr.isDark(y, x)) ctx.fillRect(Math.round((x + 1) * size), Math.round((y + 1) * size), Math.ceil(size), Math.ceil(size));
    const text = el("div"); text.append(el("p", t("tizen.connectionCode"), "muted"), el("div", pin.code, "plex-code"), el("div", "plex.tv/link", "plex-link"), el("p", t("tizen.waiting"), "muted")); body.append(canvas, text); box.append(body);
    let canceled = false, timer = 0; const deadline = Date.now() + 120000;
    const cancel = () => { canceled = true; window.clearTimeout(timer); overlay.remove(); closeModal = null; document.querySelector<HTMLElement>(".plex-button")?.focus(); void call("/api/auth/plex/cancel", { id: pin.id, challenge: pin.challenge }).catch(() => {}); };
    closeModal = cancel; const cancelButton = button(t("tizen.cancel"), cancel); box.append(cancelButton); overlay.append(box); app.append(overlay); cancelButton.focus();
    async function poll() {
      if (canceled) return;
      if (Date.now() >= deadline) { cancel(); toast(t("auth.plexTimeout")); return; }
      try {
        const data = await call<{ done: boolean; user: PublicUser; session: string; cookieName: string }>("/api/auth/plex/poll", { id: pin.id, challenge: pin.challenge });
        if (canceled) {
          if (data.session) await fetch(`${loginServer}/api/tv/client`, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session}` }, body: JSON.stringify({ path: "/api/auth/logout", method: "POST", body: {} }) });
          return;
        }
        if (data.done) { canceled = true; overlay.remove(); closeModal = null; saved = { ...saved!, ...data }; remember(); await profilesScreen(); return; }
        timer = window.setTimeout(() => void poll(), 2000);
      } catch (error) { cancel(); report(error); }
    }
    timer = window.setTimeout(() => void poll(), 2000);
  }
  async function profilesScreen() {
    leaveConnect();
    generation++; history.length = 0; app.replaceChildren();
    const screen = el("div", "", "profile-picker"); screen.append(brand(), el("h1", t("tizen.whoWatching")), el("p", t("tizen.profileHint"), "muted"));
    const list = el("div", "", "profile-tiles");
    for (const candidate of savedProfiles()) {
      const tile = button("", async () => {
        saved = candidate;
        try {
          const me = await call<{ user: PublicUser }>("/api/auth/me");
          if (me.user.id !== candidate.user.id) throw new Error(t("tizen.sessionExpired"));
          saved.user = me.user; locale = saved.locale; movies = []; series = []; remember(); await shell();
        } catch (error) { await loginScreen(); report(error); }
      }, "profile-tile"); tile.append(el("div", candidate.user.username.slice(0, 1).toUpperCase(), "avatar"), el("span", candidate.user.username)); list.append(tile);
    }
    const add = button("", loginScreen, "profile-tile"); add.append(el("div", "+", "avatar add-avatar"), el("span", t("tizen.addProfile"))); list.append(add); screen.append(list); app.append(screen); list.querySelector("button")?.focus();
  }
  async function shell() {
    app.replaceChildren(); const frame = el("div", "", "shell"), nav = el("nav"), main = el("main");
    nav.append(brand()); heading = el("h1", "", "page-heading"); content = el("div", "", "page-content"); main.append(heading, content); frame.append(nav, main); app.append(frame);
    const destinations: [string, string, () => Promise<void>][] = [
      ["nav.home", "home", home], ["nav.discover", "compass", discover], ["nav.library", "library", library], ["nav.search", "search", search], ["nav.settings", "settings", settings],
    ];
    destinations.forEach(([key, icon, action]) => {
      const node = button("", async () => {
        history.length = 0; nav.querySelectorAll("button").forEach(n => n.classList.remove("active")); node.classList.add("active"); await action();
      }, "nav-item"); node.setAttribute("aria-label", t(key)); node.append(svgIcon(icon), el("span", t(key))); nav.append(node);
    });
    const footer = el("div", "", "nav-footer"); const profileButton = button("", profilesScreen, "nav-profile"); profileButton.setAttribute("aria-label", t("tizen.profile")); profileButton.append(el("div", saved!.user.username.slice(0, 1).toUpperCase(), "avatar"), el("span", saved!.user.username)); footer.append(profileButton, el("small", `v${window.MOVVIZ_VERSION}`)); nav.append(footer);
    nav.querySelector("button")?.classList.add("active");
    await home();
  }
  function svgIcon(name: string) {
    const paths: Record<string, string> = { home: "M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1Z", compass: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM16 8l-3 5-5 3 3-5Z", library: "M4 3v18M9 3v18M14 3v18M18 4l4 16", search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z", settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM9 2h6l1 3 3 1 3 3v6l-3 1-1 3-3 3H9l-1-3-3-1-3-3V9l3-1 1-3Z" };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); const path = document.createElementNS(svg.namespaceURI, "path"); path.setAttribute("d", paths[name] || paths.home); svg.append(path); return svg;
  }
  // ── Movviz Connect : cette TV reçoit « Lire sur… » d'un téléphone ou d'un navigateur ──
  // Pas de flux temps réel par le pont TV : attente longue des ordres (/api/connect/poll),
  // déclaration toutes les 20 s, état du lecteur rapporté à la télécommande.
  let connectStarted = false;
  function connectDeviceId() { return playbackProfile().deviceId; }
  function connectDeviceName() {
    try { const model = (window.webapis as unknown as { productinfo?: { getModel?: () => string } })?.productinfo?.getModel?.(); if (model) return `TV Samsung ${model}`.slice(0, 60); } catch { /* API absente */ }
    return "TV Samsung";
  }
  /** Cette TV quitte la liste à l'instant (déconnexion, changement de profil). */
  function leaveConnect() {
    if (saved?.session) void call("/api/connect/devices", { id: connectDeviceId(), leave: true }).catch(() => {});
  }
  function startConnect() {
    if (connectStarted) return; connectStarted = true;
    const register = () => { if (saved?.session) void call("/api/connect/devices", { id: connectDeviceId(), name: connectDeviceName(), kind: "tizen", receiver: true }).catch(() => {}); };
    register(); window.setInterval(register, 20000);
    // App masquée puis revenue : JavaScript était suspendu, on se redéclare sans attendre 20 s.
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") register(); });
    let lastState = "", lastSent = 0;
    window.setInterval(() => {
      if (!saved?.session) return;
      const player = activePlayer, av = window.webapis?.avplay;
      const status = startingPlayer && !player ? "loading" : !player ? "idle" : player.changing ? "buffering" : av?.getState() === "PAUSED" ? "paused" : "playing";
      // En pause, un saut doit aussi être rapporté : la position (par pas de 1,5 s) fait partie de la clé.
      const key = `${status}:${player?.media.tmdbId ?? ""}:${player?.episode?.seasonNumber ?? ""}:${player?.episode?.episodeNumber ?? ""}:${status === "paused" ? Math.round((player?.position ?? 0) / 1500) : ""}`;
      const now = Date.now();
      if (key === lastState && !(status === "playing" && now - lastSent >= 5000)) return;
      if (!lastState && status === "idle") { lastState = key; return; }
      lastState = key; lastSent = now;
      const state = status === "loading"
        ? { status, position: 0, duration: 0 }
        : player
        ? { status, title: player.media.title, mediaType: player.type, tmdbId: player.media.tmdbId, season: player.episode?.seasonNumber, episode: player.episode?.episodeNumber, position: player.position / 1000, duration: player.duration / 1000 }
        : { status: "idle", position: 0, duration: 0 };
      void call("/api/connect/state", { deviceId: connectDeviceId(), state }).catch(() => {});
    }, 1000);
    void (async () => {
      let after: number | null = null, owner = "";
      for (;;) {
        if (!saved?.session) { await new Promise(r => window.setTimeout(r, 5000)); continue; }
        // Autre profil ou compte : on repart du dernier ordre de ce compte, rien d'ancien n'est rejoué.
        if (saved.user.id !== owner) { owner = saved.user.id; after = null; register(); }
        try {
          const result: { seq: number; commands: { kind: string; [key: string]: unknown }[] } = await call(`/api/connect/poll?device=${connectDeviceId()}${after === null ? "" : `&after=${after}`}`);
          after = result.seq;
          // Un ordre arrivé pendant l'attente d'un autre profil n'est pas exécuté avec le nouveau.
          if (saved?.user.id === owner) for (const command of result.commands) await onConnectCommand(command).catch(report);
        } catch (error) {
          // Session expirée : on espace les essais au lieu de marteler le serveur.
          const expired = error instanceof Error && error.message === t("tizen.sessionExpired");
          await new Promise(r => window.setTimeout(r, expired ? 30000 : 3000));
        }
      }
    })();
  }
  async function onConnectCommand(command: { kind: string; [key: string]: unknown }) {
    const av = window.webapis?.avplay;
    if (command.kind === "pause") { if (av?.getState() === "PLAYING") av.pause(); return; }
    if (command.kind === "resume") { if (av?.getState() === "PAUSED") av.play(); return; }
    if (command.kind === "stop") { await stopPlayer(false); return; }
    if (command.kind === "seek") {
      const player = activePlayer; const seconds = Number(command.seconds); if (!player || !Number.isFinite(seconds)) return;
      await seek(Math.round(seconds * 1000) - player.position); return;
    }
    if (command.kind !== "play") return;
    const type = command.mediaType === "series" ? "series" : "movie";
    const params = new URLSearchParams({ tmdbId: String(command.tmdbId), type });
    if (command.season !== undefined && command.episode !== undefined) { params.set("season", String(command.season)); params.set("episode", String(command.episode)); }
    const explicit = typeof command.resumeSeconds === "number" ? command.resumeSeconds : null;
    // Une position nulle vaut « depuis le début ».
    if (command.fromBeginning || (explicit !== null && explicit < 1)) params.set("fromBeginning", "1"); else if (explicit !== null) params.set("resume", String(explicit));
    const resolved = await call<{ target: { type: MediaType; tmdbId: number; title: string; posterPath: string | null; ratingKey: string; movvizId: string; seriesId?: string; seasonNumber?: number; episodeNumber?: number; episodeTitle?: string }; resumeSeconds?: number; queue: { ratingKey: string; localKey: string | null; season: number; episode: number }[]; startIndex: number }>(`/api/connect/resolve?${params}`);
    const target = resolved.target, item = resolved.queue[resolved.startIndex];
    if (activePlayer) await stopPlayer(false);
    if (command.from && typeof (command.from as { name?: unknown }).name === "string") toast(`${t("connect.startedFrom").replace("{device}", (command.from as { name: string }).name)}`);
    if (target.type === "movie") {
      const media: Media = { id: target.movvizId, tmdbId: target.tmdbId, title: target.title, posterPath: target.posterPath ?? undefined, plexRatingKey: target.ratingKey !== target.movvizId ? target.ratingKey : undefined };
      await play(media, "movie", undefined, resolved.resumeSeconds === undefined, resolved.resumeSeconds !== undefined ? Math.round(resolved.resumeSeconds * 1000) : undefined);
    } else {
      const synthetic = `${target.seriesId}:s${target.seasonNumber}e${target.episodeNumber}`;
      const media: Media = { id: target.seriesId, tmdbId: target.tmdbId, title: target.title, posterPath: target.posterPath ?? undefined };
      const episode: Episode = { seasonNumber: target.seasonNumber!, episodeNumber: target.episodeNumber!, title: target.episodeTitle || "", status: "available", plexRatingKey: target.ratingKey !== synthetic ? target.ratingKey : undefined, playbackSource: item?.localKey ? "movviz" : "plex" };
      await play(media, "series", episode, resolved.resumeSeconds === undefined, resolved.resumeSeconds !== undefined ? Math.round(resolved.resumeSeconds * 1000) : undefined);
    }
  }
  async function home() {
    startConnect();
    const version = begin(t("nav.home")); content.classList.add("home-page"); document.querySelector(".shell")?.classList.add("home-shell"); content.append(el("p", t("tizen.loading"), "muted"));
    // The rich hero asks TMDb and can take seconds right after a server restart: it never holds the
    // rows back. On a warm server it answers within the grace delay and the first screen stays whole.
    const heroRequest = call<{ slides: { detail: Media }[] }>(`/api/dashboard/hero?locale=${locale}&rich=1`).catch(() => ({ slides: [] }));
    const [dashboard, onDeck] = await Promise.all([
      call<{ movies: Media[]; series: Media[] }>("/api/interface/dashboard"), call<{ items: DeckEntry[] }>("/api/plex/on-deck"),
    ]);
    if (version !== generation) return;
    const earlySlides = await Promise.race([heroRequest, new Promise<null>(resolve => window.setTimeout(() => resolve(null), HOME_HERO_GRACE_MS))]);
    if (version !== generation) return;
    content.replaceChildren();
    const heroSlot = el("div"); content.append(heroSlot);
    const renderHero = (slides: { slides: { detail: Media }[] }) => {
      const featured = slides.slides?.map(slide => slide.detail).filter(Boolean) || [];
      if (!featured.length) return;
      const container = el("div", "", "home-hero-container"); heroSlot.append(container); let index = 0;
      // Le fond suivant est chargé AVANT de remplacer le hero : sinon le nouveau bloc s'affiche sans image le temps du téléchargement (clignotement).
      let pending = 0;
      const showSlide = (i: number) => { const ticket = ++pending; let done = false; const swap = () => { if (done || ticket !== pending || !container.isConnected) return; done = true; index = i; render(); container.querySelector<HTMLElement>(`[data-slide="${i}"]`)?.focus(); }; const path = featured[i].backdropPath; if (!path) { swap(); return; } const preload = new Image(); preload.onload = swap; preload.onerror = swap; preload.src = imageUrl(path); window.setTimeout(swap, 1500); };
      const render = () => { container.replaceChildren(heroView(featured[index], featured[index].type || "movie", true)); const dots = el("div", "", "hero-dots"); featured.forEach((_, i) => { const dot = button("", () => showSlide(i), i === index ? "selected" : ""); dot.dataset.slide = String(i); dot.setAttribute("aria-label", `${t("tizen.featured")} ${i + 1}`); dots.append(dot); }); container.append(dots); }; render();
    };
    if (earlySlides) renderHero(earlySlides);
    else {
      // A late hero lands above the rows without taking the focus from a user who already moved.
      void heroRequest.then(slides => {
        const focused = heroSlot.isConnected ? document.activeElement as HTMLElement | null : null;
        const top = focused?.getBoundingClientRect().top ?? 0;
        renderHero(slides);
        if (focused?.isConnected) window.scrollBy(0, focused.getBoundingClientRect().top - top);
      });
    }
    row(t("tizen.continueWatching"), normalizeDeck(onDeck.items || []));
    // « Récemment ajouté » : premier téléchargement (fichier du film, premier
    // épisode de la série). Un nouvel épisode ne fait pas remonter une série.
    const movieAt = (item: Media) => item.latestAvailableAt || item.addedAt || 0;
    const seriesAt = (item: Media) => item.firstAvailableAt || item.addedAt || 0;
    row(t("tizen.recentMovies"), (dashboard.movies || []).filter(Boolean).sort((a, b) => movieAt(b) - movieAt(a)).slice(0, 25), "movie");
    row(t("tizen.recentSeries"), (dashboard.series || []).filter(Boolean).sort((a, b) => seriesAt(b) - seriesAt(a)).slice(0, 25), "series");
    // Same order as the site and the Android apps: editorial rows, then
    // « Prochainement » (every announced film), then « Vos prochaines
    // sorties » (the user's requests not out yet). Slots keep that order
    // whichever answer arrives first.
    const editorialSlot = el("div"); const announcedSlot = el("div"); const mineSlot = el("div");
    content.append(editorialSlot, announcedSlot, mineSlot);
    const mine = (dashboard.movies || []).filter((m) => m?.status === "upcoming")
      .sort((a, b) => (a.vfReleaseDate || a.releaseDate || "9999").localeCompare(b.vfReleaseDate || b.releaseDate || "9999")).slice(0, 20);
    row(t("dashboard.rowUpcoming"), mine, "movie", mineSlot);
    if (!content.querySelector(".media-section, .home-hero-container")) content.append(el("p", t("tizen.empty"), "muted")); focusFirst();
    void call<{ results?: Media[] }>("/api/metadata/announced").then((data) => {
      if (version === generation) row(t("dashboard.rowAnnounced"), data.results || [], "movie", announcedSlot);
    }).catch(() => {});
    for (const type of ["movie", "series"] as const) {
      const shown = new Set<string>();
      void editorialRows(type, () => version === generation, rows => {
        for (const entry of rows) {
          if (shown.has(entry.key) || !entry.results?.length) continue;
          if (!["recommendedTop", "trendingPopular", "trending", "shortFormat"].includes(entry.key) && !entry.key.startsWith("seasonal:")) continue;
          shown.add(entry.key);
          row(t(entry.key.startsWith("seasonal:") ? `discover.rowSeason_${entry.key.slice(9)}` : entry.key === "recommendedTop" ? "tizen.recommended" : entry.key === "shortFormat" ? "tizen.shortFormat" : "tizen.trending"), entry.results, type, editorialSlot);
        }
      }).catch(() => {});
    }
  }
  type EditorialRow = { key: string; results: Media[]; meta?: { anchorTitle?: string; verb?: string; providerName?: string } };
  /** Rangées éditoriales. Le serveur ne laisse que 150 ms à chaque rangée et
   *  renvoie les autres plus tard (pending) : après un redémarrage, les
   *  Tendances Movviz manquaient. On relit toutes les 2 s tant que le serveur
   *  calcule encore (12 s au plus), comme le site et les apps Android. */
  function editorialRows(type: MediaType, current: () => boolean, onRows: (rows: EditorialRow[]) => void): Promise<void> {
    const load = () => call<{ rows?: EditorialRow[]; pending?: boolean }>(`/api/metadata/rows?type=${type}&locale=${locale}`);
    // Résolu dès la première réponse (focus et affichage n'attendent pas) ;
    // les relectures continuent en arrière-plan.
    return load().then(data => {
      if (!current()) return;
      onRows(data.rows || []);
      if (!data.pending) return;
      void (async () => {
        for (let attempt = 0; attempt < 6; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 2000));
          if (!current()) return;
          const next = await load().catch(() => null);
          if (!next || !current()) return;
          onRows(next.rows || []);
          if (!next.pending) return;
        }
      })();
    });
  }

  function heroView(detail: Media, type: MediaType, featured = false) {
    const hero = el("section", "", featured ? "hero home-hero" : "hero detail-hero");
    hero.style.backgroundImage = `url("${imageUrl(detail.backdropPath)}")`;
    const text = el("div", "", "hero-text");
    if (featured) text.append(el("div", `${t("tizen.featured")} · ${t(type === "movie" ? "tizen.movieLabel" : "tizen.seriesLabel")}`, "eyebrow"));
    const titleNode = el("h1", detail.title); text.append(titleNode);
    if (seriesPartOf(detail, type)) {
      const key = `series:${detail.tmdbId}:${seriesPartOf(detail, type)}`;
      void call<{ artwork: Record<string, { logoPath?: string; backdropPath?: string }> }>(`/api/metadata/images/batch?items=${key}&locale=${locale}`).then(data => {
        if (!hero.isConnected) return;
        const artwork = data.artwork[key];
        if (artwork?.backdropPath) hero.style.backgroundImage = `url("${imageUrl(artwork.backdropPath)}")`;
        if (artwork?.logoPath) { const image = el("img", "", "title-logo"); image.src = imageUrl(artwork.logoPath); image.alt = detail.title; image.onerror = () => image.replaceWith(titleNode); titleNode.replaceWith(image); }
      }).catch(() => {});
    } else void call<{ logos: { path: string; filePath?: string }[] }>(`/api/metadata/images?type=${type}&tmdbId=${detail.tmdbId}&locale=${locale}`).then(data => {
      const logo = data.logos?.[0]; const path = logo?.path || logo?.filePath;
      if (path && hero.isConnected) { const image = el("img", "", "title-logo"); image.src = imageUrl(path); image.alt = detail.title; image.onerror = () => image.replaceWith(titleNode); titleNode.replaceWith(image); }
    }).catch(() => {});
    const meta = el("div", "", "hero-meta"); if (detail.rating) meta.append(el("span", `★ ${detail.rating.toFixed(1)}`, "rating")); meta.append(el("span", [detail.year, detail.runtime ? `${detail.runtime} min` : "", detail.genres?.slice(0, 2).join(" · ")].filter(Boolean).join(" · "))); text.append(meta, el("p", detail.overview || "", "overview"));
    const actions = el("div", "", "actions");
    if (featured) actions.append(button(`▶ ${t("tizen.play")}`, async () => {
      await loadLibrary(); const local = (type === "movie" ? movies : series).find(m => m.tmdbId === detail.tmdbId);
      if (local?.id && type === "movie" && (local.file || local.plexRatingKey)) await play(local, "movie"); else await title(detail, type);
    }, "primary"), button(t("tizen.moreInfo"), () => title(detail, type), "secondary"));
    hero.dataset.type = type; text.append(actions); hero.append(text); return hero;
  }
  async function loadLibrary() {
    const [m, s] = await Promise.all([call<{ movies: Media[] }>("/api/library/movies"), call<{ series: Media[] }>("/api/library/series?partViews=1")]);
    movies = m.movies || []; series = s.series || [];
  }
  async function library() {
    const version = begin(t("nav.library")); const loading = el("p", t("tizen.loading"), "muted"); content.append(loading); await loadLibrary(); if (version !== generation) return; loading.remove();
    const actions = el("div", "", "actions"), grid = el("div", "", "grid");
    const query = field(t("common.filterTitles"), "search", libraryFilters[libraryType].query), sort = el("select"); sort.setAttribute("aria-label", t("library.sortTitle")); sort.dataset.focusId = String(++focusCounter);
    [["title", "library.sortTitle"], ["recent", "library.sortRecent"], ["rating", "library.sortRating"]].forEach(([value, key]) => { const option = el("option", t(key)); option.value = value; sort.append(option); }); sort.value = libraryFilters[libraryType].sort;
    let filtered: Media[] = [], rendered = 0;
    const more = button(t("discover.loadMore"), () => { const previous = rendered; appendPage(); grid.querySelectorAll<HTMLButtonElement>(".card")[previous]?.focus(); });
    function appendPage() {
      const end = Math.min(rendered + 72, filtered.length);
      for (; rendered < end; rendered++) grid.append(card(filtered[rendered], libraryType));
      more.hidden = rendered >= filtered.length;
    }
    function render() {
      const filters = libraryFilters[libraryType]; grid.replaceChildren();
      filtered = (libraryType === "movie" ? movies : series).filter(item => item.title.toLocaleLowerCase(locale).includes(filters.query.toLocaleLowerCase(locale))).sort((a, b) => filters.sort === "recent" ? (b.addedAt || 0) - (a.addedAt || 0) : filters.sort === "rating" ? (b.rating || 0) - (a.rating || 0) : a.title.localeCompare(b.title, locale));
      rendered = 0; appendPage(); if (!filtered.length) grid.append(el("p", t("tizen.empty"), "muted"));
    }
    function select(type: MediaType) { libraryType = type; query.input.value = libraryFilters[type].query; sort.value = libraryFilters[type].sort; tabs.forEach((tab, i) => { const selected = type === (i === 0 ? "movie" : "series"); tab.classList.toggle("selected", selected); tab.setAttribute("aria-pressed", String(selected)); }); render(); }
    query.input.oninput = () => { libraryFilters[libraryType].query = query.input.value; render(); }; sort.onchange = () => { libraryFilters[libraryType].sort = sort.value; render(); };
    const tabs = [button(t("tizen.movies"), () => select("movie")), button(t("tizen.series"), () => select("series"))];
    actions.append(...tabs, query.wrapper, sort);
    content.append(actions, grid, more); select(libraryType); tabs[libraryType === "movie" ? 0 : 1].focus();
  }
  async function discover() {
    const version = begin(t("nav.discover")); const actions = el("div", "", "actions");
    const tabs = [button(t("tizen.movies"), () => show("movie")), button(t("tizen.series"), () => show("series"))];
    actions.append(...tabs); content.append(actions);
    const rows = el("div"); content.append(rows);
    let request = 0;
    async function show(type: MediaType) {
      tabs.forEach((tab, i) => { const selected = type === (i === 0 ? "movie" : "series"); tab.classList.toggle("selected", selected); tab.setAttribute("aria-pressed", String(selected)); });
      const id = ++request; const shown = new Set<string>(); let first = true;
      await editorialRows(type, () => version === generation && id === request, list => {
      // Première réponse : on remplace ; les relectures (serveur encore en
      // calcul) n'ajoutent que les rangées arrivées entre-temps.
      if (first) { rows.replaceChildren(); first = false; }
      for (const item of list) {
        if (shown.has(item.key)) continue;
        const labels: Record<string, string> = { recommendedTop: "tizen.recommended", "for-you": "tizen.recommended", trendingPopular: "tizen.trending", trending: "tizen.trending", upcoming: "tizen.upcoming", upcomingVod: "tizen.upcoming", shortFormat: "tizen.shortFormat", onAir: "discover.rowOnAir", newSeriesRenewed: "discover.rowNewSeriesRenewed", nowPlayingBoxOffice: "discover.rowNowPlayingBoxOffice", acclaimed: "discover.rowAcclaimed", anime: "discover.rowAnime", teen: "discover.rowTeen", genreAction: "discover.rowGenreAction", genreComedy: "discover.rowGenreComedy", genreHorror: "discover.rowGenreHorror", genreSciFi: "discover.rowGenreSciFi", popular: "discover.rowPopular", topRated: "discover.rowTopRated", newVod: "discover.rowNewVod", kids: "discover.rowKids" };
        if (!item.results?.length) continue;
        let label = labels[item.key] ? t(labels[item.key]) : t("tizen.suggestions");
                    if (item.key.startsWith("seasonal:"))
                        label = t(`discover.rowSeason_${item.key.slice(9)}`);
        if (item.key.startsWith("becauseYouWatched:") && item.meta?.anchorTitle) label = t(item.meta.verb === "liked" ? "discover.rowBecauseYouLiked" : "discover.rowBecauseYouWatched").replace("{title}", item.meta.anchorTitle);
        if (item.meta?.providerName && item.key.startsWith("providerSuggested:")) label = t("discover.rowProviderSuggested").replace("{provider}", item.meta.providerName);
        if (item.meta?.providerName && item.key.startsWith("providerNew:")) label = t("discover.rowProviderNew").replace("{provider}", item.meta.providerName);
        shown.add(item.key);
        rows.append(el("h2", label)); const line = el("div", "", "row");
        (item.results || []).forEach(media => line.append(card(media, type))); rows.append(line);
      }
      });
    }
    await show("movie"); focusFirst();
  }
  async function search() {
    const version = begin(t("nav.search")); const form = el("form"), query = field(t("nav.search"), "search"), grid = el("div", "", "grid");
    // Titre corrigé par le serveur (« hary potter » → « harry potter »), affiché au-dessus des résultats.
    const corrected = el("p", "", "muted"); corrected.hidden = true;
    const submit = el("button", t("nav.search")); submit.type = "submit"; form.append(query.wrapper, submit); content.append(form, corrected, grid);
    let request = 0;
    form.onsubmit = event => {
      event.preventDefault(); const text = query.input.value.trim(); if (!text) return; const id = ++request;
      void call<{ results: Media[]; correctedQuery?: string | null }>(`/api/metadata/search?q=${encodeURIComponent(text)}&partViews=1`).then(data => {
        if (version !== generation || id !== request) return;
        corrected.hidden = !data.correctedQuery;
        corrected.textContent = data.correctedQuery ? t("discover.searchCorrected").replace("{q}", data.correctedQuery) : "";
        grid.replaceChildren(); (data.results || []).forEach(item => grid.append(card(item, item.type || "movie")));
        if (!grid.childElementCount) grid.append(el("p", t("tizen.empty")));
        grid.querySelector<HTMLElement>("button")?.focus();
      }).catch(report);
    }; query.input.focus();
  }
  async function title(item: Media, type: MediaType) {
    const version = begin(item.title, true);
    const seriesPart = seriesPartOf(item, type);
    const detail = await call<Media>(`/api/metadata/detail?type=${type}&tmdbId=${item.tmdbId}${partQuery(item, type)}`);
    if (version !== generation) return;
    content.classList.add("detail-page"); heading.style.display = "none";
    const hero = heroView(detail, type); const actions = hero.querySelector<HTMLElement>(".actions")!;
    actions.append(button(t("tizen.back"), back)); content.append(hero);
    const response = await call<{ movies?: Media[]; series?: Media[] }>(`/api/library/${type === "movie" ? "movies" : "series"}?tmdbId=${item.tmdbId}${partQuery(item, type)}`);
    if (version !== generation) return;
    const local = (type === "movie" ? response.movies : response.series)?.find(media => media.tmdbId === item.tmdbId);
    let seriesWatchTargets: Episode[] = [];
    if (!local) {
      const addButton = button(t("discover.addToLibrary"), async () => {
        addButton.disabled = true;
        try {
          const result = await call<{ pendingRequest?: unknown; id?: string }>(`/api/library/${type === "movie" ? "movies" : "series"}`, { tmdbId: item.tmdbId, seriesPart });
          addButton.remove();
          toast(t(result.pendingRequest ? "nav.requests" : "discover.added"));
        } catch (error) {
          addButton.disabled = false;
          report(error);
        }
      }, "primary");
      actions.prepend(addButton);
    }
    else if (canCompleteMissing() && (type === "series" || !(local.file || local.plexRatingKey)) && local.id && !local.bleachRepairRequired) actions.append(button(t("library.autoSearch"), async () => { await call(`/api/library/${type === "movie" ? "movies" : "series"}/${encodeURIComponent(local.id!)}/search`, { seriesPart }); toast(t("discover.searchingRelease")); }));
    if (saved?.user.role === "admin" && local?.id && !local.bleachRepairRequired) actions.append(unrestrictedButton(`/api/library/${type === "movie" ? "movies" : "series"}/${encodeURIComponent(local.id)}/search`, { seriesPart }));
    if (local?.bleachRepairRequired) content.append(el("p", t("bleach.repairHint"), "muted"));
    actions.append(button(t("tizen.watchlist"), async () => { await call("/api/watchlist", { tmdbId: item.tmdbId, type, title: detail.title, posterPath: detail.posterPath }); toast(t("tizen.watchlist")); }));
    if (local?.id && type === "movie" && (local.file || local.plexRatingKey)) actions.prepend(button(t("tizen.play"), () => play(local, "movie")));
    if (local?.id && type === "series") {
      const show = await call<Series>(`/api/library/series/${encodeURIComponent(local.id)}?view=detail${partQuery(item, type)}`);
      if (version !== generation) return;
      const deck = await call<{ items: DeckEntry[] }>("/api/plex/on-deck");
      if (version !== generation) return;
      const watched = await call<{ episodes: { tmdbId: number; season: number; episode: number }[] }>(`/api/watch-status?type=series&tmdbId=${item.tmdbId}`);
      if (version !== generation) return;
      const ordered = show.seasons.flatMap(s => s.episodes).sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber);
      seriesWatchTargets = ordered;
      const playable = local.bleachRepairRequired ? [] : ordered.filter(e => e.status === "available" && (e.file || e.plexRatingKey));
      const resume = normalizeDeck(deck.items).find(m => m.tmdbId === item.tmdbId && m.type === "series" && ordered.some(e => e.seasonNumber === m.seasonNumber && e.episodeNumber === m.episodeNumber));
      const current = playable.find(e => e.seasonNumber === (item.seasonNumber ?? resume?.seasonNumber) && e.episodeNumber === (item.episodeNumber ?? resume?.episodeNumber)) || playable.find(e => !watched.episodes.some(w => w.tmdbId === item.tmdbId && w.season === e.seasonNumber && w.episode === e.episodeNumber));
      if (current) actions.prepend(button(`▶ ${t(resume ? "tizen.continueWatching" : "tizen.play")} · S${current.seasonNumber} E${current.episodeNumber}`, () => play(local, type, current), "primary"));
      const grid = el("div", "", "row");
      content.append(el("h2", t("tizen.season")), grid);
      for (const season of presentationSeasons(show)) {
        const metadata = detail.seasons?.find(s => s.seasonNumber === season.seasonNumber);
        const tile = button("", () => seasonScreen(local, detail, season), "card"); const poster = el("img"); poster.src = imageUrl(metadata?.posterPath || detail.posterPath); poster.alt = "";
        tile.disabled = !!local.bleachRepairRequired;
        tile.setAttribute("aria-label", season.name || `${t("tizen.season")} ${season.seasonNumber}`); tile.append(poster, el("span", season.name || `${t("tizen.season")} ${season.seasonNumber}`, "card-caption")); grid.append(tile);
      }
    }
    const watch = await call<{ movies: number[]; episodes: { tmdbId: number; season: number; episode: number }[] }>(`/api/watch-status?type=${type}&tmdbId=${item.tmdbId}`);
    if (version !== generation) return;
    let isWatched = type === "movie" ? watch.movies.includes(item.tmdbId) : seriesWatchTargets.length > 0 && seriesWatchTargets.every(e => watch.episodes.some(w => w.tmdbId === item.tmdbId && w.season === e.seasonNumber && w.episode === e.episodeNumber));
    const watchedButton = button(t(isWatched ? "tizen.markUnwatched" : "tizen.markWatched"), async () => {
      await call("/api/watch/toggle", { tmdbId: item.tmdbId, type, watched: !isWatched, title: detail.title, ...(type === "series" ? seriesPart ? { episodes: seriesWatchTargets.map(e => ({ season: e.seasonNumber, episode: e.episodeNumber })) } : { scope: "series" } : {}) });
      isWatched = !isWatched; watchedButton.textContent = t(isWatched ? "tizen.markUnwatched" : "tizen.markWatched");
    }); watchedButton.disabled = !!local?.bleachRepairRequired || (type === "series" && !!seriesPart && !seriesWatchTargets.length); actions.append(watchedButton);
    if (detail.cast?.length) {
      content.append(el("h2", t("tizen.cast"))); const cast = el("div", "", "row");
      detail.cast.slice(0, 20).forEach(person => { const tile = button("", () => personScreen(person.id), "cast-card"), photo = el("img"); photo.src = imageUrl(person.profilePath); photo.alt = ""; tile.append(photo, el("p", person.name)); cast.append(tile); }); content.append(cast);
    }
    row(t("tizen.similar"), detail.similar || [], type);
    focusFirst();
  }
  async function personScreen(id: number) {
    const version = begin(t("discover.peopleTitle"), true);
    const person = await call<{ name: string; biography: string; profilePath?: string; credits: Media[] }>(`/api/metadata/person?id=${id}`); if (version !== generation) return;
    content.append(el("h1", person.name), el("p", person.biography, "muted"), button(t("tizen.back"), back)); row(t("tizen.movies"), person.credits.filter(m => m.type === "movie"), "movie"); row(t("tizen.series"), person.credits.filter(m => m.type === "series"), "series"); focusFirst();
  }
  async function seasonScreen(local: Media, detail: Media, season: Series["seasons"][number]) {
    const version = begin(`${detail.title} · ${t("tizen.season")} ${season.displaySeasonNumber ?? season.seasonNumber}`, true);
    const [metadata, watched, deck] = await Promise.all([
      call<{ posterPath?: string; episodes: Episode[] }>(`/api/metadata/season?tmdbId=${detail.tmdbId}&season=${season.seasonNumber}&locale=${locale}`).catch(() => ({ episodes: [] as Episode[], posterPath: detail.posterPath })),
      call<{ episodes: { tmdbId: number; season: number; episode: number }[] }>(`/api/watch-status?type=series&tmdbId=${detail.tmdbId}`),
      call<{ items: DeckEntry[] }>("/api/plex/on-deck"),
    ]);
    if (version !== generation) return;
    content.classList.add("season-page"); heading.style.display = "none";
    const watchedKeys = new Set(watched.episodes.filter(e => e.tmdbId === detail.tmdbId).map(e => `${e.season}.${e.episode}`));
    const watchable = season.episodes.filter(e => e.status !== "upcoming");
    const episodeKey = (e: Episode) => `${e.seasonNumber}.${e.episodeNumber}`;
    const states = new Map<string, { tile: HTMLButtonElement; badge: HTMLElement }>();
    const counts = el("p", "", "season-meta muted");
    const hero = el("div", "", "season-hero"), poster = el("img"); poster.src = imageUrl(metadata.posterPath || detail.posterPath); poster.alt = "";
    const text = el("div"); const actions = el("div", "", "actions"); actions.append(button(t("tizen.back"), back)); if (canCompleteMissing()) actions.append(button(t("library.searchSeason"), async () => { await call(`/api/library/series/${encodeURIComponent(local.id!)}/season/${season.seasonNumber}/search`, { seriesPart: detail.seriesPart, bleachPart: season.bleachPart }); toast(t("discover.searchingRelease")); })); text.append(el("p", detail.title, "season-series muted"), el("h1", season.name || `${t("tizen.season")} ${season.seasonNumber}`), counts, actions); hero.append(poster, text); content.append(hero);
    const available = [...season.episodes].filter(episodePlayable).sort((a, b) => a.episodeNumber - b.episodeNumber);
    const resume = deck.items.find(e => e.tmdbId === detail.tmdbId && e.type === "episode" && e.seasonNumber === season.seasonNumber && season.episodes.some(ep => ep.episodeNumber === e.episodeNumber));
    let next = available.find(e => e.episodeNumber === resume?.episodeNumber && !watchedKeys.has(episodeKey(e))) || available.find(e => !watchedKeys.has(episodeKey(e))) || available[0];
    const playButton = next ? button("", () => play(local, "series", next), "primary") : null;
    if (playButton) actions.prepend(playButton);
    const watchedButton = button("", async () => {
      const allWatched = watchable.every(e => watchedKeys.has(episodeKey(e)));
      watchedButton.disabled = true;
      try {
        await call("/api/watch/toggle", { tmdbId: detail.tmdbId, type: "series", title: detail.title, watched: !allWatched, episodes: watchable.map(e => ({ season: e.seasonNumber, episode: e.episodeNumber })) });
        watchable.forEach(e => { if (allWatched) watchedKeys.delete(episodeKey(e)); else watchedKeys.add(episodeKey(e)); }); renderStates();
      } finally { watchedButton.disabled = false; if (watchedButton.isConnected && document.activeElement === document.body) watchedButton.focus(); }
    });
    if (watchable.length && season.seasonNumber > 0) actions.append(watchedButton);
    function renderStates() {
      const seen = watchable.filter(e => watchedKeys.has(episodeKey(e))).length;
      const missing = season.episodes.filter(e => e.status === "missing" && !episodePlayable(e)).length;
      counts.textContent = [`${season.episodes.length} ${t("title.episodes")}`, watchable.length ? t("tizen.watchedCount").replace("{watched}", String(seen)).replace("{total}", String(watchable.length)) : "", missing ? t(missing === 1 ? "tizen.missingOne" : "tizen.missingCount").replace("{count}", String(missing)) : ""].filter(Boolean).join(" · ");
      watchedButton.textContent = t(watchable.length && seen === watchable.length ? "tizen.markUnwatched" : "tizen.markWatched");
      next = available.find(e => e.episodeNumber === resume?.episodeNumber && !watchedKeys.has(episodeKey(e))) || available.find(e => !watchedKeys.has(episodeKey(e))) || available[0];
      if (playButton && next) playButton.textContent = `▶ ${t(resume?.offsetMs && resume.episodeNumber === next.episodeNumber && !watchedKeys.has(episodeKey(next)) ? "tizen.continueWatching" : "tizen.play")} · E${episodeLabel(season, next)}`;
      for (const episode of season.episodes) {
        const state = states.get(episodeKey(episode)); if (!state) continue;
        const seen = watchedKeys.has(episodeKey(episode)); state.badge.textContent = seen ? `✓ ${t("watch.watched")}` : episodeStatus(episode);
        state.tile.classList.toggle("unavailable", !episodePlayable(episode)); state.badge.classList.toggle("watched", seen);
        state.tile.querySelector("progress")?.toggleAttribute("hidden", seen);
      }
    }
    const grid = el("div", "", "episode-grid");
    for (const episode of [...season.episodes].sort((a, b) => a.episodeNumber - b.episodeNumber)) {
      const meta = metadata.episodes.find(e => e.episodeNumber === episode.episodeNumber);
      const tile = button("", () => episodeDialog(local, detail, season, episode, meta, deck.items, watchedKeys, renderStates), "episode");
      const artwork = el("div", "", "episode-artwork"), still = el("img"); still.src = imageUrl(meta?.stillPath || detail.backdropPath); still.alt = "";
      const badge = el("span", "", "episode-badge"); artwork.append(still, badge);
      const progress = deck.items.find(e => e.tmdbId === detail.tmdbId && e.type === "episode" && e.seasonNumber === episode.seasonNumber && e.episodeNumber === episode.episodeNumber);
      if (progress?.offsetMs) { const bar = el("progress"); bar.max = 100; bar.value = Math.min(100, Math.max(0, progress.progressPercent || 0)); artwork.append(bar); }
      tile.append(artwork, el("strong", `${episodeLabel(season, episode)}. ${meta?.title || episode.title}`), el("p", [meta?.runtime ? `${meta.runtime} min` : "", episode.file?.resolution, episode.file?.hdr].filter(Boolean).join(" · ")));
      states.set(episodeKey(episode), { tile, badge }); grid.append(tile);
    }
    content.append(grid); renderStates(); if (playButton) playButton.focus(); else focusFirst();
  }
  function episodeDialog(local: Media, detail: Media, season: Series["seasons"][number], episode: Episode, metadata: Episode | undefined, deck: DeckEntry[], watchedKeys: Set<string>, updateSeason: () => void) {
    if (closeModal) return;
    const returnFocus = document.activeElement as HTMLElement;
    const overlay = el("div", "", "modal episode-overlay"), box = el("section", "", "episode-dialog"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", `${detail.title} · ${metadata?.title || episode.title}`);
    const stillPath = metadata?.stillPath || detail.backdropPath;
    if (stillPath) overlay.style.backgroundImage = `linear-gradient(90deg,#05070fe8,#05070fd9),url("${imageUrl(stillPath)}")`;
    const cancel = () => { overlay.remove(); closeModal = null; if (returnFocus.isConnected) returnFocus.focus({ preventScroll: true }); }; closeModal = cancel;
    const art = el("div", "", "episode-dialog-art"), image = el("img"); image.src = imageUrl(stillPath); image.alt = ""; art.append(image);
    const progress = deck.find(e => e.tmdbId === detail.tmdbId && e.type === "episode" && e.seasonNumber === episode.seasonNumber && e.episodeNumber === episode.episodeNumber);
    if (progress?.offsetMs) { const bar = el("progress"); bar.max = 100; bar.value = Math.min(100, Math.max(0, progress.progressPercent || 0)); art.append(bar); }
    const key = `${episode.seasonNumber}.${episode.episodeNumber}`; const state = el("p", "", "episode-watch-state"); art.append(state);
    const info = el("div", "", "episode-dialog-info"); info.append(el("h1", detail.title), el("h2", metadata?.title || episode.title), el("p", `${t("tizen.season")} ${season.displaySeasonNumber ?? season.seasonNumber} · ${t("title.episode")} ${episodeLabel(season, episode)} · ${episodeStatus(episode)}`, "episode-detail-meta"));
    info.append(el("p", [episode.file?.resolution, episode.file?.hdr, metadata?.runtime ? `${metadata.runtime} min` : "", metadata?.rating ? `★ ${metadata.rating.toFixed(1)}` : "", metadata?.airDate ? new Date(metadata.airDate).toLocaleDateString(locale) : ""].filter(Boolean).join(" · "), "episode-detail-meta"));
    const actions = el("div", "", "actions");
    if (episodePlayable(episode)) {
      actions.append(button(progress?.offsetMs && !watchedKeys.has(key) ? t("tizen.resumeAt").replace("{time}", timeLabel(progress.offsetMs)) : t("tizen.play"), () => { cancel(); return play(local, "series", episode); }, "primary"));
      if (progress?.offsetMs && !watchedKeys.has(key)) actions.append(button(t("tizen.fromStart"), () => { cancel(); return play(local, "series", episode, true); }));
    } else if (canCompleteMissing()) {
      const search = button(t("library.searchSeason"), async () => { search.disabled = true; try { await call(`/api/library/series/${encodeURIComponent(local.id!)}/season/${season.seasonNumber}/search`, { seriesPart: detail.seriesPart, bleachPart: season.bleachPart }); toast(t("discover.searchingRelease")); } finally { search.disabled = false; } }, "primary");
      search.disabled = ["searching", "downloading", "upcoming"].includes(episode.status); actions.append(search);
    }
    if (saved?.user.role === "admin" && local.id && episode.status !== "upcoming") actions.append(unrestrictedButton(`/api/library/series/${encodeURIComponent(local.id)}/episode/${episode.seasonNumber}/${episode.episodeNumber}/search`));
    const toggle = button("", async () => {
      const seen = watchedKeys.has(key); toggle.disabled = true;
      try { await call("/api/watch/toggle", { tmdbId: detail.tmdbId, type: "series", title: detail.title, watched: !seen, episodes: [{ season: episode.seasonNumber, episode: episode.episodeNumber }] }); if (seen) watchedKeys.delete(key); else watchedKeys.add(key); refreshState(); updateSeason(); }
      finally { toggle.disabled = false; if (toggle.isConnected && document.activeElement === document.body) toggle.focus(); }
    });
    function refreshState() { const seen = watchedKeys.has(key); toggle.textContent = t(seen ? "tizen.markUnwatched" : "tizen.markWatched"); state.textContent = seen ? `✓ ${t("watch.watched")}` : progress?.offsetMs ? t("tizen.resumeAt").replace("{time}", timeLabel(progress.offsetMs)) : t("tizen.unwatched"); art.querySelector("progress")?.toggleAttribute("hidden", seen); }
    if (episode.status !== "upcoming" && episode.seasonNumber > 0) actions.append(toggle); actions.append(button(t("tizen.back"), cancel)); info.append(actions);
    info.append(el("p", metadata?.overview || episode.overview || t("title.noSynopsis"), "episode-synopsis"));
    if (episode.file) info.append(el("p", [episode.file.videoCodec, episode.file.audioCodec, episode.file.source].filter(Boolean).join(" · "), "episode-detail-meta"));
    refreshState(); box.append(art, info); overlay.append(box); app.append(overlay); box.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }
  async function downloads() {
    const version = begin(t("nav.downloads")); content.append(button(t("tizen.back"), settings)); const list = el("div"); content.append(list);
    async function refresh() {
      if (version !== generation) return;
      try {
        const data = await call<{ items?: { media?: { title?: string; displayTitle?: string }; download?: { progress?: number }; status?: string }[] }>("/api/activity/v2?tab=queue");
        if (version !== generation) return; list.replaceChildren();
        for (const item of data.items || []) list.append(el("p", `${item.media?.displayTitle || item.media?.title || ""} · ${Math.round((item.download?.progress || 0) * 100)} % · ${item.status || ""}`));
        if (!list.childElementCount) list.append(el("p", t("tizen.empty"), "muted"));
      } catch (error) { if (version === generation) report(error); }
      if (version === generation) window.setTimeout(() => void refresh(), 5000);
    }
    await refresh(); focusFirst();
  }
  async function profile() {
    const version = begin(saved?.user.username || t("tizen.profile"));
    interface ProfileMedia extends Omit<Media, "type" | "progress"> { type: "movie" | "series" | "episode"; progress?: { ratio: number } | null; stillPath?: string; subtitle?: string }
    type Counts = { continueWatching?: number; watchedMovies?: number; watchedSeries?: number; watchlist?: number; ratings?: number };
    let data: { continueWatching: ProfileMedia[]; watchHistory: ProfileMedia[]; watchlist: ProfileMedia[]; ratings?: ProfileMedia[]; counts?: Counts };
    try { data = await call("/api/profile/media"); }
    catch {
      // Échec réseau/serveur : message + « Réessayer » plutôt qu'une page vide.
      if (version !== generation) return;
      content.append(el("p", t("tizen.profileFailed"), "muted"), button(t("tizen.retry"), profile)); focusFirst(); return;
    }
    if (version !== generation) return;
    // Totaux réels du serveur (les listes sont tronquées pour l'affichage).
    const counts = data.counts ?? {};
    const stats = el("div", "", "profile-stats");
    for (const [label, value] of [
      [t("tizen.statWatching"), counts.continueWatching ?? data.continueWatching?.length ?? 0],
      [t("tizen.statMovies"), counts.watchedMovies ?? 0],
      [t("tizen.statSeries"), counts.watchedSeries ?? 0],
      [t("tizen.statWatchlist"), counts.watchlist ?? data.watchlist?.length ?? 0],
      [t("tizen.statRatings"), counts.ratings ?? data.ratings?.length ?? 0],
    ] as const) { const stat = el("div", "", "profile-stat"); stat.append(el("strong", String(value)), el("span", label)); stats.append(stat); }
    content.append(stats);
    function normalize(items: ProfileMedia[]): Media[] { return items.map(item => ({ ...item, type: item.type === "episode" ? "series" : item.type, progress: (item.progress?.ratio || 0) * 100, backdropPath: item.stillPath || item.backdropPath, episodeTitle: item.subtitle })); }
    row(t("tizen.continueWatching"), normalize(data.continueWatching || [])); row(t("tizen.watchlist"), normalize(data.watchlist || [])); row(t("tizen.history"), normalize(data.watchHistory || [])); row(t("tizen.ratings"), normalize(data.ratings || []));
    const reset = el("section", "", "settings-section"); reset.append(el("h2", t("profile.watchReset.title")), el("p", t("profile.watchReset.hint"), "muted"));
    reset.append(button(t("profile.watchReset.button"), watchResetFirst, "danger")); content.append(reset); focusFirst();
  }
  /** « Effacer la lecture » du profil connecté : 1er avertissement, puis un
   *  2e où il faut cocher « je comprends » avant que le bouton s'active (le
   *  focus démarre sur Annuler). Le mot est revérifié par le serveur. */
  function watchResetDialog(build: (box: HTMLElement, cancel: () => void) => HTMLElement) {
    if (closeModal) return;
    const returnFocus = document.activeElement as HTMLElement | null;
    const overlay = el("div", "", "modal"), box = el("section", "", "plex-dialog"); box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true");
    const cancel = () => { overlay.remove(); closeModal = null; if (returnFocus?.isConnected) returnFocus.focus(); }; closeModal = cancel;
    const first = build(box, cancel); overlay.append(box); app.append(overlay); first.focus();
  }
  function watchResetFirst() {
    watchResetDialog((box, cancel) => {
      box.append(el("h2", t("profile.watchReset.title")), el("p", t("profile.watchReset.confirm1")));
      const actions = el("div", "", "actions"), no = button(t("profile.watchReset.cancel"), cancel);
      actions.append(no, button(t("profile.watchReset.confirm1Button"), () => { cancel(); watchResetFinal(); }, "danger")); box.append(actions); return no;
    });
  }
  function watchResetFinal() {
    watchResetDialog((box, cancel) => {
      box.append(el("h2", t("profile.watchReset.confirm2Title")));
      let understood = false, busy = false;
      const check = button("", () => { understood = !understood; render(); }, "watch-reset-check");
      const go = button(t("profile.watchReset.confirm2Button"), async () => {
        if (!understood || busy) return; busy = true; render(); go.textContent = t("profile.watchReset.running");
        try {
          const result = await call<{ plex?: { state?: string } }>("/api/profile/watch-reset", { confirm: "EFFACER" });
          cancel(); toast(t("profile.watchReset.done") + (result.plex?.state === "running" ? ` ${t("profile.watchReset.plexRunning")}` : ""));
          if (result.plex?.state === "running") void followWatchResetPlex();
          void profile();
        } catch (error) { busy = false; render(); go.textContent = t("profile.watchReset.confirm2Button"); report(error); }
      }, "danger");
      const no = button(t("profile.watchReset.cancel"), () => { if (!busy) cancel(); });
      function render() { check.textContent = `${understood ? "☑" : "☐"}  ${t("profile.watchReset.confirm2Check")}`; check.setAttribute("aria-pressed", String(understood)); go.disabled = !understood || busy; }
      render(); const actions = el("div", "", "actions"); actions.append(no, go); box.append(check, actions); return no;
    });
  }
  async function followWatchResetPlex() {
    for (let attempt = 0; attempt < 60; attempt++) {
      await new Promise(resolve => window.setTimeout(resolve, 3000));
      const status = await call<{ reset?: { plex?: { state?: string; reason?: string } } | null }>("/api/profile/watch-reset").catch(() => null);
      const plex = status?.reset?.plex; if (!plex?.state || plex.state === "running") continue;
      const key = plex.state === "done" ? "profile.watchReset.plexDone" : plex.state === "partial" ? "profile.watchReset.plexPartial" : plex.state === "skipped" ? "profile.watchReset.plexSkipped" : "profile.watchReset.plexFailed";
      toast(t(key).replace("{reason}", plex.reason || "")); return;
    }
  }
  async function settings() {
    const version = begin(t("nav.settings")); content.classList.add("settings-page"); const loading = el("p", t("tizen.loading"), "muted"); content.append(loading);
    const response = await call<{ prefs: { preferredAudioLanguage?: string; autoSubtitles?: boolean } }>("/api/settings/preferences"); if (version !== generation) return; loading.remove();
    function section(label: string) { const node = el("section", "", "settings-section"); node.append(el("h2", label)); content.append(node); return node; }
    function info(parent: HTMLElement, label: string, value: string) { const row = el("p", "", "settings-info"); row.append(el("span", label), el("span", value)); parent.append(row); }
    const account = section(t("tizen.account")); info(account, t("tizen.username"), saved!.user.username); info(account, t("tizen.role"), saved!.user.role); info(account, t("tizen.server"), saved!.server);
    const playback = section(t("tizen.playback")); playback.append(el("p", t("player.preferredAudioLanguage"), "muted")); const languages = el("div", "", "audio-languages"); playback.append(languages);
    let selected = response.prefs.preferredAudioLanguage || "auto", busy = false;
    const languageLabels: Record<string, string> = { auto: t("player.audioLang.auto"), fr: t("player.audioLang.fr"), en: t("player.audioLang.en"), es: t("player.audioLang.es"), de: t("player.audioLang.de"), it: t("player.audioLang.it"), nl: t("player.audioLang.nl") };
    const chips = Object.entries(languageLabels).map(([code, label]) => {
      const chip = button(label, async () => {
        if (busy || selected === code) return; busy = true; chips.forEach(node => { node.disabled = true; });
        try { const result = await call<{ prefs: { preferredAudioLanguage?: string } }>("/api/settings/preferences", { preferredAudioLanguage: code }, "PATCH"); if (result.prefs.preferredAudioLanguage !== code) throw new Error(t("tizen.requestFailed")); selected = code; renderSelection(); }
        finally { busy = false; chips.forEach(node => { node.disabled = false; }); if (chip.isConnected) chip.focus(); }
      }); chip.dataset.language = code; languages.append(chip); return chip;
    });
    playback.append(el("p", t("player.autoSubtitles"), "muted")); playback.append(el("p", t("player.autoSubtitlesHint"), "muted"));
    let autoSubtitles = response.prefs.autoSubtitles === true, autoBusy = false;
    const autoToggle = button("", async () => {
      if (autoBusy) return; autoBusy = true; autoToggle.disabled = true;
      try { const result = await call<{ prefs: { autoSubtitles?: boolean } }>("/api/settings/preferences", { autoSubtitles: !autoSubtitles }, "PATCH"); autoSubtitles = result.prefs.autoSubtitles === true; renderAuto(); }
      finally { autoBusy = false; autoToggle.disabled = false; autoToggle.focus(); }
    }); playback.append(autoToggle);
    function renderAuto() { autoToggle.textContent = autoSubtitles ? t("tizen.on") : t("tizen.off"); autoToggle.classList.toggle("selected", autoSubtitles); autoToggle.setAttribute("aria-pressed", String(autoSubtitles)); } renderAuto();
    for (const key of ["autoSkipIntro", "autoSkipCredits", "autoNextEpisode"] as const) {
      playback.append(el("p", t(`player.${key}`), "muted")); playback.append(el("p", t(`player.${key}Hint`), "muted"));
      let on = (response.prefs as Record<string, unknown>)[key] === true, toggleBusy = false;
      const toggle = button("", async () => {
        if (toggleBusy) return; toggleBusy = true; toggle.disabled = true;
        try { const result = await call<{ prefs: Record<string, unknown> }>("/api/settings/preferences", { [key]: !on }, "PATCH"); on = result.prefs[key] === true; render(); autoPlayback = { ...autoPlayback, [key]: on }; }
        finally { toggleBusy = false; toggle.disabled = false; toggle.focus(); }
      }); playback.append(toggle);
      function render() { toggle.textContent = on ? t("tizen.on") : t("tizen.off"); toggle.classList.toggle("selected", on); toggle.setAttribute("aria-pressed", String(on)); } render();
    }
    function renderSelection() { chips.forEach(chip => { const chosen = chip.dataset.language === selected; chip.classList.toggle("selected", chosen); chip.setAttribute("aria-pressed", String(chosen)); }); } renderSelection();
    const about = section(t("tizen.about")); info(about, t("tizen.application"), "Movviz NX · Samsung Tizen"); info(about, t("settings.aboutVersion").replace("{version}", "").trim(), window.MOVVIZ_VERSION);
    const links = el("div", "", "settings-links"); links.append(button(t("nav.downloads"), downloads), button(t("tizen.profile"), profile), button(t("tizen.whoWatching"), profilesScreen)); content.append(links);
    content.append(button(t("tizen.signOut"), async () => {
      leaveConnect();
      await call("/api/auth/logout", {}); const id = saved?.user.id;
      localStorage.setItem("movviz.tv.profiles", JSON.stringify(readProfiles().filter(p => !(p.server === loginServer && p.user.id === id)))); saved = null; movies = []; series = []; localStorage.removeItem("movviz.tv.connection"); await loginScreen();
    }, "danger")); (chips.find(chip => chip.dataset.language === selected) || chips[0]).focus();
  }

  function playbackProfile() {
    let deviceId = localStorage.getItem("movviz.tv.deviceId");
    if (!deviceId) { deviceId = Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, "0")).join(""); localStorage.setItem("movviz.tv.deviceId", deviceId); }
    // Conservative SDR baseline. Model-specific HEVC/HDR/audio capabilities
    // must be measured before widening this profile.
    return { clientType: "samsung-tizen", deviceId, appVersion: window.MOVVIZ_VERSION,
      protocols: { progressive: true, hls: true, dash: false, mse: false }, containers: ["mp4", "mpegts"],
      videoCapabilities: [{ codec: "h264", profiles: ["Baseline", "Constrained Baseline", "Main", "High"], bitDepths: [8], maxWidth: 1920, maxHeight: 1080, maxFps: 30, hdr: [] }],
      audioCapabilities: [{ codec: "aac", maxChannels: 2, decode: true, passthrough: false }],
      subtitleCapabilities: [], maxWidth: 1920, maxHeight: 1080,
    };
  }
  async function play(media: Media, type: MediaType, episode?: Episode, fromStart = false, startAtMs?: number) {
    if (startingPlayer || activePlayer) return;
    const av = window.webapis?.avplay; if (!av) throw new Error(t("tizen.devicePlayerOnly"));
    const startGeneration = generation;
    startingPlayer = true; let engineId = "", progressId = "";
    try {
      const localEpisode = episode && (episode.playbackSource === "movviz" || (!episode.playbackSource && !episode.plexRatingKey));
      const ratingKey = episode ? episode.plexRatingKey || `${media.id}:s${episode.seasonNumber}e${episode.episodeNumber}` : media.plexRatingKey || media.id!;
      const mediaId = episode ? `${media.id}:s${episode.seasonNumber}e${episode.episodeNumber}` : media.id!;
      const preferences = await call<{ prefs: { preferredAudioLanguage?: string } }>("/api/settings/preferences");
      const audioLanguage = preferences.prefs.preferredAudioLanguage && preferences.prefs.preferredAudioLanguage !== "auto" ? preferences.prefs.preferredAudioLanguage : locale;
      const prepared = await call<Prepared>("/api/playback/prepare", { mediaId, ratingKey: episode && localEpisode ? undefined : (episode?.plexRatingKey || media.plexRatingKey), clientProfile: playbackProfile(), quality: "1080p", profileLanguage: locale, audioLanguage });
      engineId = prepared.sessionId;
      if (generation !== startGeneration) throw new Error(t("tizen.playbackFailed"));
      if (prepared.plan.mode === "UNSUPPORTED") throw new Error(t("tizen.playbackFailed"));
      const url = new URL(prepared.stream.url, saved!.server);
      if (url.origin !== new URL(saved!.server).origin || !url.pathname.startsWith("/api/")) throw new Error(t("tizen.invalidStream"));
      av.open(url.href); av.setStreamingProperty("COOKIE", `${saved!.cookieName}=${saved!.session}`);
      av.setDisplayRect(0, 0, 1920, 1080); av.setDisplayMethod("PLAYER_DISPLAY_MODE_LETTER_BOX");
      av.setListener({
        oncurrentplaytime: ms => { if (activePlayer && !activePlayer.changing) { activePlayer.position = activePlayer.base + ms; updateTime(); } },
        onstreamcompleted: () => { if (!activePlayer?.changing) void nextEpisode(true).catch(report); },
        onerror: () => { toast(t("tizen.playbackFailed")); void stopPlayer(false).catch(report); },
        onbufferingstart: () => toast(t("tizen.loading")), onbufferingcomplete: () => { toastNode.style.display = "none"; },
      });
      await new Promise<void>((resolve, reject) => av.prepareAsync(resolve, reject));
      if (generation !== startGeneration) throw new Error(t("tizen.playbackFailed"));
      const duration = prepared.media.durationMs || av.getDuration();
      const session = await call<Session>("/api/playback/sessions", { ratingKey, mediaId, mediaType: episode ? "episode" : "movie", durationMs: duration, tmdbId: media.tmdbId, seasonNumber: episode?.seasonNumber, episodeNumber: episode?.episodeNumber, title: media.title });
      progressId = session.sessionId;
      if (generation !== startGeneration) throw new Error(t("tizen.playbackFailed"));
      const page = snapshot(); activePlayer = { position: 0, duration, progressId, engineId, sequence: 0, timer: 0, closing: false, page, frame: Array.from(app.childNodes), prepared, base: 0, media, type, episode, subtitle: prepared.selection?.subtitle ?? null, changing: false, markers: [], hasNext: false };
      document.body.classList.add("playing"); document.documentElement.classList.add("playing"); app.replaceChildren();
      const overlay = el("div", "", "player-overlay"); overlay.append(el("h1", episode ? `${media.title} · ${episode.title}` : media.title));
      const progress = el("progress"); progress.id = "timeline"; progress.max = duration; overlay.append(progress, el("div", "", "player-time"));
      const controls = el("div", "", "actions"); controls.append(button(t("tizen.pausePlay"), togglePlay), button("−30 s", () => seek(-30000)), button("+30 s", () => seek(30000)), button(t("tizen.audio"), () => trackPicker("audio")), button(t("tizen.subtitles"), () => trackPicker("subtitle")), button(t("tizen.stop"), () => stopPlayer(false))); if (episode) controls.append(button(t("tizen.nextEpisode"), nextEpisode)); overlay.append(controls);
      // Bouton « Passer… » : caché tant qu'aucun marqueur n'est actif (voir refreshSkip).
      const skip = button("", skipMarker, "skip-marker"); skip.id = "skip-marker"; skip.style.display = "none"; overlay.append(skip); app.append(overlay);
      if (activePlayer) void loadMarkers(activePlayer).catch(() => {});
      const resumeAt = startAtMs !== undefined && startAtMs > 0 ? startAtMs : session.resumeOffsetMs;
      if (!fromStart && resumeAt && resumeAt > 0) {
        await reposition(resumeAt, false);
        if (startAtMs !== undefined && activePlayer) { activePlayer.position = resumeAt; await progressCall(`/api/playback/sessions/${session.sessionId}/seek`, { toMs: resumeAt }).catch(() => {}); }
      }
      if (fromStart && session.resumeOffsetMs) await progressCall(`/api/playback/sessions/${session.sessionId}/seek`, { toMs: 0 });
      if (av.getState() === "READY" || av.getState() === "PAUSED") av.play(); controls.querySelector("button")?.focus();
      if (activePlayer) activePlayer.timer = window.setInterval(() => { void heartbeat().catch(report); }, 10000);
    } catch (error) {
      if (activePlayer) await stopPlayer(false);
      else {
        try { av.close(); } catch { /* preparation may not have completed */ }
        if (progressId) await call(`/api/playback/sessions/${progressId}/stop`, {}).catch(() => {});
        if (engineId) await call(`/api/tv/engine/${engineId}/stop`, {}).catch(() => {});
      }
      throw error;
    } finally { startingPlayer = false; }
  }
  let heartbeatBusy = false;
  async function heartbeat() {
    const player = activePlayer; if (!player || player.closing || player.changing || heartbeatBusy) return;
    heartbeatBusy = true;
    try {
      await progressCall(`/api/playback/sessions/${player.progressId}/heartbeat`, { sequence: ++player.sequence, positionMs: player.position, isPlaying: window.webapis?.avplay.getState() === "PLAYING", playbackRate: 1 });
      if (!player.closing) await call(`/api/tv/engine/${player.engineId}/heartbeat`, {});
    } finally { heartbeatBusy = false; }
  }
  function updateTime() {
    if (!activePlayer) return;
    const progress = document.getElementById("timeline") as HTMLProgressElement | null; if (progress) progress.value = activePlayer.position;
    const time = document.querySelector(".player-time");
    function format(ms: number) { const seconds = Math.floor(ms / 1000); return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
    if (time) time.textContent = `${format(activePlayer.position)} / ${format(activePlayer.duration)}`;
    refreshSkip();
  }
  // Marqueurs récap / intro / générique / aperçu — même règle que le lecteur
  // web et les apps Android NX : un seul bouton, le type le plus prioritaire
  // puis le plus tôt commencé ; le générique passe avant l'aperçu ; un type
  // inconnu est ignoré. Aucun marqueur = lecteur strictement identique.
  const SKIP_PRIORITY = ["recap", "intro", "credits", "preview"];
  function pickActiveMarker(markers: SkipMarker[], positionMs: number): SkipMarker | null {
    let best: SkipMarker | null = null, bestRank = Infinity;
    for (const marker of markers) {
      const rank = SKIP_PRIORITY.indexOf(marker.type);
      if (rank < 0 || !(positionMs >= marker.startMs && positionMs < marker.endMs)) continue;
      if (rank < bestRank || (rank === bestRank && best && marker.startMs < best.startMs)) { best = marker; bestRank = rank; }
    }
    return best;
  }
  function skipLabel(marker: SkipMarker, hasNext: boolean) {
    switch (marker.type) {
      case "recap": return t("player.skipRecap");
      case "intro": return t("player.skipIntro");
      case "preview": return t("player.skipPreview");
      default: return hasNext ? t("tizen.nextEpisode") : t("player.skipCredits");
    }
  }
  function refreshSkip() {
    const player = activePlayer, node = document.getElementById("skip-marker") as HTMLButtonElement | null; if (!player || !node) return;
    const marker = player.closing || player.changing ? null : pickActiveMarker(player.markers, player.position);
    const id = marker ? `${marker.type}:${marker.startMs}` : "";
    if (marker) node.textContent = skipLabel(marker, player.hasNext);
    if (node.dataset.marker === id) return;
    node.dataset.marker = id;
    if (!marker) {
      const hadFocus = document.activeElement === node; node.style.display = "none";
      if (hadFocus) document.querySelector<HTMLElement>(".player-overlay .actions button")?.focus();
      return;
    }
    // À l'entrée dans un marqueur le bouton prend le focus : OK saute aussitôt.
    node.style.display = "block"; if (!closeModal) node.focus();
    // Réglages « Passer l'intro / le générique automatiquement » : même saut que le bouton, une seule
    // fois par marqueur, sans toucher au compteur « Vous regardez toujours ? » des fins d'épisode.
    const wants = (marker.type === "intro" && autoPlayback.autoSkipIntro) || ((marker.type === "credits" || marker.type === "preview") && autoPlayback.autoSkipCredits);
    if (wants && player.autoSkipped !== id) {
      player.autoSkipped = id;
      if (marker.type === "credits" && player.episode && player.hasNext) autoAdvancesWithoutInput++;
      void skipMarker().catch(report);
    }
  }
  async function skipMarker() {
    const player = activePlayer; if (!player || player.closing || player.changing) return;
    const marker = pickActiveMarker(player.markers, player.position); if (!marker) return;
    if (marker.type === "credits" && player.episode && player.hasNext) { await nextEpisode(); return; }
    const from = player.position, target = Math.min(marker.endMs, Math.max(0, player.duration - 1000));
    await reposition(target, false);
    if (activePlayer !== player || player.closing) return;
    player.position = target; updateTime();
    await progressCall(`/api/playback/sessions/${player.progressId}/seek`, { fromMs: from, toMs: target, reason: "skip_marker", markerType: marker.type });
  }
  async function loadMarkers(player: NonNullable<typeof activePlayer>) {
    try {
      const response = await call<{ prefs?: Partial<typeof autoPlayback> }>("/api/settings/preferences");
      autoPlayback = { autoSkipIntro: response.prefs?.autoSkipIntro === true, autoSkipCredits: response.prefs?.autoSkipCredits === true, autoNextEpisode: response.prefs?.autoNextEpisode === true };
    } catch { /* réglages illisibles : tout reste désactivé */ }
    try {
      const path = player.episode
        ? `/api/stream/local/episode/${encodeURIComponent(player.media.id!)}/${player.episode.seasonNumber}/${player.episode.episodeNumber}/info`
        : `/api/stream/local/${encodeURIComponent(player.media.id!)}/info`;
      const info = await call<{ markers?: SkipMarker[] }>(path);
      if (activePlayer === player && Array.isArray(info.markers)) { player.markers = info.markers; refreshSkip(); }
    } catch { /* sans marqueurs le lecteur reste identique */ }
    if (!player.episode) return;
    try {
      const next = await findNextEpisode(player);
      if (activePlayer === player) { player.hasNext = Boolean(next); refreshSkip(); }
    } catch { /* le bouton reste « Passer le générique » */ }
  }
  function togglePlay() { const av = window.webapis?.avplay; if (av?.getState() === "PLAYING") av.pause(); else if (av?.getState() === "PAUSED") av.play(); }
  async function seek(delta: number) {
    const player = activePlayer, av = window.webapis?.avplay; if (!player || !av || player.changing || player.closing) return;
    const position = Math.min(Math.max(0, player.position + delta), Math.max(0, player.duration - 1000));
    await reposition(position, false);
    player.position = position; updateTime(); await progressCall(`/api/playback/sessions/${player.progressId}/seek`, { toMs: position });
  }
  async function reposition(position: number, replan: boolean) {
    const player = activePlayer, av = window.webapis?.avplay; if (!player || !av || player.changing || player.closing) return;
    player.changing = true; const paused = av.getState() === "PAUSED";
    try {
      if (!replan && player.prepared.plan.mode === "DIRECT_PLAY") {
        await new Promise<void>((resolve, reject) => av.seekTo(position, resolve, reject));
      } else {
        av.stop(); av.close();
        await call(`/api/tv/engine/${player.engineId}/stop`, {});
        const mediaId = player.episode ? `${player.media.id}:s${player.episode.seasonNumber}e${player.episode.episodeNumber}` : player.media.id!;
        const ratingKey = player.episode?.plexRatingKey || player.media.plexRatingKey;
        const prepared = await call<Prepared>("/api/playback/prepare", { mediaId, ratingKey, clientProfile: playbackProfile(), quality: "1080p", audioTrack: player.audio, subtitleTrack: player.subtitle, audioLanguage: locale });
        player.prepared = prepared; player.engineId = prepared.sessionId;
        const url = new URL(prepared.stream.url, saved!.server);
        if (url.origin !== new URL(saved!.server).origin || !url.pathname.startsWith("/api/") || prepared.plan.mode === "UNSUPPORTED") throw new Error(t("tizen.invalidStream"));
        player.base = prepared.plan.mode === "DIRECT_PLAY" ? 0 : position;
        if (player.base) url.searchParams.set("seekTo", String(position / 1000));
        av.open(url.href); av.setStreamingProperty("COOKIE", `${saved!.cookieName}=${saved!.session}`); av.setDisplayRect(0, 0, 1920, 1080); av.setDisplayMethod("PLAYER_DISPLAY_MODE_LETTER_BOX");
        av.setListener({
          oncurrentplaytime: ms => { if (activePlayer && !activePlayer.changing) { activePlayer.position = activePlayer.base + ms; updateTime(); } },
          onstreamcompleted: () => { if (!activePlayer?.changing) void nextEpisode(true).catch(report); },
          onerror: () => { if (!activePlayer?.changing) { toast(t("tizen.playbackFailed")); void stopPlayer(false).catch(report); } },
          onbufferingstart: () => toast(t("tizen.loading")), onbufferingcomplete: () => { toastNode.style.display = "none"; },
        });
        await new Promise<void>((resolve, reject) => av.prepareAsync(resolve, reject));
        if (!player.base && position) await new Promise<void>((resolve, reject) => av.seekTo(position, resolve, reject));
        av.play(); if (paused) av.pause();
      }
      player.position = position;
    } catch (error) { await stopPlayer(false); throw error; }
    finally { player.changing = false; }
  }
  const CODEC_NAMES: Record<string, string> = { aac: "AAC", ac3: "AC-3", eac3: "E-AC-3", dts: "DTS", truehd: "TrueHD", flac: "FLAC", opus: "Opus", mp3: "MP3", srt: "SRT", subrip: "SRT", ass: "ASS", ssa: "SSA", webvtt: "WebVTT", mov_text: "TX3G", hdmv_pgs_subtitle: "PGS", dvd_subtitle: "VobSub" };
  // Nom exact du format audio — même règle que audioFormatName du desktop (src/lib/playback/trackLabels.ts).
  function audioFormatName(track: Track): string {
    const key = track.codec.toLowerCase().replace(/[. _-]/g, "");
    const base = CODEC_NAMES[track.codec.toLowerCase()] || (key === "dca" ? "DTS" : key === "mlp" ? "TrueHD" : track.codec.toUpperCase());
    const p = (track.profile || "").toLowerCase();
    const text = `${p} ${(track.title || "").toLowerCase()}`;
    if (key === "dts" || key === "dca") {
      if (/dts\s*[:-]?\s*x\b/.test(text)) return "DTS:X";
      if (/\bma\b|hd[\s-]*ma\b|master audio/.test(text)) return "DTS-HD MA";
      if (/\bhra\b|high resolution/.test(text)) return "DTS-HD HRA";
      if (/express/.test(p)) return "DTS Express";
      if (/dts[\s-]*es\b/.test(text)) return "DTS-ES";
      return base;
    }
    if ((key === "truehd" || key === "mlp" || key === "eac3") && /atmos/.test(text)) return `${base} Atmos`;
    return base;
  }
  function trackLabel(track: Track, audio = false): string {
    const layout = track.channels ? (track.channels <= 2 ? track.channels + ".0" : (track.channels - 1) + ".1") : "";
    const codec = [audio ? audioFormatName(track) : CODEC_NAMES[track.codec.toLowerCase()] || track.codec.toUpperCase(), layout].filter(Boolean).join(" ");
    const parts: string[] = [];
    for (const part of [track.language, codec, track.title, track.forced ? t("tizen.forced") : ""]) { const value = (part || "").trim(); if (value && !parts.some(p => p.toLowerCase() === value.toLowerCase())) parts.push(value); }
    return parts.join(" · ") || "?";
  }
  function trackPicker(kind: "audio" | "subtitle") {
    const player = activePlayer; if (!player || closeModal) return;
    const overlay = el("div", "", "modal"), box = el("section", "", "plex-dialog"); box.append(el("h2", t(kind === "audio" ? "tizen.audio" : "tizen.subtitles")));
    const cancel = () => { overlay.remove(); closeModal = null; document.querySelector<HTMLElement>(".player-overlay button")?.focus(); }; closeModal = cancel;
    function option(track?: Track) { box.append(button(track ? trackLabel(track, kind === "audio") : t("tizen.off"), async () => {
      if (!player || activePlayer !== player || player.closing) { cancel(); return; }
      if (kind === "audio") player.audio = track?.index; else player.subtitle = track?.index ?? null;
      cancel(); await reposition(player.position, true);
    })); }
    if (kind === "subtitle") option(); for (const track of player.prepared.tracks[kind]) option(track);
    box.append(button(t("tizen.cancel"), cancel)); overlay.append(box); app.append(overlay); box.querySelector("button")?.focus();
  }
  async function findNextEpisode(player: NonNullable<typeof activePlayer>) {
    const show = await call<Series>(`/api/library/series/${encodeURIComponent(player.media.id!)}?view=playback${partQuery(player.media, "series")}`);
    return show.seasons.flatMap(s => s.episodes).filter(e => e.status === "available" && (e.file || e.plexRatingKey)).sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber).find(e => e.seasonNumber > player.episode!.seasonNumber || (e.seasonNumber === player.episode!.seasonNumber && e.episodeNumber > player.episode!.episodeNumber));
  }
  async function nextEpisode(ended = false) {
    const player = activePlayer; if (!player || player.changing) return;
    if (!player.episode) { await stopPlayer(ended); return; }
    const next = await findNextEpisode(player);
    if (activePlayer !== player || player.closing) return;
    // « Vous regardez toujours ? » (comme Netflix et l'app Android TV) : au
    // 2e épisode enchaîné seul sans aucune touche, le suivant attend la
    // réponse. Sans réponse rien ne joue : la veille de la TV reprend.
    // Réglage « Épisode suivant automatiquement » (désactivé par défaut) : sans lui, la fin d'un
    // épisode ferme le lecteur comme après le dernier épisode.
    const advance = !ended || autoPlayback.autoNextEpisode;
    if (ended && next && advance) autoAdvancesWithoutInput++;
    await stopPlayer(ended, !ended && !!next);
    if (!next || !advance) return;
    if (ended && autoAdvancesWithoutInput >= STILL_WATCHING_AFTER_EPISODES) { stillWatchingPrompt(player.media, next); return; }
    await play(player.media, "series", next);
  }
  function stillWatchingPrompt(media: Media, next: Episode) {
    if (closeModal) closeModal();
    const overlay = el("div", "", "modal still-watching"), box = el("section", "", "still-watching-box");
    box.append(el("p", t("tizen.stillWatching"), "still-watching-kicker"), el("h2", `${media.title} ?`));
    const label = `S${String(next.seasonNumber).padStart(2, "0")} · E${String(next.episodeNumber).padStart(2, "0")}${next.title ? `  —  ${next.title}` : ""}`;
    box.append(el("p", t("tizen.stillWatchingNext").replace("{episode}", label), "still-watching-next"));
    const close = () => { overlay.remove(); closeModal = null; };
    closeModal = () => { close(); lastContentFocus?.focus(); };
    const actions = el("div", "", "still-watching-actions");
    const keep = button(t("tizen.keepWatching"), () => { close(); autoAdvancesWithoutInput = 0; void play(media, "series", next).catch(report); });
    actions.append(keep, button(t("tizen.stopWatching"), () => closeModal?.()));
    box.append(actions); overlay.append(box); app.append(overlay); keep.focus();
  }
  /** `explicitNext` : « Épisode suivant » demandé — l'épisode quitté est marqué vu. */
  async function stopPlayer(ended: boolean, explicitNext = false) {
    const player = activePlayer; if (!player || player.closing) return; player.closing = true; window.clearInterval(player.timer);
    if (closeModal) closeModal();
    const av = window.webapis?.avplay;
    try { if (av && !ended) player.position = player.base + av.getCurrentTime(); av?.stop(); } catch { /* already stopped */ }
    try { av?.close(); } catch { /* already closed */ }
    try {
      await progressCall(`/api/playback/sessions/${player.progressId}/${ended ? "ended" : "stop"}`, ended ? {} : explicitNext ? { positionMs: player.position, reason: "next_episode" } : { positionMs: player.position });
    } finally {
      await call(`/api/tv/engine/${player.engineId}/stop`, {}).catch(report);
      activePlayer = null; document.body.classList.remove("playing"); document.documentElement.classList.remove("playing"); app.replaceChildren(...player.frame);
      // Reattach the exact previous detail DOM, preserving callbacks and focus.
      restore(player.page);
    }
  }
  function moveFocus(key: number) {
    const current = document.activeElement as HTMLElement;
    if ((current instanceof HTMLInputElement || current instanceof HTMLSelectElement) && [37, 39].includes(key)) return;
    const rect = current?.getBoundingClientRect(); if (!rect) return;
    if (!closeModal && !activePlayer) {
      if (key === 39 && current.closest("nav")) {
        if (lastContentFocus?.isConnected && lastContentFocus.closest("main")) lastContentFocus.focus(); else focusFirst(); return;
      }
      const main = current.closest("main");
      if (key === 37 && main && rect.left <= main.getBoundingClientRect().left + 180) { document.querySelector<HTMLElement>("nav button.active")?.focus(); return; }
    }
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let best: HTMLElement | null = null, score = Infinity;
    (document.querySelector(".modal") || document).querySelectorAll<HTMLElement>("button:not(:disabled),input,select").forEach(node => {
      if (node === current || !node.offsetWidth || !node.offsetHeight) return;
      const r = node.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      const primary = key === 37 ? -dx : key === 39 ? dx : key === 38 ? -dy : dy;
      const cross = key === 37 || key === 39 ? Math.abs(dy) : Math.abs(dx);
      if (primary <= 4) return;
      const candidate = primary + cross * 4; if (candidate < score) { score = candidate; best = node; }
    });
    if (best) { (best as HTMLElement).focus(); (best as HTMLElement).scrollIntoView({ block: "nearest", inline: "nearest" }); }
  }
  // Toute touche de télécommande : quelqu'un est bien là.
  document.addEventListener("keydown", () => { autoAdvancesWithoutInput = 0; }, true);
  document.addEventListener("keydown", event => {
    const key = event.keyCode;
    if ([37, 38, 39, 40].includes(key)) {
      if ((document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLSelectElement) && [37, 39].includes(key)) return;
      event.preventDefault(); moveFocus(key);
    } else if (key === 10009 || key === 27) { event.preventDefault(); back(); }
    else if (activePlayer && key === 415) { event.preventDefault(); if (window.webapis?.avplay.getState() === "PAUSED") window.webapis.avplay.play(); }
    else if (activePlayer && key === 19) { event.preventDefault(); if (window.webapis?.avplay.getState() === "PLAYING") window.webapis.avplay.pause(); }
    else if (activePlayer && key === 10252) { event.preventDefault(); togglePlay(); }
    else if (activePlayer && key === 413) { event.preventDefault(); void stopPlayer(false).catch(report); }
    else if (activePlayer && [412, 417].includes(key)) { event.preventDefault(); void seek(key === 412 ? -30000 : 30000).catch(report); }
  });
  document.addEventListener("focusin", event => { const node = event.target as HTMLElement; if (node.closest("main")) lastContentFocus = node; });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && activePlayer) { window.webapis?.avplay.pause(); void heartbeat().catch(report); }
  });
  for (const key of ["MediaPlay", "MediaPause", "MediaPlayPause", "MediaStop", "MediaRewind", "MediaFastForward"]) {
    try { window.tizen?.tvinputdevice.registerKey(key); } catch { /* browser preview or unsupported remote */ }
  }
  void (async () => {
    if (saved?.session) {
      try { const me = await call<{ user: PublicUser }>("/api/auth/me"); saved.user = me.user; remember(); await profilesScreen(); return; }
      catch { saved.session = ""; }
    }
    await setup();
  })().catch(report);
})();
