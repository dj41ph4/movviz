"use client";

import { Download, RotateCcw, TriangleAlert } from "lucide-react";
import { useT } from "@/i18n/provider";
import type { SystemUpdateStep } from "@/lib/updates/installSystemUpdate";
import type { SystemUpdateFailure } from "@/lib/updates/useSystemUpdate";
import { updateFailureText, updateStepText } from "@/lib/updates/updateText";

const ORDER = ["starting", "downloading", "installing", "restarting"] as const;

/** Update in progress: the real step, and the real percentage while downloading. */
export function SystemUpdateProgress({ step }: { step: SystemUpdateStep }) {
  const t = useT();
  const reached = ORDER.indexOf(step.phase);
  const label = updateStepText(t, step);
  return (
    <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={step.phase === "downloading" ? step.percent ?? 0 : undefined}
        className="mb-3 flex gap-1.5"
      >
        {ORDER.slice(1).map((phase, index) => {
          const position = index + 1;
          const done = position < reached;
          const active = position === reached;
          return (
            <span key={phase} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <span
                className={`block h-full rounded-full brand-gradient transition-[width] duration-500 ease-out ${active && phase !== "downloading" ? "animate-pulse motion-reduce:animate-none" : ""}`}
                style={{ width: done ? "100%" : !active ? "0%" : phase === "downloading" ? `${Math.max(4, step.percent ?? 0)}%` : "100%" }}
              />
            </span>
          );
        })}
      </div>
      <p aria-live="polite" className="text-sm font-semibold tabular-nums text-ink">{label}</p>
      <p className="mt-1 text-sm text-ink-dim">{t("update.stepHint")}</p>
    </div>
  );
}

/** What happened, whether Movviz still works, and what can be done about it. */
export function SystemUpdateFailed({ failure, onRetry, downloadUrl }: { failure: SystemUpdateFailure; onRetry: () => void; downloadUrl?: string | null }) {
  const t = useT();
  return (
    <div role="alert" className="mt-4 rounded-xl border border-warn/30 bg-warn/[0.06] p-4">
      <p className="flex items-start gap-2 text-sm font-bold text-ink">
        <TriangleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
        {failure.version ? t("update.failedTitle", { version: failure.version }) : t("update.failedReason.install_failed")}
      </p>
      <p className="mt-1.5 text-sm text-ink-soft">{updateFailureText(t, failure)}</p>
      {failure.restored && <p className="mt-1 text-sm text-ink-dim">{t("update.failedKept")}</p>}
      {failure.detail && failure.detail !== failure.code && (
        <p className="mt-2 select-text break-words font-mono text-[11px] leading-relaxed text-ink-dim">{failure.detail}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={onRetry} className="flex min-h-11 items-center gap-2 rounded-xl brand-gradient px-4 text-sm font-bold text-white ring-focus sm:min-h-10">
          <RotateCcw aria-hidden className="h-4 w-4" /> {t("update.failedRetry")}
        </button>
        {downloadUrl && (
          <a href={downloadUrl} className="flex min-h-11 items-center gap-2 rounded-xl glass-strong px-4 text-sm font-semibold text-ink-soft ring-focus transition-colors hover:text-ink sm:min-h-10">
            <Download aria-hidden className="h-4 w-4" /> {t("update.failedInstaller")}
          </a>
        )}
      </div>
    </div>
  );
}
