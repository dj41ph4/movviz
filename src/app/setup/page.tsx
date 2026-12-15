"use client";

import { Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { mutate } from "swr";
import { useT, useI18n } from "@/i18n/provider";
import { LOCALES, LOCALE_META } from "@/i18n/config";
import { FlagIcon } from "@/components/ui/FlagIcon";
import { Toggle } from "@/components/ui/Toggle";
import { cn, formatBytes } from "@/lib/utils";
import { IndexerManager } from "@/components/settings/IndexerManager";
import { IndexationPanel } from "@/components/settings/IndexationPanel";
import { RenamePanel } from "@/components/settings/RenamePanel";
import { FolderPicker } from "@/components/settings/FolderPicker";
import { PlexSettings } from "@/components/settings/PlexSettings";
import { AiSettingsPanel } from "@/components/settings/AiSettingsPanel";
import { useWatchRegion, WATCH_REGION_OPTIONS } from "@/lib/settings/useWatchRegion";
import { PlexLoginDialog } from "@/components/auth/PlexLoginDialog";
import { AnimatedLogo } from "@/components/fx/AnimatedLogo";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { resetSwrCache } from "@/lib/swrCacheReset";
import type { WizardTrackedField } from "@/lib/setup/wizardProvenance";
import {
  Clapperboard, Languages, KeyRound, Tv, Magnet, HardDrive, Play, PartyPopper, ShieldCheck,
  Check, Loader2, ArrowRight, ExternalLink, ChevronRight, MonitorSmartphone, FolderOpen,
  Smartphone, Monitor, Server, Cpu, Sparkles, Tablet, Gamepad2, Bot, UserPlus,
  Eye, EyeOff, LayoutGrid, SlidersHorizontal, BellRing, Users, ListOrdered, TriangleAlert,
  CircleCheck, ShieldAlert,
} from "lucide-react";
import { DEVICE_TYPES, type DeviceType } from "@/lib/setup/deviceTypes";
import { PrivacyConsentField, usePrivacyConsentInfo } from "@/components/legal/PrivacyConsent";

const STEPS = ["account", "language", "hardware", "personalization", "tmdb", "tvdb", "ai", "indexers", "downloads", "libraryImport", "plex", "done"] as const;
type Step = (typeof STEPS)[number];

const STEP_ICON: Record<Step, React.ElementType> = {
  account: UserPlus,
  language: Languages,
  hardware: Cpu,
  personalization: MonitorSmartphone,
  tmdb: KeyRound,
  tvdb: Tv,
  ai: Bot,
  indexers: Magnet,
  downloads: HardDrive,
  libraryImport: FolderOpen,
  plex: Play,
  done: PartyPopper,
};

const STEP_TITLE_KEY: Record<Step, string> = {
  account: "setup.accountTitle",
  language: "setup.languageTitle",
  hardware: "setup.hardwareTitle",
  personalization: "setup.personalizationTitle",
  tmdb: "setup.tmdbTitle",
  tvdb: "setup.tvdbTitle",
  ai: "setup.aiTitle",
  indexers: "setup.indexersTitle",
  downloads: "setup.downloadsTitle",
  libraryImport: "setup.importTitle",
  plex: "setup.plexTitle",
  done: "setup.doneTitle",
};
/** Étapes qu'on peut laisser vides sans conséquence : signalées comme telles. */
const OPTIONAL_STEPS: ReadonlySet<Step> = new Set(["hardware", "personalization", "tmdb", "tvdb", "ai", "libraryImport", "plex"]);
/** Réservées à « Relancer l'assistant → Optimisation intelligente » : la première
 *  installation reste courte. Le profil matériel, lui, en fait partie : un clic,
 *  et il fixe la taille des fichiers dès le premier téléchargement. */
const SMART_ONLY_STEPS: ReadonlySet<Step> = new Set(["personalization", "tmdb", "tvdb", "ai"]);

const WIZARD_INTRO_SEEN_KEY = "movviz-wizard-intro-seen";
const WIZARD_INTRO_AUTO_DISMISS_MS = 2400;

/**
 * First-launch-only intro — the sidebar's own logo+wordmark animation
 * (AnimatedLogo + .text-logo-flow, both already prefers-reduced-motion-aware)
 * full-screen for a beat, fading out before the wizard itself appears.
 * Deliberately not shown again once dismissed: a localStorage flag is purely
 * cosmetic here (no server-side wizard-completion state to track), so it's
 * fine if it's lost on a different browser/profile — worst case, someone
 * sees the intro twice.
 */
function WizardIntro({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, WIZARD_INTRO_AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      key="wizard-intro"
      onClick={onDone}
      className="fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center gap-4 bg-void"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <AnimatedLogo size="lg" />
      <div className="mv-brand-name text-logo-flow text-3xl font-black tracking-tight">Movviz</div>
    </motion.div>
  );
}

export default function SetupWizardPage() {
  return (
    <Suspense fallback={null}>
      <SetupWizardPageInner />
    </Suspense>
  );
}

function SetupWizardPageInner() {
  const t = useT();
  const searchParams = useSearchParams();
  // "Relancer l'assistant → Optimisation intelligente" (Settings) links here
  // with ?mode=smart — see HardwareStep for what that changes.
  const smartMode = searchParams.get("mode") === "smart";
  const [stepIndex, setStepIndex] = useState(0);
  const [foldersDirty, setFoldersDirty] = useState(false);

  // The "account" step only makes sense for a truly fresh install (or after
  // a factory reset): a signed-in user re-running the wizard from Settings
  // already has an account and must never be asked to create another one.
  const currentUser = useCurrentUser();
  // Bug fix (confirmed live): deriving `steps` straight from `currentUser`
  // on every render shifts every index by one the moment the account is
  // created mid-wizard — currentUser flips null → real user right here, on
  // this same mounted page, which would silently swap the "account" step
  // out of the array while `stepIndex` still pointed at the position that
  // was valid a moment ago (landing one step early, skipping "language").
  // Decide once, the first time currentUser resolves out of its `undefined`
  // (loading) state, and never re-derive it afterward for this mount.
  const [needsAccountStep, setNeedsAccountStep] = useState<boolean | null>(null);
  useEffect(() => {
    if (currentUser === undefined || needsAccountStep !== null) return;
    setNeedsAccountStep(currentUser === null);
  }, [currentUser, needsAccountStep]);
  const activeSteps = smartMode ? STEPS : STEPS.filter((s) => !SMART_ONLY_STEPS.has(s));
  const steps = needsAccountStep === false ? activeSteps.filter((s) => s !== "account") : activeSteps;
  const step = steps[stepIndex];

  // Starts false on both server and first client render (no hydration
  // mismatch), then flips true post-mount if this browser hasn't seen it yet.
  const [showIntro, setShowIntro] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem(WIZARD_INTRO_SEEN_KEY)) setShowIntro(true);
  }, []);
  const dismissIntro = () => {
    localStorage.setItem(WIZARD_INTRO_SEEN_KEY, "1");
    setShowIntro(false);
  };

  const next = () => setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  const back = () => setStepIndex((i) => Math.max(i - 1, 0));
  // Chaque étape commence en haut de page : sans cela, on arrivait au milieu de
  // la suivante quand la précédente était longue.
  useEffect(() => { window.scrollTo({ top: 0 }); }, [stepIndex]);

  // « Suivant » enregistre lui-même les dossiers modifiés, au lieu de bloquer
  // en demandant de cliquer d'abord sur chaque « Enregistrer ».
  const foldersSaveRef = useRef<(() => Promise<boolean>) | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const goNext = async () => {
    if (step === "downloads" && foldersDirty && foldersSaveRef.current) {
      setAdvancing(true);
      let saved = false;
      try { saved = await foldersSaveRef.current(); } finally { setAdvancing(false); }
      if (!saved) return;
    }
    next();
  };
  // Le compte existe déjà une fois l'étape passée : on n'y revient pas.
  const canGoBack = stepIndex > 0 && steps[stepIndex - 1] !== "account";

  // Still resolving whether this browser already has a session — render
  // nothing rather than flashing the account-creation step for a returning
  // signed-in user (or the reverse) for one frame.
  if (needsAccountStep === null) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-ink-dim" />
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-[900px] px-4 py-10">
      <AnimatePresence>{showIntro && <WizardIntro onDone={dismissIntro} />}</AnimatePresence>

      <header className="mb-7 flex flex-col items-center gap-2 text-center">
        <AnimatedLogo size="lg" />
        <div className="mv-brand-name text-logo-flow text-2xl font-black tracking-tight">Movviz</div>
        <h1 className="mt-2 text-xl font-black tracking-tight text-ink sm:text-2xl">{t("setup.title")}</h1>
        <p className="max-w-md text-sm text-ink-dim">{t("setup.subtitle")}</p>
      </header>

      <nav aria-label={t("setup.title")} className="mb-7 rounded-2xl glass p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="shrink-0 text-xs font-bold uppercase tracking-[0.14em] text-brand-glow">{t("setup.stepOf", { current: stepIndex + 1, total: steps.length })}</p>
          <p className="min-w-0 truncate text-sm font-semibold text-ink">{t(STEP_TITLE_KEY[step])}</p>
        </div>
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/8"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={stepIndex + 1}
        >
          <div className="h-full rounded-full brand-gradient transition-[width] duration-300 ease-out" style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} />
        </div>
        {/* Pastilles d'étapes : masquées sur téléphone (elles débordaient), la
            ligne « Étape x sur n » et la barre suffisent. Une étape déjà passée
            est cliquable pour y revenir. */}
        <ol className="mt-4 hidden items-center sm:flex">
          {steps.map((s, i) => {
            const Icon = STEP_ICON[s];
            const done = i < stepIndex;
            const current = i === stepIndex;
            const reachable = done && s !== "account" && !(step === "downloads" && foldersDirty);
            return (
              <li key={s} className={cn("flex items-center", i < steps.length - 1 && "flex-1")}>
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => setStepIndex(i)}
                  title={t(STEP_TITLE_KEY[s])}
                  aria-label={t(STEP_TITLE_KEY[s])}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ring-focus",
                    done ? "border-ok/40 bg-ok/15 text-ok" :
                    current ? "border-brand/50 bg-brand/15 text-brand-glow" :
                    "border-white/10 text-ink-dim",
                    reachable && "hover:border-ok/70 hover:bg-ok/25"
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </button>
                {i < steps.length - 1 && <span aria-hidden className={cn("mx-2 h-px flex-1 transition-colors", done ? "bg-ok/40" : "bg-white/10")} />}
              </li>
            );
          })}
        </ol>
      </nav>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.2 }}
        >
          {step === "account" && <AccountStep onCreated={next} />}
          {step === "language" && <LanguageStep />}
          {step === "hardware" && <HardwareStep smartMode={smartMode} />}
          {step === "personalization" && <PersonalizationStep />}
          {step === "tmdb" && <TmdbStep />}
          {step === "tvdb" && <TvdbStep />}
          {step === "ai" && (
            <StepShell title={t("setup.aiTitle")} hint={t("setup.aiHint")}>
              <AiSettingsPanel showDebugLog={false} />
            </StepShell>
          )}
          {step === "indexers" && (
            <StepShell title={t("setup.indexersTitle")} hint={t("setup.indexersHint")}>
              <p className="mb-4 rounded-xl border border-brand/20 bg-brand/8 p-3.5 text-sm leading-relaxed text-ink-soft">{t("setup.indexersPlain")}</p>
              <AutoSearchMissingSetupOption />
              <IndexerManager />
            </StepShell>
          )}
          {step === "downloads" && (
            <StepShell title={t("setup.downloadsTitle")} hint={t("setup.downloadsHint")}>
              <SetupFolders onDirtyChange={setFoldersDirty} saveRef={foldersSaveRef} />
            </StepShell>
          )}
          {step === "libraryImport" && <SetupLibraryImport />}
          {step === "plex" && (
            <StepShell title={t("setup.plexTitle")} hint={t("setup.plexHint")}>
              <PlexSettings />
            </StepShell>
          )}
          {step === "done" && <DoneStep />}
        </motion.div>
      </AnimatePresence>

      {step !== "done" && step !== "account" && (
        <div className="mt-6 flex items-center justify-between gap-3">
          {canGoBack ? (
            <button
              onClick={back}
              disabled={advancing || (step === "downloads" && foldersDirty)}
              className="rounded-xl glass px-4 py-2.5 text-sm font-semibold text-ink-soft ring-focus disabled:opacity-30"
            >
              {t("setup.back")}
            </button>
          ) : <span />}
          <div className="flex items-center gap-3">
            {OPTIONAL_STEPS.has(step) && <span className="hidden text-xs text-ink-dim sm:inline">{t("setup.optionalStep")}</span>}
            <button onClick={() => void goNext()} disabled={advancing} className="flex h-11 items-center gap-2 rounded-xl brand-gradient px-6 text-sm font-bold text-white ring-focus disabled:opacity-50">
              {advancing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t("setup.next")} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Une ligne du récapitulatif final. */
function RecapLine({ ok, children }: { ok: boolean | null; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      {ok === null ? <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-ink-dim" />
        : ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" />
        : <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber" />}
      <span className={ok === false ? "text-ink" : "text-ink-soft"}>{children}</span>
    </li>
  );
}

/**
 * Écran final : ce qui est réellement en place (lu sur le serveur, pas supposé),
 * puis les réglages qu'on peut personnaliser ensuite. Chaque lien termine la
 * configuration avant d'ouvrir sa page.
 */
function DoneStep() {
  const t = useT();
  const [indexers, setIndexers] = useState<number | null>(null);
  const [engineOnline, setEngineOnline] = useState<boolean | null>(null);
  const [plexLinked, setPlexLinked] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/indexers", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (active) setIndexers(Array.isArray(d?.indexers) ? d.indexers.length : 0); })
      .catch(() => { if (active) setIndexers(0); });
    fetch("/api/engine/instances", { cache: "no-store" }).then((r) => (r.ok ? r.json() : { offline: true }))
      .then((d) => { if (active) setEngineOnline(!d.offline && (d.instances ?? []).length > 0); })
      .catch(() => { if (active) setEngineOnline(false); });
    fetch("/api/plex/config", { cache: "no-store" }).then((r) => (r.ok ? r.json() : { connected: false }))
      .then((d) => { if (active) setPlexLinked(!!(d.connected && d.hostname)); })
      .catch(() => { if (active) setPlexLinked(false); });
    return () => { active = false; };
  }, []);

  const finish = async (target: string) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/setup/complete", { method: "POST" });
      if (!response.ok) throw new Error(String(response.status));
      window.location.href = target;
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  const more: { icon: React.ElementType; title: string; hint: string; href: string }[] = [
    { icon: LayoutGrid, title: t("setup.moreHomeTitle"), hint: t("setup.moreHomeHint"), href: "/profile?tab=preferences&view=home" },
    { icon: SlidersHorizontal, title: t("setup.moreQualityTitle"), hint: t("setup.moreQualityHint"), href: "/settings?tab=downloads&view=qualite" },
    { icon: BellRing, title: t("setup.moreNotificationsTitle"), hint: t("setup.moreNotificationsHint"), href: "/settings?tab=notifications" },
    { icon: Bot, title: t("setup.moreAiTitle"), hint: t("setup.moreAiHint"), href: "/settings?tab=ai" },
    { icon: Users, title: t("setup.moreUsersTitle"), hint: t("setup.moreUsersHint"), href: "/users" },
    { icon: ListOrdered, title: t("setup.moreAutomationTitle"), hint: t("setup.moreAutomationHint"), href: "/settings?tab=automation" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3 rounded-2xl glass-strong px-5 py-10 text-center">
        <PartyPopper className="h-10 w-10 text-brand-glow" />
        <h2 className="text-xl font-black text-ink">{t("setup.doneTitle")}</h2>
        <p className="max-w-sm text-sm text-ink-dim">{t("setup.doneHint")}</p>
        <button
          onClick={() => void finish("/")}
          disabled={busy}
          className="mt-2 flex h-11 items-center gap-2 rounded-xl brand-gradient px-6 text-sm font-bold text-white ring-focus disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t("setup.goToDashboard")} <ArrowRight className="h-4 w-4" />
        </button>
        {failed && <p className="text-xs font-semibold text-down" role="alert">{t("setup.finishFailed")}</p>}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl glass p-5">
          <h3 className="mb-3 text-sm font-bold text-ink">{t("setup.recapTitle")}</h3>
          <ul className="space-y-2.5">
            <RecapLine ok={indexers === null ? null : indexers > 0}>
              {indexers ? t("setup.recapIndexersOk", { count: indexers }) : t("setup.recapIndexersMissing")}
            </RecapLine>
            <RecapLine ok={engineOnline}>
              {engineOnline === false ? t("setup.recapEngineOff") : t("setup.recapFoldersOk")}
            </RecapLine>
            <RecapLine ok={plexLinked === null ? null : true}>
              {plexLinked ? t("setup.recapPlexOk") : t("setup.recapPlexOff")}
            </RecapLine>
          </ul>
        </section>
        <section className="rounded-2xl glass p-5">
          <div className="mb-2 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brand-glow" />
            <h3 className="text-sm font-bold text-ink">{t("setup.doneUsersTitle")}</h3>
          </div>
          <p className="text-xs leading-relaxed text-ink-dim">{t("setup.doneUsersHint")}</p>
        </section>
      </div>

      <section className="rounded-2xl glass p-5">
        <h3 className="text-sm font-bold text-ink">{t("setup.moreTitle")}</h3>
        <p className="mb-4 mt-1 text-xs text-ink-dim">{t("setup.moreHint")}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {more.map((item) => (
            <button
              key={item.href}
              type="button"
              disabled={busy}
              onClick={() => void finish(item.href)}
              className="group flex items-start gap-3 rounded-xl border border-white/8 bg-black/20 p-3 text-left transition-colors ring-focus hover:border-brand/30 hover:bg-brand/8 disabled:opacity-50"
            >
              <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-glow" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{item.title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-ink-dim">{item.hint}</span>
              </span>
              <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-dim transition-colors group-hover:text-brand-glow" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function StepShell({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-1 text-lg font-black text-ink">{title}</h2>
      <p className="mb-5 text-sm text-ink-dim">{hint}</p>
      {children}
    </div>
  );
}

function SetupFolders({ onDirtyChange, saveRef }: { onDirtyChange: (dirty: boolean) => void; saveRef: React.RefObject<(() => Promise<boolean>) | null> }) {
  const t = useT();
  const [folders, setFolders] = useState<{ id: string; category: string; completedPath: string; downloadPath: string }[] | null>(null);
  const [savedFolders, setSavedFolders] = useState<Record<string, { completedPath: string; downloadPath: string }>>({});
  const [synology, setSynology] = useState(false);
  const [synologyMissingShare, setSynologyMissingShare] = useState(false);
  const [synologyBrowseStart, setSynologyBrowseStart] = useState<string | undefined>();
  const [mode, setMode] = useState<"browse" | "write">("write");
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    Promise.all([
      fetch("/api/system", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/engine/instances", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([system, data, auth]) => {
      setMode(system.mode === "browse" ? "browse" : "write");
      const isSynology = !!system.synologyStorage;
      setSynology(isSynology);
      setSynologyBrowseStart(system.synologyStorage?.volumes?.[0]);
      const items = (data.instances ?? []).map((i: { id: string; category: string; completedPath: string; downloadPath: string }) => ({ id: i.id, category: i.category, completedPath: i.completedPath, downloadPath: i.downloadPath }));
      setSavedFolders(Object.fromEntries(items.map((i: { id: string; completedPath: string; downloadPath: string }) => [i.id, { completedPath: i.completedPath, downloadPath: i.downloadPath }])));
      const firstSetup = isSynology && auth.setupPending === true;
      if (firstSetup) {
        const config = String(system.configDir).replace(/\/$/, "");
        const suggested = system.synologyStorage.suggestions;
        setSynologyMissingShare(!suggested);
        setFolders(items.map((item: { id: string; category: string; completedPath: string; downloadPath: string }) => {
          const type = item.category === "movie" ? "movies" : "series";
          const defaultComplete = config + (type === "movies" ? "/media/movies" : "/media/tv");
          const defaultDownload = config + (type === "movies" ? "/torrents/movies" : "/torrents/tv");
          const offlineBase = config.slice(0, config.lastIndexOf("/")) + "/data";
          const offlineComplete = offlineBase + (type === "movies" ? "/media/movies" : "/media/tv");
          const offlineDownload = offlineBase + (type === "movies" ? "/torrents/movies" : "/torrents/tv");
          const proposal = suggested?.[type];
          return { ...item,
            completedPath: item.completedPath === defaultComplete || (data.offline && item.completedPath === offlineComplete) ? proposal?.completedPath ?? "" : item.completedPath,
            downloadPath: item.downloadPath === defaultDownload || (data.offline && item.downloadPath === offlineDownload) ? proposal?.downloadPath ?? "" : item.downloadPath,
          };
        }));
      } else setFolders(items);
    }).catch(() => setFolders([]));
  }, []);
  useEffect(() => { onDirtyChange(!!saving || !!folders?.some((folder) => savedFolders[folder.id] && (folder.completedPath !== savedFolders[folder.id].completedPath || folder.downloadPath !== savedFolders[folder.id].downloadPath))); }, [folders, savedFolders, saving, onDirtyChange]);
  const save = async (folder: NonNullable<typeof folders>[number]): Promise<boolean> => {
    setSaving(folder.id); setMessage(null);
    try {
      const check = await fetch("/api/setup/check-folders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ completedPath: folder.completedPath.trim(), downloadPath: folder.downloadPath.trim() }) });
      if (!check.ok) { setMessage(t(synology ? "setup.folderPermissionError" : "setup.folderPermissionGeneric")); return false; }
      const response = await fetch(`/api/engine/instances/${folder.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ completedPath: folder.completedPath.trim(), downloadPath: folder.downloadPath.trim() }) });
      if (response.ok) setSavedFolders((old) => ({ ...old, [folder.id]: { completedPath: folder.completedPath, downloadPath: folder.downloadPath } }));
      setMessage(response.ok ? t("settings.saved") : t("common.actionFailed"));
      return response.ok;
    } catch { setMessage(t("common.actionFailed")); return false; }
    finally { setSaving(null); }
  };
  // « Suivant » appelle ceci : enregistre chaque dossier modifié, s'arrête au premier refus.
  useEffect(() => {
    saveRef.current = async () => {
      for (const folder of folders ?? []) {
        const saved = savedFolders[folder.id];
        if (saved && saved.completedPath === folder.completedPath && saved.downloadPath === folder.downloadPath) continue;
        if (!folder.completedPath?.trim() || !folder.downloadPath?.trim()) { setMessage(t("setup.saveFoldersFirst")); return false; }
        if (!(await save(folder))) return false;
      }
      return true;
    };
    return () => { saveRef.current = null; };
  });
  // Movies and series go to the chosen disk, same layout as the defaults.
  const placeOnDisk = (mount: string) => setFolders((old) => old?.map((f) => {
    const kind = f.category === "movie" ? "movies" : "tv";
    return { ...f, completedPath: `${mount}/Movviz/media/${kind}`, downloadPath: `${mount}/Movviz/torrents/${kind}` };
  }) ?? null);
  if (!folders) return <Loader2 className="h-5 w-5 animate-spin text-ink-dim" />;
  return <div className="space-y-5">
    <MacExternalDisks current={folders[0]?.completedPath ?? ""} onUse={placeOnDisk} />
    {synology && <p className="rounded-xl glass p-4 text-sm text-ink-soft">{t(synologyMissingShare ? "setup.synologyChooseShare" : "setup.synologySuggestion")}</p>}
    {folders.length === 0 && <p className="text-sm text-down">{t("downloads.engineOffline")}</p>}
    {folders.map((folder) => <div key={folder.id} className="space-y-4 rounded-2xl glass p-5">
      <h3 className="font-bold text-ink">{folder.category === "movie" ? t("common.movies") : t("common.series")}</h3>
      {(["completedPath", "downloadPath"] as const).map((field) => <div key={field}>
        <label className="mb-1 block text-sm font-semibold text-ink">{field === "completedPath" ? t("setup.storageFolder") : t("setup.temporaryFolder")}</label>
        <p className="mb-2 text-xs text-ink-dim">{field === "completedPath" ? t("setup.storageFolderHint") : t("setup.temporaryFolderHint")}</p>
        <FolderPicker value={folder[field] ?? ""} mode={mode} browseStart={synologyBrowseStart} onChange={(value) => setFolders((old) => old?.map((f) => f.id === folder.id ? { ...f, [field]: value } : f) ?? null)} />
        <FolderSpace target={folder[field] ?? ""} />
        {field === "completedPath" && <DiskPreparation target={folder.completedPath ?? ""} onPrepared={placeOnDisk} />}
      </div>)}
      <button disabled={!!saving || !folder.completedPath?.trim() || !folder.downloadPath?.trim()} onClick={() => void save(folder)} className="h-10 rounded-xl brand-gradient px-4 text-sm font-bold text-white disabled:opacity-40">{t("common.save")}</button>
    </div>)}
    {message && <p className="text-sm font-semibold text-ink" role="status">{message}</p>}
  </div>;
}

function FolderSpace({ target }: { target: string }) {
  const t = useT();
  const [result, setResult] = useState<{ target: string; space: { free: number; total: number; basedOnParent: boolean } | null } | null>(null);
  useEffect(() => {
    if (!target.trim()) return;
    let active = true;
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const response = await fetch(`/api/setup/folder-space?path=${encodeURIComponent(target)}`, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("unavailable");
        const result = await response.json();
        if (active) setResult({ target, space: result });
      } catch { if (active) setResult({ target, space: null }); }
    };
    const initial = setTimeout(() => { void refresh(); }, 400);
    const timer = setInterval(() => { void refresh(); }, 10_000);
    return () => { active = false; controller.abort(); clearTimeout(initial); clearInterval(timer); };
  }, [target]);
  if (!target.trim()) return null;
  const current = result?.target === target ? result : null;
  const space = current?.space;
  return <p className="mt-1 text-xs text-ink-dim" role="status">{space ? t("setup.folderSpace", { free: formatBytes(space.free), total: formatBytes(space.total) }) + (space.basedOnParent ? " " + t("setup.folderSpaceParent") : "") : current ? t("setup.folderSpaceUnavailable") : t("common.loading")}</p>;
}

type MacDiskCheck = {
  supported: boolean;
  canPrepare?: boolean;
  fullDiskAccess?: boolean | null;
  volume?: {
    volumeName: string; mountPoint: string; filesystem: string; filesystemName: string; wholeDisk: string; external: boolean; startup: boolean;
    diskSize: number; solidState: boolean; partitions: { name: string; size: number }[]; verdict: "ok" | "readonly" | "limited" | "unknown"; canPrepare: boolean;
  } | null;
};
type MacDiskVolume = NonNullable<MacDiskCheck["volume"]>;

const VERDICT_KEY: Record<MacDiskVolume["verdict"], string> = {
  ok: "setup.diskVerdictOk", readonly: "setup.diskVerdictReadonly", limited: "setup.diskVerdictLimited", unknown: "setup.diskVerdictUnknown",
};

/**
 * macOS only: the external disks plugged into the Mac (USB, Thunderbolt —
 * never the startup disk), each with what it is worth for Movviz and a
 * button that puts the Movies and Series folders on it. Polled, so a disk
 * plugged in during the wizard shows up on its own.
 */
function MacExternalDisks({ current, onUse }: { current: string; onUse: (mountPoint: string) => void }) {
  const t = useT();
  const [data, setData] = useState<{ supported: boolean; disks?: { wholeDisk: string; diskSize: number; volumes: MacDiskVolume[]; unreadable: boolean }[] } | null>(null);
  useEffect(() => {
    let active = true;
    const load = () => fetch("/api/setup/disk?list=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { supported: false }))
      .then((d) => { if (active) setData(d); })
      .catch(() => {});
    void load();
    const timer = setInterval(() => { void load(); }, 8000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  if (!data?.supported) return null;
  const disks = data.disks ?? [];
  return <div className="rounded-2xl glass p-5">
    <div className="mb-3 flex items-center gap-2">
      <HardDrive className="h-4 w-4 text-brand-glow" />
      <h3 className="font-bold text-ink">{t("setup.externalDisksTitle")}</h3>
    </div>
    {disks.length === 0 && <p className="text-sm text-ink-dim">{t("setup.externalDisksNone")}</p>}
    <ul className="space-y-2">
      {disks.flatMap((disk) => disk.unreadable
        ? [<li key={disk.wholeDisk} className="rounded-xl bg-black/20 px-3 py-2.5 text-sm">
            <p className="font-semibold text-ink">{t("setup.externalDiskUnreadable", { size: formatBytes(disk.diskSize) })}</p>
            <p className="mt-0.5 text-xs text-ink-dim">{t("setup.externalDiskUnreadableHint")}</p>
          </li>]
        : disk.volumes.map((volume) => {
          const inUse = !!current && (current === volume.mountPoint || current.startsWith(volume.mountPoint + "/"));
          return <li key={volume.mountPoint} className="flex flex-wrap items-center gap-3 rounded-xl bg-black/20 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{volume.volumeName || volume.mountPoint}</p>
              <p className="text-xs text-ink-dim">{[volume.filesystemName || volume.filesystem, formatBytes(volume.diskSize), volume.solidState ? "SSD" : t("setup.diskHdd")].join(" · ")}</p>
            </div>
            <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", volume.verdict === "ok" ? "bg-ok/12 text-ok" : volume.verdict === "unknown" ? "bg-white/10 text-ink-soft" : "bg-amber-400/15 text-amber-300")}>{t(VERDICT_KEY[volume.verdict])}</span>
            {inUse
              ? <span className="flex items-center gap-1.5 text-xs font-semibold text-ok"><CircleCheck className="h-4 w-4" />{t("setup.externalDiskInUse")}</span>
              : <button type="button" onClick={() => onUse(volume.mountPoint)} className="h-9 rounded-xl glass-strong px-3.5 text-xs font-bold text-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{t("setup.externalDiskUse")}</button>}
          </li>;
        }))}
    </ul>
  </div>;
}

const DISK_ERROR_KEYS: Record<string, string> = {
  confirmation_mismatch: "setup.diskErrorConfirm",
  holds_movviz: "setup.diskErrorHoldsMovviz",
  name_in_use: "setup.diskErrorNameInUse",
  invalid_name: "setup.diskErrorName",
  erase_failed: "setup.diskErrorBusy",
  not_preparable: "setup.diskErrorNotPreparable",
  startup_disk: "setup.diskErrorNotPreparable",
  internal_disk: "setup.diskErrorNotPreparable",
  mac_volume_present: "setup.diskErrorMacVolume",
};

/**
 * macOS only: warns when the storage folder sits on a disk a Mac cannot use
 * well (NTFS is read-only, exFAT/FAT32 have no hard links) and offers to
 * prepare it — after saying plainly that EVERYTHING on it will be erased and
 * having the disk's current name typed back. The server answers
 * `supported: false` anywhere else, and nothing renders.
 */
function DiskPreparation({ target, onPrepared }: { target: string; onPrepared: (mountPoint: string) => void }) {
  const t = useT();
  const [check, setCheck] = useState<{ target: string; data: MacDiskCheck } | null>(null);
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("Movviz");
  const [confirmName, setConfirmName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ name: string; mount: string } | null>(null);
  const nameId = useId();
  const confirmId = useId();
  useEffect(() => {
    if (!target.trim()) return;
    let active = true;
    const timer = setTimeout(() => {
      fetch(`/api/setup/disk?path=${encodeURIComponent(target)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { supported: false }))
        .then((data: MacDiskCheck) => { if (active) setCheck({ target, data }); })
        .catch(() => {});
    }, 500);
    return () => { active = false; clearTimeout(timer); };
  }, [target]);
  const data = check?.target === target ? check.data : null;
  if (done && target.startsWith(done.mount + "/")) return <p className="mt-3 flex items-center gap-2 rounded-xl bg-ok/10 px-3 py-2 text-xs font-semibold text-ok" role="status"><CircleCheck className="h-4 w-4 shrink-0" />{t("setup.diskPrepared", { name: done.name })}</p>;
  if (!data?.supported) return null;
  const volume = data.volume;
  const onExternal = volume ? volume.external : target.startsWith("/Volumes/");
  const noAccess = data.fullDiskAccess === false && onExternal;
  const unsuitable = volume && (volume.verdict === "readonly" || volume.verdict === "limited");
  if (!noAccess && !unsuitable) return null;
  const expected = volume?.volumeName || volume?.wholeDisk || "";
  const format = volume?.solidState ? "APFS" : t("setup.diskFormatHfs");
  const prepare = async () => {
    setBusy(true); setError(null);
    try {
      const response = await fetch("/api/setup/disk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path: target, newName, confirmName }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.mountPoint) { setError(t(DISK_ERROR_KEYS[result.error] ?? "setup.diskErrorGeneric")); return; }
      setDone({ name: newName, mount: result.mountPoint });
      setOpen(false);
      onPrepared(result.mountPoint);
    } catch { setError(t("setup.diskErrorGeneric")); }
    finally { setBusy(false); }
  };
  return <div className="mt-3 space-y-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.07] p-4">
    {noAccess && <div className="flex gap-3">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
      <div>
        <p className="text-sm font-bold text-ink">{t("setup.diskNoAccessTitle")}</p>
        <p className="mt-0.5 text-xs text-ink-soft">{t("setup.diskNoAccessHint")}</p>
      </div>
    </div>}
    {unsuitable && volume && <div className="flex gap-3">
      <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
      <div>
        <p className="text-sm font-bold text-ink">{t(volume.verdict === "readonly" ? "setup.diskReadonlyTitle" : "setup.diskLimitedTitle", { name: expected, format: volume.filesystemName || volume.filesystem })}</p>
        <p className="mt-0.5 text-xs text-ink-soft">{t(volume.verdict === "readonly" ? "setup.diskReadonlyHint" : "setup.diskLimitedHint")}</p>
        {!data.canPrepare && <p className="mt-2 text-xs text-ink-dim">{t("setup.diskCannotPrepare")}</p>}
        {data.canPrepare && !open && <button type="button" onClick={() => { setOpen(true); setConfirmName(""); setError(null); }} className="mt-3 h-9 rounded-xl glass-strong px-4 text-xs font-bold text-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{t("setup.diskPrepare")}</button>}
      </div>
    </div>}
    <AnimatePresence initial={false}>
      {unsuitable && volume && data.canPrepare && open && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
        <div className="space-y-3 rounded-xl border border-down/40 bg-down/10 p-4">
          <p className="flex items-start gap-2 text-sm font-bold text-down"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{t("setup.diskEraseWarning", { name: expected, size: formatBytes(volume.diskSize) })}</p>
          {volume.partitions.length > 0 && <div className="text-xs text-ink-soft">
            <p className="mb-1 font-semibold">{t("setup.diskErasePartitions")}</p>
            <ul className="space-y-0.5">{volume.partitions.map((p, i) => <li key={i} className="flex justify-between gap-3 rounded-lg bg-black/20 px-2 py-1"><span className="truncate">{p.name || t("setup.diskUnnamed")}</span><span className="shrink-0 tabular-nums text-ink-dim">{formatBytes(p.size)}</span></li>)}</ul>
          </div>}
          <p className="text-xs text-ink-soft">{t("setup.diskFormatChoice", { format })}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={nameId} className="mb-1 block text-xs font-semibold text-ink">{t("setup.diskNewName")}</label>
              <input id={nameId} value={newName} maxLength={27} disabled={busy} onChange={(e) => setNewName(e.target.value)} className="h-10 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-ink outline-none focus:border-brand" />
            </div>
            <div>
              <label htmlFor={confirmId} className="mb-1 block text-xs font-semibold text-ink">{t("setup.diskConfirmLabel", { name: expected })}</label>
              <input id={confirmId} value={confirmName} disabled={busy} autoComplete="off" spellCheck={false} onChange={(e) => setConfirmName(e.target.value)} placeholder={expected} className="h-10 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-ink outline-none focus:border-down" />
            </div>
          </div>
          {busy && <p className="flex items-center gap-2 text-xs font-semibold text-ink" role="status"><Loader2 className="h-4 w-4 animate-spin" />{t("setup.diskPreparing")}</p>}
          {error && <p className="text-xs font-semibold text-down" role="alert">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setOpen(false)} className="h-10 rounded-xl glass px-4 text-sm font-semibold text-ink-soft hover:text-ink disabled:opacity-40">{t("common.cancel")}</button>
            <button type="button" disabled={busy || confirmName !== expected || !newName.trim()} onClick={() => void prepare()} className="h-10 rounded-xl bg-down px-4 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-40">{t("setup.diskEraseConfirm")}</button>
          </div>
        </div>
      </motion.div>}
    </AnimatePresence>
  </div>;
}

function SetupLibraryImport() {
  const t = useT();
  const [started, setStarted] = useState(false);
  const [rename, setRename] = useState(false);
  return <StepShell title={t("setup.importTitle")} hint={t("setup.importHint")}>
    <p className="mb-4 text-sm text-ink-soft">{t("setup.importLaterHint")}</p>
    {!started ? <button onClick={() => setStarted(true)} className="h-11 rounded-xl brand-gradient px-5 text-sm font-bold text-white">{t("setup.importNow")}</button> : <div className="space-y-4">
      <IndexationPanel type="movie" autoScan simple />
      <IndexationPanel type="series" autoScan simple />
      <button onClick={() => setRename(!rename)} className="rounded-xl glass px-4 py-3 text-sm font-semibold text-ink-soft">{t("setup.reviewNames")}</button>
      {rename && <RenamePanel />}
    </div>}
  </StepShell>;
}

/** Première installation : ce choix est appliqué avant la fin du wizard,
 * donc avant que les tâches planifiées puissent rechercher des manquants. */
function AutoSearchMissingSetupOption() {
  const t = useT();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings/automation", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (typeof data?.autoSearchMissingEnabled === "boolean") setEnabled(data.autoSearchMissingEnabled);
      });
  }, []);

  const toggle = async () => {
    if (enabled === null || saving) return;
    const previous = enabled;
    const next = !previous;
    setEnabled(next);
    setSaving(true);
    try {
      const response = await fetch("/api/settings/automation", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ autoSearchMissingEnabled: next }),
      });
      if (!response.ok) setEnabled(previous);
    } catch {
      setEnabled(previous);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-5 rounded-2xl glass p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-ink">{t("setup.autoSearchMissingTitle")}</h3>
          <p className="mt-0.5 max-w-xl text-xs text-ink-dim">{t("setup.autoSearchMissingHint")}</p>
        </div>
        <Toggle label={t("setup.autoSearchMissingTitle")} on={enabled === true} disabled={enabled === null || saving} onChange={toggle} />
      </div>
    </div>
  );
}

/**
 * Mandatory first step on a fresh install (or after a factory reset): no
 * account exists yet, so nothing past this point can work — every other
 * settings panel in the wizard (AI, download clients, Plex) calls an
 * admin-only API and silently renders empty/stuck without a session. Reuses
 * /api/auth/register (same endpoint as /login's own registration form) —
 * the very first account created always becomes admin. Skipped entirely for
 * a signed-in user re-running the wizard (see `steps` filter above).
 */
function AccountStep({ onCreated }: { onCreated: () => void }) {
  const t = useT();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [plexDialogOpen, setPlexDialogOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const fieldId = useId();
  // Paquet UGREEN uniquement : consentement explicite, case jamais pré-cochée.
  const consent = usePrivacyConsentInfo();
  const consentNeeded = consent?.required === true;
  const [consentChecked, setConsentChecked] = useState(false);
  const consentBlocked = consentNeeded && !consentChecked;
  const completePlex = useCallback(async () => {
    await resetSwrCache();
    await mutate("/api/auth/me");
    setPlexDialogOpen(false);
    onCreated();
  }, [onCreated]);
  const plexBrowser = async () => {
    setPlexDialogOpen(false);
    if (consentBlocked) { setError(t("legal.consentRequired")); return; }
    const popup = window.open("", "_blank", "width=500,height=600");
    if (!popup || popup.closed) { setError(t("auth.plexPopupBlocked")); return; }
    setBusy(true);
    try {
      // Le premier compte Plex ne se crée qu'une fois le consentement enregistré côté serveur.
      if (consentNeeded) {
        const recorded = await fetch("/api/privacy/consent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ accept: true }) });
        if (!recorded.ok) { popup.close(); setError(t("legal.consentRequired")); return; }
      }
      const response = await fetch("/api/auth/plex/pin", { method: "POST" });
      const pin = await response.json();
      if (!response.ok) { popup.close(); setError(t("auth.plexUnreachable")); return; }
      popup.location.href = pin.authUrl;
      const deadline = Date.now() + 120_000;
      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const poll = await fetch("/api/auth/plex/poll", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: pin.id }) });
        const result = await poll.json();
        if (result.done && result.user) { await completePlex(); return; }
        if (!poll.ok) { setError(t(poll.status === 403 ? "auth.plexNoAccess" : "auth.plexUnreachable")); return; }
      }
      setError(t("auth.plexTimeout"));
    } catch { setError(t("auth.plexUnreachable")); }
    finally { setBusy(false); }
  };

  const submit = async () => {
    if (!username.trim() || !password) return;
    if (consentBlocked) { setError(t("legal.consentRequired")); return; }
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password, ...(consentNeeded ? { privacyConsent: true } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error === "username_taken" ? t("auth.usernameTaken")
          : data.error === "username_too_short" ? t("auth.usernameTooShort")
          : data.error === "password_too_short" ? t("auth.passwordTooShort")
          : data.error === "privacy_consent_required" ? t("legal.consentRequired")
          : t("auth.invalidCredentials")
        );
        return;
      }
      // Bug fix (confirmed live): the login page's resetSwrCache() is
      // revalidate:false by design — it clears every cache entry to
      // undefined and relies on the NEXT page's fresh hook mount to refetch
      // (a real navigation always follows it there). This wizard never
      // navigates away — SetupWizardPageInner's own useCurrentUser() stays
      // mounted across the step change — so clearing "/api/auth/me" left it
      // stuck on `undefined` forever with nothing left to trigger a refetch,
      // which made the loading-guard above spin indefinitely right after
      // account creation. Clear every other per-user cache (same reasoning
      // as the login page: a stale watch status/preferences/etc. must never
      // leak into the session that's about to exist), then explicitly
      // revalidate the one key this very page depends on right now.
      await resetSwrCache();
      await mutate("/api/auth/me");
      onCreated();
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepShell title={t("setup.accountTitle")} hint={t("setup.accountHint")}>
      <div className="space-y-3 rounded-2xl glass p-5">
        <div>
          <label htmlFor={`${fieldId}-user`} className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("auth.username")}</label>
          <input
            id={`${fieldId}-user`}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="h-11 w-full rounded-xl border border-white/8 bg-black/30 px-3 text-sm text-ink outline-none focus:border-brand/40"
            autoComplete="username"
            aria-describedby={`${fieldId}-user-hint`}
            autoFocus
          />
          <p id={`${fieldId}-user-hint`} className="mt-1 text-xs text-ink-dim">{t("setup.usernameRule")}</p>
        </div>
        <div>
          <label htmlFor={`${fieldId}-pass`} className="mb-1.5 block text-xs font-semibold text-ink-soft">{t("auth.password")}</label>
          <div className="relative">
            <input
              id={`${fieldId}-pass`}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              className="h-11 w-full rounded-xl border border-white/8 bg-black/30 pl-3 pr-12 text-sm text-ink outline-none focus:border-brand/40"
              autoComplete="new-password"
              aria-describedby={`${fieldId}-pass-hint`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={t(showPassword ? "setup.hidePassword" : "setup.showPassword")}
              aria-pressed={showPassword}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-xl text-ink-dim ring-focus hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p id={`${fieldId}-pass-hint`} className="mt-1 text-xs text-ink-dim">{t("setup.passwordRule")}</p>
        </div>
        {consentNeeded && <PrivacyConsentField checked={consentChecked} onChange={setConsentChecked} />}
        {error && <p className="text-xs font-semibold text-down">{error}</p>}
        <button
          onClick={submit}
          disabled={busy || !username.trim() || !password || consentBlocked}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl brand-gradient text-sm font-bold text-white disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          {t("auth.createAccount")}
        </button>
        <div className="flex items-center gap-3 py-1"><span className="h-px flex-1 bg-white/8" /><span className="text-xs text-ink-dim">{t("auth.or")}</span><span className="h-px flex-1 bg-white/8" /></div>
        <button onClick={() => { setError(null); setPlexDialogOpen(true); }} disabled={busy || consentBlocked} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl glass-strong text-sm font-bold text-amber disabled:opacity-40"><Play className="h-4 w-4 fill-amber" />{t("auth.loginWithPlex")}</button>
      </div>
      {plexDialogOpen && <PlexLoginDialog onAuthenticated={completePlex} onClose={() => setPlexDialogOpen(false)} onUseBrowser={() => { void plexBrowser(); }} />}
    </StepShell>
  );
}

function LanguageStep() {
  const t = useT();
  const { locale, setLocale } = useI18n();
  const region = useWatchRegion();
  const countryNames = new Intl.DisplayNames([locale], { type: "region" });

  return (
    <StepShell title={t("setup.languageTitle")} hint={t("setup.languageHint")}>
      <div className="grid gap-2 sm:grid-cols-2">
        {LOCALES.map((l) => (
          <button
            key={l}
            onClick={() => setLocale(l)}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors",
              l === locale ? "border-brand/40 bg-brand/12 text-brand-glow" : "border-white/8 bg-black/20 text-ink-soft hover:text-ink"
            )}
          >
            <FlagIcon locale={l} className="h-4 w-6 shrink-0 rounded-[2px]" />
            <span className="flex-1">{LOCALE_META[l].label}</span>
            {l === locale && <Check className="h-4 w-4 text-brand-glow" />}
          </button>
        ))}
      </div>
      <label className="mt-5 block text-sm font-semibold text-ink-soft" htmlFor="setup-country">{t("setup.countryTitle")}</label>
      <p className="mt-1 text-xs text-ink-dim">{t("setup.countryHint")}</p>
      <select id="setup-country" value={region.value} disabled={!region.loaded} onChange={(event) => void region.set(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#121525] px-3 py-3 text-sm text-ink">
        {WATCH_REGION_OPTIONS.map((code) => <option key={code} value={code}>{countryNames.of(code) ?? code}</option>)}
      </select>
      <OriginalLanguageOption locale={locale} />
      <AutoNextEpisodeOption />
    </StepShell>
  );
}

function OriginalLanguageOption({ locale }: { locale: string }) {
  const t = useT();
  const words = ({ fr: ["VOSTFR", "VOST", "SUBFRENCH"], en: ["VOSTEN", "ENGSUB", "SUBENGLISH"], de: ["VOSTDE", "GERSUB", "SUBGERMAN"], it: ["VOSTIT", "ITSUB", "SUBITALIAN"], nl: ["VOSTNL", "NLSUB", "SUBDUTCH"] } as Record<string, string[]>)[locale] ?? ["VOST"];
  const word = words[0];
  const [blocked, setBlocked] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    fetch("/api/settings/release-rules", { cache: "no-store" }).then((r) => r.ok ? r.json() : null)
      .then((data) => { if (Array.isArray(data?.blockedWords)) setBlocked(data.blockedWords); }).catch(() => {});
  }, []);
  const toggle = async () => {
    if (!blocked || saving) return;
    const exists = blocked.some((item) => words.includes(item.toUpperCase()));
    const next = exists ? blocked.filter((item) => !words.includes(item.toUpperCase())) : [...blocked, ...words];
    setSaving(true);
    try {
      const response = await fetch("/api/settings/release-rules", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ blockedWords: next }) });
      if (response.ok) setBlocked(next);
    } finally { setSaving(false); }
  };
  return <div className="mt-5 flex items-start justify-between gap-4 rounded-2xl glass p-4">
    <div><p className="text-sm font-bold text-ink">{t("setup.originalAudioTitle")}</p><p className="mt-1 text-xs text-ink-dim">{t("setup.originalAudioHint", { tag: word })}</p></div>
    <Toggle label={t("setup.originalAudioTitle")} on={!!blocked && !blocked.some((item) => words.includes(item.toUpperCase()))} disabled={!blocked || saving} onChange={toggle} />
  </div>;
}

/** Proposé dans l'assistant, désactivé par défaut : réglage du compte, donc
 *  identique sur toutes les plateformes. */
function AutoNextEpisodeOption() {
  const t = useT();
  const [on, setOn] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    fetch("/api/settings/preferences", { cache: "no-store" }).then((r) => r.ok ? r.json() : null)
      .then((data) => setOn(data?.prefs?.autoNextEpisode === true)).catch(() => setOn(false));
  }, []);
  const toggle = async () => {
    if (on === null || saving) return;
    setSaving(true);
    try {
      const response = await fetch("/api/settings/preferences", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ autoNextEpisode: !on }) });
      if (response.ok) setOn(!on);
    } finally { setSaving(false); }
  };
  return <div className="mt-3 flex items-start justify-between gap-4 rounded-2xl glass p-4">
    <div><p className="text-sm font-bold text-ink">{t("setup.autoNextTitle")}</p><p className="mt-1 text-xs text-ink-dim">{t("setup.autoNextHint")}</p></div>
    <Toggle label={t("setup.autoNextTitle")} on={on === true} disabled={on === null || saving} onChange={toggle} />
  </div>;
}

interface HardwarePreset {
  id: string;
  icon: typeof Tv;
  labelKey: string;
  consequenceKey: string;
  codecScores: { x264: number; x265: number; av1: number };
  maxMovieSizeMb: number | null;
  maxEpisodeSizeMb: number | null;
  maxSeasonSizeMb: number | null;
}

/**
 * Presets only ever write to the SAME existing scoring fields the Qualité
 * settings tab already exposes (releaseRules.codecScores + size caps) — no
 * second scoring engine, just sane starting points for the one that already
 * exists. Provenance is recorded so "Relancer l'assistant" (LOT4.2) can later
 * tell a wizard-set value apart from one the user has since edited by hand.
 */
const HARDWARE_PRESETS: HardwarePreset[] = [
  {
    id: "tv",
    icon: Tv,
    labelKey: "setup.hardwareTv",
    consequenceKey: "setup.hardwareTvConsequence",
    codecScores: { x264: 0, x265: 12, av1: 16 },
    maxMovieSizeMb: null,
    maxEpisodeSizeMb: null,
    maxSeasonSizeMb: null,
  },
  {
    id: "phone",
    icon: Smartphone,
    labelKey: "setup.hardwarePhone",
    consequenceKey: "setup.hardwarePhoneConsequence",
    codecScores: { x264: 0, x265: 14, av1: 20 },
    maxMovieSizeMb: 4096,
    maxEpisodeSizeMb: 1024,
    maxSeasonSizeMb: 8192,
  },
  {
    id: "pc",
    icon: Monitor,
    labelKey: "setup.hardwarePc",
    consequenceKey: "setup.hardwarePcConsequence",
    codecScores: { x264: 0, x265: 8, av1: 14 },
    maxMovieSizeMb: null,
    maxEpisodeSizeMb: null,
    maxSeasonSizeMb: null,
  },
  {
    id: "nas",
    icon: HardDrive,
    labelKey: "setup.hardwareNas",
    consequenceKey: "setup.hardwareNasConsequence",
    codecScores: { x264: 0, x265: 16, av1: 22 },
    maxMovieSizeMb: 8192,
    maxEpisodeSizeMb: 2048,
    maxSeasonSizeMb: 16384,
  },
  {
    id: "server",
    icon: Server,
    labelKey: "setup.hardwareServer",
    consequenceKey: "setup.hardwareServerConsequence",
    codecScores: { x264: 0, x265: 6, av1: 10 },
    maxMovieSizeMb: null,
    maxEpisodeSizeMb: null,
    maxSeasonSizeMb: null,
  },
];

function HardwareStep({ smartMode }: { smartMode: boolean }) {
  const t = useT();
  const [selected, setSelected] = useState<HardwarePreset | null>(null);
  const [applied, setApplied] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [locked, setLocked] = useState<Set<WizardTrackedField>>(new Set());

  useEffect(() => {
    if (!smartMode) return;
    fetch("/api/setup/wizard-provenance", { cache: "no-store" })
      .then((r) => r.json())
      .then((prov: Record<string, "wizard" | "manual">) => {
        setLocked(new Set(Object.entries(prov).filter(([, v]) => v === "manual").map(([k]) => k as WizardTrackedField)));
      });
  }, [smartMode]);

  const apply = async (override?: HardwarePreset) => {
    const preset = override ?? selected;
    if (!preset) return;
    setApplying(true);
    try {
      const patch: Record<string, unknown> = { source: "wizard" };

      // Smart re-optimization: a field the user has since edited by hand in
      // the Qualité settings tab is never silently overwritten here — only
      // fields still carrying "wizard" provenance (or never touched at all)
      // get the new preset's value.
      const codecKeys = ["codecScores.x264", "codecScores.x265", "codecScores.av1"] as const;
      if (!smartMode || codecKeys.some((k) => !locked.has(k))) {
        if (!smartMode) {
          patch.codecScores = preset.codecScores;
        } else {
          const current = await fetch("/api/settings/release-rules", { cache: "no-store" }).then((r) => r.json());
          patch.codecScores = {
            x264: locked.has("codecScores.x264") ? current.codecScores.x264 : preset.codecScores.x264,
            x265: locked.has("codecScores.x265") ? current.codecScores.x265 : preset.codecScores.x265,
            av1: locked.has("codecScores.av1") ? current.codecScores.av1 : preset.codecScores.av1,
          };
        }
      }
      if (!smartMode || !locked.has("maxMovieSizeMb")) patch.maxMovieSizeMb = preset.maxMovieSizeMb;
      if (!smartMode || !locked.has("maxEpisodeSizeMb")) patch.maxEpisodeSizeMb = preset.maxEpisodeSizeMb;
      if (!smartMode || !locked.has("maxSeasonSizeMb")) patch.maxSeasonSizeMb = preset.maxSeasonSizeMb;

      await fetch("/api/settings/release-rules", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      setApplied(preset.id);
    } finally {
      setApplying(false);
    }
  };

  return (
    <StepShell title={t("setup.hardwareTitle")} hint={smartMode ? t("setup.hardwareSmartHint") : t("setup.hardwareHint")}>
      <div className="grid gap-2 sm:grid-cols-3">
        {HARDWARE_PRESETS.map((p) => {
          const Icon = p.icon;
          const active = selected?.id === p.id;
          return (
            <button
              key={p.id}
              // Première installation : choisir applique tout de suite. En optimisation
              // intelligente, on confirme d'abord (des valeurs existent déjà).
              onClick={() => { setSelected(p); setApplied(null); if (!smartMode) void apply(p); }}
              aria-pressed={active}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border px-4 py-4 text-sm font-semibold transition-colors",
                active ? "border-brand/40 bg-brand/12 text-brand-glow" : "border-white/8 bg-black/20 text-ink-soft hover:text-ink"
              )}
            >
              <Icon className="h-5 w-5" />
              {t(p.labelKey)}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="mt-4 rounded-xl border border-brand/25 bg-brand/8 p-4">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-glow" />
            <p className="text-sm text-ink-soft">{t(selected.consequenceKey)}</p>
          </div>
          <button
            onClick={() => void apply()}
            disabled={applying || applied === selected.id}
            className="mt-3 flex h-9 items-center gap-2 rounded-xl brand-gradient px-4 text-xs font-bold text-white disabled:opacity-60"
          >
            {applying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : applied === selected.id ? <Check className="h-3.5 w-3.5" /> : null}
            {applied === selected.id ? t("setup.hardwareApplied") : t("setup.hardwareApply")}
          </button>
        </div>
      )}
    </StepShell>
  );
}

const DEVICE_ICON: Record<DeviceType, React.ElementType> = {
  tv4k: Tv,
  smartphone: Smartphone,
  tablet: Tablet,
  pc: Monitor,
  console: Gamepad2,
  remoteServer: Server,
};

/**
 * LOT7 — purely-descriptive personalization question:
 * which devices the household watches on (multi-select, stored via
 * devicePreferences.ts — no auto-selection logic wired to it yet, see LOT6
 * `versions[]` for the data a future version would use).
 */
function PersonalizationStep() {
  const t = useT();
  const [devices, setDevices] = useState<Set<DeviceType>>(new Set());

  useEffect(() => {
    fetch("/api/setup/device-preferences", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setDevices(new Set(d.devices ?? [])));
  }, []);

  const toggleDevice = (id: DeviceType) => {
    const next = new Set(devices);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setDevices(next);
    fetch("/api/setup/device-preferences", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ devices: [...next] }),
    });
  };

  return (
    <StepShell title={t("setup.personalizationTitle")} hint={t("setup.personalizationHint")}>
      <div className="space-y-6">
        <div>
          <p className="mb-2 text-sm font-semibold text-ink">{t("setup.devicesQuestion")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DEVICE_TYPES.map((id) => {
              const Icon = DEVICE_ICON[id];
              const active = devices.has(id);
              return (
                <button
                  key={id}
                  onClick={() => toggleDevice(id)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border px-4 py-4 text-sm font-semibold transition-colors",
                    active ? "border-brand/40 bg-brand/12 text-brand-glow" : "border-white/8 bg-black/20 text-ink-soft hover:text-ink"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {t(`setup.devices.${id}`)}
                  {active && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </StepShell>
  );
}

function TmdbStep() {
  const t = useT();
  const [isDefault, setIsDefault] = useState(true);
  const [mode, setMode] = useState<"default" | "own">("default");
  const [key, setKey] = useState("");
  const [saving, setSaving] = useState(false);

  const check = () =>
    fetch("/api/metadata/key", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setIsDefault(d.isDefault);
        setMode(d.isDefault ? "default" : "own");
      });

  useEffect(() => { check(); }, []);

  const save = async () => {
    if (!key.trim()) return;
    setSaving(true);
    try {
      await fetch("/api/metadata/key", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ apiKey: key.trim() }),
      });
      setKey("");
      await check();
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepShell title={t("setup.tmdbTitle")} hint={t("setup.tmdbHint")}>
      <div className="rounded-2xl glass p-5">
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          <button
            onClick={() => setMode("default")}
            className={cn(
              "rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors",
              mode === "default" ? "border-brand/40 bg-brand/12 text-brand-glow" : "border-white/8 bg-black/20 text-ink-soft hover:text-ink"
            )}
          >
            {t("setup.tmdbUseDefault")}
            <p className="mt-0.5 text-xs font-normal text-ink-dim">{t("setup.tmdbUseDefaultHint")}</p>
          </button>
          <button
            onClick={() => setMode("own")}
            className={cn(
              "rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors",
              mode === "own" ? "border-brand/40 bg-brand/12 text-brand-glow" : "border-white/8 bg-black/20 text-ink-soft hover:text-ink"
            )}
          >
            {t("setup.tmdbUseOwn")}
            <p className="mt-0.5 text-xs font-normal text-ink-dim">{t("setup.tmdbUseOwnHint")}</p>
          </button>
        </div>

        {mode === "default" ? (
          <div className="flex items-center gap-2 rounded-xl border border-ok/25 bg-ok/12 px-3 py-2 text-sm font-semibold text-ok">
            <Check className="h-4 w-4" /> {t("setup.tmdbDefaultActive")}
          </div>
        ) : (
          <>
            {!isDefault && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-ok/25 bg-ok/12 px-3 py-2 text-sm font-semibold text-ok">
                <Check className="h-4 w-4" /> {t("setup.tmdbConfigured")}
              </div>
            )}
            <div className="flex gap-2">
              <input
                value={key}
                onChange={(e) => setKey(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && save()}
                placeholder={t("discover.tmdbKeyPlaceholder")}
                autoComplete="off"
                className="h-11 flex-1 rounded-xl border border-white/8 bg-black/30 px-3 text-sm text-ink outline-none focus:border-brand/40"
              />
              <button
                onClick={save}
                disabled={saving || !key.trim()}
                className="flex h-11 items-center gap-2 rounded-xl brand-gradient px-5 text-sm font-bold text-white disabled:opacity-40"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t("discover.saveKey")}
              </button>
            </div>
            <a
              href="https://www.themoviedb.org/settings/api"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-glow hover:underline"
            >
              {t("setup.tmdbGetKey")} <ExternalLink className="h-3 w-3" />
            </a>
          </>
        )}
      </div>
    </StepShell>
  );
}

function TvdbStep() {
  const t = useT();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [key, setKey] = useState("");
  const [saving, setSaving] = useState(false);

  const check = () =>
    fetch("/api/metadata/tvdb", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setConfigured(d.configured));

  useEffect(() => { check(); }, []);

  const save = async () => {
    if (!key.trim()) return;
    setSaving(true);
    try {
      await fetch("/api/metadata/tvdb", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ apiKey: key.trim() }),
      });
      setKey("");
      await check();
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepShell title={t("setup.tvdbTitle")} hint={t("setup.tvdbHint")}>
      <div className="rounded-2xl glass p-5">
        {configured && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-ok/25 bg-ok/12 px-3 py-2 text-sm font-semibold text-ok">
            <Check className="h-4 w-4" /> {t("metadata.tvdbConfigured")}
          </div>
        )}
        <div className="flex gap-2">
          <input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && save()}
            placeholder={t("metadata.tvdbKeyPlaceholder")}
            autoComplete="off"
            className="h-11 flex-1 rounded-xl border border-white/8 bg-black/30 px-3 text-sm text-ink outline-none focus:border-brand/40"
          />
          <button
            onClick={save}
            disabled={saving || !key.trim()}
            className="flex h-11 items-center gap-2 rounded-xl brand-gradient px-5 text-sm font-bold text-white disabled:opacity-40"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : t("discover.saveKey")}
          </button>
        </div>
        <a
          href="https://thetvdb.com/api-information"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-glow hover:underline"
        >
          {t("setup.tvdbGetKey")} <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </StepShell>
  );
}
