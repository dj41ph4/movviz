"use client";

import { useState } from "react";
import useSWR from "swr";
import { Key, Copy, Check, Trash2, Loader2, Plus, Bot, ChevronDown, FileJson } from "lucide-react";
import { useT, useI18n } from "@/i18n/provider";
import { relativeTime, cn } from "@/lib/utils";
import { confirmDialog } from "@/components/ui/ConfirmDialog";
import { KEY_ROUTES, KEY_USAGES, ADMIN_ONLY_USAGES, USAGE_EXPIRY, type KeyRoute, type KeyUsage } from "@/lib/tokens/scopes";

interface TokenRecord {
  id: string;
  name: string;
  createdAt: number;
  lastUsedAt: number | null;
  usages: KeyUsage[];
  expiresAt: number | null;
}

/** Ordre des groupes dans la doc, comme le contrat. */
const GROUP_ORDER: KeyRoute["group"][] = ["keys", "extension", "lifehub", "read", "actions", "deletions", "admin"];
const EXPIRY_CHOICES = [30, 90, 365, null] as const;

function defaultExpiry(usage: KeyUsage): number | null {
  return USAGE_EXPIRY[usage]?.defaultDays ?? null;
}

const METHOD_TONE: Record<string, string> = {
  GET: "text-ok",
  POST: "text-brand",
  PUT: "text-brand",
  PATCH: "text-brand",
  DELETE: "text-down",
};

/**
 * Profil › Clés API : créer une clé pour un usage précis (docs/API_CONTRAT.md),
 * voir ce qu'elle ouvre, et donner à une IA des consignes prêtes à coller.
 * La documentation est lue dans la même table que le contrôle d'accès.
 */
export function ApiKeysPanel({ isAdmin }: { isAdmin: boolean }) {
  const t = useT();
  const { locale } = useI18n();
  const { data, mutate } = useSWR<{ tokens: TokenRecord[] }>("/api/profile/tokens");
  const tokens = data?.tokens ?? [];

  const [name, setName] = useState("");
  const [usage, setUsage] = useState<KeyUsage>("read");
  const [expiryDays, setExpiryDays] = useState<number | null>(defaultExpiry("read"));
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<{ token: string; usage: KeyUsage } | null>(null);
  const [copied, setCopied] = useState<"key" | "ai" | null>(null);
  const [docOpen, setDocOpen] = useState(false);
  const [docUsage, setDocUsage] = useState<KeyUsage>("assistant");
  // Instant de référence pour l’état « expirée », figé au montage (rendu pur).
  const [now] = useState(() => Date.now());

  const offered = KEY_USAGES.filter((u) => isAdmin || !ADMIN_ONLY_USAGES.includes(u));
  const expiryRequired = !!USAGE_EXPIRY[usage]?.required;

  const pickUsage = (u: KeyUsage) => {
    setUsage(u);
    setExpiryDays(defaultExpiry(u));
  };

  const flash = (kind: "key" | "ai") => {
    setCopied(kind);
    setTimeout(() => setCopied(null), 1500);
  };

  const create = async () => {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/profile/tokens", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim() || t(`profile.apiKeys.usages.${usage}.label`), usages: [usage], expiresInDays: expiryDays }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(t("profile.apiKeys.createFailed", { error: d.error ?? res.status }));
        return;
      }
      setFresh({ token: d.token, usage });
      setName("");
      await mutate();
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (id: string) => {
    if (!(await confirmDialog(t("profile.confirmRevoke")))) return;
    await fetch(`/api/profile/tokens/${id}`, { method: "DELETE" });
    mutate();
  };

  const routesFor = (u: KeyUsage) => KEY_ROUTES.filter((r) => r.usages.includes(u));

  const aiBrief = (u: KeyUsage, key: string | null) => {
    const server = typeof window !== "undefined" ? window.location.origin : "";
    const routes = routesFor(u)
      .map((r) => `- ${r.method} ${r.path.replace(/\[([^\]]+)\]/g, "{$1}")} — ${t(`profile.apiKeys.routes.${r.id}`)}`)
      .join("\n");
    return t("profile.apiKeys.aiBrief", {
      server,
      key: key ?? t("profile.apiKeys.aiKeyPlaceholder"),
      usage: t(`profile.apiKeys.usages.${u}.label`),
      routes,
    });
  };

  const copy = async (text: string, kind: "key" | "ai") => {
    await navigator.clipboard.writeText(text);
    flash(kind);
  };

  const docList = routesFor(docUsage);
  const docGroups = GROUP_ORDER.map((g) => ({ group: g, routes: docList.filter((r) => r.group === g) })).filter((g) => g.routes.length);

  const dateFmt = (ms: number) => new Date(ms).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="mb-6 rounded-2xl glass p-5">
      <h3 className="mb-1 text-base font-bold text-ink">{t("profile.apiTokens")}</h3>
      <p className="mb-4 text-[13px] leading-5 text-ink-dim">{t("profile.apiTokensHint")}</p>

      {/* Création */}
      <div className="mb-4 space-y-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("profile.tokenName")}
          maxLength={80}
          className="h-10 w-full rounded-xl border border-white/8 bg-black/30 px-3 text-sm text-ink outline-none focus:border-brand/40"
        />

        <div>
          <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t("profile.apiKeys.usageLabel")}</p>
          <div role="radiogroup" className="flex flex-wrap gap-1.5">
            {offered.map((u) => (
              <button
                key={u}
                type="button"
                role="radio"
                aria-checked={usage === u}
                onClick={() => pickUsage(u)}
                className={cn(
                  "h-8 rounded-full px-3 text-[13px] font-semibold transition-colors",
                  usage === u ? "bg-white text-black" : "glass-strong text-ink-soft hover:text-ink",
                )}
              >
                {t(`profile.apiKeys.usages.${u}.label`)}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[13px] leading-5 text-ink-dim">{t(`profile.apiKeys.usages.${usage}.hint`)}</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("profile.apiKeys.expiryLabel")}</span>
            <select
              value={expiryDays === null ? "never" : String(expiryDays)}
              onChange={(e) => setExpiryDays(e.target.value === "never" ? null : Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-white/8 bg-black/30 px-3 text-sm text-ink outline-none focus:border-brand/40"
            >
              {EXPIRY_CHOICES.filter((d) => d !== null || !expiryRequired).map((d) => (
                <option key={d ?? "never"} value={d === null ? "never" : String(d)}>
                  {t(d === null ? "profile.apiKeys.expiryNever" : `profile.apiKeys.expiry${d}`)}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={create}
            disabled={creating}
            className="flex h-10 items-center justify-center gap-2 rounded-xl brand-gradient px-4 text-sm font-bold text-white disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {t("profile.newToken")}
          </button>
        </div>
        {error && <p className="text-[13px] text-down">{error}</p>}
      </div>

      {/* Clé fraîchement créée : affichée une seule fois */}
      {fresh && (
        <div className="mb-4 rounded-xl border border-brand/30 bg-brand/8 p-3">
          <p className="mb-1.5 text-[13px] leading-5 text-ink-dim">{t("profile.tokenCreatedHint")}</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate text-xs text-ink">{fresh.token}</code>
            <button
              onClick={() => copy(fresh.token, "key")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg glass-strong text-ink-soft"
            >
              {copied === "key" ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
          <button
            onClick={() => copy(aiBrief(fresh.usage, fresh.token), "ai")}
            className="mt-2.5 flex h-9 items-center gap-2 rounded-lg glass-strong px-3 text-[13px] font-semibold text-ink-soft hover:text-ink"
          >
            {copied === "ai" ? <Check className="h-3.5 w-3.5 text-ok" /> : <Bot className="h-3.5 w-3.5" />}
            {copied === "ai" ? t("profile.apiKeys.copiedForAi") : t("profile.apiKeys.copyForAi")}
          </button>
        </div>
      )}

      {/* Clés existantes */}
      <div className="space-y-1.5">
        {tokens.map((tk) => {
          const expired = typeof tk.expiresAt === "number" && tk.expiresAt <= now;
          return (
            <div key={tk.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 px-3 py-2.5">
              <Key className={cn("h-4 w-4 shrink-0", expired ? "text-down" : "text-ink-dim")} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-ink">{tk.name}</p>
                  {(tk.usages ?? []).map((u) => (
                    <span key={u} className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                      {t(`profile.apiKeys.usages.${u}.label`)}
                    </span>
                  ))}
                  {expired && (
                    <span className="rounded-full bg-down/15 px-2 py-0.5 text-[11px] font-semibold text-down">{t("profile.apiKeys.expired")}</span>
                  )}
                </div>
                <p className="text-xs text-ink-dim">
                  {relativeTime(new Date(tk.createdAt).toISOString(), locale)}
                  {" · "}
                  {tk.lastUsedAt
                    ? t("profile.apiKeys.lastUsed", { when: relativeTime(new Date(tk.lastUsedAt).toISOString(), locale) })
                    : t("profile.apiKeys.neverUsed")}
                  {tk.expiresAt && !expired ? ` · ${t("profile.apiKeys.expiresOn", { date: dateFmt(tk.expiresAt) })}` : ""}
                </p>
              </div>
              <button
                onClick={() => revoke(tk.id)}
                aria-label={t("profile.confirmRevoke")}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg glass-strong text-down"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
        {tokens.length === 0 && <p className="text-sm text-ink-dim">{t("profile.noTokens")}</p>}
      </div>

      {/* Documentation */}
      <div className="mt-5 border-t border-white/5 pt-4">
        <button
          onClick={() => setDocOpen((o) => !o)}
          aria-expanded={docOpen}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <span className="text-sm font-bold text-ink">{t("profile.apiKeys.docTitle")}</span>
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-ink-dim">
            {docOpen ? t("profile.apiKeys.docHide") : t("profile.apiKeys.docShow")}
            <ChevronDown className={cn("h-4 w-4 transition-transform", docOpen && "rotate-180")} />
          </span>
        </button>

        {docOpen && (
          <div className="mt-3">
            <p className="mb-3 text-[13px] leading-5 text-ink-dim">{t("profile.apiKeys.docHint")}</p>
            <div role="radiogroup" className="mb-3 flex flex-wrap gap-1.5">
              {KEY_USAGES.map((u) => (
                <button
                  key={u}
                  type="button"
                  role="radio"
                  aria-checked={docUsage === u}
                  onClick={() => setDocUsage(u)}
                  className={cn(
                    "h-8 rounded-full px-3 text-[13px] font-semibold transition-colors",
                    docUsage === u ? "bg-white text-black" : "glass-strong text-ink-soft hover:text-ink",
                  )}
                >
                  {t(`profile.apiKeys.usages.${u}.label`)}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {docGroups.map(({ group, routes }) => (
                <div key={group}>
                  <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t(`profile.apiKeys.groups.${group}`)}</p>
                  <ul className="space-y-1">
                    {routes.map((r) => (
                      <li key={r.id} className="rounded-lg bg-black/20 px-3 py-2">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className={cn("w-14 shrink-0 font-mono text-[11px] font-bold", METHOD_TONE[r.method])}>{r.method}</span>
                          <code className="min-w-0 break-all font-mono text-xs text-ink">{r.path.replace(/\[([^\]]+)\]/g, "{$1}")}</code>
                          {r.right !== "user" && (
                            <span className="rounded-full bg-white/8 px-2 py-0.5 text-[10px] font-semibold text-ink-dim">
                              {t(`profile.apiKeys.rights.${r.right}`)}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-ink-dim sm:pl-16">{t(`profile.apiKeys.routes.${r.id}`)}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => copy(aiBrief(docUsage, null), "ai")}
                className="flex h-9 items-center gap-2 rounded-lg glass-strong px-3 text-[13px] font-semibold text-ink-soft hover:text-ink"
              >
                {copied === "ai" ? <Check className="h-3.5 w-3.5 text-ok" /> : <Bot className="h-3.5 w-3.5" />}
                {copied === "ai" ? t("profile.apiKeys.copiedForAi") : t("profile.apiKeys.copyForAi")}
              </button>
              <a
                href="/api/keys/openapi"
                download="movviz-openapi.json"
                className="flex h-9 items-center gap-2 rounded-lg glass-strong px-3 text-[13px] font-semibold text-ink-soft hover:text-ink"
              >
                <FileJson className="h-3.5 w-3.5" />
                {t("profile.apiKeys.openapi")}
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
