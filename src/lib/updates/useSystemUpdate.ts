"use client";

import { useEffect, useSyncExternalStore } from "react";
import { followSystemUpdate, installSystemUpdate, type SystemUpdateError, type SystemUpdateStep } from "./installSystemUpdate";
import type { WindowsUpdateProgress } from "./windowsUpdateService";

export interface SystemUpdateFailure {
  code: string;
  detail: string;
  restored: boolean;
  version?: string;
}

interface SystemUpdateState {
  /** Set while an update runs. */
  step: SystemUpdateStep | null;
  /** Set until the next attempt once one has failed. */
  failure: SystemUpdateFailure | null;
}

/** Reasons for which nothing proves that a working Movviz is still there. */
const UNREACHABLE = ["server_unreachable", "update_timeout"];
/** The automatic mode stepping aside is not an event to announce. */
const DECLINED = ["auto_update_disabled", "previous_attempt_failed"];

const IDLE: SystemUpdateState = { step: null, failure: null };
/** An update older than this can no longer be running. */
const STALE_AFTER = 45 * 60_000;

// One update per computer: the sidebar, the banner and the settings page show
// the same state, whichever button started it.
let state = IDLE;
const listeners = new Set<() => void>();

function setState(next: SystemUpdateState) {
  state = next;
  for (const listener of listeners) listener();
}

/** Resolves to the failure to announce, null when there is nothing to say. */
async function run(version: string | undefined, job: (onStep: (step: SystemUpdateStep) => void) => Promise<void>): Promise<SystemUpdateFailure | null> {
  if (state.step) return null;
  setState({ step: { phase: "starting" }, failure: null });
  try {
    await job((step) => setState({ step, failure: null }));
    setState(IDLE);
    return null;
  } catch (cause) {
    const error = cause as SystemUpdateError;
    if (DECLINED.includes(error.code ?? "")) {
      setState(IDLE);
      return null;
    }
    const failure = { code: error.code ?? "install_failed", detail: error.message ?? "", restored: error.restored ?? !UNREACHABLE.includes(error.code ?? ""), version };
    setState({ step: null, failure });
    return failure;
  }
}

export function startSystemUpdate(version?: string, automatic = false): Promise<SystemUpdateFailure | null> {
  return run(version, (onStep) => installSystemUpdate(automatic, onStep));
}

/** After a reload: shows an update that is still running, or the last refusal
 *  of the version on offer, instead of a silent "Install" button. */
function adopt(progress: WindowsUpdateProgress | undefined, latestVersion: string | null | undefined) {
  if (!progress?.version || state.step || state.failure) return;
  const { version, status, updatedAt } = progress;
  if (["queued", "downloading", "installing", "verifying"].includes(status) && Date.now() - Date.parse(updatedAt ?? "") < STALE_AFTER) {
    void run(version, (onStep) => followSystemUpdate(version, () => true, onStep));
  } else if (status === "error" && version === latestVersion) {
    setState({ step: null, failure: { code: progress.code ?? "install_failed", detail: progress.error ?? "", restored: progress.restored !== false, version } });
  }
}

export function useSystemUpdate(info?: { progress?: WindowsUpdateProgress; latestVersion?: string | null }): SystemUpdateState {
  const current = useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => state,
    () => IDLE,
  );
  const progress = info?.progress;
  const latestVersion = info?.latestVersion;
  useEffect(() => { adopt(progress, latestVersion); }, [progress, latestVersion]);
  return current;
}
