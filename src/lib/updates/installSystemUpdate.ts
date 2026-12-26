/** What the person sees while the update runs. */
export interface SystemUpdateStep {
  phase: "starting" | "downloading" | "installing" | "restarting";
  percent?: number;
}

/** `code` names the reason (translated by the interface), `message` keeps the
 *  technical detail. `restored`: a working Movviz is still in place. */
export type SystemUpdateError = Error & { code?: string; restored?: boolean };

interface Progress {
  status?: string;
  version?: string;
  error?: string;
  code?: string;
  restored?: boolean;
  percent?: number;
  updatedAt?: string;
}

type OnStep = (step: SystemUpdateStep) => void;

const MINUTE = 60_000;
/** Stopping, swapping, starting and, if needed, going back takes a few minutes. */
const SILENCE_LIMIT = 12 * MINUTE;

function updateError(message: string, code?: string, restored?: boolean): SystemUpdateError {
  return Object.assign(new Error(message), { code, restored });
}

/** Shared by manual buttons and the opt-in automatic trigger. Success means
 * the requested version actually answers, not merely that a job was queued. */
export async function installSystemUpdate(automatic = false, onStep: OnStep = () => {}): Promise<void> {
  onStep({ phase: "starting" });
  const response = await fetch("/api/system/update", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ automatic }), signal: AbortSignal.timeout(45_000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw updateError(result.error ?? `HTTP ${response.status}`, result.error);
  if (!result.accepted) {
    // Native Linux/macOS: the server swapped its files and exits; its service
    // manager respawns it. Reload once the new version answers.
    if (result.success && typeof result.version === "string") {
      onStep({ phase: "restarting" });
      await reloadWhenRunning(result.version);
    }
    return;
  }
  const startedAt = Date.now();
  // `previous` is the server's own date of the last known state: comparing it
  // with this browser's clock would hide an error whenever the two differ.
  const isCurrent = "previous" in result
    ? (progress: Progress) => progress.updatedAt !== result.previous
    : (progress: Progress) => Date.parse(progress.updatedAt ?? "") >= startedAt - 1000;
  await followSystemUpdate(result.version, isCurrent, onStep);
}

/** Also used alone, to pick an update up again after a page reload. */
export async function followSystemUpdate(version: string, isCurrent: (progress: Progress) => boolean, onStep: OnStep): Promise<void> {
  const deadline = Date.now() + 40 * MINUTE;
  let lastAnswer = Date.now();
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    let failure: Progress | undefined;
    try {
      const response = await fetch("/api/system/update?progress=1", { cache: "no-store", signal: AbortSignal.timeout(5000) });
      lastAnswer = Date.now();
      const progress: Progress = response.ok ? await response.json() : {};
      const mine = progress.version === version;
      if (mine && progress.status === "error" && isCurrent(progress)) failure = progress;
      // A refused answer (session closed meanwhile) must not hide the end.
      if (failure || !response.ok || (mine && progress.status === "complete")) {
        if (await isRunning(version)) {
          window.location.reload();
          return;
        }
      }
      if (!failure) onStep(stepOf(mine && isCurrent(progress) ? progress : {}));
    } catch {
      // The web service is expected to be offline while it is replaced.
      if (!failure) onStep({ phase: "restarting" });
    }
    if (failure) throw updateError(failure.error || "update_failed", failure.code, failure.restored);
    if (Date.now() - lastAnswer > SILENCE_LIMIT) throw updateError("No answer from the Movviz service", "server_unreachable");
  }
  throw updateError("update_timeout: check MovvizUpdater setup logs", "update_timeout");
}

function stepOf(progress: Progress): SystemUpdateStep {
  if (progress.status === "downloading") return { phase: "downloading", percent: progress.percent };
  if (progress.status === "installing") return { phase: "installing" };
  if (progress.status === "verifying" || progress.status === "complete") return { phase: "restarting" };
  return { phase: "starting" };
}

async function isRunning(version: string): Promise<boolean> {
  try {
    const health = await fetch("/api/healthz", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const running = await health.json();
    return health.ok && running.ok && running.version === version;
  } catch { return false; }
}

async function reloadWhenRunning(version: string): Promise<void> {
  const deadline = Date.now() + 5 * MINUTE;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    if (await isRunning(version)) {
      window.location.reload();
      return;
    }
  }
}
