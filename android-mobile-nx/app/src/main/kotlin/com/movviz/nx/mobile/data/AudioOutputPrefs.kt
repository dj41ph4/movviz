package com.movviz.nx.mobile.data

import android.content.Context

/**
 * Réglage propre à CET appareil (il dépend de l'ampli branché dessus, donc
 * jamais partagé avec les autres plateformes) : envoyer le son tel quel à
 * l'ampli ou à la TV en HDMI (passthrough : DTS, Dolby…). Activé par défaut,
 * y compris après une mise à jour. Lu de façon synchrone au lancement du
 * lecteur, d'où les SharedPreferences plutôt que DataStore.
 */
object AudioOutputPrefs {
    private const val FILE = "movviz_audio_output"
    private const val KEY_PASSTHROUGH = "passthrough_enabled"

    fun passthroughEnabled(context: Context): Boolean =
        context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)
            .getBoolean(KEY_PASSTHROUGH, true)

    fun setPassthroughEnabled(context: Context, enabled: Boolean) {
        context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_PASSTHROUGH, enabled).apply()
    }
}
