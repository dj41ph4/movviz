"use client";

import useSWR from "swr";
import { useT } from "@/i18n/provider";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { Download, Loader2, RotateCcw } from "lucide-react";
import { startSystemUpdate, useSystemUpdate } from "@/lib/updates/useSystemUpdate";
import { updateFailureText, updateStepText } from "@/lib/updates/updateText";
import type { WindowsUpdateProgress } from "@/lib/updates/windowsUpdateService";
import { toast } from "@/components/ui/Toast";

interface UpdateCheck {
  updateAvailable: boolean;
  latestVersion: string | null;
  platform: string;
  /** True for Windows and a native Linux (systemd) install — false for
   *  Docker (also reports platform "linux" but has no systemd to restart it
   *  and an ephemeral/image-managed filesystem, see isNativeLinuxInstall()
   *  server-side) and any other platform without a real one-click path. */
  oneClickSupported: boolean;
  progress?: WindowsUpdateProgress;
}

/**
 * Bottom-left pill on the dashboard, admin-only: one click downloads the
 * latest release and applies it. The state is shared with the sidebar and the
 * settings page (see useSystemUpdate), which reload the page once the new
 * version answers.
 */
export function UpdateAvailableBanner() {
  const t = useT();
  const user = useCurrentUser();
  const isAdmin = user?.role === "admin";
  const { data } = useSWR<UpdateCheck>(isAdmin ? "/api/system/update" : null, {
    refreshInterval: 6 * 60 * 60 * 1000,
  });
  const { step, failure } = useSystemUpdate(data);

  if (!isAdmin || !data?.updateAvailable || !data.oneClickSupported) return null;

  const start = async () => {
    const failed = await startSystemUpdate(data.latestVersion ?? undefined);
    if (failed) toast("error", updateFailureText(t, failed));
  };

  return (
    <div className="fixed bottom-20 left-4 right-4 z-40 flex flex-wrap items-center gap-3 rounded-xl glass-strong px-4 py-3 shadow-2xl lg:bottom-4 lg:left-[264px] lg:right-auto lg:max-w-md">
      {step ? (
        <>
          <Loader2 aria-hidden className="h-4 w-4 shrink-0 animate-spin text-brand-glow" />
          <span aria-live="polite" className="text-sm font-semibold tabular-nums text-ink">{updateStepText(t, step)}</span>
        </>
      ) : (
        <>
          {failure ? <RotateCcw aria-hidden className="h-4 w-4 shrink-0 text-warn" /> : <Download aria-hidden className="h-4 w-4 shrink-0 text-brand-glow" />}
          <span className="min-w-0 flex-1 text-sm font-semibold text-ink">
            {failure ? updateFailureText(t, failure) : t("update.available", { version: data.latestVersion ?? "" })}
          </span>
          <button onClick={start} className="shrink-0 rounded-lg brand-gradient px-3 py-1.5 text-xs font-bold text-white ring-focus">
            {failure ? t("update.failedRetry") : t("update.clickToUpdate")}
          </button>
        </>
      )}
    </div>
  );
}
