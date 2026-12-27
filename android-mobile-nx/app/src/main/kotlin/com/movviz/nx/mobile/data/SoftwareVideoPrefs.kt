package com.movviz.nx.mobile.data

import android.app.ActivityManager
import android.content.Context
import com.movviz.nx.mobile.BuildConfig

/**
 * Mémoire propre à CET appareil : tient-il la 4K décodée par son processeur ?
 * Évite de refaire subir une image saccadée à chaque film. Un film nettement trop
 * lent, deux films un peu trop lents, ou une application tuée en plein essai, et la 4K logicielle n'est plus tentée
 * jusqu'à la prochaine version de l'application.
 */
object SoftwareVideoPrefs {
    private const val FILE = "movviz_software_video"
    private const val KEY_VERSION = "version"
    private const val KEY_FAILURES = "failures_4k"
    private const val KEY_RUNNING = "running_4k"
    private const val KEY_KILLED = "killed_4k"
    private const val MAX_FAILURES = 2
    private const val MIN_FREE_MEMORY = 600L * 1024 * 1024

    private fun prefs(context: Context) = context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE).also {
        if (it.getInt(KEY_VERSION, 0) != BuildConfig.VERSION_CODE) it.edit().clear().putInt(KEY_VERSION, BuildConfig.VERSION_CODE).commit()
    }

    /** [onlyOption] : ni version 1080p ni serveur pour prendre le relais. Une image saccadée vaut
     *  alors mieux qu'un écran d'erreur ; seule la mémoire peut encore l'interdire. */
    fun heavyAllowed(context: Context, onlyOption: Boolean = false): Boolean {
        val p = prefs(context)
        if (p.getBoolean(KEY_RUNNING, false)) p.edit().putBoolean(KEY_KILLED, true).putBoolean(KEY_RUNNING, false).commit()
        if (p.getBoolean(KEY_KILLED, false)) return false
        if (!onlyOption && p.getInt(KEY_FAILURES, 0) >= MAX_FAILURES) return false
        val memory = ActivityManager.MemoryInfo()
        (context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(memory)
        return !memory.lowMemory && memory.availMem >= MIN_FREE_MEMORY
    }

    /** Écrit tout de suite : la valeur doit survivre à une application tuée. */
    fun setRunning(context: Context, running: Boolean) {
        val p = prefs(context)
        if (p.getBoolean(KEY_RUNNING, false) != running) p.edit().putBoolean(KEY_RUNNING, running).commit()
    }

    /** [clearly] : la plupart des images arrivaient trop tard, inutile de réessayer au film suivant. */
    fun recordTooSlow(context: Context, clearly: Boolean = false) {
        val p = prefs(context)
        p.edit().putInt(KEY_FAILURES, if (clearly) MAX_FAILURES else p.getInt(KEY_FAILURES, 0) + 1).putBoolean(KEY_RUNNING, false).commit()
    }
}
