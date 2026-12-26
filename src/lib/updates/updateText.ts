import type { SystemUpdateStep } from "./installSystemUpdate";
import type { SystemUpdateFailure } from "./useSystemUpdate";

type Translate = (key: string, params?: Record<string, string | number>) => string;

const REASONS = new Set([
  "download_failed", "checksum_mismatch", "file_in_use", "service_blocked", "start_failed", "interrupted", "installer_timeout",
  "payload_incomplete", "install_failed", "update_service_unavailable", "server_unreachable", "update_timeout", "no_installer", "no_release",
]);

export function updateStepText(t: Translate, step: SystemUpdateStep): string {
  switch (step.phase) {
    case "downloading": return step.percent ? t("update.stepDownloadingPercent", { percent: step.percent }) : t("update.stepDownloading");
    case "installing": return t("update.stepInstalling");
    case "restarting": return t("update.stepRestarting");
    default: return t("update.stepStarting");
  }
}

export function updateFailureText(t: Translate, failure: SystemUpdateFailure): string {
  return t(`update.failedReason.${REASONS.has(failure.code) ? failure.code : "install_failed"}`);
}
