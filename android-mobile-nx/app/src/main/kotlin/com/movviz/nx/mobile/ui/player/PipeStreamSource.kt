package com.movviz.nx.mobile.ui.player

import androidx.media3.common.C
import androidx.media3.exoplayer.upstream.DefaultLoadErrorHandlingPolicy
import androidx.media3.exoplayer.upstream.LoadErrorHandlingPolicy

/**
 * Flux ffmpeg du serveur (remux / conversion) : un MP4 fragmenté écrit en
 * tuyau, sans longueur ni durée. Pour un tel flux, Media3 suppose un direct
 * et, à la moindre coupure de lecture réseau, recharge l'URL depuis l'octet 0
 * en ramenant la position à 0 — sans jamais signaler d'erreur
 * (ProgressiveMediaPeriod.configureRetry / maybeStartDeferredRetry). L'URL
 * redémarrant ffmpeg à son point de départ, l'épisode repartait du début.
 *
 * Aucune reprise interne : la coupure remonte en erreur réseau au lecteur, qui
 * redemande le flux au serveur à la position réellement atteinte (`seekTo`).
 */
internal object PipeStreamLoadErrorPolicy : DefaultLoadErrorHandlingPolicy() {
    override fun getRetryDelayMsFor(loadErrorInfo: LoadErrorHandlingPolicy.LoadErrorInfo): Long = C.TIME_UNSET
}

/** Fin de flux ffmpeg plus tôt que ça avant la fin connue = flux coupé, pas fin d'épisode. */
internal const val PIPE_EARLY_END_MARGIN_MS = 60_000L

/** Lecture réussie au-delà de laquelle une nouvelle coupure retrouve tout son budget de reprises. */
internal const val NETWORK_RETRY_BUDGET_RESET_MS = 60_000L

/** Fin de flux ffmpeg survenue bien avant la fin réelle du titre ? */
internal fun isPrematurePipeEnd(positionMs: Long, durationMs: Long): Boolean =
    durationMs > 0L && positionMs < durationMs - PIPE_EARLY_END_MARGIN_MS

/** Nouveau budget de reprises si la lecture a avancé depuis la dernière reprise. */
internal fun networkRetriesAfterProgress(retryCount: Int, lastRetryPositionMs: Long, positionMs: Long): Int =
    if (retryCount > 0 && positionMs - lastRetryPositionMs >= NETWORK_RETRY_BUDGET_RESET_MS) 0 else retryCount

/** Le remux ffmpeg du serveur copie cette piste telle quelle (même règle que remuxSession.ts). */
internal fun remuxCopiesAudio(codec: String?): Boolean {
    val c = codec?.lowercase() ?: return false
    return !c.contains("eac3") && c != "ec-3" && listOf("aac", "mp4a", "mp3").any { c.contains(it) }
}
