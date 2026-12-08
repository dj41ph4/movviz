import assert from "node:assert/strict";
import { after, test } from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";

// Contrat : docs/API_CONTRAT.md. Dossier de config isolé avant tout import de store.
const config = fs.mkdtempSync(path.join(os.tmpdir(), "movviz-api-keys-test-"));
process.env.MOVVIZ_CONFIG_DIR = config;

const { proxy } = await import("../src/proxy.ts");
const { requireUser, requestKey } = await import("../src/lib/auth/guard.ts");
const { requireExtensionUser } = await import("../src/lib/extension/auth.ts");
const { addUser, createSession } = await import("../src/lib/auth/store.ts");
const { createToken, loadTokens } = await import("../src/lib/tokens/store.ts");
const scopes = await import("../src/lib/tokens/scopes.ts");
const keysMe = await import("../src/app/api/keys/me/route.ts");
const tokensRoute = await import("../src/app/api/profile/tokens/route.ts");

after(() => fs.rmSync(config, { recursive: true, force: true }));

const admin = addUser({ id: "u-admin", username: "admin", role: "admin", status: "approved", createdAt: Date.now() } as never);
const plain = addUser({ id: "u-plain", username: "plain", role: "user", status: "approved", createdAt: Date.now() } as never);
const adminSession = createSession(admin.id).token;
const plainSession = createSession(plain.id).token;
const FORGED = "0".repeat(64);

/** Écrit tokens.json tout de suite : le proxy le lit lui-même sur disque. */
function persistKeys() {
  const all = [...loadTokens(admin.id), ...loadTokens(plain.id)];
  fs.writeFileSync(path.join(config, "tokens.json"), JSON.stringify(all));
}

// Clé « ancienne » : aucun champ usages, comme celles créées avant le contrat.
const legacy = createToken(plain.id, "ancienne");
delete (legacy.record as { usages?: unknown }).usages;
const readKey = createToken(plain.id, "lecture", ["read"]);
const assistantKey = createToken(admin.id, "ia", ["assistant"], Date.now() + 86_400_000);
const fullKey = createToken(admin.id, "complet", ["full"]);
const adminKey = createToken(admin.id, "admin", ["admin"], Date.now() + 86_400_000);
const expiredKey = createToken(plain.id, "expirée", ["read"], Date.now() - 1);
persistKeys();

function req(url: string, opts: { method?: string; key?: string; cookie?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (opts.key) headers.authorization = `Bearer ${opts.key}`;
  if (opts.cookie) headers.cookie = `movviz_session=${opts.cookie}`;
  return new NextRequest(`http://localhost${url}`, {
    method: opts.method ?? "GET",
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}
const passes = (res: Response) => res.headers.get("x-middleware-next") === "1";

// ── Non-régression : ce qui marchait avant marche pareil ─────────────────────

test("sans cookie ni clé : toujours 401", () => {
  const res = proxy(req("/api/library/movies"));
  assert.equal(res.status, 401);
});

test("cookie bien formé : le proxy laisse passer comme avant, clé présente ou non", () => {
  assert.ok(passes(proxy(req("/api/library/movies", { cookie: FORGED }))));
  assert.ok(passes(proxy(req("/api/library/movies", { cookie: FORGED, key: "mvz_bidon" }))));
});

test("session valide : requireUser rend l'utilisateur de la session, sans clé associée", () => {
  const r = req("/api/library/movies", { cookie: plainSession, key: fullKey.token });
  assert.equal(requireUser(r)?.id, plain.id);
  assert.equal(requestKey(r), null);
});

test("pages hors /api : toujours redirigées vers /login, même avec une clé", () => {
  const res = proxy(req("/library", { key: fullKey.token }));
  assert.equal(res.status, 307);
  assert.match(res.headers.get("location") ?? "", /\/login$/);
});

test("extension : une clé ancienne fonctionne exactement comme avant", () => {
  assert.equal(requireExtensionUser(req("/api/extension/me", { key: legacy.token }))?.id, plain.id);
  assert.equal(requireExtensionUser(req("/api/extension/me", { key: ` ${legacy.token}`.trim() }))?.id, plain.id);
  assert.equal(requireExtensionUser(req("/api/extension/me")), null);
});

// ── Nouveau : l'accès par clé ────────────────────────────────────────────────

test("clé ancienne : LifeHub s'ouvre, le reste est refusé (key_scope)", async () => {
  assert.ok(passes(proxy(req("/api/lifehub/export", { key: legacy.token }))));
  const res = proxy(req("/api/library/movies", { key: legacy.token }));
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, "key_scope");
});

test("clé inconnue ou expirée : 401", () => {
  assert.equal(proxy(req("/api/library/movies", { key: "mvz_inconnue" })).status, 401);
  assert.equal(proxy(req("/api/library/movies", { key: expiredKey.token })).status, 401);
  assert.equal(requireUser(req("/api/library/movies", { cookie: FORGED, key: expiredKey.token })), null);
});

test("lecture seule : GET ouvert, écriture refusée", () => {
  assert.ok(passes(proxy(req("/api/library/movies", { key: readKey.token }))));
  assert.equal(proxy(req("/api/library/movies", { method: "POST", key: readKey.token })).status, 403);
  assert.equal(requireUser(req("/api/library/movies", { key: readKey.token }))?.id, plain.id);
});

test("cookie périmé + clé hors usage : requireUser refuse quand même (le proxy n'a pas vu la clé)", () => {
  assert.equal(requireUser(req("/api/library/movies", { method: "POST", cookie: FORGED, key: readKey.token })), null);
});

test("assistant : actions ouvertes, suppressions fermées tant que la confirmation n'existe pas", () => {
  assert.ok(passes(proxy(req("/api/library/movies", { method: "POST", key: assistantKey.token }))));
  assert.equal(proxy(req("/api/library/movies/m1", { method: "DELETE", key: assistantKey.token })).status, 403);
  assert.equal(proxy(req("/api/indexers/grab", { method: "POST", key: assistantKey.token })).status, 403);
  assert.equal(proxy(req("/api/indexers/search", { key: assistantKey.token })).status, 403);
});

test("complet : jamais l'admin ; admin : liste fermée", () => {
  assert.equal(proxy(req("/api/indexers/grab", { method: "POST", key: fullKey.token })).status, 403);
  assert.ok(passes(proxy(req("/api/indexers/grab", { method: "POST", key: adminKey.token }))));
  assert.equal(proxy(req("/api/settings/automation", { key: adminKey.token })).status, 403);
  assert.equal(proxy(req("/api/backup", { key: adminKey.token })).status, 403);
});

test("aucune clé, même admin, n'atteint les routes interdites", () => {
  for (const url of ["/api/profile/tokens", "/api/profile/password", "/api/danger-zone", "/api/system/reset"]) {
    for (const method of ["GET", "POST", "DELETE"]) {
      assert.equal(proxy(req(url, { method, key: adminKey.token })).status, 403, `${method} ${url}`);
    }
  }
});

test("les points d'accès protégés par le seul proxy restent fermés aux clés", () => {
  for (const url of ["/api/avatars/u-plain", "/api/metadata/discover-layout", "/api/engine/client-type"]) {
    assert.equal(proxy(req(url, { key: fullKey.token })).status, 403, url);
  }
});

test("/api/keys/me : renvoie le compte et la clé ; avec une session, key = null", async () => {
  const byKey = await (await keysMe.GET(req("/api/keys/me", { key: readKey.token }))).json();
  assert.equal(byKey.user.id, plain.id);
  assert.deepEqual(byKey.key.usages, ["read"]);
  assert.equal(byKey.key.name, "lecture");
  const bySession = await (await keysMe.GET(req("/api/keys/me", { cookie: plainSession }))).json();
  assert.equal(bySession.key, null);
});

test("création de clé : ancien appel inchangé, garde-fous des usages", async () => {
  const old = await tokensRoute.POST(req("/api/profile/tokens", { method: "POST", cookie: plainSession, body: { name: "x" } }));
  assert.equal(old.status, 201);
  const oldBody = await old.json();
  assert.deepEqual(oldBody.record.usages, ["extension", "lifehub"]);
  assert.equal(oldBody.record.expiresAt, null);

  const nonAdmin = await tokensRoute.POST(req("/api/profile/tokens", { method: "POST", cookie: plainSession, body: { name: "x", usages: ["admin"] } }));
  assert.equal(nonAdmin.status, 403);
  const noExpiry = await tokensRoute.POST(req("/api/profile/tokens", { method: "POST", cookie: adminSession, body: { name: "x", usages: ["admin"], expiresInDays: null } }));
  assert.equal(noExpiry.status, 400);
  const ia = await (await tokensRoute.POST(req("/api/profile/tokens", { method: "POST", cookie: plainSession, body: { name: "ia", usages: ["assistant"] } }))).json();
  assert.ok(ia.record.expiresAt > Date.now() + 29 * 86_400_000, "30 jours par défaut pour l'assistant");
  const bad = await tokensRoute.POST(req("/api/profile/tokens", { method: "POST", cookie: plainSession, body: { name: "x", usages: ["root"] } }));
  assert.equal(bad.status, 400);
});

// ── Anti-dérive : table ⇔ code ⇔ contrat ─────────────────────────────────────

test("chaque route de la table existe et exporte la bonne méthode", () => {
  for (const r of scopes.KEY_ROUTES) {
    const file = path.join("src/app", r.path, "route.ts");
    assert.ok(fs.existsSync(file), `${r.path} : fichier absent`);
    const src = fs.readFileSync(file, "utf8");
    assert.match(src, new RegExp(`export\\s+(async\\s+)?function\\s+${r.method}\\b|export\\s+const\\s+${r.method}\\b`), `${r.method} ${r.path}`);
  }
});

test("chaque route de la table est documentée dans docs/API_CONTRAT.md", () => {
  const contract = fs.readFileSync("docs/API_CONTRAT.md", "utf8");
  for (const r of scopes.KEY_ROUTES) {
    const documented = r.path.replace(/\[([^\]]+)\]/g, "{$1}");
    assert.ok(contract.includes(`\`${documented}`), `${r.method} ${documented} absent du contrat`);
  }
});

test("aucune route interdite ne figure dans la table, ids uniques", () => {
  for (const r of scopes.KEY_ROUTES) {
    assert.ok(!scopes.NEVER_KEY_PATH_PREFIXES.some((p) => r.path === p || r.path.startsWith(`${p}/`)), r.path);
  }
  const ids = scopes.KEY_ROUTES.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
});
