package com.movviz.tv.ui.player

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.view.KeyEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.focusGroup
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.tv.foundation.lazy.list.TvLazyColumn
import androidx.tv.foundation.lazy.list.items
import androidx.tv.foundation.lazy.list.itemsIndexed
import androidx.tv.foundation.lazy.list.rememberTvLazyListState
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.Surface
import androidx.tv.material3.Text
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.Format
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.datasource.HttpDataSource
import androidx.media3.datasource.okhttp.OkHttpDataSource
import androidx.media3.datasource.cache.CacheDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.audio.AudioCapabilities
import androidx.media3.common.util.Util
import androidx.media3.exoplayer.analytics.AnalyticsListener
import androidx.media3.exoplayer.audio.AudioSink
import androidx.media3.exoplayer.audio.DefaultAudioSink
import androidx.media3.exoplayer.mediacodec.MediaCodecUtil
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.exoplayer.source.ProgressiveMediaSource
import android.graphics.Typeface
import androidx.media3.ui.CaptionStyleCompat
import androidx.media3.ui.PlayerView
import com.movviz.tv.data.ApiResult
import com.movviz.tv.ui.theme.MovvizTheme
import com.movviz.tv.data.MovvizRepository
import com.movviz.tv.data.PlaybackPrefs
import com.movviz.tv.data.StreamAudioTrackDto
import com.movviz.tv.data.UserPrefsDto
import com.movviz.tv.ui.theme.MovvizBrand
import com.movviz.tv.ui.theme.MovvizBrand2
import com.movviz.tv.ui.theme.MovvizBrand3
import com.movviz.tv.ui.theme.MovvizBrandGlow
import com.movviz.tv.ui.theme.MovvizDown
import com.movviz.tv.ui.theme.MovvizIconCheck
import com.movviz.tv.ui.theme.MovvizIconForward
import com.movviz.tv.ui.theme.MovvizIconMusicNote
import com.movviz.tv.ui.theme.MovvizIconPause
import com.movviz.tv.ui.theme.MovvizIconPlay
import com.movviz.tv.ui.theme.MovvizIconRewind
import com.movviz.tv.ui.theme.MovvizIconSkipNext
import com.movviz.tv.ui.theme.MovvizIconSkipPrev
import com.movviz.tv.ui.theme.MovvizInk
import com.movviz.tv.ui.theme.MovvizInkDim
import com.movviz.tv.ui.theme.MovvizInkSoft
import com.movviz.tv.ui.theme.MovvizSurface
import com.movviz.tv.ui.theme.MovvizTvTheme
import com.movviz.tv.ui.theme.AnimatedLogo
import com.movviz.tv.ui.theme.tvFocusLift
import com.movviz.tv.ui.theme.tvPointerClick
import com.movviz.tv.ui.theme.withTvPrefetchDisabled
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.tv.material3.Icon
import kotlinx.coroutines.async
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val EXTRA_BASE_URL = "extra_base_url"
private const val EXTRA_TYPE = "extra_type"
private const val EXTRA_TMDB_ID = "extra_tmdb_id"
private const val EXTRA_TITLE = "extra_title"
private const val EXTRA_KEYS = "extra_keys"
private const val EXTRA_LABELS = "extra_labels"
private const val EXTRA_SEASONS = "extra_seasons"
private const val EXTRA_EPISODES = "extra_episodes"
private const val EXTRA_START_FROM_BEGINNING = "extra_start_from_beginning"
private const val EXTRA_RESUME_MS = "extra_resume_ms"
private const val EXTRA_INDEX = "extra_index"
private const val EXTRA_POSTER_PATH = "extra_poster_path"
private const val EXTRA_LOCAL_KEYS = "extra_local_keys"
private const val EXTRA_PROFILE_ID = "extra_profile_id"
// Épisode et position réellement en cours, sauvegardés quand Android met le
// lecteur de côté (touche Accueil, autre app) : une app tuée en arrière-plan
// ou un écran recréé repart de là, jamais de l'épisode du lancement.
private const val STATE_INDEX = "state_index"
private const val STATE_POSITION_MS = "state_position_ms"

/**
 * Une seule Activity dédiée à la lecture, quel que soit le contenu (film ou
 * épisode de série) — la "file de lecture" (queue) est toujours une liste,
 * même à un seul élément pour un film : ça unifie tout le code
 * suivant/précédent/reprise au lieu de dupliquer une branche film et une
 * branche série. Passer d'un épisode à un autre se fait EN PLACE (même
 * instance d'Activity, juste un nouveau MediaItem sur le même ExoPlayer) —
 * pas de redémarrage d'Activity, donc pas de flash noir entre deux épisodes.
 */
class PlayerActivity : ComponentActivity() {
    // Les vraies télécommandes Android TV envoient des KEYCODE_MEDIA_* dédiés
    // (play/pause/avance/recul/suivant/précédent) en plus du D-pad — ils
    // n'appartiennent à aucun bouton Compose à l'écran donc ne remontent
    // jamais via onPreviewKeyEvent des contrôles ; il faut les intercepter au
    // niveau Activity. Le composable enregistre son gestionnaire ici une fois
    // monté (voir PlayerScreen → onRegisterMediaKeyHandler).
    private var mediaKeyHandler: ((Int) -> Boolean)? = null
    // Activity owns lifecycle while PlayerScreen owns ExoPlayer: pause on
    // Home/app-switch without converting the item into a completed view.
    private var lifecyclePauseHandler: (() -> Unit)? = null
    // Épisode courant de la file et sa position, lus à l'instant de la sauvegarde.
    private var playbackSnapshot: (() -> Pair<Int, Long>)? = null

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        playbackSnapshot?.invoke()?.let { (index, positionMs) ->
            outState.putInt(STATE_INDEX, index)
            outState.putLong(STATE_POSITION_MS, positionMs)
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (isMediaKey(keyCode)) {
            // Touche maintenue : Lecture/Pause basculait en boucle, et Suivant
            // enchaînait les épisodes en marquant chacun « vu ». Seuls
            // l'avance et le recul se répètent.
            if ((event?.repeatCount ?: 0) > 0 && !isRepeatableMediaKey(keyCode)) return true
            if (mediaKeyHandler?.invoke(keyCode) == true) return true
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val baseUrl = intent.getStringExtra(EXTRA_BASE_URL) ?: run { finish(); return }
        val keys = intent.getStringArrayListExtra(EXTRA_KEYS)?.takeIf { it.isNotEmpty() } ?: run { finish(); return }
        val localKeys = intent.getStringArrayListExtra(EXTRA_LOCAL_KEYS) ?: arrayListOf()
        val labels = intent.getStringArrayListExtra(EXTRA_LABELS) ?: arrayListOf()
        val seasons = intent.getIntArrayExtra(EXTRA_SEASONS) ?: IntArray(keys.size) { -1 }
        val episodes = intent.getIntArrayExtra(EXTRA_EPISODES) ?: IntArray(keys.size) { -1 }
        val restoredIndex = savedInstanceState?.getInt(STATE_INDEX, -1)?.takeIf { it in keys.indices }
        val startIndex = restoredIndex ?: intent.getIntExtra(EXTRA_INDEX, 0).coerceIn(0, keys.size - 1)
val mainTitle = intent.getStringExtra(EXTRA_TITLE) ?: ""
        val type = intent.getStringExtra(EXTRA_TYPE) ?: "movie"
        val tmdbId = intent.getIntExtra(EXTRA_TMDB_ID, 0)
        val startFromBeginning = restoredIndex == null && intent.getBooleanExtra(EXTRA_START_FROM_BEGINNING, false)
        // Position annoncée par le bouton « Reprendre à … » : elle vient de la
        // même source que le libellé, jamais recalculée autrement.
        // Écran recréé : la position sauvegardée, sinon celle du serveur.
        val explicitResumeMs = if (restoredIndex != null) savedInstanceState.getLong(STATE_POSITION_MS, -1L).takeIf { it > 0L }
            else intent.getLongExtra(EXTRA_RESUME_MS, -1L).takeIf { it > 0L }
        val posterPath = intent.getStringExtra(EXTRA_POSTER_PATH)
        val profileId = intent.getStringExtra(EXTRA_PROFILE_ID) ?: "anonymous"

        val queue = keys.indices.map { i ->
            QueueItem(
                ratingKey = keys[i],
                label = labels.getOrNull(i)?.takeIf { it.isNotBlank() },
                seasonNumber = seasons.getOrElse(i) { -1 },
                episodeNumber = episodes.getOrElse(i) { -1 },
                localKey = localKeys.getOrNull(i)?.takeIf { it.isNotBlank() },
            )
        }

        setContent {
            MovvizTvTheme {
                Box(modifier = Modifier.fillMaxSize().background(Color.Black)) {
PlayerScreen(
                        baseUrl = baseUrl,
                        mainTitle = mainTitle,
                        type = type,
                        tmdbId = tmdbId,
                        profileId = profileId,
                        queue = queue,
                        startIndex = startIndex,
                        startFromBeginning = startFromBeginning,
                        explicitResumeMs = explicitResumeMs,
                        posterPath = posterPath,
                        onExit = { finish() },
                        onRegisterMediaKeyHandler = { handler -> mediaKeyHandler = handler },
                        onRegisterLifecyclePauseHandler = { handler -> lifecyclePauseHandler = handler },
                        onRegisterPlaybackSnapshot = { snapshot -> playbackSnapshot = snapshot },
                    )
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        com.movviz.tv.connect.ConnectService.activityStarted(this)
    }

    override fun onStop() {
        lifecyclePauseHandler?.invoke()
        com.movviz.tv.connect.ConnectService.activityStopped(this)
        super.onStop()
    }

    override fun onResume() {
        super.onResume()
        if ((application as com.movviz.tv.MovvizTvApplication).screenSleepTracker.hasPendingWake()) {
            startActivity(Intent(this, com.movviz.tv.MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP))
            finish()
        }
    }

    override fun onDestroy() {
        mediaKeyHandler = null
        lifecyclePauseHandler = null
        super.onDestroy()
    }

    companion object {
        /** Construit l'intent de lecture — un seul film = queue à un élément. */
        fun forMovie(context: Context, baseUrl: String, ratingKey: String, tmdbId: Int, title: String): Intent =
            forQueue(context, baseUrl, "movie", tmdbId, title, listOf(QueueItem(ratingKey, null, -1, -1)), 0)

fun forQueue(
            context: Context,
            baseUrl: String,
            type: String,
            tmdbId: Int,
            title: String,
            queue: List<QueueItem>,
            startIndex: Int,
            startFromBeginning: Boolean = false,
            posterPath: String? = null,
            profileId: String? = null,
            resumeMs: Long? = null,
        ): Intent = Intent(context, PlayerActivity::class.java).apply {
            putExtra(EXTRA_BASE_URL, baseUrl)
            putExtra(EXTRA_TYPE, type)
            putExtra(EXTRA_TMDB_ID, tmdbId)
            putExtra(EXTRA_TITLE, title)
            putStringArrayListExtra(EXTRA_KEYS, ArrayList(queue.map { it.ratingKey }))
            putStringArrayListExtra(EXTRA_LABELS, ArrayList(queue.map { it.label ?: "" }))
            putExtra(EXTRA_SEASONS, queue.map { it.seasonNumber }.toIntArray())
            putExtra(EXTRA_EPISODES, queue.map { it.episodeNumber }.toIntArray())
            putExtra(EXTRA_INDEX, startIndex)
            putExtra(EXTRA_START_FROM_BEGINNING, startFromBeginning)
            resumeMs?.takeIf { it > 0L }?.let { putExtra(EXTRA_RESUME_MS, it) }
            putExtra(EXTRA_POSTER_PATH, posterPath)
            profileId?.let { putExtra(EXTRA_PROFILE_ID, it) }
            putStringArrayListExtra(EXTRA_LOCAL_KEYS, ArrayList(queue.map { it.localKey ?: "" }))
        }
    }
}

/** Hauteur vidéo réellement décodée (ExoPlayer) → même palier que côté
 *  bibliothèque (resolutionLabelForCatalog, CatalogScreen.kt) : 4K/1080p/
 *  720p, sinon la hauteur brute. Reflète un éventuel transcodage à la
 *  volée, jamais la résolution du fichier source. */
private fun resolutionLabelFor(height: Int): String? = when {
    height <= 0 -> null
    height >= 2000 -> "4K"
    height >= 1000 -> "1080p"
    height >= 700 -> "720p"
    else -> "${height}p"
}

data class QueueItem(
    val ratingKey: String,
    val label: String?,
    val seasonNumber: Int,
    val episodeNumber: Int,
    /** Movie library id, or series id for an episode; null keeps Plex path. */
    val localKey: String? = null,
)

private fun isMediaKey(keyCode: Int): Boolean = keyCode in intArrayOf(
    KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
    KeyEvent.KEYCODE_MEDIA_PLAY,
    KeyEvent.KEYCODE_MEDIA_PAUSE,
    KeyEvent.KEYCODE_MEDIA_STOP,
    KeyEvent.KEYCODE_MEDIA_FAST_FORWARD,
    KeyEvent.KEYCODE_MEDIA_REWIND,
    KeyEvent.KEYCODE_MEDIA_NEXT,
    KeyEvent.KEYCODE_MEDIA_PREVIOUS,
    // Télécommandes qui portent ces touches dédiées (Sony, Philips, Fire TV…).
    KeyEvent.KEYCODE_MEDIA_SKIP_FORWARD,
    KeyEvent.KEYCODE_MEDIA_SKIP_BACKWARD,
    KeyEvent.KEYCODE_MEDIA_STEP_FORWARD,
    KeyEvent.KEYCODE_MEDIA_STEP_BACKWARD,
    KeyEvent.KEYCODE_CAPTIONS,
    KeyEvent.KEYCODE_MEDIA_AUDIO_TRACK,
    KeyEvent.KEYCODE_INFO,
)

private fun isRepeatableMediaKey(keyCode: Int): Boolean = keyCode in intArrayOf(
    KeyEvent.KEYCODE_MEDIA_FAST_FORWARD,
    KeyEvent.KEYCODE_MEDIA_REWIND,
    KeyEvent.KEYCODE_MEDIA_SKIP_FORWARD,
    KeyEvent.KEYCODE_MEDIA_SKIP_BACKWARD,
    KeyEvent.KEYCODE_MEDIA_STEP_FORWARD,
    KeyEvent.KEYCODE_MEDIA_STEP_BACKWARD,
)

private const val TAG = "MovvizPlayer"
/** « Vous regardez toujours ? » : épisodes enchaînés seuls, sans aucune
 *  touche de télécommande, avant de demander (comme Netflix). */
private const val STILL_WATCHING_AFTER_EPISODES = 2
/** Sans générique connu : « Épisode suivant » sur les dernières secondes. */
private const val NEXT_FALLBACK_MS = 45_000L
private const val SEEK_STEP_MS = 10_000L
/** Silence après le dernier appui ⏩/⏪ avant le vrai saut d'une rafale. */
private const val SEEK_COMMIT_DELAY_MS = 700L

/** Cumul d'une rafale : « +40s », « −1:20 ». */
private fun formatSeekShift(shiftMs: Long): String {
    val sign = if (shiftMs < 0) "−" else "+"
    val total = kotlin.math.abs(shiftMs) / 1_000L
    return if (total < 60) "$sign${total}s" else "$sign${total / 60}:${"%02d".format(total % 60)}"
}
private const val CONTROLS_TIMEOUT_MS = 5_000L
private const val PROGRESS_REPORT_INTERVAL_MS = 10_000L
private const val MAX_NETWORK_AUTO_RETRIES = 2
private const val NETWORK_RETRY_DELAY_MS = 2_000L
private const val TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w342"

/** Catégories d'erreur de lecture — déterminent le message et si un retry
 *  automatique/manuel a un sens (ré-essayer un codec non supporté ne
 *  changera jamais rien, contrairement à un pépin réseau transitoire). */
private enum class PlayerErrorKind { NETWORK, AUTH, NOT_FOUND, UNSUPPORTED, UNKNOWN }

private val NETWORK_ERROR_CODES = intArrayOf(
    PlaybackException.ERROR_CODE_IO_UNSPECIFIED,
    PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED,
    PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_TIMEOUT,
    PlaybackException.ERROR_CODE_IO_INVALID_HTTP_CONTENT_TYPE,
    PlaybackException.ERROR_CODE_IO_READ_POSITION_OUT_OF_RANGE,
    PlaybackException.ERROR_CODE_TIMEOUT,
)

private val UNSUPPORTED_ERROR_CODES = intArrayOf(
    PlaybackException.ERROR_CODE_DECODER_INIT_FAILED,
    PlaybackException.ERROR_CODE_DECODER_QUERY_FAILED,
    PlaybackException.ERROR_CODE_DECODING_FAILED,
    PlaybackException.ERROR_CODE_DECODING_FORMAT_EXCEEDS_CAPABILITIES,
    PlaybackException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED,
    PlaybackException.ERROR_CODE_PARSING_CONTAINER_MALFORMED,
    PlaybackException.ERROR_CODE_PARSING_MANIFEST_MALFORMED,
    PlaybackException.ERROR_CODE_PARSING_CONTAINER_UNSUPPORTED,
    PlaybackException.ERROR_CODE_PARSING_MANIFEST_UNSUPPORTED,
)

private fun classifyError(error: PlaybackException): PlayerErrorKind {
    if (error.errorCode == PlaybackException.ERROR_CODE_IO_BAD_HTTP_STATUS) {
        val httpCode = (error.cause as? HttpDataSource.InvalidResponseCodeException)?.responseCode
        return when (httpCode) {
            401, 403 -> PlayerErrorKind.AUTH
            404 -> PlayerErrorKind.NOT_FOUND
            else -> PlayerErrorKind.NETWORK
        }
    }
    if (error.errorCode == PlaybackException.ERROR_CODE_IO_FILE_NOT_FOUND) return PlayerErrorKind.NOT_FOUND
    if (error.errorCode in NETWORK_ERROR_CODES) return PlayerErrorKind.NETWORK
    if (error.errorCode in UNSUPPORTED_ERROR_CODES) return PlayerErrorKind.UNSUPPORTED
    return PlayerErrorKind.UNKNOWN
}

/** Code HTTP d'une erreur de source (502, 404…), ou null si l'erreur n'en porte pas. */
private fun httpStatusOf(error: PlaybackException?): Int? {
    var cause: Throwable? = error
    repeat(6) {
        (cause as? HttpDataSource.InvalidResponseCodeException)?.let { return it.responseCode }
        cause = cause?.cause ?: return null
    }
    return null
}

private fun messageFor(kind: PlayerErrorKind): String = when (kind) {
    PlayerErrorKind.NETWORK -> "Connexion au serveur perdue."
    PlayerErrorKind.AUTH -> "Session expirée — reconnecte-toi depuis l'accueil."
    PlayerErrorKind.NOT_FOUND -> "Ce fichier n'est plus disponible sur le serveur."
    PlayerErrorKind.UNSUPPORTED -> "Ce format vidéo n'est pas pris en charge par cet appareil."
    PlayerErrorKind.UNKNOWN -> "Lecture impossible."
}

/** MIME vidéo ExoPlayer d'après le codec rapporté par Plex (streamInfo) —
 *  sert uniquement à la pré-décision du niveau de lecture (voir
 *  hasPlatformVideoDecoder). */
private fun videoMimeType(codec: String?): String? = when {
    codec == null -> null
    codec.contains("h264") || codec.contains("avc") -> MimeTypes.VIDEO_H264
    codec.contains("hevc") || codec.contains("h265") || codec.contains("hev1") || codec.contains("hvc1") -> MimeTypes.VIDEO_H265
    codec.contains("av1") || codec.contains("av01") -> MimeTypes.VIDEO_AV1
    codec.contains("vp9") || codec.contains("vp09") -> MimeTypes.VIDEO_VP9
    codec.contains("vp8") -> MimeTypes.VIDEO_VP8
    codec.contains("mpeg4") || codec.contains("mp4v") -> MimeTypes.VIDEO_MP4V
    codec.contains("mpeg2") -> MimeTypes.VIDEO_MPEG2
    else -> null
}

/** MIME audio ExoPlayer d'après le codec rapporté par Plex (streamInfo) —
 *  sert uniquement à la pré-décision du niveau de lecture. null = codec
 *  inconnu/PM (PCM…) → toujours traité comme décodable. */
private fun audioMimeType(codec: String?): String? = when {
    codec == null -> null
    codec.contains("aac") || codec.contains("mp4a") -> MimeTypes.AUDIO_AAC
    codec.contains("mp3") || codec.contains("mpga") || codec.contains("mpeg") -> MimeTypes.AUDIO_MPEG
    codec.contains("ac3") || codec.contains("ac-3") -> MimeTypes.AUDIO_AC3
    codec.contains("eac3") || codec.contains("ec-3") || codec.contains("e-ac3") -> MimeTypes.AUDIO_E_AC3
    codec.contains("dts") || codec.contains("dca") -> if (codec.contains("hd")) MimeTypes.AUDIO_DTS_HD else MimeTypes.AUDIO_DTS
    codec.contains("truehd") || codec.contains("mlp") -> MimeTypes.AUDIO_TRUEHD
    codec.contains("opus") -> MimeTypes.AUDIO_OPUS
    codec.contains("flac") -> MimeTypes.AUDIO_FLAC
    codec.contains("vorbis") -> MimeTypes.AUDIO_VORBIS
    else -> null
}

/** Ce boîtier possède-t-il un décodeur audio pour ce codec ? DÉTECTION
 *  RÉELLE, jamais de présomption : MediaCodecUtil interroge MediaCodecList
 *  du dispositif (la même API qu'ExoPlayer utilise pour choisir ses
 *  décodeurs) — un boîtier qui déclare DTS/TrueHD/E-AC3 passe le test et
 *  joue en direct-play, un autre qui ne les a pas bascule au repli 1
 *  (vidéo copiée en bitstream, seul le son est ré-encodé) au lieu
 *  d'essuyer une erreur de décodage. Un codec inconnu ou une erreur
 *  d'interrogation renvoie true : on laisse ExoPlayer décider
 *  (comportement historique). */
private fun hasPlatformAudioDecoder(mimeType: String?): Boolean {
    if (mimeType == null) return true
    return try {
        MediaCodecUtil.getDecoderInfos(mimeType, false, false).isNotEmpty()
    } catch (_: Exception) {
        true
    }
}

/** Réglage « Son direct vers l'ampli » coupé : le lecteur ne voit que la sortie
 *  PCM (son décodé par le boîtier), jamais le passthrough HDMI. Contexte non transmis
 *  au DefaultAudioSink exprès : avec un contexte, Media3 relit les capacités réelles
 *  de la sortie HDMI et remplacerait ce choix. */
private fun pcmOnlyRenderersFactory(context: Context): DefaultRenderersFactory =
    object : DefaultRenderersFactory(context) {
        override fun buildAudioSink(
            context: Context,
            enableFloatOutput: Boolean,
            enableAudioTrackPlaybackParams: Boolean,
        ): AudioSink = DefaultAudioSink.Builder()
            .setAudioCapabilities(AudioCapabilities.DEFAULT_AUDIO_CAPABILITIES)
            .setEnableFloatOutput(enableFloatOutput)
            .setEnableAudioTrackPlaybackParams(enableAudioTrackPlaybackParams)
            .build()
    }

/** L'ampli ou la TV branché(e) en HDMI accepte-t-il ce son tel quel ?
 *  Un boîtier sans décodeur DTS (Chromecast avec Google TV…) relié à un
 *  ampli DTS envoie le DTS en bitstream : rien à convertir. Même calcul
 *  qu'ExoPlayer au moment de jouer (AudioCapabilities de Media3, DTS-HD et
 *  DTS:X ramenés au cœur DTS si l'ampli n'accepte que le DTS) : si ce test
 *  dit oui, le lecteur fera bien le passthrough. Toute erreur renvoie false,
 *  c'est-à-dire le comportement d'avant (conversion du son). */
private fun hasAudioPassthrough(context: Context, mimeType: String?, channels: Int): Boolean {
    if (mimeType == null) return false
    return try {
        val format = Format.Builder()
            .setSampleMimeType(mimeType)
            .apply { if (channels > 0) setChannelCount(channels) }
            .build()
        AudioCapabilities.getCapabilities(context, AudioAttributes.DEFAULT, null)
            .isPassthroughPlaybackSupported(format, AudioAttributes.DEFAULT)
    } catch (_: Exception) {
        false
    }
}

/** Un décodeur vidéo existe-t-il sur ce boîtier ? MediaCodecUtil ne voit que
 *  les décodeurs plateforme (le logiciel FFmpeg ne sert qu'à l'audio) : un
 *  codec vidéo absent du boîtier (AV1 sur un vieux boîtier, VP9…) ne peut
 *  JAMAIS être décodé — le direct-play ET le repli audio-seul (même vidéo
 *  copiée en bitstream) échoueraient tous deux à coup sûr. Autant partir
 *  directement au transcodage complet au lieu d'essuyer deux erreurs à
 *  l'écran. Un codec inconnu ou une erreur d'interrogation renvoie true :
 *  on laisse ExoPlayer décider (comportement historique inchangé). */
private fun hasPlatformVideoDecoder(mimeType: String?): Boolean {
    if (mimeType == null) return true
    return try {
        MediaCodecUtil.getDecoderInfos(mimeType, false, false).isNotEmpty()
    } catch (_: Exception) {
        true
    }
}

@Composable
private fun PlayerScreen(
    baseUrl: String,
    mainTitle: String,
    type: String,
    tmdbId: Int,
    profileId: String,
    queue: List<QueueItem>,
    startIndex: Int,
    startFromBeginning: Boolean,
    explicitResumeMs: Long? = null,
    posterPath: String? = null,
    onExit: () -> Unit,
    onRegisterMediaKeyHandler: (((Int) -> Boolean) -> Unit)? = null,
    onRegisterLifecyclePauseHandler: (((() -> Unit) -> Unit))? = null,
    onRegisterPlaybackSnapshot: (((() -> Pair<Int, Long>) -> Unit))? = null,
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val scope = rememberCoroutineScope()
    val repository = remember(baseUrl) { MovvizRepository(baseUrl) }
    val playbackPrefs = remember(baseUrl, profileId) { PlaybackPrefs(context, baseUrl, profileId) }
    // Lu une fois à l'ouverture du lecteur (Paramètres → Lecture) : activé par défaut.
    val passthroughEnabled = remember { com.movviz.tv.data.AudioOutputPrefs.passthroughEnabled(context) }
    // Réglages de compte partagés avec le web/Samsung/autres clients : langue du
    // profil (drapeaux), langue audio préférée, sous-titres automatiques. Chargés
    // une fois ; un échec réseau laisse les défauts (rien d'automatique).
    var accountPrefs by remember { mutableStateOf<UserPrefsDto?>(null) }
    var accountPrefsLoaded by remember { mutableStateOf(false) }
    LaunchedEffect(repository) {
        accountPrefs = (repository.preferences() as? ApiResult.Success)?.data
        accountPrefsLoaded = true
    }

    val view = androidx.compose.ui.platform.LocalView.current

    var currentIndex by remember { mutableStateOf(startIndex) }
    val current = queue[currentIndex]
    val hasNext = currentIndex < queue.size - 1
    val hasPrev = currentIndex > 0

    var showControls by remember { mutableStateOf(true) }
    var isPlaying by remember { mutableStateOf(true) }
    // Anti-veille tant que la lecture est DEMANDÉE (isPlaying suit
    // playWhenReady, donc reste vrai pendant un re-buffering : un long
    // chargement sur serveur distant ne laisse pas la TV s'endormir en plein
    // film). En pause, le flag est relâché : l'économiseur et la mise en
    // veille du téléviseur reprennent leur délai normal, comme avec Plex.
    DisposableEffect(isPlaying) {
        view.keepScreenOn = isPlaying
        onDispose { view.keepScreenOn = false }
    }
    var loading by remember { mutableStateOf(true) }
    // Dernière exception ExoPlayer — sert uniquement aux détails techniques
    // de l'écran d'erreur (code ExoPlayer + codecs de la source) ; le
    // fallback direct → transcode, lui, se décide dans onPlayerError.
    var lastError by remember { mutableStateOf<PlaybackException?>(null) }
    // A joué au moins une image pour cet item — distingue le chargement
    // initial (voile plein écran + texte) d'un simple re-buffering réseau en
    // cours de lecture (indicateur discret, la dernière image reste visible
    // au lieu de figer l'écran sans aucun retour visuel).
    var hasRenderedFrame by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var errorKind by remember { mutableStateOf<PlayerErrorKind?>(null) }
    var networkRetryCount by remember { mutableStateOf(0) }
    // Position de la dernière reprise réseau : une coupure isolée toutes les
    // vingt minutes ne doit pas épuiser le budget d'un épisode entier.
    var lastNetworkRetryPosMs by remember { mutableStateOf(0L) }
    var showAudioDialog by remember { mutableStateOf(false) }
    // Son envoyé tel quel à l'ampli (true) ou décodé par l'appareil (false) ; null tant que rien ne joue.
    var audioPassthroughActive by remember { mutableStateOf<Boolean?>(null) }
    var showSubtitleDialog by remember { mutableStateOf(false) }
    // Épisodes enchaînés automatiquement depuis la dernière touche. Au seuil,
    // l'épisode suivant est chargé EN PAUSE derrière la question : sans
    // réponse, rien ne joue et l'écran n'est plus maintenu allumé
    // (keepScreenOn suit isPlaying) — la mise en veille de la TV reprend.
    var autoAdvancesWithoutInput by remember { mutableStateOf(0) }
    var stillWatchingPrompt by remember { mutableStateOf(false) }
    var tracksVersion by remember { mutableStateOf(0) } // force la recomposition des dialogues pistes
    var subtitlePreferenceAppliedFor by remember { mutableStateOf<String?>(null) }
    // Indicateur flottant centré quand on seek — feedback visuel immédiat
    // comme Netflix : un "+10s" ou "−10s" en overlay semi-transparent qui
    // apparaît/disparaît en fondu, sans obscurcir l'image.
    var seekIndicator by remember { mutableStateOf<String?>(null) }
    // Avance / recul GROUPÉS : chaque appui déplace une cible en attente et
    // un seul vrai saut part SEEK_COMMIT_DELAY_MS après le dernier. En flux
    // transcodé, chaque saut relance un flux serveur — une rafale de ⏩
    // relançait autant de transcodages et finissait en erreur de lecture
    // (constaté sur émulateur). Remis à zéro par tout vrai saut / chargement.
    var pendingSeekTarget by remember { mutableStateOf<Long?>(null) }
    var pendingSeekOrigin by remember { mutableStateOf<Long?>(null) }
    var pendingSeekToken by remember { mutableIntStateOf(0) }
    // Panneau "Épisode suivant" en fin d'épisode — visible ~45s avant la fin,
    // même comportement que Netflix : carte avec libellé, compte à rebours
    // et bouton "⏭". Toujours visible, pas dans l'overlay auto-masquant.
    // Repli direct-play → transcodage serveur, en deux niveaux : 1 = ffmpeg
    // audio seul (vidéo copiée en bitstream, seul le son est ré-encodé —
    // x264/x265 passent presque partout, inutile de ré-encoder l'image),
    // 2 = transcodage complet HLS h264/aac, vraiment en dernier recours
    // (boîtier qui ne décode même pas la vidéo copiée, ex. AV1). Chaque
    // niveau n'est tenté qu'une fois par item (pas de boucle si le
    // transcodage échoue aussi), déclenché dès qu'ExoPlayer signale un
    // format/codec non décodable nativement par ce boîtier. Le serveur a
    // déjà toute la logique copy/ré-encodage (voir /api/stream/{ratingKey}/
    // transcode) — le client se contente de basculer d'URL et de reprendre
    // à la même position.
    var fallbackLevel by remember { mutableStateOf(0) }
    var hasActuallyPlayed by remember { mutableStateOf(false) }
    var pausedAfterPlayback by remember { mutableStateOf(false) }
    var lastResumeAtMs by remember { mutableStateOf(0L) }
    var resumeDirectRetryUsed by remember { mutableStateOf(false) }
    var fallbackNotice by remember { mutableStateOf<String?>(null) }
    // Repli "audio-seul" niveau 1 : remux ffmpeg local au serveur quand
    // disponible (voir MovvizRepository.ffmpegRemuxUrl), sinon repli sur le
    // transcode Plex DASH historique. audioStreamId suit la piste réellement
    // sélectionnée pour que le remux ré-encode la bonne piste audio.
    var level1FfmpegAvailable by remember { mutableStateOf(false) }
    var level1AudioStreamId by remember { mutableStateOf<String?>(null) }
    // Titre sans liaison Plex : la route ffmpeg se demande avec l'id Movviz (film, ou « série:s1e2 »).
    var level1RemuxKey by remember { mutableStateOf<String?>(null) }
    // Pistes audio du titre selon le serveur, comme le menu du desktop : un flux
    // remuxé ou transcodé ne contient qu'une seule piste, le lecteur ne peut donc
    // pas être la source de la liste.
    var serverAudioStreams by remember { mutableStateOf<List<StreamAudioTrackDto>>(emptyList()) }
    var chosenAudioStreamId by remember { mutableStateOf<String?>(null) }
    fun activeAudioStreamId(): String? = chosenAudioStreamId
        ?: preferredServerAudioTrack(
            serverAudioStreams,
            accountPrefs?.preferredAudioLanguage?.takeIf { it.isNotBlank() && it != "auto" } ?: (accountPrefs?.locale ?: "fr").lowercase(),
        )?.id
        ?: level1AudioStreamId
    // Timeline virtuelle du flux ffmpeg (niveau 1) : c'est un MP4 fragmenté en
    // tuyau, sans durée ni index. ExoPlayer affiche donc 0:00, ne peut pas
    // avancer ni reculer, et sa position repart de zéro à chaque démarrage
    // décalé. La position affichée = décalage de départ + position ExoPlayer,
    // la durée vient de streamInfo, et se déplacer = redemander le flux au
    // serveur à la nouvelle position.
    var remuxActive by remember { mutableStateOf(false) }
    var remuxBaseMs by remember { mutableStateOf(0L) }
    var remuxDurationMs by remember { mutableStateOf(0L) }
    // Markers intro/credits venus du backend Movviz (via streamInfo — ZÉRO
    // appel Plex ici). Associés au ratingKey courant : changement d'épisode
    // → nouveau StreamInfo → anciens markers remplacés intégralement.
    var markers by remember(current.ratingKey) { mutableStateOf<List<com.movviz.tv.data.PlaybackMarkerDto>>(emptyList()) }
    var activeMarker by remember { mutableStateOf<com.movviz.tv.data.PlaybackMarkerDto?>(null) }
    var playbackSessionId by remember(current.ratingKey) { mutableStateOf<String?>(null) }
    var heartbeatSequence by remember(current.ratingKey) { mutableStateOf(0L) }
    // Explicitly completing an item (natural end, Next, or leaving during
    // credits) must survive Activity disposal. The old session would
    // otherwise be stopped a moment later and re-create a stale resume entry.
    var completeCurrentOnDispose by remember { mutableStateOf(false) }

    val upstream = remember { OkHttpDataSource.Factory(com.movviz.tv.data.ApiClient.streamingHttpClient()) }
    // Flux ffmpeg en tuyau : ni cache disque (le même octet n'y désigne pas la
    // même image d'une session à l'autre), ni reprise interne qui le relirait
    // depuis le début — voir PipeStreamLoadErrorPolicy.
    val pipeSourceFactory = remember(upstream) {
        ProgressiveMediaSource.Factory(upstream).setLoadErrorHandlingPolicy(PipeStreamLoadErrorPolicy)
    }
    val exoPlayer = remember {
        val dataSourceFactory = CacheDataSource.Factory()
            .setCache((context.applicationContext as com.movviz.tv.MovvizTvApplication).videoCache())
            .setUpstreamDataSourceFactory(upstream)
            .setFlags(CacheDataSource.FLAG_IGNORE_CACHE_ON_ERROR)
        val mediaSourceFactory = DefaultMediaSourceFactory(context).setDataSourceFactory(dataSourceFactory)
        // Tampon plus large pour absorber les pointes d'un serveur Plex/NAS
        // distant : démarrage à 2,5 s, reprise à 5 s et jusqu'à 2 minutes
        // déjà mises en mémoire avant de solliciter à nouveau le réseau.
        val loadControl = DefaultLoadControl.Builder()
            .setBufferDurationsMs(30_000, 120_000, 2_500, 5_000)
            .setTargetBufferBytes(64 * 1024 * 1024)
            .build()
(if (passthroughEnabled) ExoPlayer.Builder(context) else ExoPlayer.Builder(context, pcmOnlyRenderersFactory(context)))
            .setLoadControl(loadControl)
            .setMediaSourceFactory(mediaSourceFactory)
            .build()
    }

    // Session média active (comme les apps natives type Netflix) : annonce au
    // système Android TV/Google TV qu'un média est en cours de lecture. Le
    // système s'en sert pour ne pas endormir le boîtier pendant la lecture,
    // alimenter la rangée « Continuer à regarder » du launcher Google TV
    // (métadonnées + position = carte reprise, voir mediaMetadata ci-dessous)
    // et permettre le contrôle par la télécommande système. L'activité de
    // session (sessionActivity) fait que cliquer sur la carte du launcher
    // rouvre l'app. Relâchée quand l'Activity se ferme.
    val mediaSession = remember(exoPlayer) {
        val sessionActivity = PendingIntent.getActivity(
            context,
            0,
            Intent(context, com.movviz.tv.MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        androidx.media3.session.MediaSession.Builder(context, exoPlayer)
            .setSessionActivity(sessionActivity)
            .build()
    }
    DisposableEffect(mediaSession) {
        onDispose { mediaSession.release() }
    }

    // Métadonnées du titre courant pour la session média — ce sont elles que
    // le launcher Google TV affiche dans « Continuer à regarder » (titre,
    // affiche, position de reprise déduite de l'état du player) et dans le
    // now playing système. Un épisode porte le nom de la série en titre
    // principal et le libellé Sx·Épy·Nom en sous-titre, comme sur les
    // plateformes.
    fun mediaMetadata(item: QueueItem): MediaMetadata {
        val isEpisode = item.seasonNumber > 0 && item.episodeNumber > 0
        return MediaMetadata.Builder()
            .setTitle(if (isEpisode && item.label != null) "$mainTitle — ${item.label}" else mainTitle)
            .setSubtitle(if (isEpisode && item.label != null) mainTitle else null)
            .setArtworkUri(posterPath?.let { Uri.parse(com.movviz.tv.data.FankaiImages.rewrite("$TMDB_IMAGE_BASE$it")) })
            .build()
    }

    fun subtitlePreferenceKey(item: QueueItem): String =
        buildString {
            append(type).append(':').append(tmdbId)
            if (item.seasonNumber > 0 && item.episodeNumber > 0) {
                append(':').append(item.seasonNumber).append(':').append(item.episodeNumber)
            }
            append(':').append(item.ratingKey)
        }

    // Charge un item de la queue dans le player existant — appelé au premier
    // rendu, à chaque changement d'épisode (suivant/précédent) ET lors d'un
    // retry après erreur, sans jamais recréer l'ExoPlayer ni relancer
    // l'Activity : garde une lecture fluide. `level` choisit le mode de
    // lecture : 0 = direct-play (octets bruts), 1 = transcodage audio seul
    // (vidéo copiée, ffmpeg ne ré-encode que l'audio — DASH), 2 =
    // transcodage complet HLS (h264/aac) en dernier recours (voir
    // MovvizRepository.transcodeUrl/transcodeFullUrl). Le type MIME doit
    // être explicite pour les niveaux 1/2 : l'URL ne se termine pas par
    // ".mpd"/".m3u8" (query string sur /transcode), DefaultMediaSourceFactory
    // ne peut donc pas l'inférer de l'extension et choisirait à tort
    // ProgressiveMediaSource au lieu de DashMediaSource/HlsMediaSource.
    fun timelinePos(): Long =
        exoPlayer.currentPosition.coerceAtLeast(0) + if (remuxActive) remuxBaseMs else 0L
    fun timelineDur(): Long {
        val d = exoPlayer.duration
        return when {
            remuxActive -> remuxDurationMs.takeIf { it > 0L } ?: if (d > 0) d + remuxBaseMs else 0L
            else -> d.coerceAtLeast(0)
        }
    }

    // Fichier derrière l'adresse de lecture directe : (adresse, version). Voir videoCacheKey.
    var directVersion by remember { mutableStateOf<Pair<String, String?>?>(null) }
    var cacheSession by remember { mutableStateOf(java.util.UUID.randomUUID().toString()) }
    var staleCacheRetryUsed by remember { mutableStateOf(false) }

    fun directUrl(item: QueueItem): String =
        if (item.localKey != null && item.seasonNumber > 0 && item.episodeNumber > 0)
            repository.localEpisodeUrl(item.localKey, item.seasonNumber, item.episodeNumber)
        else if (item.localKey != null) repository.localMovieUrl(item.localKey)
        else repository.streamUrl(item.ratingKey)

    fun load(item: QueueItem, resumeMs: Long, level: Int = 0, autoplay: Boolean = true) {
        pendingSeekTarget = null
        pendingSeekOrigin = null
        loading = true
        remuxActive = (level == 1 || level == 3) && level1FfmpegAvailable
        remuxBaseMs = if (remuxActive) resumeMs.coerceAtLeast(0) else 0L
        // Toujours couper le texte AVANT de préparer un nouveau MediaItem :
        // cela supprime le flash de sous-titre forcé/default qu'ExoPlayer peut
        // sélectionner seul. Une préférence explicitement activée sera
        // restaurée juste après la découverte des pistes.
        subtitlePreferenceAppliedFor = null
        exoPlayer.trackSelectionParameters = exoPlayer.trackSelectionParameters.buildUpon()
            .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true)
            .clearOverridesOfType(C.TRACK_TYPE_TEXT)
            .build()
        hasRenderedFrame = false
        errorMessage = null
        errorKind = null
        lastError = null
        val metadata = mediaMetadata(item)
        val mediaItem = when (level) {
            1 -> if (level1FfmpegAvailable) {
                // Remux ffmpeg LOCAL au serveur — même route que le desktop,
                // utilisée en premier là-bas, avant tout transcode Plex : un
                // process ffmpeg copie la vidéo bit-exacte et ne ré-encode
                // que l'audio, sans jamais passer par le moteur de décision
                // de Plex (qui peut silencieusement refuser la copie vidéo
                // pour certaines sources HEVC — cause confirmée du "transcode
                // vidéo alors que seul l'audio est incompatible"). MP4
                // progressif simple (video/mp4) : pas de manifeste, le
                // ProgressiveMediaSource par défaut suffit, inférence MIME
                // normale suffisante ici (contrairement à DASH/HLS ci-dessous).
                val url = repository.ffmpegRemuxUrl(level1RemuxKey ?: item.ratingKey, activeAudioStreamId(), seekToSec = resumeMs / 1000L)
                Log.i(TAG, "load() remux ffmpeg local (audio-seul): $url (resumeMs=$resumeMs)")
                MediaItem.Builder()
                    .setUri(url)
                    .setMediaMetadata(metadata)
                    .build()
            } else {
                val url = repository.transcodeUrl(item.ratingKey, activeAudioStreamId())
                // Repli audio seul, toujours en DASH (fMP4) quel que soit le
                // codec source — le seul format où Plex honore le copy
                // bitstream vidéo (voir MovvizRepository.transcodeUrl). Le
                // type MIME doit être explicite : l'URL ne se termine pas par
                // ".mpd" (query string sur /transcode), le source factory ne
                // peut pas l'inférer. N'est utilisé que si le serveur n'a pas
                // ffmpeg d'installé (level1FfmpegAvailable=false) — sinon le
                // remux local ci-dessus est préféré, plus fiable (voir
                // commentaire ci-dessus).
                Log.i(TAG, "load() transcode audio-seul (DASH, repli Plex): $url (resumeMs=$resumeMs)")
                MediaItem.Builder()
                    .setUri(url)
                    .setMimeType(MimeTypes.APPLICATION_MPD)
                    .setMediaMetadata(metadata)
                    .build()
            }
            3 -> {
                // Conversion complète par le moteur ffmpeg LOCAL du serveur (H.264
                // 1080p, audio AAC) : la seule conversion possible pour un titre
                // sans liaison Plex — /transcode ci-dessous dépend de Plex et
                // répondait 502. Même flux MP4 en tuyau que le niveau 1 : la
                // reprise et les sauts passent par `seekTo`.
                val url = repository.ffmpegRemuxUrl(level1RemuxKey ?: item.ratingKey, activeAudioStreamId(), seekToSec = resumeMs / 1000L, quality = "fhd")
                Log.i(TAG, "load() conversion ffmpeg locale (H.264): $url (resumeMs=$resumeMs)")
                MediaItem.Builder()
                    .setUri(url)
                    .setMediaMetadata(metadata)
                    .build()
            }
            2 -> {
                val url = repository.transcodeFullUrl(item.ratingKey, activeAudioStreamId())
                Log.i(TAG, "load() transcode complet HLS: $url (resumeMs=$resumeMs)")
                MediaItem.Builder()
                    .setUri(url)
                    .setMimeType(MimeTypes.APPLICATION_M3U8)
                    .setMediaMetadata(metadata)
                    .build()
            }
            else -> {
                val url = directUrl(item)
                MediaItem.Builder()
                    .setUri(url)
                    .setCustomCacheKey(videoCacheKey(url, directVersion?.takeIf { it.first == url }?.second, cacheSession))
                    .setMediaMetadata(metadata)
                    .build()
            }
        }
        if (remuxActive) exoPlayer.setMediaSource(pipeSourceFactory.createMediaSource(mediaItem))
        else exoPlayer.setMediaItem(mediaItem)
        exoPlayer.prepare()
        // Flux ffmpeg : la position de départ est déjà dans l'URL (seekTo).
        if (resumeMs > 0 && !remuxActive) exoPlayer.seekTo(resumeMs)
        exoPlayer.playWhenReady = autoplay
    }

    /** Déplacement absolu : ExoPlayer sur un flux normal, nouveau flux serveur
     *  décalé sur le flux ffmpeg (qui n'est pas navigable). */
    fun seekAbs(targetMs: Long) {
        pendingSeekTarget = null
        pendingSeekOrigin = null
        val dur = timelineDur()
        val target = targetMs.coerceAtLeast(0L).let { if (dur > 0L) it.coerceAtMost((dur - 1_000L).coerceAtLeast(0L)) else it }
        if (remuxActive) load(queue[currentIndex], target, level = if (fallbackLevel == 3) 3 else 1, autoplay = exoPlayer.playWhenReady)
        else exoPlayer.seekTo(target)
    }

    /** Clear ExoPlayer before changing the Compose queue index: otherwise
     * only the overlay title changes while the previous media keeps playing. */
    fun advanceTo(nextIndex: Int, markOutgoingWatched: Boolean, explicitNext: Boolean = false) {
        if (nextIndex !in queue.indices || nextIndex == currentIndex) return
        // Une rafale ⏩ en attente visait l'épisode quitté, jamais le suivant.
        pendingSeekTarget = null
        pendingSeekOrigin = null
        val outgoing = queue[currentIndex]
        val outgoingSession = playbackSessionId
        val outgoingPosition = timelinePos()
        val outgoingDuration = timelineDur()
        // Manual transitions use the server's shared completion policy.
        playbackSessionId = null
        completeCurrentOnDispose = false
        exoPlayer.stop()
        exoPlayer.clearMediaItems()
        scope.launch {
            if (markOutgoingWatched) {
                // La session d'un épisode local n'est ouverte qu'au premier cycle de
                // progression (10 s) : enchaîner avant, ou après un échec d'ouverture,
                // laissait l'épisode quitté sans session — jamais marqué vu. On
                // l'ouvre alors à la volée, avec la position réelle, avant de conclure.
                var sessionId = outgoingSession
                if (sessionId == null && outgoingDuration > 0) {
                    sessionId = repository.openPlaybackSession(
                        ratingKey = outgoing.ratingKey,
                        durationMs = outgoingDuration,
                        tmdbId = tmdbId,
                        title = outgoing.label ?: mainTitle,
                        mediaType = if (type == "series") "episode" else "movie",
                        seasonNumber = outgoing.seasonNumber.takeIf { type == "series" },
                        episodeNumber = outgoing.episodeNumber.takeIf { type == "series" },
                    )?.sessionId
                    if (sessionId != null) repository.playbackHeartbeat(sessionId, 1L, outgoingPosition, false)
                }
                sessionId?.let { repository.playbackEnded(it, explicitNext) }
            } else {
                outgoingSession?.let { repository.playbackStop(it, outgoingPosition) }
                repository.reportStop(outgoing.ratingKey)
            }
        }
        currentIndex = nextIndex
    }

    fun exitPlayerAction(forceCompleted: Boolean = false) {
        completeCurrentOnDispose = forceCompleted
        onExit()
    }

    fun pauseForBackground() {
        // playWhenReady et non isPlaying : en plein rebuffering isPlaying est
        // faux alors que la lecture est bien demandée — la sortie d'écran ne
        // la mettait alors jamais en pause et le flux continuait en arrière-plan.
        if (!exoPlayer.playWhenReady) return
        exoPlayer.pause()
        isPlaying = false
        val id = playbackSessionId
        val position = timelinePos()
        val item = queue[currentIndex]
        // Persist a normal resume, not a completion: only actual exit in
        // credits gets playbackEnded semantics.
        scope.launch {
            if (id != null) repository.playbackHeartbeat(id, ++heartbeatSequence, position, false)
            repository.reportProgress(item.ratingKey, position, "paused")
        }
    }

    // Reprise de lecture — position exacte (viewOffset Plex brut) exposée
    // par /api/plex/on-deck via OnDeckEntryDto.offsetMs, voir
    // MovvizRepository.resumeOffsetMs pour le détail (durationMs ne sert
    // plus qu'à ignorer un offset aberrant si le fichier a changé entre
    // temps).
LaunchedEffect(current.ratingKey, current.localKey, current.seasonNumber, current.episodeNumber) {
        networkRetryCount = 0
        fallbackLevel = 0
        hasActuallyPlayed = false
        pausedAfterPlayback = false
        lastResumeAtMs = 0L
        resumeDirectRetryUsed = false
        fallbackNotice = null
        // En parallèle des infos du titre : aucun délai ajouté au démarrage.
        staleCacheRetryUsed = false
        cacheSession = java.util.UUID.randomUUID().toString()
        val probedUrl = directUrl(current)
        val probedVersion = async { repository.directFileVersion(probedUrl) }
        val localEpisode = current.localKey != null && current.seasonNumber > 0 && current.episodeNumber > 0
        val localEpisodeData = if (localEpisode) {
            (repository.localEpisodeInfo(current.localKey!!, current.seasonNumber, current.episodeNumber) as? ApiResult.Success)?.data
        } else null
        val plexInfo = if (!localEpisode) (repository.streamInfo(current.ratingKey) as? ApiResult.Success)?.data else null
        // Film sans liaison Plex : streamInfo ne sait rien de lui, la sonde du serveur prend le relais.
        val localMovieData = if (!localEpisode && plexInfo == null && current.localKey != null && type != "series") {
            (repository.localMovieInfo(current.localKey!!) as? ApiResult.Success)?.data
        } else null
        val localInfo = localEpisodeData ?: localMovieData
        chosenAudioStreamId = null
        serverAudioStreams = localInfo?.audioStreams?.takeIf { it.isNotEmpty() } ?: plexInfo?.audioStreams.orEmpty()
        // Markers du média — store local Movviz. Absence = [] = player
        // strictement identique à avant, aucun message, aucune requête.
        markers = (localInfo?.markers ?: plexInfo?.markers).orEmpty()
        activeMarker = null
        // Local info currently exposes availability/markers; codec and duration
        // probing remains a Plex/Media3 concern and is optional for local direct play.
        val info = plexInfo
        val knownDuration = plexInfo?.durationMs
        val playbackSession = knownDuration?.takeIf { it > 0 }?.let {
            repository.openPlaybackSession(
                ratingKey = current.ratingKey,
                durationMs = it,
                tmdbId = tmdbId,
                title = current.label ?: mainTitle,
                mediaType = if (type == "series") "episode" else "movie",
                seasonNumber = current.seasonNumber.takeIf { type == "series" },
                episodeNumber = current.episodeNumber.takeIf { type == "series" },
            )
        }
        playbackSessionId = playbackSession?.sessionId
        // Pré-décision du niveau de lecture, d'après les codecs réels du
        // titre (streamInfo) et les décodeurs RÉELS du boîtier sondés via
        // MediaCodecUtil — la même API qu'ExoPlayer utilise pour choisir ses
        // décodeurs, donc la vérité du dispositif : aucun codec n'est jamais
        // présumé supporté ou non (DTS/TrueHD/E-AC3 existent sur certains
        // boîtiers, pas sur d'autres — la sonde tranche pour chaque appareil) :
        //  - vidéo non décodable par CE boîtier (AV1 sur vieux boîtier,
        //    VP9…) → transcode complet direct : ni le direct-play ni le
        //    repli 1 (même vidéo copiée) ne peuvent aboutir, inutile
        //    d'essuyer deux erreurs ;
        //  - audio non décodable par CE boîtier mais vidéo OK → repli 1
        //    direct : la vidéo est copiée en bitstream, SEUL le son est
        //    ré-encodé — c'est le cas « vidéo compatible qui se fait quand
        //    même transcoder » que cette pré-décision élimine ;
        //  - tout décodable par CE boîtier → direct-play, l'ancien chemin
        //    d'erreur reste la sécurité pour les cas non détectés (profil
        //    10-bit, HDR, conteneur exotique…).
        // Sans liaison Plex, la sonde ffprobe du serveur (codecs réels du fichier) remplace streamInfo :
        // sans elle un film DTS partait en lecture directe et restait muet sur un téléphone.
        val localPlan = localInfo?.takeIf { plexInfo == null && it.localRemuxAvailable }
        val planned = info != null || localPlan != null
        val videoMime = videoMimeType(info?.videoCodec ?: localPlan?.videoCodec)
        val planAudioStreams = info?.audioStreams ?: localPlan?.audioStreams
        val selectedAudio = planAudioStreams?.firstOrNull { it.selected }
            ?: planAudioStreams?.firstOrNull()
        val audioMime = audioMimeType(selectedAudio?.codec ?: info?.audioCodec ?: localPlan?.audioCodec)
        val videoDecodable = videoMime == null || hasPlatformVideoDecoder(videoMime)
        val audioDecoder = audioMime == null || hasPlatformAudioDecoder(audioMime)
        // Pas de décodeur mais l'ampli HDMI accepte ce son : lecture directe en bitstream.
        val audioPassthrough = !audioDecoder && passthroughEnabled && hasAudioPassthrough(context, audioMime, selectedAudio?.channels ?: 0)
        val audioDecodable = audioDecoder || audioPassthrough
        // La route ffmpeg passe par la clé Plex : un épisode local n'y a droit que s'il en a une.
        // MKV aux pistes écrites après les données (signalé par le serveur) : Media3
        // n'y trouve aucune piste et lit un écran noir muet. Le remux ffmpeg lit le
        // fichier local et copie vidéo ET audio compatible, sans rien ré-encoder.
        val containerRemux = localInfo?.containerNeedsRemux == true &&
            (localInfo.ffmpegAvailable || localInfo.localRemuxAvailable)
        level1FfmpegAvailable = info?.ffmpegAvailable == true || (localInfo?.ffmpegAvailable == true && localInfo.plexRatingKey != null) || localPlan != null || containerRemux
        level1RemuxKey = if (localPlan == null && !containerRemux) null
            else if (localEpisode) "${current.localKey}:s${current.seasonNumber}e${current.episodeNumber}"
            else current.localKey
        remuxDurationMs = knownDuration ?: localInfo?.durationMs ?: 0L
        level1AudioStreamId = selectedAudio?.id ?: serverAudioStreams.firstOrNull { it.selected }?.id
        val startLevel = when {
            // Vidéo non décodable : transcodage Plex, ou conversion ffmpeg locale
            // pour un titre sans liaison Plex (le seul chemin qui le serve).
            planned && !videoDecodable -> if (!current.ratingKey.all { it.isDigit() } && level1FfmpegAvailable) 3 else 2
            planned && !audioDecodable -> 1
            containerRemux -> 1
            else -> 0
        }
        // Sonde visible : la décision (et la raison) est dans le logcat pour
        // vérifier que le boîtier est bien interrogé, pas supposé.
        Log.i(
            TAG,
            "Pré-décision v=${info?.videoCodec ?: "?"} (décodeur=${videoDecodable}) a=${selectedAudio?.codec ?: info?.audioCodec ?: "?"} (décodeur=${audioDecoder}, ampli=${audioPassthrough}) → niveau $startLevel"
        )
        // Le niveau choisi avant même la première image est déjà l'état réel
        // de lecture. Le conserver ici aligne le badge et les retries réseau
        // sur le flux effectivement chargé (audio seul = 1, HLS vidéo = 2).
        fallbackLevel = startLevel
        if (startLevel == 1) {
            fallbackNotice = "Compatibilité optimisée…"
        }
        val explicitResume = explicitResumeMs?.takeIf {
            currentIndex == startIndex && (knownDuration == null || knownDuration <= 0L || it < knownDuration)
        }
        val resume = if (startFromBeginning && currentIndex == startIndex) 0L else explicitResume ?: playbackSession?.resumeOffsetMs ?: repository.resumeOffsetMs(
            type = type,
            tmdbId = tmdbId,
            durationMs = knownDuration,
            seasonNumber = current.seasonNumber.takeIf { it >= 0 },
            episodeNumber = current.episodeNumber.takeIf { it >= 0 },
        ) ?: 0L
        directVersion = probedUrl to probedVersion.await()
        load(current, resume, level = startLevel, autoplay = !stillWatchingPrompt)
    }

    // Movviz Connect : la télécommande d'un autre appareil pilote ce lecteur
    // (pause, reprendre, aller à, arrêter) et lit son état en retour.
    DisposableEffect(exoPlayer) {
        val detach = com.movviz.tv.connect.ConnectHub.attachPlayer {
            val item = queue.getOrNull(currentIndex)
            com.movviz.tv.connect.ConnectHub.PlayerSnapshot(
                playing = exoPlayer.playWhenReady && exoPlayer.playbackState != Player.STATE_ENDED && exoPlayer.playbackState != Player.STATE_IDLE,
                buffering = exoPlayer.playbackState == Player.STATE_BUFFERING,
                positionMs = timelinePos(),
                durationMs = timelineDur(),
                title = mainTitle,
                type = type,
                tmdbId = tmdbId,
                season = item?.seasonNumber ?: -1,
                episode = item?.episodeNumber ?: -1,
            )
        }
        onDispose { detach() }
    }
    LaunchedEffect(exoPlayer) {
        com.movviz.tv.connect.ConnectHub.commands.collect { command ->
            when (command) {
                com.movviz.tv.connect.ConnectHub.PlayerCommand.Pause -> exoPlayer.pause()
                com.movviz.tv.connect.ConnectHub.PlayerCommand.Resume -> exoPlayer.play()
                com.movviz.tv.connect.ConnectHub.PlayerCommand.Stop -> onExit()
                is com.movviz.tv.connect.ConnectHub.PlayerCommand.Seek -> seekAbs(command.positionMs)
            }
        }
    }

    DisposableEffect(exoPlayer) {
        val listener = object : Player.Listener {
            // « En lecture » = lecture demandée, pas seulement image en cours :
            // pendant un rebuffering l'icône reste sur Pause et l'appui met bien
            // en pause (isPlaying d'ExoPlayer, lui, est faux tant que ça charge).
            override fun onIsPlayingChanged(playing: Boolean) {
                if (playing) hasActuallyPlayed = true
                isPlaying = exoPlayer.playWhenReady && exoPlayer.playbackState != Player.STATE_ENDED
            }
            override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
                if (!playWhenReady && hasActuallyPlayed) {
                    pausedAfterPlayback = true
                    lastResumeAtMs = 0L
                } else if (playWhenReady && pausedAfterPlayback) {
                    pausedAfterPlayback = false
                    lastResumeAtMs = android.os.SystemClock.elapsedRealtime()
                    resumeDirectRetryUsed = false
                }
                isPlaying = playWhenReady && exoPlayer.playbackState != Player.STATE_ENDED
            }
            override fun onPlaybackStateChanged(state: Int) {
                loading = state == Player.STATE_BUFFERING
                if (state == Player.STATE_READY) {
                    // La durée n'est plus stockée à la racine : PlayerProgressBar
                    // la lit directement depuis le player (voir NOTE PERF).
                    hasRenderedFrame = true
                    // Filet de sécurité : lecture directe « prête » sans aucune piste
                    // vidéo ni audio (conteneur que Media3 ne sait pas lire, ex. MKV aux
                    // pistes en fin de fichier lu via Plex) → remux ffmpeg (copie vidéo)
                    // au lieu d'un écran noir qui avance en silence. Une seule fois.
                    val tracks = exoPlayer.currentTracks
                    if (fallbackLevel == 0 && level1FfmpegAvailable &&
                        !tracks.containsType(C.TRACK_TYPE_VIDEO) && !tracks.containsType(C.TRACK_TYPE_AUDIO)) {
                        fallbackLevel = 1
                        val resumePos = timelinePos()
                        val item = queue[currentIndex]
                        Log.i(TAG, "Aucune piste lisible en direct pour ${item.ratingKey} : remux ffmpeg à ${resumePos}ms")
                        fallbackNotice = "Compatibilité optimisée…"
                        load(item, resumePos, level = 1, autoplay = exoPlayer.playWhenReady)
                    }
                }
                if (state == Player.STATE_ENDED && remuxActive && isPrematurePipeEnd(timelinePos(), timelineDur())) {
                    // Flux ffmpeg terminé bien avant la fin du titre (processus
                    // arrêté côté serveur, connexion fermée proprement) : ce
                    // n'est pas la fin de l'épisode. On redemande le flux là où
                    // on en est, sans enchaîner ni marquer l'épisode comme vu.
                    val resumePos = timelinePos()
                    networkRetryCount = networkRetriesAfterProgress(networkRetryCount, lastNetworkRetryPosMs, resumePos)
                    val item = queue[currentIndex]
                    if (networkRetryCount < MAX_NETWORK_AUTO_RETRIES) {
                        networkRetryCount += 1
                        lastNetworkRetryPosMs = resumePos
                        Log.w(TAG, "Flux ffmpeg terminé à ${resumePos}ms sur ${timelineDur()}ms : reprise à cette position")
                        load(item, resumePos, level = fallbackLevel, autoplay = true)
                    } else {
                        errorKind = PlayerErrorKind.NETWORK
                        errorMessage = messageFor(PlayerErrorKind.NETWORK)
                    }
                    return
                }
                if (state == Player.STATE_ENDED) {
                    // currentIndex (état Compose) est lu ici à chaud plutôt
                    // que de fermer sur `current`/`hasNext` capturés à la
                    // création de cet effet (celui-ci ne se relance jamais,
                    // sa clé `exoPlayer` ne change pas) — sinon la queue
                    // reste bloquée sur l'épisode de départ pour toujours et
                    // dépasse ses bornes (IndexOutOfBounds) une fois le
                    // dernier épisode terminé naturellement (bug confirmé en
                    // lisant le code : `hasNext` figé à true incrémentait
                    // currentIndex au-delà de queue.size - 1).
                    if (currentIndex < queue.size - 1 && accountPrefs?.autoNextEpisode != true) {
                        // Réglage de profil « Épisode suivant automatiquement » (désactivé par
                        // défaut) : on reste sur la fin de l'épisode, contrôles visibles, le
                        // bouton « Épisode suivant » reste à portée.
                        showControls = true
                    } else if (currentIndex < queue.size - 1) {
                        autoAdvancesWithoutInput++
                        if (autoAdvancesWithoutInput >= STILL_WATCHING_AFTER_EPISODES) stillWatchingPrompt = true
                        advanceTo(currentIndex + 1, markOutgoingWatched = true)
                    } else {
                        exitPlayerAction(forceCompleted = true)
                    }
                }
            }
            override fun onPlayerError(error: PlaybackException) {
                val kind = classifyError(error)
                // Une erreur ne touche pas à playWhenReady : un lecteur en pause
                // doit le rester après la reprise automatique.
                val wasPlayWhenReady = exoPlayer.playWhenReady
                lastError = error
                Log.w(TAG, "onPlayerError code=${error.errorCode} kind=$kind fallbackLevel=$fallbackLevel", error)
                // Position hors du fichier : il a été remplacé pendant la lecture (ou son
                // cache ne lui correspond plus). On relit le fichier actuel, sans cache.
                if (error.errorCode == PlaybackException.ERROR_CODE_IO_READ_POSITION_OUT_OF_RANGE && fallbackLevel == 0 && !staleCacheRetryUsed) {
                    staleCacheRetryUsed = true
                    directVersion = null
                    cacheSession = java.util.UUID.randomUUID().toString()
                    load(queue[currentIndex], timelinePos(), level = 0, autoplay = wasPlayWhenReady)
                    return
                }
                if (kind == PlayerErrorKind.NETWORK) {
                    networkRetryCount = networkRetriesAfterProgress(networkRetryCount, lastNetworkRetryPosMs, timelinePos())
                }
                if (kind == PlayerErrorKind.NETWORK && networkRetryCount < MAX_NETWORK_AUTO_RETRIES) {
                    networkRetryCount += 1
                    val resumePos = timelinePos()
                    lastNetworkRetryPosMs = resumePos
                    loading = true
                    val item = queue[currentIndex]
                    scope.launch {
                        delay(NETWORK_RETRY_DELAY_MS)
                        // Reprend dans le même mode (direct, audio-seul ou
                        // transcode complet) : un titre démarré au repli 1
                        // parce que son audio n'est pas décodable doit y
                        // rester après un pépin réseau, pas retomber en
                        // direct-play pour reproduire la même erreur.
                        load(item, resumePos, level = fallbackLevel, autoplay = wasPlayWhenReady)
                    }
                    return
                }
                // A codec can fail transiently while the TV wakes its audio
                // device. Retry direct play once if this occurred just after
                // a pause; a second failure keeps the normal codec fallback.
                val sinceResume = android.os.SystemClock.elapsedRealtime() - lastResumeAtMs
                if (kind == PlayerErrorKind.UNSUPPORTED && fallbackLevel == 0 && lastResumeAtMs > 0L && sinceResume in 0L..15_000L && !resumeDirectRetryUsed) {
                    resumeDirectRetryUsed = true
                    val resumePos = timelinePos()
                    Log.w(TAG, "Retry direct play after pause at ${resumePos}ms before codec fallback", error)
                    load(queue[currentIndex], resumePos, level = 0, autoplay = wasPlayWhenReady)
                    return
                }
                // Format/codec non décodable nativement par ce boîtier : le
                // serveur sait déjà transcoder (voir transcode/route.ts), donc
                // avant d'afficher une erreur définitive on bascule au niveau
                // de repli suivant, à la même position — quasi instantané
                // (pas d'attente artificielle). Niveau 1 : ffmpeg audio seul
                // (la vidéo reste copiée en bitstream — c'est l'audio, très
                // souvent DTS/AC3/TrueHD, qui n'était pas décodable). Niveau
                // 2 : transcodage complet h264/aac en HLS, dernier recours
                // (boîtier qui ne décode même pas la vidéo copiée, ex. AV1).
                // Jamais de boucle : une seule tentative par niveau et par
                // item, le transcodage peut échouer lui aussi.
                // Dernier recours : conversion H.264 par le moteur ffmpeg du
                // serveur. Atteinte quand le transcodage Plex (niveau 2) échoue
                // — erreur de décodage, ou refus HTTP une fois les réessais
                // réseau épuisés — et jamais deux fois pour un même titre.
                val plexTranscodeRefused = fallbackLevel == 2 &&
                    (kind == PlayerErrorKind.UNSUPPORTED || (kind == PlayerErrorKind.NETWORK && httpStatusOf(error) != null))
                if (plexTranscodeRefused && level1FfmpegAvailable) {
                    fallbackLevel = 3
                    networkRetryCount = 0
                    val resumePos = timelinePos()
                    val item = queue[currentIndex]
                    Log.i(TAG, "Repli conversion ffmpeg locale pour ${item.ratingKey} à ${resumePos}ms (transcodage Plex refusé)")
                    fallbackNotice = "Compatibilité optimisée…"
                    load(item, resumePos, level = 3, autoplay = wasPlayWhenReady)
                    return
                }
                if (kind == PlayerErrorKind.UNSUPPORTED && fallbackLevel < 2) {
                    // Titre sans liaison Plex : /transcode (niveau 2) ne peut pas le
                    // servir. On passe directement à la conversion ffmpeg locale.
                    val localOnly = !queue[currentIndex].ratingKey.all { it.isDigit() }
                    fallbackLevel = if (fallbackLevel == 1 && localOnly && level1FfmpegAvailable) 3 else fallbackLevel + 1
                    val resumePos = timelinePos()
                    val item = queue[currentIndex]
                    Log.i(TAG, "Repli transcodage niveau $fallbackLevel pour ${item.ratingKey} à ${resumePos}ms (direct-play non décodable)")
                    fallbackNotice = "Compatibilité optimisée…"
                    load(item, resumePos, level = fallbackLevel, autoplay = wasPlayWhenReady)
                    return
                }
                errorKind = kind
                // Niveau 2 = l'appareil ne décode pas la vidéo et a demandé une
                // conversion. Si le serveur la refuse (réponse HTTP d'erreur),
                // ce n'est pas une « connexion perdue » : le dire tel quel.
                errorMessage = if (fallbackLevel >= 2 && kind == PlayerErrorKind.NETWORK && httpStatusOf(error) != null) {
                    "Cet appareil ne décode pas cette vidéo et le serveur n'a pas pu la convertir."
                } else messageFor(kind)
            }
            override fun onTracksChanged(tracks: androidx.media3.common.Tracks) {
                tracksVersion++
            }
        }
        exoPlayer.addListener(listener)
        onDispose {
            exoPlayer.removeListener(listener)
            exoPlayer.release()
        }
    }

    // Ce que reçoit vraiment la sortie audio : un encodage compressé (DTS, Dolby…) veut dire
    // que le son part tel quel vers l'ampli ; du PCM, que l'appareil l'a décodé lui-même.
    DisposableEffect(exoPlayer) {
        val audioPath = object : AnalyticsListener {
            override fun onAudioTrackInitialized(eventTime: AnalyticsListener.EventTime, audioTrackConfig: AudioSink.AudioTrackConfig) {
                audioPassthroughActive = !Util.isEncodingLinearPcm(audioTrackConfig.encoding) && !audioTrackConfig.offload
            }
        }
        exoPlayer.addAnalyticsListener(audioPath)
        onDispose { exoPlayer.removeAnalyticsListener(audioPath) }
    }

    // Une piste texte n'est restaurée qu'après que Media3 a exposé les
    // groupes du MediaItem courant. Sans préférence enregistrée, OFF reste
    // la règle. Si le média avait été repris avec sous-titres ON, on tente la
    // même langue puis la première piste disponible en repli.
    // Langue audio par défaut = réglage « langue audio » du compte, sinon la
    // langue du profil (drapeaux) — même règle que le lecteur web.
    val profileLanguage = (accountPrefs?.locale ?: "fr").lowercase()
    LaunchedEffect(accountPrefs) {
        val preferred = accountPrefs?.preferredAudioLanguage?.takeIf { it.isNotBlank() && it != "auto" } ?: profileLanguage
        exoPlayer.trackSelectionParameters = exoPlayer.trackSelectionParameters.buildUpon()
            .setPreferredAudioLanguage(preferred)
            .build()
    }

    LaunchedEffect(current.ratingKey, current.seasonNumber, current.episodeNumber, tracksVersion, accountPrefsLoaded) {
        val groups = exoPlayer.currentTracks.groups.withIndex()
            .filter { it.value.type == C.TRACK_TYPE_TEXT }
        if (groups.isEmpty()) return@LaunchedEffect
        if (!accountPrefsLoaded) return@LaunchedEffect
        val prefKey = subtitlePreferenceKey(current)
        if (subtitlePreferenceAppliedFor == prefKey) return@LaunchedEffect
        val pref = playbackPrefs.subtitlePreference(prefKey)
        // Sous-titres automatiques du profil : seulement si l'utilisateur n'a
        // jamais choisi pour ce média, et que l'audio lu n'est pas dans la
        // langue du profil (une langue audio inconnue ne déclenche rien).
        val auto = if (!playbackPrefs.hasSubtitlePreference(prefKey) && accountPrefs?.autoSubtitles == true) {
            val audioLanguage = exoPlayer.currentTracks.groups
                .firstOrNull { it.type == C.TRACK_TYPE_AUDIO && it.isSelected }
                ?.getTrackFormat(0)?.language
                ?.takeIf { it.isNotBlank() && it != "und" }
            if (audioLanguage == null || sameLanguage(audioLanguage, profileLanguage)) null
            else {
                val matching = groups.filter { sameLanguage(it.value.getTrackFormat(0).language, profileLanguage) }
                matching.firstOrNull { it.value.getTrackFormat(0).selectionFlags and C.SELECTION_FLAG_FORCED == 0 }
                    ?: matching.firstOrNull()
            }
        } else null
        subtitlePreferenceAppliedFor = prefKey
        if (auto != null) {
            exoPlayer.trackSelectionParameters = exoPlayer.trackSelectionParameters.buildUpon()
                .clearOverridesOfType(C.TRACK_TYPE_TEXT)
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, false)
                .setOverrideForType(TrackSelectionOverride(auto.value.mediaTrackGroup, 0))
                .build()
            return@LaunchedEffect
        }
        val builder = exoPlayer.trackSelectionParameters.buildUpon()
            .clearOverridesOfType(C.TRACK_TYPE_TEXT)
        if (!pref.enabled) {
            exoPlayer.trackSelectionParameters = builder
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true)
                .build()
        } else {
            val chosen = groups.firstOrNull { (_, group) ->
                group.getTrackFormat(0).language?.equals(pref.language, ignoreCase = true) == true
            } ?: groups.first()
            exoPlayer.trackSelectionParameters = builder
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, false)
                .setOverrideForType(TrackSelectionOverride(chosen.value.mediaTrackGroup, 0))
                .build()
        }
    }

    // Signale l'arrêt/la position finale au serveur en quittant l'écran —
    // sans ça Plex ne sait jamais que la lecture s'est arrêtée ici (état
    // "en cours" qui resterait figé côté bibliothèque/on-deck). Même piège
    // de fermeture que ci-dessus : lit currentIndex/queue à chaud plutôt que
    // `current` (figé sur le premier épisode de la queue) pour reporter le
    // bon ratingKey si l'utilisateur quitte après avoir avancé dans la file.
    DisposableEffect(Unit) {
        onDispose {
            runCatching {
                kotlinx.coroutines.runBlocking {
                    var id = playbackSessionId
                    // Quitté avant l'ouverture de la session (premier cycle de 10 s) :
                    // on l'ouvre pour que le serveur juge la position de sortie.
                    if (id == null) {
                        val dur = timelineDur()
                        val item = queue[currentIndex]
                        if (dur > 0) id = repository.openPlaybackSession(
                            ratingKey = item.ratingKey,
                            durationMs = dur,
                            tmdbId = tmdbId,
                            title = item.label ?: mainTitle,
                            mediaType = if (type == "series") "episode" else "movie",
                            seasonNumber = item.seasonNumber.takeIf { type == "series" },
                            episodeNumber = item.episodeNumber.takeIf { type == "series" },
                        )?.sessionId
                    }
                    // Only a natural end bypasses the shared server stop policy.
                    val shouldComplete = completeCurrentOnDispose
                    if (id != null) {
                        if (shouldComplete) repository.playbackEnded(id)
                        else repository.playbackStop(id, timelinePos())
                    }
                    if (!shouldComplete) repository.reportStop(queue[currentIndex].ratingKey)
                }
            }
        }
    }

    // NOTE PERF : plus aucun ticker de progression ici. Position/durée/
    // buffer vivent dans PlayerProgressBar (états locaux + ticker interne,
    // 4 lectures/s max) : c'est le SEUL composable qui se recompose pendant
    // la lecture, jamais la racine PlayerScreen ni les boutons de contrôle
    // (règle du lecteur : 60 fps constants, zéro recomposition à la frame).
    LaunchedEffect(current.ratingKey) {
        while (true) {
            delay(PROGRESS_REPORT_INTERVAL_MS)
            // Repli lecture locale : streamInfo (Plex) est sauté pour un
            // épisode local (voir plus haut, LaunchedEffect(current.ratingKey,
            // current.localKey, ...)), donc playbackSessionId reste null et
            // aucune session n'apparaît jamais dans "Sessions actives" (bug
            // confirmé : la lecture locale, chemin le plus fréquent, ne
            // remonte jamais). Dès qu'ExoPlayer connaît la vraie durée, on
            // ouvre la session a posteriori avec cette durée plutôt que de
            // dépendre de Plex.
            if (playbackSessionId == null) {
                val dur = timelineDur()
                if (dur > 0) {
                    val opened = repository.openPlaybackSession(
                        ratingKey = current.ratingKey,
                        durationMs = dur,
                        tmdbId = tmdbId,
                        title = current.label ?: mainTitle,
                        mediaType = if (type == "series") "episode" else "movie",
                        seasonNumber = current.seasonNumber.takeIf { type == "series" },
                        episodeNumber = current.episodeNumber.takeIf { type == "series" },
                    )
                    playbackSessionId = opened?.sessionId
                }
            }
            val id = playbackSessionId
            if (id != null) repository.playbackHeartbeat(id, ++heartbeatSequence, timelinePos(), isPlaying)
            repository.reportProgress(current.ratingKey, timelinePos(), if (isPlaying) "playing" else "paused")
        }
    }

    // Notice furtive de bascule vers le repli transcodage — s'efface d'elle-
    // même, jamais un message d'erreur qui inquiète (le direct-play a juste
    // échoué en coulisses, la lecture reprend normalement).
    LaunchedEffect(fallbackNotice) {
        if (fallbackNotice == null) return@LaunchedEffect
        delay(2_500L)
        fallbackNotice = null
    }

    // Effacement automatique de l'indicateur de seek après 1s — le temps
    // de lire le feedback sans que ça reste affiché en permanence.
    LaunchedEffect(seekIndicator) {
        if (seekIndicator == null) return@LaunchedEffect
        delay(1_000L)
        seekIndicator = null
    }

    // Le seul vrai saut d'une rafale : chaque appui relance ce délai.
    LaunchedEffect(pendingSeekToken) {
        if (pendingSeekTarget == null) return@LaunchedEffect
        delay(SEEK_COMMIT_DELAY_MS)
        pendingSeekTarget?.let { seekAbs(it) }
    }

    // Détection du marker actif (intro/credits) — même cadence que la
    // position du player (500 ms), aucun timer haute fréquence. Timeline
    // décide : si la position est dans [startMs, endMs) → bouton visible ;
    // après seekTo(endMs) la position en sort → bouton disparaît ; un
    // retour arrière dans la zone fait revenir le bouton (PAS d'état
    // "consumed"). Fonctionne en reprise, en seek manuel et dans tous les
    // modes playback (direct, ffmpeg, DASH, HLS) sans conversion de
    // timeline — Plex envoie déjà des ms alignés sur ExoPlayer.
    // « Épisode suivant » (demande 2026-09-26) : plus de bandeau en fin
    // d'épisode — le bouton « Passer le générique » devient « Épisode
    // suivant », aux mêmes instants que le générique (c'est justement là
    // qu'on veut passer). Un épisode dont Plex ne connaît pas le générique
    // l'affiche quand même sur ses NEXT_FALLBACK_MS dernières millisecondes.
    LaunchedEffect(current, markers, hasNext) {
        val hasCreditsMarker = markers.any { it.type == "credits" }
        while (true) {
            delay(500L)
            val pos = timelinePos()
            val dur = timelineDur()
            activeMarker = pickActiveMarker(markers, pos)
                ?: if (hasNext && !hasCreditsMarker && dur > NEXT_FALLBACK_MS && pos >= dur - NEXT_FALLBACK_MS && pos < dur) {
                    com.movviz.tv.data.PlaybackMarkerDto(id = "next-fallback", type = "credits", startMs = dur - NEXT_FALLBACK_MS, endMs = dur)
                } else null
        }
    }

    // Auto-hide des contrôles — toute interaction relance le minuteur.
    var lastInteraction by remember { mutableStateOf(System.currentTimeMillis()) }
    LaunchedEffect(lastInteraction, showAudioDialog, showSubtitleDialog, stillWatchingPrompt, isPlaying) {
        if (stillWatchingPrompt) { showControls = false; return@LaunchedEffect }
        if (showAudioDialog || showSubtitleDialog) return@LaunchedEffect
        showControls = true
        // En pause, la barre reste affichée : une image figée sans aucun
        // repère ressemblait à un plantage. Retour la replie toujours.
        if (!isPlaying) return@LaunchedEffect
        delay(CONTROLS_TIMEOUT_MS)
        showControls = false
    }
    fun poke() {
        lastInteraction = System.currentTimeMillis()
        // Une vraie touche de télécommande : quelqu'un est bien là.
        autoAdvancesWithoutInput = 0
    }
    fun continueWatchingAction() {
        stillWatchingPrompt = false
        autoAdvancesWithoutInput = 0
        exoPlayer.play()
    }

    // Actions du lecteur — factorisées pour être appelées à la fois par les
    // boutons Compose de l'overlay ET par les touches média dédiées de la
    // télécommande (KEYCODE_MEDIA_*, voir onRegisterMediaKeyHandler
    // ci-dessous), qui ne passent jamais par un bouton à l'écran.
    fun playPauseAction() {
        poke()
        // playWhenReady et non isPlaying : pendant un chargement (gros fichier,
        // réseau lent) isPlaying est faux, et l'appui appelait play() sur un
        // lecteur déjà demandé en lecture — impossible de mettre en pause.
        if (exoPlayer.playWhenReady) exoPlayer.pause() else exoPlayer.play()
    }
    /** Position affichée : la cible en attente pendant une rafale, sinon la lecture. */
    fun displayedPos(): Long = pendingSeekTarget ?: timelinePos()
    /** Déplace la cible en attente (bornée comme seekAbs) sans sauter. */
    fun queueSeekTo(targetMs: Long) {
        val dur = timelineDur()
        val target = targetMs.coerceAtLeast(0L).let { if (dur > 0L) it.coerceAtMost((dur - 1_000L).coerceAtLeast(0L)) else it }
        if (pendingSeekOrigin == null) pendingSeekOrigin = timelinePos()
        pendingSeekTarget = target
        pendingSeekToken++
    }
    fun queueSeekBy(deltaMs: Long) {
        queueSeekTo(displayedPos() + deltaMs)
        val shift = (pendingSeekTarget ?: 0L) - (pendingSeekOrigin ?: 0L)
        seekIndicator = formatSeekShift(shift)
    }
    fun seekBackAction() {
        poke()
        queueSeekBy(-SEEK_STEP_MS)
    }
    fun seekForwardAction() {
        poke()
        queueSeekBy(SEEK_STEP_MS)
    }
    fun prevEpisodeAction() {
        poke()
        if (currentIndex > 0) advanceTo(currentIndex - 1, markOutgoingWatched = false)
    }
    fun nextEpisodeAction() {
        poke()
        // « Épisode suivant » : l'épisode quitté est marqué vu, sans condition.
        if (currentIndex < queue.size - 1) advanceTo(currentIndex + 1, markOutgoingWatched = true, explicitNext = true)
    }
    fun skipMarkerAction() {
        val m = activeMarker ?: return
        poke()
        // « Passer le générique » dans une série qui a une suite = épisode
        // suivant (demande 2026-09-24). Pas de tri sur `final` : Plex le
        // laisse à false sur la plupart des génériques de fin (vérifié sur
        // 9-1-1). L'intro, le film et le dernier épisode sautent toujours
        // simplement à la fin du marqueur.
        if (m.type == "credits" && currentIndex < queue.size - 1) {
            nextEpisodeAction()
            return
        }
        playbackSessionId?.let { id -> scope.launch { repository.playbackSeek(id, m.endMs, "skip_marker", m.type) } }
        seekAbs(m.endMs)
    }

    // Réglages de profil « Passer l'intro / le générique automatiquement » (désactivés par
    // défaut) — même règle que le bouton, sans geste. Un marqueur n'est sauté qu'une fois, pour
    // qu'un retour arrière à la main dans l'intro ne reboucle pas ; `poke()` n'est pas appelé,
    // l'enchaînement automatique compte comme sans intervention (invite « Vous regardez
    // toujours ? »).
    var autoSkippedMarker by remember(current.ratingKey) { mutableStateOf<String?>(null) }
    LaunchedEffect(activeMarker?.type, activeMarker?.startMs, activeMarker?.endMs, accountPrefs) {
        val m = activeMarker ?: return@LaunchedEffect
        val prefs = accountPrefs ?: return@LaunchedEffect
        if (stillWatchingPrompt || errorMessage != null) return@LaunchedEffect
        val wants = (m.type == "intro" && prefs.autoSkipIntro == true) ||
            ((m.type == "credits" || m.type == "preview") && prefs.autoSkipCredits == true)
        val key = "${m.type}:${m.startMs}"
        if (!wants || autoSkippedMarker == key) return@LaunchedEffect
        autoSkippedMarker = key
        if (m.type == "credits" && currentIndex < queue.size - 1) {
            autoAdvancesWithoutInput++
            if (autoAdvancesWithoutInput >= STILL_WATCHING_AFTER_EPISODES) stillWatchingPrompt = true
            advanceTo(currentIndex + 1, markOutgoingWatched = true, explicitNext = true)
            return@LaunchedEffect
        }
        playbackSessionId?.let { id -> scope.launch { repository.playbackSeek(id, m.endMs, "skip_marker", m.type) } }
        seekAbs(m.endMs)
    }

    // Les marqueurs ne sont pas de simples décorations : à l'entrée dans une
    // intro/générique, on révèle l'action et le bouton prend le focus D-pad
    // (voir les deux LaunchedEffect de focus ci-dessous) — OK déclenche
    // aussitôt le saut au lieu d'une navigation jusqu'en bas à droite.
    val skipMarkerFocus = remember { FocusRequester() }
    var skipMarkerFocused by remember { mutableStateOf(false) }
    val menuOpen = showAudioDialog || showSubtitleDialog || errorMessage != null || stillWatchingPrompt
    val skipVisible = activeMarker != null && !menuOpen
    LaunchedEffect(activeMarker?.type, activeMarker?.startMs, activeMarker?.endMs) {
        if (activeMarker == null || errorMessage != null) return@LaunchedEffect
        lastInteraction = System.currentTimeMillis()
        showControls = true
    }

    val latestPauseForBackground by rememberUpdatedState(::pauseForBackground)
    val latestPlaybackSnapshot by rememberUpdatedState({ currentIndex to timelinePos() })
    LaunchedEffect(Unit) {
        onRegisterMediaKeyHandler?.invoke { keyCode ->
            // Touche Lecture pendant « Vous regardez toujours ? » = oui.
            if (stillWatchingPrompt && (keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || keyCode == KeyEvent.KEYCODE_MEDIA_PLAY)) {
                poke(); continueWatchingAction(); true
            } else when (keyCode) {
                KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> { playPauseAction(); true }
                KeyEvent.KEYCODE_MEDIA_PLAY -> { poke(); exoPlayer.play(); true }
                KeyEvent.KEYCODE_MEDIA_PAUSE -> { poke(); exoPlayer.pause(); true }
                KeyEvent.KEYCODE_MEDIA_STOP -> { poke(); exoPlayer.pause(); true }
                KeyEvent.KEYCODE_MEDIA_FAST_FORWARD,
                KeyEvent.KEYCODE_MEDIA_SKIP_FORWARD,
                KeyEvent.KEYCODE_MEDIA_STEP_FORWARD -> { seekForwardAction(); true }
                KeyEvent.KEYCODE_MEDIA_REWIND,
                KeyEvent.KEYCODE_MEDIA_SKIP_BACKWARD,
                KeyEvent.KEYCODE_MEDIA_STEP_BACKWARD -> { seekBackAction(); true }
                // Touches « sous-titres », « langue audio » et « info » : même
                // effet que les boutons CC / ♪, ou simple réveil de la barre.
                // Rien pendant une erreur ou l'invite « Vous regardez toujours ? ».
                KeyEvent.KEYCODE_CAPTIONS -> {
                    if (errorMessage == null && !stillWatchingPrompt && !showAudioDialog) { poke(); showSubtitleDialog = true }
                    true
                }
                KeyEvent.KEYCODE_MEDIA_AUDIO_TRACK -> {
                    if (errorMessage == null && !stillWatchingPrompt && !showSubtitleDialog) { poke(); showAudioDialog = true }
                    true
                }
                KeyEvent.KEYCODE_INFO -> { poke(); true }
                KeyEvent.KEYCODE_MEDIA_NEXT -> { nextEpisodeAction(); true }
                KeyEvent.KEYCODE_MEDIA_PREVIOUS -> { prevEpisodeAction(); true }
                else -> false
            }
        }
        onRegisterLifecyclePauseHandler?.invoke { latestPauseForBackground() }
        onRegisterPlaybackSnapshot?.invoke { latestPlaybackSnapshot() }
    }

    val playPauseFocus = remember { FocusRequester() }
    val audioButtonFocus = remember { FocusRequester() }
    val subtitleButtonFocus = remember { FocusRequester() }
    var trackDialogWasOpen by remember { mutableStateOf(false) }
    var lastTrackDialogWasAudio by remember { mutableStateOf(false) }
    LaunchedEffect(showAudioDialog, showSubtitleDialog) {
        val isOpen = showAudioDialog || showSubtitleDialog
        if (isOpen) lastTrackDialogWasAudio = showAudioDialog
        if (!isOpen && trackDialogWasOpen && showControls && errorMessage == null && !stillWatchingPrompt) {
            // Le focus revient sur le bouton qui a ouvert le menu (♪ ou CC),
            // pas sur Pause à l'autre bout de la barre. Le nœud peut n'être
            // rattaché qu'une frame ou deux plus tard : on respecte le booléen.
            val opener = if (lastTrackDialogWasAudio) audioButtonFocus else subtitleButtonFocus
            var done = false
            for (attempt in 0 until 20) {
                done = runCatching { opener.requestFocus() }.getOrDefault(false)
                if (done) break
                withFrameNanos { }
            }
            if (!done) runCatching { playPauseFocus.requestFocus() }
        }
        trackDialogWasOpen = isOpen
    }
    // Le curseur est un véritable arrêt dans le graphe D-pad : il ne dépend
    // pas du choix spatial implicite de Compose, qui varie selon les TV.
    val progressFocus = remember { FocusRequester() }
    val hiddenCatcherFocus = remember { FocusRequester() }
    // Vrai quand la barre a été réveillée par GAUCHE/DROITE : elle s'ouvre sur
    // le curseur, pour que les flèches suivantes continuent le même saut au
    // lieu de se promener entre les boutons.
    var revealOnProgress by remember { mutableStateOf(false) }
    // Une seule règle décide du focus quand la barre apparaît/disparaît :
    // tant que « Passer l'intro / le générique » est affiché, c'est lui qui
    // le garde — sinon le masquage auto de la barre (5 s) l'envoyait sur le
    // capteur invisible et OK ne sautait plus rien.
    LaunchedEffect(showControls) {
        if (menuOpen) return@LaunchedEffect
        val toProgress = showControls && revealOnProgress
        revealOnProgress = false
        val target = when {
            skipVisible -> skipMarkerFocus
            toProgress -> progressFocus
            showControls -> playPauseFocus
            else -> hiddenCatcherFocus
        }
        repeat(20) { attempt ->
            val ok = runCatching { target.requestFocus() }.getOrDefault(false)
            if (ok) return@LaunchedEffect
            if (attempt < 19) withFrameNanos { }
        }
    }
    // Apparition du bouton : il prend le focus (le nœud n'est attaché qu'une
    // frame ou deux après, d'où la boucle qui respecte le booléen renvoyé).
    // Disparition : le focus n'est rendu à la barre / au capteur QUE si le
    // bouton l'avait — jamais arraché à la barre de progression en cours
    // d'utilisation, ni à un menu audio / sous-titres.
    LaunchedEffect(skipVisible) {
        if (menuOpen) return@LaunchedEffect
        val target = when {
            skipVisible -> skipMarkerFocus
            !skipMarkerFocused -> return@LaunchedEffect
            showControls -> playPauseFocus
            else -> hiddenCatcherFocus
        }
        repeat(20) { attempt ->
            val ok = runCatching { target.requestFocus() }.getOrDefault(false)
            if (ok) return@LaunchedEffect
            if (attempt < 19) withFrameNanos { }
        }
    }

    // Retour doit toujours ramener immédiatement à la fiche : PlayerActivity
    // est empilée au-dessus de TitleDetailScreen, donc finish() conserve le
    // contexte et le bouton « Continuer à … » déjà calculé par la fiche.
    BackHandler(enabled = true) {
        when {
            showAudioDialog -> showAudioDialog = false
            showSubtitleDialog -> showSubtitleDialog = false
            // Écran d'erreur : la barre est déjà masquée par l'erreur, le
            // premier Retour ne doit pas être dépensé à la « replier ».
            errorMessage != null -> exitPlayerAction()
            // La barre visible absorbe d'abord un Retour — elle redescend
            // au lieu de quitter directement le lecteur. Un second Retour,
            // barre déjà masquée, quitte réellement.
            showControls -> showControls = false
            else -> exitPlayerAction()
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            // Toute pression de télécommande relance le minuteur
            // d'auto-masquage, même si elle ne déplace pas le focus (appui
            // "à vide" sur un overlay déjà affiché) — le D-pad seul ne doit
            // jamais laisser les contrôles s'éteindre en pleine navigation.
            // Retour est exclu : il doit pouvoir faire redescendre la barre
            // (BackHandler ci-dessus) sans qu'un poke() concurrent ne la
            // relance aussitôt via ce minuteur.
            .onPreviewKeyEvent { event ->
                if (event.type == KeyEventType.KeyDown && event.key != Key.Back) poke()
                false
            },
    ) {
        AndroidView(
            factory = { ctx ->
                PlayerView(ctx).apply {
                    player = exoPlayer
                    useController = false
                    // Sans ça, cette View native (focusable par défaut, y
                    // compris ses enfants type SurfaceView) capte le focus
                    // Android réel dès sa création et ne le rend jamais —
                    // les FocusRequester Compose plus haut réussissent leur
                    // premier appel (l'anneau visuel s'affiche une fois) mais
                    // TOUT le D-pad et les taps suivants partent dans le
                    // vide ensuite, silencieusement (confirmé en direct :
                    // DPAD_RIGHT n'a jamais déplacé le focus hors du bouton
                    // pause, un tap direct sur un autre bouton n'a rien fait
                    // non plus). Le rendu vidéo n'a besoin d'aucun focus.
                    isFocusable = false
                    isFocusableInTouchMode = false
                    descendantFocusability = android.view.ViewGroup.FOCUS_BLOCK_DESCENDANTS

                    // Sous-titres lisibles à distance sur un téléviseur : la
                    // taille par défaut de SubtitleView vise un écran tenu en
                    // main, trop petite vue du canapé. Ombre portée noire
                    // semi-transparente (EDGE_TYPE_DROP_SHADOW) au lieu d'un
                    // simple contour : diffuse mieux sur fond clair (scènes
                    // enneigées, ciel) tout en restant discret sur fond sombre.
                    // Police en gras (DEFAULT_BOLD) pour renforcer la
                    // lisibilité. S'applique à tout type de piste texte rendue
                    // par ExoPlayer (SRT/ASS/PGS une fois décodée en bitmap —
                    // PGS est nativement supporté par media3-exoplayer, pas
                    // besoin d'extension séparée).
                    subtitleView?.setApplyEmbeddedStyles(false)
                    subtitleView?.setApplyEmbeddedFontSizes(false)
                    subtitleView?.setStyle(
                        CaptionStyleCompat(
                            android.graphics.Color.WHITE,
                            android.graphics.Color.TRANSPARENT,
                            android.graphics.Color.TRANSPARENT,
                            CaptionStyleCompat.EDGE_TYPE_DROP_SHADOW,
                            android.graphics.Color.argb(200, 0, 0, 0),
                            Typeface.DEFAULT_BOLD,
                        ),
                    )
                    subtitleView?.setFractionalTextSize(0.07f)
                    subtitleView?.setBottomPaddingFraction(0.12f)
                }
            },
            modifier = Modifier.fillMaxSize(),
        )

        // Zone invisible plein écran qui capte tout appui D-pad pour
        // réafficher les contrôles quand ils sont masqués, sans rien faire
        // d'autre (évite qu'une pression perdue dans le vide ne fasse rien).
        if (!showControls) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .focusRequester(hiddenCatcherFocus)
                    .focusable()
                    .onPreviewKeyEvent { event ->
                        // Retour exclu du poke() : quand la barre est déjà
                        // masquée, c'est justement le cas que le BackHandler
                        // doit pouvoir quitter le lecteur — relancer le
                        // minuteur d'affichage ici entrait en course avec lui
                        // et pouvait laisser Retour sans aucun effet visible.
                        if (event.type == KeyEventType.KeyDown && event.key != Key.Back) poke()
                        // GAUCHE/DROITE barre masquée = reculer/avancer de 10 s
                        // tout de suite, comme sur les lecteurs de salon : avant,
                        // le premier appui ne faisait qu'afficher la barre et il
                        // fallait ensuite aller chercher ⏪/⏩. La barre s'ouvre
                        // sur le curseur, les appuis suivants prolongent le saut.
                        if (event.type == KeyEventType.KeyDown && (event.key == Key.DirectionLeft || event.key == Key.DirectionRight)) {
                            revealOnProgress = true
                            if (event.key == Key.DirectionLeft) seekBackAction() else seekForwardAction()
                            return@onPreviewKeyEvent true
                        }
                        // OK/Entrée est explicitement AVALÉ ici : sans ça, le
                        // focus passe à playPauseFocus (LaunchedEffect(showControls)
                        // ci-dessus) avant que le KEY_UP de cette même pression
                        // ne soit délivré, et ce KEY_UP tombe alors sur le
                        // nouveau focus — le bouton pause le reçoit et se
                        // déclenche dans la foulée. Un seul OK affichait donc
                        // la barre ET mettait en pause. Un premier OK ne fait
                        // plus que révéler la barre ; il faut un second OK,
                        // une fois le focus réellement sur pause, pour l'activer.
                        event.key == Key.DirectionCenter || event.key == Key.Enter || event.key == Key.NumPadEnter
                    }
                    .tvPointerClick { poke() },
            )
        }

        // Voile de chargement/buffering — fondu d'apparition/disparition
        // (jamais de flash : un voile qui apparaît d'un coup "clignote"
        // l'écran). Le re-buffering en cours de lecture reste un indicateur
        // discret en coin, la dernière image affichée. Le chargement INITIAL
        // (rien encore décodé) reprend le voile "optimizing" du player
        // desktop à l'identique (VideoPlayer.tsx ~L2553-2559) : fond noir
        // OPAQUE + le mark de marque animé + "Optimisation en cours…", au
        // lieu d'un scrim translucide générique — c'est le même instant
        // (sélection direct-play/repli avant la toute première image) que
        // desktop couvre avec ce voile, distinct du spinner de re-buffering
        // ci-dessous qui lui correspond au `buffering` desktop (mi-lecture).
        AnimatedVisibility(
            visible = loading && errorMessage == null,
            enter = fadeIn(tween(200)),
            exit = fadeOut(tween(250)),
            modifier = Modifier.fillMaxSize(),
        ) {
            Box(modifier = Modifier.fillMaxSize()) {
                if (hasRenderedFrame) {
                    // Re-buffering en cours de lecture : indicateur discret
                    // en coin, la dernière image reste affichée — jamais de
                    // gel visuel silencieux pendant un ralentissement réseau.
                    BufferingSpinner(
                        size = 21.dp,
                        modifier = Modifier.align(Alignment.TopEnd).padding(21.dp),
                    )
                } else {
                    Box(
                        modifier = Modifier.fillMaxSize().background(Color.Black),
                        contentAlignment = Alignment.Center,
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            // "lg" desktop (h-16 w-16 = 64dp) — même mark de
                            // marque que login/rail/à propos, pas un spinner
                            // générique inventé pour le lecteur.
                            AnimatedLogo(size = 48.dp)
                            Spacer(modifier = Modifier.height(12.dp))
                            Text(
                                text = "Optimisation en cours…",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color.White.copy(alpha = 0.6f),
                            )
                        }
                    }
                }
            }
        }

        // Notice furtive "Compatibilité optimisée…" lors du repli transcodage
        // — discrète, pas alarmante, disparaît d'elle-même (voir
        // LaunchedEffect(fallbackNotice) plus haut).
        AnimatedVisibility(
            visible = fallbackNotice != null,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier.align(Alignment.TopCenter).padding(top = 21.dp),
        ) {
            Box(
                modifier = Modifier
                    .background(Color.Black.copy(alpha = 0.55f), RoundedCornerShape(15.dp))
                    .padding(horizontal = 12.dp, vertical = 6.dp),
            ) {
                Text(
                    text = fallbackNotice ?: "",
                    style = MaterialTheme.typography.labelLarge.copy(color = MovvizInkSoft),
                )
            }
        }

        errorMessage?.let { msg ->
            val canRetry = errorKind != PlayerErrorKind.AUTH && errorKind != PlayerErrorKind.NOT_FOUND
            // Détails techniques grisés (codecs, résolution, code d'erreur)
            // — utiles pour diagnostiquer un titre non supporté depuis le
            // canapé, discrets pour les autres (labelSmall, couleur dim).
            val techDetails = remember(msg) { buildTechDetails(exoPlayer, lastError) }
            val retryFocus = remember { FocusRequester() }
            val exitFocus = remember { FocusRequester() }
            LaunchedEffect(Unit) {
                // Focus D-pad sur le premier bouton disponible — l'écran
                // d'erreur doit être pilotable à la télécommande comme tout
                // le reste (avant, les "boutons" texte n'étaient pas
                // focusables du tout, uniquement cliquables au pointeur).
                val target = if (canRetry) retryFocus else exitFocus
                repeat(5) { attempt ->
                    val ok = runCatching { target.requestFocus() }.getOrDefault(false)
                    if (ok) return@LaunchedEffect
                    if (attempt < 4) withFrameNanos { }
                }
            }
            Box(
                modifier = Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.72f)),
                contentAlignment = Alignment.Center,
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.padding(horizontal = 36.dp),
                ) {
                    Text(
                        text = msg,
                        style = MaterialTheme.typography.titleLarge,
                        color = Color.White,
                        textAlign = TextAlign.Center,
                    )
                    if (techDetails.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = techDetails,
                            style = MaterialTheme.typography.labelSmall,
                            color = MovvizInkDim,
                            textAlign = TextAlign.Center,
                            maxLines = 3,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    Spacer(modifier = Modifier.height(21.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                        if (canRetry) {
                            ErrorActionButton(
                                label = "Réessayer",
                                primary = true,
                                focusRequester = retryFocus,
                                onClick = {
                                    networkRetryCount = 0
                                    // Reprend dans le même mode qu'au moment de
                                    // l'échec (direct, audio-seul ou HLS
                                    // complet) — sinon un retry manuel après
                                    // échec du repli transcodage reviendrait au
                                    // direct-play et reproduirait la même
                                    // erreur non supportée à coup sûr.
                                    load(current, timelinePos(), level = fallbackLevel)
                                },
                            )
                        }
                        ErrorActionButton(
                            label = "Retour",
                            primary = false,
                            focusRequester = if (canRetry) null else exitFocus,
                            onClick = { exitPlayerAction() },
                        )
                    }
                }
            }
        }

        // Résolution/codec audio RÉELLEMENT décodés (pistes ExoPlayer), pas
        // devinés depuis le nom de fichier : la vérité de ce qui joue,
        // transcodage compris — un 4K transcodé en 1080p affiche 1080p, pas
        // la résolution source. Recalculé à chaque changement de piste
        // (tracksVersion, déjà incrémenté par onTracksChanged plus haut).
        val (resolutionLabel, audioCodecMime, audioChannelCount) = remember(tracksVersion) {
            var height = 0
            var mime: String? = null
            var channels = 0
            exoPlayer.currentTracks.groups.forEach { g ->
                if (g.length == 0) return@forEach
                val f = runCatching { g.getTrackFormat(0) }.getOrNull() ?: return@forEach
                when (g.type) {
                    C.TRACK_TYPE_VIDEO -> if (f.height > height) height = f.height
                    C.TRACK_TYPE_AUDIO -> if (g.isSelected) { mime = f.sampleMimeType; channels = f.channelCount }
                }
            }
            Triple(resolutionLabelFor(height), mime, channels)
        }

        // Overlay plein écran (titre haut, boutons centre, progression bas) —
        // fade pur, sans slide : un déplacement est perçu comme un saut,
        // Netflix ne fait que des fondus (alpha GPU, zéro layout).
        AnimatedVisibility(
            visible = showControls && errorMessage == null,
            enter = fadeIn(tween(220)),
            exit = fadeOut(tween(220)),
            modifier = Modifier.fillMaxSize(),
        ) {
            ControlsOverlay(
                title = mainTitle,
                resolutionLabel = resolutionLabel,
                audioCodecMime = audioCodecMime,
                audioChannelCount = audioChannelCount,
                audioFormatLabel = playedServerAudioTrack(serverAudioStreams, activeAudioStreamId())
                    ?.takeIf { audioFamilyOfCodec(it.codec) == audioFamilyOfMime(audioCodecMime) }
                    ?.let { audioFormatName(it.codec, it.profile, it.title) },
                subtitle = current.label,
                isPlaying = isPlaying,
                player = exoPlayer,
                // La barre suit la cible en attente d'une rafale, et ses
                // flèches s'y ajoutent au lieu de sauter à chaque appui.
                positionProvider = { displayedPos() },
                durationProvider = { timelineDur() },
                onSeekTo = { queueSeekTo(it) },
                hasNext = hasNext,
                hasPrev = hasPrev,
                fallbackLevel = fallbackLevel,
                audioCopied = remuxActive && fallbackLevel == 1 && remuxCopiesAudio(
                    (serverAudioStreams.firstOrNull { it.id == activeAudioStreamId() }
                        ?: serverAudioStreams.firstOrNull { it.selected }
                        ?: serverAudioStreams.firstOrNull())?.codec
                ),
                playPauseFocus = playPauseFocus,
                progressFocus = progressFocus,
                audioButtonFocus = audioButtonFocus,
                subtitleButtonFocus = subtitleButtonFocus,
                onInteraction = { poke() },
                onPlayPause = { playPauseAction() },
                onSeekBack = { seekBackAction() },
                onSeekForward = { seekForwardAction() },
                onPrevEpisode = { prevEpisodeAction() },
                onNextEpisode = { nextEpisodeAction() },
                onOpenAudio = { poke(); showAudioDialog = true },
                onOpenSubtitles = { poke(); showSubtitleDialog = true },
            )
        }

        // Indicateur centré "+10s"/"-10s" — feedback visuel quand on
        // avance/recule, fondu rapide pour ne pas gêner la lecture.
        AnimatedVisibility(
            visible = seekIndicator != null,
            enter = fadeIn(tween(100)),
            exit = fadeOut(tween(300)),
            modifier = Modifier.fillMaxSize(),
        ) {
            Box(contentAlignment = Alignment.Center) {
                Box(
                    modifier = Modifier
                        .background(Color.Black.copy(alpha = 0.65f), CircleShape)
                        .padding(horizontal = 21.dp, vertical = 14.dp),
                ) {
                    Text(
                        text = seekIndicator ?: "",
                        style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.Bold),
                        color = Color.White,
                    )
                }
            }
        }

        // Zone d'actions playback unifiée ("Skip Intro/Credits" + "Up
        // Next") — le marqueur est toujours au-dessus du dock de contrôle
        // et du teaser d'épisode. Les deux actions ne se superposent jamais,
        // y compris si l'intro se termine tout près du prochain épisode.
        val skipBottom = if (showControls) 143.dp else 42.dp
        // "Passer l'intro / générique" — bottom-right, au-dessus du
        // panneau "Épisode suivant" s'il existe ; visible même quand les
        // contrôles sont masqués, mais ne vole jamais le focus d'un menu
        // ouvert (audio, sous-titres, contrôles, erreur).
        AnimatedVisibility(
            visible = skipVisible,
            enter = fadeIn(tween(200)) + slideInVertically(tween(220)) { it / 2 },
            exit = fadeOut(tween(160)),
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 42.dp, bottom = skipBottom),
        ) {
            val label = markerSkipLabel(activeMarker?.type ?: "credits", hasNext)
            SkipMarkerButton(
                label = label,
                focusRequester = skipMarkerFocus,
                onSkip = { skipMarkerAction() },
                onFocusChange = { skipMarkerFocused = it },
                onWakeControls = { poke() },
            )
        }

        if (showAudioDialog) {
            @Suppress("UNUSED_EXPRESSION") tracksVersion // souscrit cette recomposition aux changements de pistes
            TrackDialog(
                title = "Piste audio",
                tracks = serverAudioTrackOptions(exoPlayer, serverAudioStreams, activeAudioStreamId(), audioPathDetail(exoPlayer, serverAudioStreams, activeAudioStreamId(), audioPassthroughActive)),
                onSelect = { groupIndex, trackIndex ->
                    val stream = serverAudioStreams.getOrNull(trackIndex)
                    val group = exoPlayer.currentTracks.groups.getOrNull(groupIndex)
                    val alreadyActive = stream != null && stream.id == activeAudioStreamId()
                    if (stream != null) chosenAudioStreamId = stream.id
                    // Piste absente du flux, ou que cet appareil ne décode pas :
                    // le serveur relance le flux avec elle, à la même position.
                    val canReload = level1FfmpegAvailable || fallbackLevel > 0
                    if (group != null && (group.isTrackSupported(0) || !canReload)) {
                        applyTrackOverride(exoPlayer, C.TRACK_TYPE_AUDIO, group)
                    } else if (stream != null && canReload && !(group == null && alreadyActive)) {
                        fallbackLevel = maxOf(fallbackLevel, 1)
                        load(queue[currentIndex], timelinePos(), level = fallbackLevel, autoplay = exoPlayer.playWhenReady)
                    }
                    showAudioDialog = false
                },
                onDismiss = { showAudioDialog = false },
            )
        }
        if (showSubtitleDialog) {
            @Suppress("UNUSED_EXPRESSION") tracksVersion
            TrackDialog(
                title = "Sous-titres",
                tracks = subtitleTrackOptions(exoPlayer),
                onSelect = { groupIndex, _ ->
                    val prefKey = subtitlePreferenceKey(queue[currentIndex])
                    subtitlePreferenceAppliedFor = prefKey
                    if (groupIndex < 0) {
                        playbackPrefs.saveSubtitlePreference(prefKey, enabled = false)
                        exoPlayer.trackSelectionParameters = exoPlayer.trackSelectionParameters.buildUpon()
                            .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true)
                            .clearOverridesOfType(C.TRACK_TYPE_TEXT)
                            .build()
                    } else {
                        val group = exoPlayer.currentTracks.groups[groupIndex]
                        val language = group.getTrackFormat(0).language
                        playbackPrefs.saveSubtitlePreference(prefKey, enabled = true, language = language)
                        applyTrackOverride(exoPlayer, C.TRACK_TYPE_TEXT, group)
                    }
                    showSubtitleDialog = false
                },
                onDismiss = { showSubtitleDialog = false },
                includeOffOption = true,
            )
        }

        if (stillWatchingPrompt) {
            val next = queue.getOrNull(currentIndex)
            StillWatchingOverlay(
                title = mainTitle,
                nextEpisode = next?.let { item ->
                    listOfNotNull(
                        if (item.seasonNumber >= 0 && item.episodeNumber >= 0) "S%02d · E%02d".format(item.seasonNumber, item.episodeNumber) else null,
                        item.label?.takeIf { it.isNotBlank() },
                    ).joinToString("  —  ").ifBlank { null }
                },
                onContinue = { continueWatchingAction() },
                onStop = { exitPlayerAction() },
            )
        }
    }
}

/**
 * « Vous regardez toujours ? » — façon Netflix, après plusieurs épisodes
 * enchaînés sans aucune touche. L'épisode suivant attend en pause derrière ;
 * sans réponse rien ne joue et la veille de la TV reprend d'elle-même.
 * Boutons : gris au repos, blancs à texte noir seulement au focus.
 */
@Composable
private fun StillWatchingOverlay(
    title: String,
    nextEpisode: String?,
    onContinue: () -> Unit,
    onStop: () -> Unit,
) {
    val continueFocus = remember { FocusRequester() }
    BackHandler { onStop() }
    LaunchedEffect(Unit) {
        repeat(20) {
            if (runCatching { continueFocus.requestFocus() }.getOrDefault(false)) return@LaunchedEffect
            delay(50)
        }
    }
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.horizontalGradient(listOf(Color.Black.copy(alpha = 0.92f), Color.Black.copy(alpha = 0.55f), Color.Black.copy(alpha = 0.25f))))
            .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.7f)))),
    ) {
        Column(
            modifier = Modifier
                .align(Alignment.CenterStart)
                .padding(start = 72.dp, end = 72.dp)
                .widthIn(max = 620.dp),
        ) {
            Text(
                text = "Vous regardez toujours",
                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Medium),
                color = MovvizInkSoft,
            )
            Text(
                text = "$title ?",
                style = MaterialTheme.typography.displaySmall.copy(fontWeight = FontWeight.Bold),
                color = Color.White,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.padding(top = 4.dp),
            )
            if (nextEpisode != null) {
                Text(
                    text = "À suivre : $nextEpisode",
                    style = MaterialTheme.typography.bodyLarge,
                    color = MovvizInkSoft,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(top = 12.dp),
                )
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(16.dp),
                modifier = Modifier.padding(top = 32.dp),
            ) {
                StillWatchingButton(label = "Continuer à regarder", icon = MovvizIconPlay, onClick = onContinue, modifier = Modifier.focusRequester(continueFocus))
                StillWatchingButton(label = "Arrêter", icon = null, onClick = onStop)
            }
        }
    }
}

@Composable
private fun StillWatchingButton(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(50)
    Surface(
        onClick = onClick,
        modifier = modifier
            .tvFocusLift(focused, shape = shape)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1.04f),
        colors = ClickableSurfaceDefaults.colors(
            containerColor = Color.White.copy(alpha = 0.16f),
            contentColor = Color.White,
            focusedContainerColor = Color.White,
            focusedContentColor = Color.Black,
        ),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.padding(horizontal = 26.dp, vertical = 13.dp),
        ) {
            if (icon != null) Icon(imageVector = icon, contentDescription = null, tint = if (focused) Color.Black else Color.White, modifier = Modifier.size(18.dp))
            Text(text = label, style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold))
        }
    }
}

/** Changer de piste audio applique juste un override de sélection sur le
 *  MediaItem déjà chargé — ExoPlayer ne recrée pas la source ni ne relance
 *  la lecture depuis le début, la position courante est conservée (vérifié
 *  en direct : bascule de piste en cours de lecture sans saut de position). */
private fun applyTrackOverride(player: ExoPlayer, trackType: Int, group: androidx.media3.common.Tracks.Group) {
    player.trackSelectionParameters = player.trackSelectionParameters.buildUpon()
        .setTrackTypeDisabled(trackType, false)
        .setOverrideForType(TrackSelectionOverride(group.mediaTrackGroup, 0))
        .build()
}

/** Deux codes de langue (« fr », « fra », « fre »…) désignent-ils la même langue ? */
private fun sameLanguage(a: String?, b: String?): Boolean {
    if (a.isNullOrBlank() || b.isNullOrBlank()) return false
    return androidx.media3.common.util.Util.normalizeLanguageCode(a.lowercase()) ==
        androidx.media3.common.util.Util.normalizeLanguageCode(b.lowercase())
}

private data class TrackOption(val groupIndex: Int, val trackIndex: Int, val label: String, val selected: Boolean, val detail: String? = null)

/** Libellés des pistes alignés sur le lecteur web (trackLabels.ts) :
 *  « Français · E-AC-3 5.1 » — lus du Format ExoPlayer, donc valables sans
 *  aucune liaison Plex. Le titre du conteneur n'est ajouté que s'il apporte
 *  une information en plus. */
private fun trackLanguageName(code: String?): String? {
    if (code.isNullOrBlank() || code == "und") return null
    val locale = java.util.Locale.forLanguageTag(code)
    val name = locale.getDisplayLanguage(java.util.Locale.getDefault())
    return if (name.isNullOrBlank()) code.uppercase() else name.replaceFirstChar { it.uppercase() }
}

private fun audioChannelLayout(channels: Int): String? = when {
    channels <= 0 -> null
    channels <= 2 -> "$channels.0"
    else -> "${channels - 1}.1"
}

private fun trackLabelParts(parts: List<String?>): String =
    parts.filterNotNull().map { it.trim() }.filter { it.isNotEmpty() }.distinctBy { it.lowercase() }.joinToString(" · ")

private fun audioTrackLabel(format: androidx.media3.common.Format): String {
    val codec = listOfNotNull(codecShortName(format.sampleMimeType), audioChannelLayout(format.channelCount)).joinToString(" ")
    val language = trackLanguageName(format.language)
    val title = format.label?.takeIf { it.isNotBlank() && !it.equals(language, ignoreCase = true) && !it.contains(codec, ignoreCase = true) }
    return trackLabelParts(listOf(language, codec.ifEmpty { null }, title)).ifEmpty { "Piste audio" }
}

private fun subtitleTrackLabel(format: androidx.media3.common.Format): String {
    val language = trackLanguageName(format.language)
    val codec = when (format.sampleMimeType) {
        MimeTypes.APPLICATION_SUBRIP -> "SRT"
        MimeTypes.TEXT_SSA -> "ASS"
        MimeTypes.TEXT_VTT -> "WebVTT"
        MimeTypes.APPLICATION_PGS -> "PGS"
        MimeTypes.APPLICATION_VOBSUB -> "VobSub"
        MimeTypes.APPLICATION_TX3G -> "TX3G"
        else -> null
    }
    val title = format.label?.takeIf { it.isNotBlank() && !it.equals(language, ignoreCase = true) }
    val forced = if (format.selectionFlags and C.SELECTION_FLAG_FORCED != 0) "Forcé" else null
    return trackLabelParts(listOf(language, codec, title, forced)).ifEmpty { "Sous-titres" }
}

/** Libellé d'une piste décrite par le serveur : mêmes noms et même nettoyage du
 *  titre que le desktop (src/lib/playback/trackLabels.ts). */
private val AUDIO_CODEC_NAMES = mapOf(
    "aac" to "AAC", "ac3" to "AC-3", "eac3" to "E-AC-3", "dts" to "DTS", "dca" to "DTS", "truehd" to "TrueHD",
    "mlp" to "TrueHD", "flac" to "FLAC", "opus" to "Opus", "vorbis" to "Vorbis", "mp3" to "MP3", "mp2" to "MP2",
    "pcm" to "PCM", "alac" to "ALAC",
)
private val TRACK_TITLE_NOISE = setOf(
    "fr", "fre", "fra", "en", "eng", "de", "ger", "deu", "it", "ita", "es", "spa", "nl", "dut", "nld", "pt", "por",
    "full", "forced", "forcé", "forcés", "forces", "complet", "complets", "srt", "subrip", "pgs", "ass", "ssa",
    "vobsub", "sub", "subs", "subtitle", "subtitles", "audio",
)

private fun serverAudioCodecName(codec: String): String {
    val key = codec.lowercase().replace(Regex("[. _-]"), "")
    return when {
        key.isEmpty() -> ""
        key.startsWith("pcm") -> "PCM"
        else -> AUDIO_CODEC_NAMES[key] ?: key.uppercase()
    }
}

/** Nom exact du format audio (« DTS-HD MA », « DTS:X », « TrueHD Atmos »…) — même règle
 *  que audioFormatName du desktop (src/lib/playback/trackLabels.ts). Plex ne connaît ni
 *  DTS:X ni Atmos : le titre de la piste sert alors de repli, seulement pour une famille
 *  qui peut les porter. */
internal fun audioFormatName(codec: String, profile: String, title: String?): String {
    val base = serverAudioCodecName(codec)
    val key = codec.lowercase().replace(Regex("[. _-]"), "")
    val p = profile.lowercase()
    val text = "$p ${title.orEmpty().lowercase()}"
    if (key == "dts" || key == "dca") {
        return when {
            Regex("dts\\s*[:-]?\\s*x\\b").containsMatchIn(text) -> "DTS:X"
            Regex("\\bma\\b|hd[\\s-]*ma\\b|master audio").containsMatchIn(text) -> "DTS-HD MA"
            Regex("\\bhra\\b|high resolution").containsMatchIn(text) -> "DTS-HD HRA"
            p.contains("express") -> "DTS Express"
            Regex("dts[\\s-]*es\\b").containsMatchIn(text) -> "DTS-ES"
            else -> base
        }
    }
    if ((key == "truehd" || key == "mlp" || key == "eac3") && text.contains("atmos")) return "$base Atmos"
    return base
}

/** Famille d'une piste décrite par le serveur, pour la comparer à ce que joue le lecteur. */
private fun audioFamilyOfCodec(codec: String?): String? {
    val key = codec.orEmpty().lowercase().replace(Regex("[. _-]"), "")
    return when {
        key.isEmpty() -> null
        key == "dts" || key == "dca" -> "dts"
        key == "truehd" || key == "mlp" -> "truehd"
        key.startsWith("pcm") -> "pcm"
        else -> key
    }
}

/** Piste du serveur actuellement jouée (celle choisie, sinon celle par défaut). */
private fun playedServerAudioTrack(tracks: List<StreamAudioTrackDto>, activeId: String?): StreamAudioTrackDto? =
    tracks.firstOrNull { it.id == activeId } ?: tracks.firstOrNull { it.selected } ?: tracks.firstOrNull()

/** Format joué par ExoPlayer (piste audio sélectionnée). */
private fun playedAudioMime(player: ExoPlayer): String? = player.currentTracks.groups
    .firstOrNull { it.type == C.TRACK_TYPE_AUDIO && it.isSelected && it.length > 0 }
    ?.let { runCatching { it.getTrackFormat(0).sampleMimeType }.getOrNull() }

/** Sous la piste en cours dans le menu : converti par le serveur (famille jouée différente
 *  de celle de la piste), envoyé tel quel à l'ampli, ou décodé par l'appareil. */
private fun audioPathDetail(player: ExoPlayer, tracks: List<StreamAudioTrackDto>, activeId: String?, passthrough: Boolean?): String? {
    val source = audioFamilyOfCodec(playedServerAudioTrack(tracks, activeId)?.codec)
    val played = audioFamilyOfMime(playedAudioMime(player)) ?: return null
    if (source != null && source != played) return "Converti par le serveur"
    return when (passthrough) {
        true -> "Envoyé tel quel à l'ampli"
        false -> "Décodé par l'appareil"
        null -> null
    }
}

/** Famille du format réellement joué par ExoPlayer. */
private fun audioFamilyOfMime(mime: String?): String? = when (mime) {
    MimeTypes.AUDIO_DTS, MimeTypes.AUDIO_DTS_HD, MimeTypes.AUDIO_DTS_EXPRESS, MimeTypes.AUDIO_DTS_X -> "dts"
    MimeTypes.AUDIO_TRUEHD -> "truehd"
    MimeTypes.AUDIO_E_AC3, MimeTypes.AUDIO_E_AC3_JOC -> "eac3"
    MimeTypes.AUDIO_AC3 -> "ac3"
    MimeTypes.AUDIO_AAC -> "aac"
    MimeTypes.AUDIO_FLAC -> "flac"
    MimeTypes.AUDIO_OPUS -> "opus"
    MimeTypes.AUDIO_VORBIS -> "vorbis"
    MimeTypes.AUDIO_MPEG -> "mp3"
    MimeTypes.AUDIO_RAW -> "pcm"
    else -> null
}

internal fun serverAudioTrackLabel(track: StreamAudioTrackDto): String {
    val codecName = serverAudioCodecName(track.codec)
    val format = audioFormatName(track.codec, track.profile, track.title)
    val codec = listOfNotNull(format.ifEmpty { null }, audioChannelLayout(track.channels)).joinToString(" ")
    // Le titre ne répète pas le format déjà nommé (« DTS-HD MA », « Atmos »…).
    val precise = if (format != codecName) listOf(format, "hd", "ma", "hra", "x", "atmos", "dolby", "truehd") else emptyList()
    val redundant = (listOf(track.language, codecName, track.codec) + precise)
        .flatMap { it.lowercase().split(Regex("[^\\p{L}\\p{N}]+")) }
        .filter { it.isNotEmpty() }
        .toSet()
    val title = track.title.orEmpty().split(Regex("[^\\p{L}\\p{N}.+]+"))
        .filter { it.isNotEmpty() }
        .filter { token ->
            val lower = token.lowercase()
            lower !in TRACK_TITLE_NOISE && lower !in redundant && !lower.matches(Regex("\\d+(\\.\\d+)?"))
        }
        .joinToString(" ")
    return trackLabelParts(listOf(track.language, codec, title)).ifEmpty { "Piste audio" }
}

private val AUDIO_LANGUAGE_PREFIXES = mapOf(
    "fr" to listOf("french", "fr", "fre", "fra"),
    "en" to listOf("english", "en", "eng"),
    "it" to listOf("italian", "it", "ita"),
    "nl" to listOf("dutch", "nl", "nld", "dut", "nederlands"),
    "de" to listOf("german", "de", "ger", "deu"),
    "es" to listOf("spanish", "es", "spa"),
)

private fun preferredServerAudioTrack(tracks: List<StreamAudioTrackDto>, language: String): StreamAudioTrackDto? {
    val prefixes = AUDIO_LANGUAGE_PREFIXES[language] ?: return null
    return tracks.firstOrNull { track ->
        val name = track.language.lowercase()
        name.isNotEmpty() && prefixes.any { name.startsWith(it) }
    }
}

/** Le menu liste toujours les pistes du serveur. Quand le flux lu les contient
 *  toutes, chacune est reliée par position au groupe du lecteur ; sinon le groupe
 *  est négatif et choisir la piste relance le flux avec elle. */
private fun serverAudioTrackOptions(player: ExoPlayer, tracks: List<StreamAudioTrackDto>, activeId: String?, selectedDetail: String? = null): List<TrackOption> {
    if (tracks.isEmpty()) return audioTrackOptions(player)
    val groups = player.currentTracks.groups.withIndex().filter { it.value.type == C.TRACK_TYPE_AUDIO }
    val aligned = groups.size == tracks.size
    return tracks.mapIndexed { i, track ->
        val group = groups.getOrNull(i)?.takeIf { aligned }
        val selected = group?.value?.isSelected ?: (track.id == activeId)
        TrackOption(group?.index ?: (-1 - i), i, serverAudioTrackLabel(track), selected, if (selected) selectedDetail else null)
    }
}

private fun audioTrackOptions(player: ExoPlayer): List<TrackOption> =
    player.currentTracks.groups
        .withIndex()
        .filter { it.value.type == C.TRACK_TYPE_AUDIO }
        .map { (i, g) ->
            TrackOption(i, 0, audioTrackLabel(g.getTrackFormat(0)), g.isSelected)
        }

private fun subtitleTrackOptions(player: ExoPlayer): List<TrackOption> =
    player.currentTracks.groups
        .withIndex()
        .filter { it.value.type == C.TRACK_TYPE_TEXT }
        .map { (i, g) ->
            TrackOption(i, 0, subtitleTrackLabel(g.getTrackFormat(0)), g.isSelected)
        }

/** Petit indicateur de chargement/tampon rotatif aux couleurs de marque —
 *  cohérent avec le pattern "Loader2 spin" utilisé ailleurs dans l'app pour
 *  les actions asynchrones courtes. La rotation passe par graphicsLayer
 *  (mise à jour en phase de dessin, zéro recomposition) et non
 *  Modifier.rotate() qui relirait l'angle en composition à chaque frame —
 *  pendant un re-buffering prolongé, le reste de l'écran ne doit pas
 *  repasser par la composition. */
@Composable
private fun BufferingSpinner(size: Dp, modifier: Modifier = Modifier) {
    // Couleurs de marque lues en composition : les lambdas de dessin ci-dessous ne sont pas composables.
    val brandC = MovvizTheme.palette.brand
    val brand2C = MovvizTheme.palette.brand2
    val brandGlowC = MovvizTheme.palette.brandGlow
    val transition = rememberInfiniteTransition(label = "buffering")
    val angle by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(animation = tween(900, easing = LinearEasing), repeatMode = RepeatMode.Restart),
        label = "angle",
    )
    Canvas(modifier = modifier.size(size).graphicsLayer { rotationZ = angle }) {
        drawArc(
            brush = Brush.sweepGradient(listOf(Color.Transparent, brandC, brand2C)),
            startAngle = 0f,
            sweepAngle = 300f,
            useCenter = false,
            style = Stroke(width = size.toPx() * 0.18f, cap = StrokeCap.Round),
            size = Size(size.toPx(), size.toPx()),
        )
    }
}

/** Barre de progression isolée — le SEUL composable autorisé à se
 *  recomposer pendant la lecture. Elle possède ses propres états de
 *  position/durée/buffer mis à jour par un ticker interne (4 lectures/s
 *  max) : les recompositions restent contenues ici, le titre et les
 *  boutons de l'overlay ne repassent jamais par la composition à chaque
 *  frame (règle de perf du lecteur : zéro recomposition racine pendant la
 *  lecture, voir PlayerScreen). */
@Composable
private fun PlayerProgressBar(
    player: ExoPlayer,
    positionProvider: () -> Long,
    durationProvider: () -> Long,
    onSeekTo: (Long) -> Unit,
    modifier: Modifier = Modifier,
    focusRequester: FocusRequester? = null,
    onMoveToControls: (() -> Unit)? = null,
    onInteraction: (() -> Unit)? = null,
) {
    // Couleurs de marque lues en composition : les lambdas de dessin ci-dessous ne sont pas composables.
    val brandC = MovvizTheme.palette.brand
    val brand2C = MovvizTheme.palette.brand2
    val brandGlowC = MovvizTheme.palette.brandGlow
    var positionMs by remember { mutableStateOf(0L) }
    var durationMs by remember { mutableStateOf(0L) }
    var bufferedPercent by remember { mutableStateOf(0) }
    LaunchedEffect(player) {
        while (true) {
            delay(250)
            positionMs = positionProvider()
            durationMs = durationProvider()
            bufferedPercent = player.bufferedPercentage
        }
    }
    val progress = if (durationMs > 0) (positionMs.toFloat() / durationMs.toFloat()).coerceIn(0f, 1f) else 0f
    val buffered = (bufferedPercent / 100f).coerceIn(0f, 1f)
    // Même langage visuel que la barre desktop (VideoPlayer.tsx ~L2717-2733) :
    // piste bg-white/14, tampon bg-white/20 posé PAR-DESSUS, remplissage
    // dégradé de marque avec halo, poignée blanche cerclée d'un anneau sombre
    // + halo de marque. Hauteur légèrement plus épaisse qu'en web (6dp au
    // lieu de 1.5px≈6px CSS à l'échelle desktop, mais lu ici à plusieurs
    // mètres) pour rester lisible depuis le canapé — seule adaptation
    // délibérée à la distance TV, la palette/les formes ne changent pas.
    var focused by remember { mutableStateOf(false) }
    Column(
        modifier = modifier
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            .onFocusChanged { focused = it.isFocused }
            .focusable()
            // Une SeekBar Compose standard ne fournit pas un graphe D-pad
            // fiable avec un PlayerView natif derrière elle. Ces touches sont
            // donc gérées ici, au point qui possède réellement la position.
            .onPreviewKeyEvent { event ->
                if (event.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                when (event.key) {
                    Key.DirectionLeft -> {
                        onSeekTo(positionProvider() - SEEK_STEP_MS)
                        onInteraction?.invoke()
                        true
                    }
                    Key.DirectionRight -> {
                        onSeekTo(positionProvider() + SEEK_STEP_MS)
                        onInteraction?.invoke()
                        true
                    }
                    Key.DirectionDown -> {
                        onMoveToControls?.invoke()
                        true
                    }
                    else -> false
                }
            },
    ) {
        Box(modifier = Modifier.fillMaxWidth().height(5.dp)) {
            // Piste de fond — bg-white/14 desktop.
            Box(modifier = Modifier.fillMaxSize().background(if (focused) Color.White.copy(alpha = 0.28f) else Color.White.copy(alpha = 0.14f), RoundedCornerShape(2.dp)))
            // Zone déjà tamponnée — bg-white/20 desktop, posée sur toute la
            // largeur tamponnée (le remplissage de lecture, dessiné après,
            // recouvre la portion déjà lue : le résultat visuel est identique
            // au segment "joué → tamponné" du desktop sans matcher son calcul
            // de largeur relative).
            Box(
                modifier = Modifier
                    .fillMaxWidth(buffered)
                    .fillMaxHeight()
                    .background(Color.White.copy(alpha = 0.2f), RoundedCornerShape(2.dp)),
            )
            // Progression — dessinée au Canvas pour le halo : la lueur sous
            // le trait net (même dégradé en alpha faible, plus épaisse)
            // donne l'effet "glow" Netflix sans bitmap ni shader, purement
            // GPU (drawRoundRect), et la fraction est relue en phase de
            // dessin sans recomposer le reste de l'overlay.
            Canvas(modifier = Modifier.fillMaxSize()) {
                val w = size.width * progress
                val core = size.height
                if (w > 0f) {
                    drawRoundRect(
                        brush = Brush.horizontalGradient(listOf(brandC.copy(alpha = 0.35f), brand2C.copy(alpha = 0.35f))),
                        topLeft = Offset(0f, core / 2f - core * 1.6f),
                        size = Size(w, core * 3.2f),
                        cornerRadius = CornerRadius(core * 1.6f),
                    )
                    drawRoundRect(
                        brush = Brush.horizontalGradient(listOf(brandC, brand2C)),
                        topLeft = Offset.Zero,
                        size = Size(w, core),
                        cornerRadius = CornerRadius(core / 2f),
                    )
                }
                // Poignée permanente : sur TV la ligne seule est trop fine
                // pour que la position soit lisible à distance, contrairement
                // au desktop où elle n'apparaît qu'au survol — même trio que
                // desktop (cercle blanc + anneau sombre + halo de marque),
                // juste toujours visible ici plutôt que conditionné au hover
                // qui n'existe pas au D-pad.
                val handleX = w.coerceIn(core, size.width - core)
                val handleCenter = Offset(handleX, core / 2f)
                drawCircle(
                    brush = Brush.radialGradient(
                        listOf(brandGlowC.copy(alpha = 0.55f), Color.Transparent),
                        center = handleCenter,
                        radius = core * 3.2f,
                    ),
                    radius = core * 3.2f,
                    center = handleCenter,
                )
                drawCircle(color = Color(0xFF13131B), radius = core * 1.3f, center = handleCenter)
                drawCircle(color = if (focused) brand2C else Color.White, radius = if (focused) core * 1.25f else core * 1.0f, center = handleCenter)
            }
        }
        Spacer(modifier = Modifier.height(6.dp))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            // tabular-nums desktop : chiffres à chasse fixe pour que le
            // libellé ne "gigote" pas seconde par seconde.
            Text(text = formatTime(positionMs), style = timeLabelStyle())
            Text(text = formatTime(durationMs), style = timeLabelStyle())
        }
    }
}

@Composable
private fun timeLabelStyle() = MaterialTheme.typography.labelSmall.copy(
    color = Color.White.copy(alpha = 0.72f),
    fontFeatureSettings = "tnum",
)

/** Heure système actuelle, "HH:mm" — juste un repère pendant la lecture,
 *  pas une horloge à la seconde : une minute de résolution suffit et évite
 *  une recomposition inutile 60 fois plus fréquente que nécessaire. */
@Composable
private fun currentClockLabel(): String {
    val formatter = remember { java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()) }
    var label by remember { mutableStateOf(formatter.format(java.util.Date())) }
    LaunchedEffect(Unit) {
        while (true) {
            label = formatter.format(java.util.Date())
            delay(30_000L)
        }
    }
    return label
}

/** « Fin à HH:mm » d'après la position et la durée courantes, ou null tant
 *  que la durée n'est pas connue. Rafraîchi toutes les 5 s : la minute
 *  affichée ne bouge que lors d'une pause ou d'un saut. */
@Composable
private fun endsAtLabel(positionProvider: () -> Long, durationProvider: () -> Long): String? {
    val formatter = remember { java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()) }
    var label by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) {
        while (true) {
            val remaining = durationProvider() - positionProvider()
            label = if (durationProvider() > 0L && remaining > 0L) {
                "Fin à " + formatter.format(java.util.Date(System.currentTimeMillis() + remaining))
            } else null
            delay(5_000L)
        }
    }
    return label
}

/** Overlay premium : un titre calme en haut, les gestes de lecture au centre
 * et un vrai dock en verre au bas. La hiérarchie reste Netflix (lecture
 * immédiate), la finition adopte le volume/les séparations d'Apple TV et
 * d'Infuse — sans cacher l'image sous trois barres opaques. */
@Composable
private fun ControlsOverlay(
    title: String,
    subtitle: String?,
    isPlaying: Boolean,
    player: ExoPlayer,
    positionProvider: () -> Long,
    durationProvider: () -> Long,
    onSeekTo: (Long) -> Unit,
    hasNext: Boolean,
    hasPrev: Boolean,
    fallbackLevel: Int,
    audioCopied: Boolean = false,
    resolutionLabel: String?,
    audioCodecMime: String?,
    audioChannelCount: Int,
    audioFormatLabel: String? = null,
    playPauseFocus: FocusRequester,
    progressFocus: FocusRequester,
    audioButtonFocus: FocusRequester,
    subtitleButtonFocus: FocusRequester,
    onInteraction: () -> Unit,
    onPlayPause: () -> Unit,
    onSeekBack: () -> Unit,
    onSeekForward: () -> Unit,
    onPrevEpisode: () -> Unit,
    onNextEpisode: () -> Unit,
    onOpenAudio: () -> Unit,
    onOpenSubtitles: () -> Unit,
) {
    // Ombre portée partagée titre/sous-titre — sans elle un texte blanc
    // disparaît sur une image claire (scène enneigée, ciel…). Le Shadow
    // Compose est du rendu texte natif, pas un overlay supplémentaire.
    val titleShadow = Shadow(color = Color.Black.copy(alpha = 0.8f), offset = Offset(0f, 2f), blurRadius = 8f)
    Box(
        modifier = Modifier
            .fillMaxSize()
            // Un tap sur une zone vide de l'overlay relance juste le
            // minuteur d'auto-masquage (les boutons consomment leurs taps).
            .tvPointerClick { onInteraction() },
    ) {
        // Zone haute : titre + libellé saison/épisode à gauche, heure actuelle
        // à droite — juste un repère, pas une horloge à la seconde près.
        Row(
            verticalAlignment = Alignment.Top,
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .background(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.85f), Color.Transparent)))
                .padding(horizontal = 42.dp)
                .padding(top = 27.dp, bottom = 27.dp),
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.headlineMedium.copy(shadow = titleShadow),
                    color = MovvizInk,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (!subtitle.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(3.dp))
                    Text(
                        text = subtitle,
                        style = MaterialTheme.typography.bodyMedium.copy(shadow = titleShadow),
                        color = MovvizInkSoft,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            Spacer(modifier = Modifier.width(21.dp))
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = currentClockLabel(),
                    style = MaterialTheme.typography.headlineMedium.copy(shadow = titleShadow),
                    color = MovvizInk,
                    maxLines = 1,
                )
                // « Fin à 21:47 » : l'heure à laquelle le titre se termine si on
                // continue maintenant — le repère qu'on cherche depuis le canapé.
                val endsAt = endsAtLabel(positionProvider, durationProvider)
                if (endsAt != null) {
                    Spacer(modifier = Modifier.height(3.dp))
                    Text(
                        text = endsAt,
                        style = MaterialTheme.typography.bodyMedium.copy(shadow = titleShadow),
                        color = MovvizInkSoft,
                        maxLines = 1,
                    )
                }
            }
        }

        // Toutes les interactions sont volontairement dans le dock : aucune
        // capsule centrale concurrente ne peut voler le focus au D-pad.
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.BottomCenter)
                .padding(horizontal = 36.dp, vertical = 21.dp)
                // rounded-[22px] desktop (VideoPlayer.tsx ~L2680) — même rayon
                // que le panneau flottant du player web. Le fond reste un
                // dégradé opaque plutôt qu'un vrai backdrop-blur : Compose n'a
                // pas d'équivalent bon marché, et un flou temps réel derrière
                // un décodeur vidéo actif est exactement le genre de coût GPU
                // à éviter sur un boîtier TV bas de gamme (priorité perf de
                // cette tâche) — le dégradé sombre approche déjà le rendu
                // "glass" sans repasser la scène entière au shader.
                .clip(RoundedCornerShape(17.dp))
                .background(
                    Brush.verticalGradient(listOf(Color(0xE60E0E14), Color(0xF008080C))),
                    RoundedCornerShape(17.dp),
                )
                .border(1.dp, Color.White.copy(alpha = 0.10f), RoundedCornerShape(17.dp))
                .padding(horizontal = 21.dp, vertical = 15.dp),
        ) {
            PlayerProgressBar(
                player = player,
                positionProvider = positionProvider,
                durationProvider = durationProvider,
                onSeekTo = onSeekTo,
                focusRequester = progressFocus,
                onMoveToControls = { playPauseFocus.requestFocus() },
                onInteraction = onInteraction,
            )
            Spacer(modifier = Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(9.dp),
            ) {
                if (hasPrev) ControlButton(icon = MovvizIconSkipPrev, contentDescription = "Épisode précédent", onClick = onPrevEpisode, onMoveToProgress = { progressFocus.requestFocus() })
                ControlButton(icon = MovvizIconRewind, contentDescription = "Reculer de 10 secondes", onClick = onSeekBack, onMoveToProgress = { progressFocus.requestFocus() })
                ControlButton(
                    icon = if (isPlaying) MovvizIconPause else MovvizIconPlay,
                    contentDescription = if (isPlaying) "Pause" else "Lecture",
                    onClick = onPlayPause,
                    primary = true,
                    focusRequester = playPauseFocus,
                    onMoveToProgress = { progressFocus.requestFocus() },
                )
                ControlButton(icon = MovvizIconForward, contentDescription = "Avancer de 10 secondes", onClick = onSeekForward, onMoveToProgress = { progressFocus.requestFocus() })
                if (hasNext) ControlButton(icon = MovvizIconSkipNext, contentDescription = "Épisode suivant", onClick = onNextEpisode, onMoveToProgress = { progressFocus.requestFocus() })
                Spacer(modifier = Modifier.weight(1f))
                ResolutionBadge(resolutionLabel)
                AudioCodecBadge(audioCodecMime, audioChannelCount, audioFormatLabel)
                PlaybackModeBadge(fallbackLevel, audioCopied)
                ControlButton(icon = MovvizIconMusicNote, contentDescription = "Piste audio", onClick = onOpenAudio, small = true, focusRequester = audioButtonFocus, onMoveToProgress = { progressFocus.requestFocus() })
                ControlButton(label = "CC", contentDescription = "Sous-titres", onClick = onOpenSubtitles, small = true, focusRequester = subtitleButtonFocus, onMoveToProgress = { progressFocus.requestFocus() })
            }
        }
    }
}

/** Bouton rond de contrôle du lecteur — icône vectorielle (MovvizIcons.kt)
 *  ou libellé texte court ("CC") : les glyphes Unicode (▶ ❚❚ ⏮ ♪) ne
 *  existent pas dans Inter et rendaient en carrés/fallback système sur
 *  Google TV. */
@Composable
private fun ControlButton(
    icon: ImageVector? = null,
    label: String? = null,
    contentDescription: String,
    onClick: () -> Unit,
    primary: Boolean = false,
    small: Boolean = false,
    focusRequester: FocusRequester? = null,
    onMoveToProgress: (() -> Unit)? = null,
) {
    var focused by remember { mutableStateOf(false) }
    val size = if (small) 33.dp else if (primary) 51.dp else 42.dp
    Surface(
        onClick = onClick,
        modifier = Modifier
            .size(size)
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            // tvFocusLift (Theme.kt) au lieu d'un scale() isolé — même lift
            // "profondeur" que les cartes posters, ombre un peu plus
            // marqué (1.12) : un petit bouton rond a besoin d'un delta plus
            // visible qu'une grande carte pour rester lisible au focus.
            .tvFocusLift(focused, shape = CircleShape)
            .onFocusChanged { focused = it.isFocused }
            .onPreviewKeyEvent { event ->
                if (event.type == KeyEventType.KeyDown && event.key == Key.DirectionUp) {
                    onMoveToProgress?.invoke()
                    onMoveToProgress != null
                } else false
            }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = CircleShape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            // Règle de l'app : gris + icône blanche au repos, blanc + icône
            // noire uniquement au focus. Sans couleurs de focus explicites,
            // tv-material passait le fond en clair sous une icône restée
            // blanche : le bouton focalisé (⏪ ⏩ ⏭ ♪ CC) n'était plus lisible.
            containerColor = Color.White.copy(alpha = if (primary) 0.22f else 0.12f),
            contentColor = Color.White,
            focusedContainerColor = Color.White,
            focusedContentColor = Color.Black,
            pressedContainerColor = Color.White,
            pressedContentColor = Color.Black,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, MovvizTheme.palette.brand),
                shape = CircleShape,
            ),
        ),
    ) {
        Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
            val tint = if (focused) Color.Black else Color.White
            if (icon != null) {
                Icon(
                    imageVector = icon,
                    contentDescription = contentDescription,
                    tint = tint,
                    modifier = Modifier.size(if (small) 14.dp else if (primary) 21.dp else 18.dp),
                )
            } else {
                Text(
                    text = label ?: "",
                    style = TextStyle(
                        fontSize = if (small) 10.sp else if (primary) 17.sp else 14.sp,
                        fontWeight = FontWeight.Bold,
                        color = tint,
                    ),
                )
            }
        }
    }
}

/** Fond commun aux badges qualité/codec : même pastille noire semi-opaque
 *  que les "logos" desktop (FormatLogos.tsx, web) — un seul langage visuel
 *  de badge technique entre les deux plateformes. */
@Composable
private fun TechBadgePill(content: @Composable () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(Color.Black.copy(alpha = 0.55f))
            .border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(50))
            .padding(horizontal = 9.dp, vertical = 5.dp),
        contentAlignment = Alignment.Center,
    ) { content() }
}

/** Wordmark à deux lignes (légende grise + nom en gras) — même mise en page
 *  que les logos Dolby du desktop (FormatLogos.tsx : "DOLBY" petit/gris au-
 *  dessus, "VISION"/"ATMOS"/"DIGITAL" en gras dessous), reconstruite en
 *  Compose plutôt qu'en SVG puisque ce ne sont que deux lignes de texte
 *  stylées, pas un vrai tracé vectoriel. */
@Composable
private fun WordmarkBadge(caption: String, name: String) {
    TechBadgePill {
        Column(horizontalAlignment = Alignment.Start) {
            Text(
                text = caption,
                style = TextStyle(fontSize = 6.5.sp, fontWeight = FontWeight.Bold, color = Color.White.copy(alpha = 0.6f), letterSpacing = 0.6.sp),
                maxLines = 1,
            )
            Text(
                text = name,
                style = TextStyle(fontSize = 10.sp, fontWeight = FontWeight.Black, color = Color.White, letterSpacing = 0.3.sp),
                maxLines = 1,
            )
        }
    }
}

@Composable
private fun TextBadge(text: String) {
    TechBadgePill {
        Text(text = text, style = TextStyle(fontSize = 11.sp, fontWeight = FontWeight.Black, color = Color.White))
    }
}

/** Résolution réellement décodée — voir resolutionLabelFor(). Rien n'est
 *  affiché tant qu'ExoPlayer n'a pas encore exposé de piste vidéo. */
@Composable
private fun ResolutionBadge(label: String?) {
    if (label == null) return
    if (label == "4K") {
        // Même traitement dégradé que Logo4K côté desktop (FormatLogos.tsx) —
        // statique ici plutôt que le SMIL animé du SVG web, mais la même
        // intention "premium" pour ce seul badge.
        TechBadgePill {
            Text(
                text = "4K",
                style = TextStyle(
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Black,
                    brush = Brush.linearGradient(listOf(MovvizBrand3, MovvizTheme.palette.brand, MovvizTheme.palette.brand2)),
                ),
            )
        }
    } else {
        TextBadge(label)
    }
}

/** Codec audio réellement sélectionné (piste ExoPlayer, voir le calcul dans
 *  le composable racine) — mêmes familles et mêmes wordmarks que le badge
 *  desktop (MediaBadges.tsx buildMediaBadgeItems, bloc "Audio codec") :
 *  logos pour les formats premium, pastille texte pour le reste. Le canal
 *  ne permet pas de distinguer Atmos d'un Dolby Digital+/TrueHD simple au
 *  niveau MIME ExoPlayer (contrairement au nom de fichier parsé côté
 *  desktop) — la famille de codec reste correcte, seule cette nuance-là
 *  n'est pas rejouée ici. */
@Composable
private fun AudioCodecBadge(mime: String?, channelCount: Int, formatLabel: String? = null) {
    if (mime == null) return
    // Format exact de la piste source quand c'est bien elle qui joue (pas convertie) :
    // Atmos et les variantes DTS ne se lisent pas dans le type MIME d'ExoPlayer.
    when {
        formatLabel?.endsWith("Atmos") == true -> { WordmarkBadge("DOLBY", "ATMOS"); return }
        formatLabel != null && formatLabel.startsWith("DTS") && formatLabel != "DTS" -> { TextBadge(formatLabel); return }
    }
    when (mime) {
        MimeTypes.AUDIO_E_AC3 -> WordmarkBadge("DOLBY", "DIGITAL+")
        MimeTypes.AUDIO_AC3 -> WordmarkBadge("DOLBY", "DIGITAL")
        MimeTypes.AUDIO_TRUEHD -> TextBadge("TrueHD")
        MimeTypes.AUDIO_DTS, MimeTypes.AUDIO_DTS_HD, MimeTypes.AUDIO_DTS_EXPRESS -> TextBadge("DTS")
        MimeTypes.AUDIO_AAC -> TextBadge("AAC")
        MimeTypes.AUDIO_FLAC -> TextBadge("FLAC")
        MimeTypes.AUDIO_OPUS -> TextBadge("Opus")
        MimeTypes.AUDIO_MPEG, MimeTypes.AUDIO_MPEG_L2 -> TextBadge("MP3")
        MimeTypes.AUDIO_RAW -> TextBadge("PCM")
        else -> codecShortName(mime)?.let { TextBadge(it) }
    }
    // channelCount conservé dans la signature pour une évolution ultérieure
    // ("5.1"/"7.1" à côté du nom) — non affiché pour l'instant, pas de
    // signal fiable à 100% sur tous les boîtiers (canaux matricés).
    @Suppress("UNUSED_EXPRESSION") channelCount
}

/** État réellement choisi par load()/les fallbacks codecs, pas une
 * estimation UI : niveau 1 conserve la vidéo mais convertit l'audio ; le
 * niveau 2 utilise le transcodage vidéo HLS (avec audio si nécessaire). */
@Composable
private fun PlaybackModeBadge(fallbackLevel: Int, audioCopied: Boolean = false) {
    val (label, color) = when (fallbackLevel) {
        0 -> "Lecture directe" to Color(0xFF49D17D)
        // Conteneur réécrit par le serveur, image ET son copiés tels quels : aucune perte.
        1 if audioCopied -> "Remux" to Color(0xFF49D17D)
        1 -> "Transcodage audio" to Color(0xFFFFB84D)
        else -> "Transcodage vidéo" to Color(0xFFFF7A6D)
    }
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(color.copy(alpha = 0.18f))
            .border(1.dp, color.copy(alpha = 0.65f), RoundedCornerShape(50))
            .padding(horizontal = 9.dp, vertical = 5.dp),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
            color = color,
        )
    }
}

/** Bouton d'action de l'écran d'erreur — focusable au D-pad (contrairement
 *  aux simples Text cliquables d'avant, injoignables à la télécommande),
 *  même langage visuel que les boutons du lecteur : lift au focus + bordure
 *  d'accent. */
@Composable
private fun ErrorActionButton(
    label: String,
    primary: Boolean,
    onClick: () -> Unit,
    focusRequester: FocusRequester? = null,
) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(8.dp)
    Surface(
        onClick = onClick,
        modifier = Modifier
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            .tvFocusLift(focused, shape = shape)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = if (primary) MovvizTheme.palette.brand else Color.White.copy(alpha = 0.14f),
            contentColor = Color.White,
            // Focus : blanc + texte noir. Avant, le fond clair par défaut de
            // tv-material gardait un texte blanc — « Réessayer » illisible.
            focusedContainerColor = Color.White,
            focusedContentColor = Color.Black,
            pressedContainerColor = Color.White,
            pressedContentColor = Color.Black,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, if (primary) MovvizTheme.palette.brand2 else MovvizTheme.palette.brand),
                shape = shape,
            ),
        ),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelLarge,
            color = if (focused) Color.Black else Color.White,
            modifier = Modifier.padding(horizontal = 21.dp, vertical = 9.dp),
        )
    }
}

/** Bouton "Passer l'intro / générique" — compact, glass liquid, lisible à
 *  distance, focus visible qui ne vole jamais le focus d'un menu (contrôles,
 *  audio, sous-titres, erreur). Entrée fade+slide ~200 ms. Seek direct vers
 *  endMs : pas d'état consumed — un retour arrière refait apparaître le
 *  bouton. */
@Composable
private fun SkipMarkerButton(
    label: String,
    focusRequester: FocusRequester,
    onSkip: () -> Unit,
    onFocusChange: (Boolean) -> Unit,
    onWakeControls: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }
    // Le bouton prend le focus pendant la lecture : si OK était déjà enfoncé
    // ailleurs à cet instant, seul son relâchement arriverait ici et
    // déclencherait un saut non voulu. Un clic exige donc l'appui ET le
    // relâchement sur ce bouton.
    var pressStartedHere by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(50)
    Surface(
        onClick = onSkip,
        modifier = Modifier
            .focusRequester(focusRequester)
            .tvFocusLift(focused, shape = shape)
            .onFocusChanged {
                focused = it.isFocused
                onFocusChange(it.isFocused)
                if (!it.isFocused) pressStartedHere = false
            }
            .onPreviewKeyEvent { event ->
                val isOk = event.key == Key.DirectionCenter || event.key == Key.Enter || event.key == Key.NumPadEnter
                when {
                    isOk && event.type == KeyEventType.KeyDown -> { pressStartedHere = true; false }
                    isOk && event.type == KeyEventType.KeyUp -> {
                        val orphan = !pressStartedHere
                        pressStartedHere = false
                        orphan
                    }
                    // Une flèche réveille la barre comme le faisait le capteur
                    // invisible, que ce bouton remplace tant qu'il est affiché.
                    event.type == KeyEventType.KeyDown && event.key != Key.Back -> { onWakeControls(); false }
                    else -> false
                }
            }
            .tvPointerClick(onSkip),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(containerColor = MovvizSurface.copy(alpha = 0.92f), contentColor = Color.White),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(border = androidx.compose.foundation.BorderStroke(2.dp, Color.White), shape = shape),
        ),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.padding(horizontal = 17.dp, vertical = 9.dp),
        ) {
            Text(text = label, style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
            Icon(imageVector = MovvizIconSkipNext, contentDescription = null, tint = Color.White, modifier = Modifier.size(15.dp))
        }
    }
}

@OptIn(androidx.compose.ui.ExperimentalComposeUiApi::class)
@Composable
private fun TrackDialog(
    title: String,
    tracks: List<TrackOption>,
    onSelect: (groupIndex: Int, trackIndex: Int) -> Unit,
    onDismiss: () -> Unit,
    includeOffOption: Boolean = false,
) {
    val firstFocus = remember { FocusRequester() }
    BackHandler(onBack = onDismiss)
    LaunchedEffect(Unit) {
        repeat(5) { attempt ->
            val ok = runCatching { firstFocus.requestFocus() }.getOrDefault(false)
            if (ok) return@LaunchedEffect
            if (attempt < 4) withFrameNanos { }
        }
    }
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.75f))
            .onPreviewKeyEvent { event ->
                if (event.key == Key.Back) {
                    if (event.type == KeyEventType.KeyUp) onDismiss()
                    true
                } else false
            }
            .tvPointerClick { onDismiss() },
        contentAlignment = Alignment.Center,
    ) {
        // Simple panneau, jamais focusable : en Surface cliquable, HAUT depuis
        // la première ligne donnait le focus au panneau entier (fond blanc,
        // textes illisibles). Le focus reste enfermé dans la liste : aucune
        // flèche ne peut atteindre la barre de lecture derrière le voile.
        Box(
            modifier = Modifier
                .widthIn(min = 240.dp, max = 315.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(MovvizSurface)
                .tvPointerClick { }
                .focusProperties { exit = { FocusRequester.Cancel } }
                .focusGroup(),
        ) {
            Column(modifier = Modifier.padding(15.dp)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold, color = MovvizInk),
                )
                Spacer(modifier = Modifier.height(9.dp))
                TvLazyColumn(state = rememberTvLazyListState().withTvPrefetchDisabled(), modifier = Modifier.heightIn(max = 240.dp)) {
                    if (includeOffOption) {
                        item {
                            TrackRow(
                                label = "Désactivés",
                                selected = tracks.none { it.selected },
                                focusRequester = firstFocus,
                                onClick = { onSelect(-1, -1) },
                            )
                        }
                    }
                    itemsIndexed(tracks) { index, t ->
                        TrackRow(
                            label = t.label,
                            selected = t.selected,
                            detail = t.detail,
                            focusRequester = if (!includeOffOption && index == 0) firstFocus else null,
                            onClick = { onSelect(t.groupIndex, t.trackIndex) },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TrackRow(label: String, selected: Boolean, focusRequester: FocusRequester?, onClick: () -> Unit, detail: String? = null) {
    val shape = RoundedCornerShape(8.dp)
    Surface(
        onClick = onClick,
        modifier = Modifier
            .fillMaxWidth()
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = Color.Transparent,
            contentColor = MovvizInk,
            focusedContainerColor = MovvizInk.copy(alpha = 0.14f),
            focusedContentColor = MovvizInk,
            pressedContainerColor = MovvizInk.copy(alpha = 0.18f),
            pressedContentColor = MovvizInk,
        ),
        // Avant : seul le fond changeait légèrement au focus, contrairement
        // à toutes les autres rangées/cartes focusables de l'app qui ont
        // toutes une bordure nette (voir EpisodeChip, PosterCard) — un
        // simple changement d'opacité est trop discret au D-pad.
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, MovvizTheme.palette.brand),
                shape = shape,
            ),
        ),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 9.dp, vertical = 9.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f, fill = false)) {
                Text(text = label, style = MaterialTheme.typography.bodyMedium, color = androidx.tv.material3.LocalContentColor.current)
                if (detail != null) {
                    Text(text = detail, style = MaterialTheme.typography.bodySmall, color = androidx.tv.material3.LocalContentColor.current.copy(alpha = 0.65f))
                }
            }
            if (selected) {
                Icon(
                    imageVector = MovvizIconCheck,
                    contentDescription = null,
                    tint = MovvizTheme.palette.brand,
                    modifier = Modifier.size(14.dp),
                )
            }
        }
    }
}

/** Détails techniques affichés sous le message d'erreur — codecs et
 *  résolution de la source (lus des pistes du player, pas devinés) et code
 *  ExoPlayer brut. De quoi diagnostiquer un titre non supporté depuis le
 *  canapé sans ouvrir logcat. */
private fun buildTechDetails(player: ExoPlayer, error: PlaybackException?): String {
    val parts = mutableListOf<String>()
    player.currentTracks.groups.forEach { g ->
        val f = g.getTrackFormat(0)
        when (g.type) {
            C.TRACK_TYPE_VIDEO -> {
                parts += codecShortName(f.sampleMimeType) ?: "vidéo"
                if (f.width > 0 && f.height > 0) parts += "${f.width}×${f.height}"
            }
            C.TRACK_TYPE_AUDIO -> {
                parts += codecShortName(f.sampleMimeType) ?: "audio"
                if (f.channelCount > 0) parts += "${f.channelCount}.0"
            }
        }
    }
    httpStatusOf(error)?.let { parts += "HTTP $it" }
    if (error != null) parts += "Erreur ExoPlayer #${error.errorCode}"
    return parts.joinToString(" · ")
}

/** Nom court lisible d'un MIME (video/avc → H.264) pour l'écran d'erreur —
 *  à ne pas confondre avec videoMimeType()/audioMimeType() qui, eux,
 *  alimentent la décision de niveau de lecture. */
private fun codecShortName(mime: String?): String? = when (mime) {
    MimeTypes.VIDEO_H264 -> "H.264"
    MimeTypes.VIDEO_H265 -> "H.265"
    MimeTypes.VIDEO_AV1 -> "AV1"
    MimeTypes.VIDEO_VP9 -> "VP9"
    MimeTypes.VIDEO_VP8 -> "VP8"
    MimeTypes.VIDEO_MP4V -> "MPEG-4"
    MimeTypes.VIDEO_MPEG2 -> "MPEG-2"
    MimeTypes.AUDIO_AAC -> "AAC"
    MimeTypes.AUDIO_MPEG -> "MP3"
    MimeTypes.AUDIO_AC3 -> "AC-3"
    MimeTypes.AUDIO_E_AC3 -> "E-AC-3"
    MimeTypes.AUDIO_DTS -> "DTS"
    MimeTypes.AUDIO_DTS_HD -> "DTS-HD"
    MimeTypes.AUDIO_TRUEHD -> "TrueHD"
    MimeTypes.AUDIO_OPUS -> "Opus"
    MimeTypes.AUDIO_FLAC -> "FLAC"
    MimeTypes.AUDIO_VORBIS -> "Vorbis"
    else -> mime?.substringAfter('/')
}

private fun formatTime(ms: Long): String {
    if (ms <= 0) return "0:00"
    val totalSeconds = ms / 1000
    val h = totalSeconds / 3600
    val m = (totalSeconds % 3600) / 60
    val s = totalSeconds % 60
    return if (h > 0) "%d:%02d:%02d".format(h, m, s) else "%d:%02d".format(m, s)
}
