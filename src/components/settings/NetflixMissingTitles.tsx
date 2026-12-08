"use client";

import { useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { Check, Download, Film, Loader2, Tv } from "lucide-react";
import { useT } from "@/i18n/provider";
import { toast } from "@/components/ui/Toast";
import { tmdbImg } from "@/lib/utils";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";

interface MissingTitle {
  type: "movie" | "series";
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
  watchedAt: number | null;
}
interface MissingJob {
  status: "running" | "done";
  current: number;
  total: number;
  added: number;
  pending: number;
  skipped: number;
  failed: number;
  quotaReached: boolean;
}
interface ProfileOption { id: string; username: string }

const POLL_MS = 1500;
const fetcher = (url: string) => fetch(url, { cache: "no-store" }).then((r) => {
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
});
const keyOf = (t: { type: string; tmdbId: number }) => `${t.type}:${t.tmdbId}`;

/**
 * « Télécharger ce que tu as déjà importé » — the titles of a Netflix (or
 * LifeHub) history Movviz doesn't hold yet, offered as requests. Rebuilt by
 * the server from the watch ledger, so an import made long ago shows up
 * here too. Hidden entirely when nothing is missing.
 *
 * `refreshKey` changes when a new import finishes, to re-read the list.
 */
export function NetflixMissingTitles({ refreshKey }: { refreshKey: string }) {
  const t = useT();
  const me = useCurrentUser();
  const isAdmin = me?.role === "admin";
  const [profileId, setProfileId] = useState<string | null>(null);
  // Titles unticked by hand: everything else is selected, including titles
  // a re-read brings in.
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const wasRunning = useRef(false);

  const query = profileId && profileId !== me?.id ? `?userId=${encodeURIComponent(profileId)}` : "";
  const { data, mutate } = useSWR<{ titles: MissingTitle[]; job: MissingJob | null }>(
    me ? [`/api/netflix/missing${query}`, refreshKey] : null,
    ([url]: [string]) => fetcher(url),
    {
      revalidateOnFocus: false,
      // While a batch runs, follow it; once done, the list is re-read with it.
      refreshInterval: (d) => (d?.job?.status === "running" ? POLL_MS : 0),
      onSuccess: (d) => {
        if (wasRunning.current && d.job?.status === "done") {
          toast("success", t("settings.netflix.missing.done", { added: String(d.job.added), pending: String(d.job.pending) }));
        }
        wasRunning.current = d.job?.status === "running";
      },
    },
  );
  const { data: users } = useSWR<{ users?: ProfileOption[] }>(isAdmin ? "/api/users" : null, fetcher, { revalidateOnFocus: false });
  const profiles = users?.users ?? [];
  const titles = data?.titles ?? null;
  const job = data?.job ?? null;

  const running = job?.status === "running";
  const visible = useMemo(() => (showAll ? titles ?? [] : (titles ?? []).slice(0, 24)), [titles, showAll]);
  const selectedTitles = titles?.filter((x) => !excluded.has(keyOf(x))) ?? [];
  const count = selectedTitles.length;
  const isSelected = (key: string) => !excluded.has(key);

  const toggle = (key: string) => setExcluded((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  const send = async () => {
    if (!titles || count === 0 || sending || running) return;
    setSending(true);
    try {
      const items = selectedTitles.map(({ type, tmdbId }) => ({ type, tmdbId }));
      const r = await fetch("/api/netflix/missing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ items, userId: profileId && profileId !== me?.id ? profileId : undefined }),
      });
      if (r.ok) {
        wasRunning.current = true;
        await mutate();
      } else toast("error", t(r.status === 409 ? "settings.netflix.missing.alreadyRunning" : "settings.netflix.missing.failed"));
    } catch {
      toast("error", t("settings.netflix.missing.failed"));
    } finally {
      setSending(false);
    }
  };

  const profilePicker = isAdmin && profiles.length > 1 ? (
    <label className="flex items-center gap-2 text-xs text-ink-dim">
      {t("settings.netflix.missing.profile")}
      <select
        value={profileId ?? me?.id ?? ""}
        onChange={(e) => { setProfileId(e.target.value); setExcluded(new Set()); setShowAll(false); }}
        disabled={running}
        className="h-9 rounded-lg border border-white/10 bg-black/30 px-2 text-sm font-semibold text-ink outline-none focus:border-brand-glow"
      >
        {profiles.map((p) => <option key={p.id} value={p.id}>{p.id === me?.id ? t("settings.netflix.missing.me", { name: p.username }) : p.username}</option>)}
      </select>
    </label>
  ) : null;

  // Nothing missing and no batch to report: only the admin's profile picker
  // stays, so another profile's old import can still be looked up.
  if (!titles || (titles.length === 0 && !job)) {
    return profilePicker ? <div className="mb-5">{profilePicker}</div> : null;
  }

  return (
    <section className="mb-6 rounded-2xl border border-brand-glow/60 bg-gradient-to-br from-brand-glow/20 via-brand/10 to-transparent p-4 shadow-[0_10px_32px_-12px_rgba(124,58,237,0.7)] sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-base font-bold text-ink">
            <Download className="h-4 w-4 shrink-0 text-brand-glow" />
            {t("settings.netflix.missing.title")}
          </h3>
          <p className="mt-1 text-[13px] leading-5 text-ink-dim">
            {titles.length > 0
              ? titles.length === 1 ? t("settings.netflix.missing.descriptionOne") : t("settings.netflix.missing.description", { count: String(titles.length) })
              : t("settings.netflix.missing.nothingLeft")}
          </p>
        </div>
        {profilePicker}
      </div>

      {running && job && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-ink-soft">
            {t("settings.netflix.missing.progress", { current: String(job.current), total: String(job.total) })}
          </p>
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/8">
            <div className="h-full rounded-full brand-gradient transition-all" style={{ width: `${job.total > 0 ? Math.min(100, (job.current / job.total) * 100) : 5}%` }} />
          </div>
        </div>
      )}

      {!running && job?.status === "done" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {job.added > 0 && <span className="inline-flex items-center gap-1 rounded-full border border-ok/30 bg-ok/12 px-2.5 py-0.5 text-[11px] font-bold text-ok"><Check className="h-3 w-3" />{t("settings.netflix.missing.added", { count: String(job.added) })}</span>}
          {job.pending > 0 && <span className="inline-flex items-center gap-1 rounded-full border border-amber/30 bg-amber/12 px-2.5 py-0.5 text-[11px] font-bold text-amber">{t("settings.netflix.missing.pending", { count: String(job.pending) })}</span>}
          {job.failed > 0 && <span className="inline-flex items-center gap-1 rounded-full border border-down/30 bg-down/12 px-2.5 py-0.5 text-[11px] font-bold text-down">{t("settings.netflix.missing.failedCount", { count: String(job.failed) })}</span>}
          {job.quotaReached && <span className="inline-flex items-center gap-1 rounded-full border border-amber/30 bg-amber/12 px-2.5 py-0.5 text-[11px] font-bold text-amber">{t("settings.netflix.missing.quota")}</span>}
        </div>
      )}

      {titles.length > 0 && !running && (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              onClick={() => setExcluded(count === titles.length ? new Set(titles.map(keyOf)) : new Set())}
              className="text-xs font-semibold text-ink-soft hover:text-ink"
            >
              {count === titles.length ? t("settings.netflix.missing.selectNone") : t("settings.netflix.missing.selectAll")}
            </button>
            <button
              onClick={send}
              disabled={count === 0 || sending}
              className="brand-gradient flex h-10 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white disabled:opacity-40 sm:w-auto"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {count === 1 ? t("settings.netflix.missing.sendOne") : t("settings.netflix.missing.send", { count: String(count) })}
            </button>
          </div>

          <ul className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-8">
            {visible.map((item) => {
              const key = keyOf(item);
              const on = isSelected(key);
              const poster = tmdbImg(item.posterPath);
              return (
                <li key={key}>
                  <button
                    onClick={() => toggle(key)}
                    aria-pressed={on}
                    title={item.title}
                    className={`group relative block w-full overflow-hidden rounded-lg text-left transition ${on ? "ring-2 ring-brand-glow" : "opacity-45 hover:opacity-80"}`}
                  >
                    <div className="aspect-[2/3] w-full bg-white/5">
                      {poster
                        ? <img src={poster} alt="" loading="lazy" className="h-full w-full object-cover" />
                        : <div className="flex h-full w-full items-center justify-center text-ink-dim">{item.type === "movie" ? <Film className="h-6 w-6" /> : <Tv className="h-6 w-6" />}</div>}
                    </div>
                    <span className={`absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border ${on ? "border-transparent bg-brand-glow text-white" : "border-white/40 bg-black/50"}`}>
                      {on && <Check className="h-3 w-3" />}
                    </span>
                    <span className="block truncate px-0.5 pt-1 text-[11px] font-semibold text-ink-soft">{item.title}</span>
                    <span className="block px-0.5 text-[10px] text-ink-dim">{item.type === "movie" ? t("settings.netflix.missing.movie") : t("settings.netflix.missing.series")}{item.year ? ` · ${item.year}` : ""}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {titles.length > visible.length && (
            <button onClick={() => setShowAll(true)} className="mt-3 text-xs font-semibold text-brand-glow hover:underline">
              {t("settings.netflix.missing.showAll", { count: String(titles.length) })}
            </button>
          )}
        </>
      )}
    </section>
  );
}
