"use client";

import Link from "next/link";
import { Download, Loader2, RotateCcw } from "lucide-react";
import type { WindowsUpdateProgress } from "@/lib/updates/windowsUpdateService";

export interface SidebarUpdateInfo {
  latestVersion: string | null;
  updateAvailable: boolean;
  platform: string;
  oneClickSupported?: boolean;
  releaseUrl?: string;
  progress?: WindowsUpdateProgress;
}

export interface SidebarReleaseFooterProps {
  version: string;
  collapsed: boolean;
  updateInfo?: SidebarUpdateInfo;
  installing: boolean;
  /** Reason of the last failed attempt: the button then offers another one. */
  failure?: string;
  onInstall: () => void;
  labels: { currentVersion: string; available: string; availableShort: string; install: string; inProgress: string; retry: string; upToDate: string };
}

/** True only when `latest` is strictly newer than the running version. A cached answer from before the
 *  last deployment can still claim an update that is in fact older (1.27.0 offered to a 1.27.1). */
export function isNewerVersion(latest: string | null | undefined, current: string): boolean {
  if (!latest) return false;
  const a = latest.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const b = current.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}

/** Always below the profile, independent of the continuous navigation list. */
export function SidebarReleaseFooter({ version, collapsed, updateInfo, installing, failure, onInstall, labels }: SidebarReleaseFooterProps) {
  const available = !!updateInfo?.updateAvailable && isNewerVersion(updateInfo.latestVersion, version);
  const oneClick = updateInfo?.oneClickSupported ?? updateInfo?.platform === "win32";
  const actionLabel = installing ? labels.inProgress : !oneClick ? labels.available : failure ? labels.retry : labels.install;
  const actionClass = `flex min-h-11 items-center justify-center rounded-lg py-1.5 ring-focus text-xs font-bold leading-tight ${collapsed ? "w-full" : "gap-2 px-2"} ${oneClick ? "brand-gradient text-white disabled:opacity-70" : "bg-brand/10 text-brand-glow hover:bg-brand/15"}`;
  return (
    <div className="mt-2 flex shrink-0 flex-col gap-1 border-t border-white/10 pt-2">
      <Link href="/settings?tab=about" title={labels.currentVersion} aria-label={labels.currentVersion}
        className={`flex min-h-7 items-center justify-center rounded-lg ring-focus text-ink-dim hover:bg-white/5 hover:text-ink-soft ${collapsed ? "text-[9px]" : "gap-2 text-[11px]"}`}>
        {!collapsed && <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok/70" />}
        {collapsed ? `v${version}` : `Movviz v${version}`}
      </Link>
      {available && (oneClick
        ? <button type="button" onClick={onInstall} disabled={installing} title={!installing && failure ? failure : actionLabel} aria-label={actionLabel} className={actionClass}>
            {installing ? <Loader2 aria-hidden className="h-4 w-4 shrink-0 animate-spin" /> : failure ? <RotateCcw aria-hidden className="h-4 w-4 shrink-0" /> : <Download aria-hidden className="h-4 w-4 shrink-0" />}
            {!collapsed && <span className="min-w-0 truncate">{actionLabel}</span>}
          </button>
        : <Link href="/settings?tab=about" title={actionLabel} aria-label={actionLabel} className={actionClass}>
            <Download aria-hidden className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="min-w-0 text-center">{labels.availableShort}</span>}
          </Link>)}
      {!collapsed && available && !installing && failure && <p role="status" className="px-1 pt-1 text-center text-[11px] font-medium leading-snug text-warn">{failure}</p>}
      {!collapsed && updateInfo?.releaseUrl && !available && <span className="text-center text-[10px] font-medium text-ok">{labels.upToDate}</span>}
    </div>
  );
}
