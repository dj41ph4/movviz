"use client";

import { useState } from "react";
import useSWR from "swr";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";
import { useT } from "@/i18n/provider";
import type { UserPrefs } from "@/lib/userPrefs/store";

export function EdgeAudioModeSetting() {
  const t = useT();
  const { data, mutate } = useSWR<{ prefs: UserPrefs }>("/api/settings/preferences");
  const [saving, setSaving] = useState(false);
  const forced = data?.prefs.forceAacOnEdge !== false;

  const toggle = async () => {
    setSaving(true);
    try {
      await mutate(async () => {
        const response = await fetch("/api/settings/preferences", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ forceAacOnEdge: !forced }),
        });
        if (!response.ok) throw new Error("Unable to save audio mode");
        return response.json();
      }, { revalidate: false });
    } catch {
      toast("error", t("player.edgeAudioSaveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/8 pt-4">
      <div>
        <p className="text-sm font-semibold text-ink">{t("player.edgeAudioMode")}</p>
        <p className="text-xs text-ink-dim">{t("player.edgeAudioModeHint")}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="text-xs font-semibold text-ink-soft">
          {forced ? t("player.edgeAudioForced") : t("player.edgeAudioNormal")}
        </span>
        <Toggle label={t("player.edgeAudioMode")} on={forced} disabled={!data || saving} onChange={() => void toggle()} />
      </div>
    </div>
  );
}
