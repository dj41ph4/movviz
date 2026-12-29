package com.movviz.nx.mobile.ui.player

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
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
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
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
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
import androidx.media3.exoplayer.ExoPlaybackException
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
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.movviz.nx.mobile.data.ApiResult
import com.movviz.nx.mobile.data.MovvizRepository
import com.movviz.nx.mobile.data.PlaybackPrefs
import com.movviz.nx.mobile.data.StreamAudioTrackDto
import com.movviz.nx.mobile.data.UserPrefsDto
import com.movviz.nx.mobile.R
import com.movviz.nx.mobile.ui.theme.MovvizBrand
import com.movviz.nx.mobile.ui.theme.MovvizBrand2
import com.movviz.nx.mobile.ui.theme.MovvizBrandGlow
import com.movviz.nx.mobile.ui.theme.MovvizDown
import com.movviz.nx.mobile.ui.theme.MovvizIconCheck
import com.movviz.nx.mobile.ui.theme.MovvizIconForward
import com.movviz.nx.mobile.ui.theme.MovvizIconCast
import com.movviz.nx.mobile.ui.theme.MovvizIconMusicNote
import com.movviz.nx.mobile.ui.theme.MovvizIconPause
import com.movviz.nx.mobile.ui.theme.MovvizIconPlay
import com.movviz.nx.mobile.ui.theme.MovvizIconRewind
import com.movviz.nx.mobile.ui.theme.MovvizIconSkipNext
import com.movviz.nx.mobile.ui.theme.MovvizIconSkipPrev
import com.movviz.nx.mobile.ui.theme.MovvizInk
import com.movviz.nx.mobile.ui.theme.MovvizInkDim
import com.movviz.nx.mobile.ui.theme.MovvizInkSoft
import com.movviz.nx.mobile.ui.theme.MovvizSurface
import com.movviz.nx.mobile.ui.theme.MovvizTvTheme
import com.movviz.nx.mobile.ui.theme.AnimatedLogo
import com.movviz.nx.mobile.ui.theme.tvFocusLift
import com.movviz.nx.mobile.ui.theme.tvPointerClick
import com.movviz.nx.mobile.ui.theme.withTvPrefetchDisabled
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.tv.material3.Icon
import kotlinx.coroutines.async
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import coil.compose.AsyncImage

private const val EXTRA_BASE_URL = "extra_base_url"
private const val EXTRA_TYPE = "extra_type"
private const val EXTRA_TMDB_ID = "extra_tmdb_id"
private const val EXTRA_TITLE = "extra_title"
private const val EXTRA_KEYS = "extra_keys"
private const val EXTRA_LABELS = "extra_labels"
private const val EXTRA_SEASONS = "extra_seasons"
private const val EXTRA_EPISODES = "extra_episodes"
private const val EXTRA_START_FROM_BEGINNING = "extra_start_from_beginning"
private const val EXTRA_INDEX = "extra_index"
private const val EXTRA_POSTER_PATH = "extra_poster_path"
private const val EXTRA_LOCAL_KEYS = "extra_local_keys"
private const val EXTRA_PROFILE_ID = "extra_profile_id"
// Épisode et position réellement en cours, sauvegardés quand Android met le
// lecteur de côté (autre app, écran déplié/replié) : une app tuée en
// arrière-plan ou un écran recréé repart de là, jamais de l'épisode du lancement.
private const val STATE_INDEX = "state_index"
private const val STATE_POSITION_MS = "state_position_ms"
private const val ACTION_PIP_PLAY_PAUSE = "com.movviz.nx.mobile.PIP_PLAY_PAUSE"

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
    // PlayerScreen owns ExoPlayer, but Activity owns Android lifecycle. This
    // bridge prevents audio from surviving a Home/app-switch event without
    // incorrectly completing the title.
    private var lifecyclePauseHandler: (() -> Unit)? = null
    // Épisode courant de la file et sa position, lus à l'instant de la sauvegarde.
    private var playbackSnapshot: (() -> Pair<Int, Long>)? = null

    // Fenêtre flottante (Picture-in-Picture) : la vidéo continue au-dessus de
    // l'Accueil Android quand on quitte l'app en pleine lecture.
    private var inPip by mutableStateOf(false)
    private var pipPlaying = false
    private var pipVideoWidth = 0
    private var pipVideoHeight = 0
    private var pipReceiver: android.content.BroadcastReceiver? = null

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        playbackSnapshot?.invoke()?.let { (index, positionMs) ->
            outState.putInt(STATE_INDEX, index)
            outState.putLong(STATE_POSITION_MS, positionMs)
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (isMediaKey(keyCode) && mediaKeyHandler?.invoke(keyCode) == true) return true
        return super.onKeyDown(keyCode, event)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        androidx.core.view.WindowCompat.setDecorFitsSystemWindows(window, false)
        androidx.core.view.WindowInsetsControllerCompat(window, window.decorView).apply {
            systemBarsBehavior = androidx.core.view.WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(androidx.core.view.WindowInsetsCompat.Type.systemBars())
        }
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode = android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }

        val baseUrl = intent.getStringExtra(EXTRA_BASE_URL) ?: run { finish(); return }
        val keys = intent.getStringArrayListExtra(EXTRA_KEYS)?.takeIf { it.isNotEmpty() } ?: run { finish(); return }
        val localKeys = intent.getStringArrayListExtra(EXTRA_LOCAL_KEYS) ?: arrayListOf()
        val labels = intent.getStringArrayListExtra(EXTRA_LABELS) ?: arrayListOf()
        val seasons = intent.getIntArrayExtra(EXTRA_SEASONS) ?: IntArray(keys.size) { -1 }
        val episodes = intent.getIntArrayExtra(EXTRA_EPISODES) ?: IntArray(keys.size) { -1 }
        val restoredIndex = savedInstanceState?.getInt(STATE_INDEX, -1)?.takeIf { it in keys.indices }
        val startIndex = restoredIndex ?: intent.getIntExtra(EXTRA_INDEX, 0).coerceIn(0, keys.size - 1)
        // Écran recréé : la position sauvegardée, sinon celle du serveur.
        val restoredResumeMs = if (restoredIndex != null) savedInstanceState.getLong(STATE_POSITION_MS, -1L).takeIf { it > 0L } else null
val mainTitle = intent.getStringExtra(EXTRA_TITLE) ?: ""
        val type = intent.getStringExtra(EXTRA_TYPE) ?: "movie"
        val tmdbId = intent.getIntExtra(EXTRA_TMDB_ID, 0)
        val startFromBeginning = restoredIndex == null && intent.getBooleanExtra(EXTRA_START_FROM_BEGINNING, false)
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

        addOnPictureInPictureModeChangedListener { inPip = it.isInPictureInPictureMode }
        val receiver = object : android.content.BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                if (intent?.action == ACTION_PIP_PLAY_PAUSE) mediaKeyHandler?.invoke(KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE)
            }
        }
        androidx.core.content.ContextCompat.registerReceiver(
            this, receiver, android.content.IntentFilter(ACTION_PIP_PLAY_PAUSE), androidx.core.content.ContextCompat.RECEIVER_NOT_EXPORTED,
        )
        pipReceiver = receiver

        setContent {
            MovvizTvTheme {
                Box(modifier = Modifier.fillMaxSize().background(Color.Black)) {
PlayerScreen(
                        inPip = inPip,
                        onPipState = { playing, w, h -> updatePipState(playing, w, h) },
                        baseUrl = baseUrl,
                        mainTitle = mainTitle,
                        type = type,
                        tmdbId = tmdbId,
                        profileId = profileId,
                        queue = queue,
                        startIndex = startIndex,
                        startFromBeginning = startFromBeginning,
                        restoredResumeMs = restoredResumeMs,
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

    override fun onStop() {
        // Arrêté alors que la fenêtre flottante était affichée : elle a été
        // fermée (croix) ou l'écran s'est éteint. La lecture se met en pause
        // comme pour un départ en arrière-plan, puis le lecteur se ferme pour
        // enregistrer la position — jamais un film muet qui reste empilé.
        val wasFloating = inPip || (pipSupported() && isInPictureInPictureMode)
        lifecyclePauseHandler?.invoke()
        super.onStop()
        if (wasFloating) finish()
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        // Android 12+ entre tout seul en fenêtre flottante (auto-enter, voir
        // buildPipParams) ; avant, c'est ce signal "Accueil" qui la déclenche.
        if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.S && pipPlaying) enterPip()
    }

    /** Le lecteur annonce son état : lecture en cours et ratio réel de la vidéo. */
    private fun updatePipState(playing: Boolean, videoWidth: Int, videoHeight: Int) {
        pipPlaying = playing
        pipVideoWidth = videoWidth
        pipVideoHeight = videoHeight
        if (pipSupported()) runCatching { setPictureInPictureParams(buildPipParams()) }
    }

    private fun pipSupported(): Boolean =
        android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O &&
            packageManager.hasSystemFeature(android.content.pm.PackageManager.FEATURE_PICTURE_IN_PICTURE)

    private fun enterPip() {
        if (!pipSupported()) return
        runCatching { enterPictureInPictureMode(buildPipParams()) }
    }

    @androidx.annotation.RequiresApi(android.os.Build.VERSION_CODES.O)
    private fun buildPipParams(): android.app.PictureInPictureParams {
        // Android refuse les ratios hors de 1:2,39 – 2,39:1 : on borne.
        val ratio = if (pipVideoWidth > 0 && pipVideoHeight > 0) {
            val r = pipVideoWidth.toDouble() / pipVideoHeight
            val bounded = r.coerceIn(1.0 / 2.39, 2.39)
            android.util.Rational((bounded * 10_000).toInt(), 10_000)
        } else android.util.Rational(16, 9)
        val toggle = android.app.RemoteAction(
            android.graphics.drawable.Icon.createWithResource(
                this,
                if (pipPlaying) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play,
            ),
            if (pipPlaying) "Pause" else "Lecture",
            if (pipPlaying) "Mettre en pause" else "Reprendre la lecture",
            PendingIntent.getBroadcast(
                this,
                0,
                Intent(ACTION_PIP_PLAY_PAUSE).setPackage(packageName),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
            ),
        )
        return android.app.PictureInPictureParams.Builder()
            .setAspectRatio(ratio)
            .setActions(listOf(toggle))
            .apply {
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.S) {
                    // Retour à l'Accueil en cours de lecture = fenêtre flottante,
                    // sans à-coup ; en pause, l'app se met simplement de côté.
                    setAutoEnterEnabled(pipPlaying)
                }
            }
            .build()
    }

    override fun onDestroy() {
        pipReceiver?.let { runCatching { unregisterReceiver(it) } }
        pipReceiver = null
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
            putExtra(EXTRA_POSTER_PATH, posterPath)
            profileId?.let { putExtra(EXTRA_PROFILE_ID, it) }
            putStringArrayListExtra(EXTRA_LOCAL_KEYS, ArrayList(queue.map { it.localKey ?: "" }))
        }
    }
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
)

private const val TAG = "MovvizPlayer"
private const val SEEK_STEP_MS = 10_000L
/** Silence après le dernier appui ⏩/⏪ avant le vrai saut d'une rafale. */
private const val SEEK_COMMIT_DELAY_MS = 700L

/** Cumul d'une rafale : « +40s », « −1:20 ». */
private fun formatSeekShift(shiftMs: Long): String {
    val sign = if (shiftMs < 0) "−" else "+"
    val total = kotlin.math.abs(shiftMs) / 1_000L
    return if (total < 60) "$sign${total}s" else "$sign${total / 60}:${"%02d".format(total % 60)}"
}
private const val CONTROLS_TIMEOUT_MS = 2_500L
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
    codec.contains("eac3") || codec.contains("ec-3") || codec.contains("e-ac3") -> MimeTypes.AUDIO_E_AC3
    codec.contains("ac3") || codec.contains("ac-3") -> MimeTypes.AUDIO_AC3
    codec.contains("dts") || codec.contains("dca") -> if (codec.contains("hd")) MimeTypes.AUDIO_DTS_HD else MimeTypes.AUDIO_DTS
    codec.contains("truehd") || codec.contains("mlp") -> MimeTypes.AUDIO_TRUEHD
    codec.contains("opus") -> MimeTypes.AUDIO_OPUS
    codec.contains("flac") -> MimeTypes.AUDIO_FLAC
    codec.contains("vorbis") -> MimeTypes.AUDIO_VORBIS
    else -> null
}

/** La piste de même langue dans une autre version du titre, de préférence avec autant de
 *  canaux. null = langue absente : mieux vaut transcoder que changer de langue. */
internal fun matchingAudioTrack(current: StreamAudioTrackDto?, candidates: List<StreamAudioTrackDto>): StreamAudioTrackDto? {
    if (current == null) return candidates.firstOrNull { it.selected } ?: candidates.firstOrNull()
    val same = candidates.filter { it.language.equals(current.language, ignoreCase = true) }
    return same.firstOrNull { it.title.orEmpty() == current.title.orEmpty() && it.channels == current.channels }
        ?: same.firstOrNull { it.channels == current.channels } ?: same.firstOrNull()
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
private fun pcmOnlyRenderersFactory(context: Context, softwareVideo: SoftwareVideoState): DefaultRenderersFactory =
    object : SoftwareVideoRenderersFactory(context, softwareVideo) {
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
    restoredResumeMs: Long? = null,
    posterPath: String? = null,
    onExit: () -> Unit,
    inPip: Boolean = false,
    onPipState: ((playing: Boolean, videoWidth: Int, videoHeight: Int) -> Unit)? = null,
    onRegisterMediaKeyHandler: (((Int) -> Boolean) -> Unit)? = null,
    onRegisterLifecyclePauseHandler: (((() -> Unit) -> Unit))? = null,
    onRegisterPlaybackSnapshot: (((() -> Pair<Int, Long>) -> Unit))? = null,
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val scope = rememberCoroutineScope()
    val repository = remember(baseUrl) { MovvizRepository(baseUrl) }
    val playbackPrefs = remember(baseUrl, profileId) { PlaybackPrefs(context, baseUrl, profileId) }
    // Lu une fois à l'ouverture du lecteur (Paramètres → Lecture) : activé par défaut.
    val passthroughEnabled = remember { com.movviz.nx.mobile.data.AudioOutputPrefs.passthroughEnabled(context) }
    // Réglages de compte partagés avec le web/Samsung/autres clients : langue du
    // profil (drapeaux), langue audio préférée, sous-titres automatiques. Chargés
    // une fois ; un échec réseau laisse les défauts (rien d'automatique).
    var accountPrefs by remember { mutableStateOf<UserPrefsDto?>(null) }
    var accountPrefsLoaded by remember { mutableStateOf(false) }
    LaunchedEffect(repository) {
        accountPrefs = (repository.preferences() as? ApiResult.Success)?.data
        accountPrefsLoaded = true
    }
    var fillScreen by remember(playbackPrefs) { mutableStateOf(playbackPrefs.fillsScreen()) }
    var pauseLogoPath by remember(type, tmdbId) { mutableStateOf<String?>(null) }
    LaunchedEffect(repository, type, tmdbId) {
        if (tmdbId > 0) {
            val images = repository.metadataImages(type, tmdbId)
            pauseLogoPath = (images as? ApiResult.Success)?.data?.logos?.firstOrNull()?.filePath
        }
    }

    val view = androidx.compose.ui.platform.LocalView.current

    var currentIndex by remember { mutableStateOf(startIndex) }
    val current = queue[currentIndex]
    val hasNext = currentIndex < queue.size - 1
    val hasPrev = currentIndex > 0

    var showControls by remember { mutableStateOf(true) }
    var nativePlayerView by remember { mutableStateOf<PlayerView?>(null) }
    var timelineScrubbing by remember { mutableStateOf(false) }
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
    // « Lire sur… » depuis le lecteur : transfert vers la TV à la position en cours.
    var castSheet by remember { mutableStateOf<com.movviz.nx.mobile.connect.CastPayload?>(null) }
    var tracksVersion by remember { mutableStateOf(0) } // force la recomposition des dialogues pistes
    var subtitlePreferenceAppliedFor by remember { mutableStateOf<String?>(null) }
    // Indicateur flottant centré quand on seek — feedback visuel immédiat
    // comme Netflix : un "+10s" ou "−10s" en overlay semi-transparent qui
    // apparaît/disparaît en fondu, sans obscurcir l'image.
    var seekIndicator by remember { mutableStateOf<String?>(null) }
    // Avance / recul GROUPÉS (même règle que l'app TV) : chaque appui déplace
    // une cible en attente, un seul vrai saut part SEEK_COMMIT_DELAY_MS après
    // le dernier — en flux transcodé, chaque saut relance un flux serveur.
    var pendingSeekTarget by remember { mutableStateOf<Long?>(null) }
    var pendingSeekOrigin by remember { mutableStateOf<Long?>(null) }
    var pendingSeekToken by remember { mutableIntStateOf(0) }
    // Panneau "Épisode suivant" en fin d'épisode — visible ~45s avant la fin,
    // même comportement que Netflix : carte avec libellé, compte à rebours
    // et bouton "⏭". Toujours visible, pas dans l'overlay auto-masquant.
    var showNextEpisodeTeaser by remember { mutableStateOf(false) }
    var nextEpisodeCountdown by remember { mutableStateOf(0L) }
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
    var fallbackNotice by remember { mutableStateOf<String?>(null) }
    // Repli "audio-seul" niveau 1 : remux ffmpeg local au serveur quand
    // disponible (voir MovvizRepository.ffmpegRemuxUrl), sinon repli sur le
    // transcode Plex DASH historique. audioStreamId suit la piste réellement
    // sélectionnée pour que le remux ré-encode la bonne piste audio.
    var level1FfmpegAvailable by remember { mutableStateOf(false) }
    var level1AudioStreamId by remember { mutableStateOf<String?>(null) }
    // Titre sans liaison Plex : la route ffmpeg se demande avec l'id Movviz (film, ou « série:s1e2 »).
    var level1RemuxKey by remember { mutableStateOf<String?>(null) }
    // Timeline virtuelle du flux ffmpeg (niveau 1) : c'est un MP4 fragmenté en
    // tuyau, sans durée ni index. ExoPlayer ne peut pas y avancer ni reculer (il
    // repart du début), et sa position repart de zéro à chaque démarrage décalé.
    // Position affichée = décalage de départ + position ExoPlayer, durée donnée
    // par streamInfo, et se déplacer = redemander le flux au serveur plus loin.
    var remuxActive by remember { mutableStateOf(false) }
    var remuxBaseMs by remember { mutableStateOf(0L) }
    var remuxDurationMs by remember { mutableStateOf(0L) }
    // Niveau 2 par le ffmpeg de Movviz (720p, le moins lourd pour le serveur) quand il l'annonce.
    // Plex ne vient qu'après deux échecs de ce flux.
    var lightTranscode by remember { mutableStateOf(false) }
    var lightRetried by remember { mutableStateOf(false) }
    // Tout dernier recours : même débit réduit, le serveur n'a pas de puce vidéo.
    var lightPlex by remember { mutableStateOf(false) }
    // Pistes audio du titre selon le serveur, comme le menu du desktop : un flux
    // remuxé ou transcodé ne contient qu'une seule piste, le lecteur ne peut donc
    // pas être la source de la liste.
    var serverAudioStreams by remember { mutableStateOf<List<StreamAudioTrackDto>>(emptyList()) }
    var chosenAudioStreamId by remember { mutableStateOf<String?>(null) }
    // Version 1080p du titre : proposée par le serveur, puis lue à la place de la 4K.
    var lighterVersion by remember { mutableStateOf<com.movviz.nx.mobile.data.StreamAlternativeDto?>(null) }
    var activeMediaId by remember { mutableStateOf<String?>(null) }
    // Clé Plex du titre courant : null sans liaison Plex, donc sans transcodage serveur possible.
    var plexKey by remember { mutableStateOf<String?>(null) }
    // Pistes de la version principale : c'est elle que lit un écran distant, même après le relais.
    var mainAudioStreams by remember { mutableStateOf<List<StreamAudioTrackDto>>(emptyList()) }
    // Piste à sélectionner dans la version 1080p dès que le lecteur en connaît les pistes.
    var relayAudioIndex by remember { mutableStateOf(-1) }
    fun activeAudioStreamId(): String? = chosenAudioStreamId
        ?: preferredServerAudioTrack(
            serverAudioStreams,
            accountPrefs?.preferredAudioLanguage?.takeIf { it.isNotBlank() && it != "auto" } ?: (accountPrefs?.locale ?: "fr").lowercase(),
        )?.id
        ?: level1AudioStreamId
    // Markers intro/credits venus du backend Movviz (via streamInfo — ZÉRO
    // appel Plex ici). Associés au ratingKey courant : changement d'épisode
    // → nouveau StreamInfo → anciens markers remplacés intégralement.
    var markers by remember(current.ratingKey) { mutableStateOf<List<com.movviz.nx.mobile.data.PlaybackMarkerDto>>(emptyList()) }
    var activeMarker by remember { mutableStateOf<com.movviz.nx.mobile.data.PlaybackMarkerDto?>(null) }
    var playbackSessionId by remember(current.ratingKey) { mutableStateOf<String?>(null) }
    var heartbeatSequence by remember(current.ratingKey) { mutableStateOf(0L) }
    // Explicitly completing an item (natural end, Next, or leaving during
    // credits) must survive Activity disposal. The old session would
    // otherwise be stopped a moment later and re-create a stale resume entry.
    var completeCurrentOnDispose by remember { mutableStateOf(false) }

    val upstream = remember { OkHttpDataSource.Factory(com.movviz.nx.mobile.data.ApiClient.streamingHttpClient()) }
    // Flux ffmpeg en tuyau : ni cache disque (le même octet n'y désigne pas la
    // même image d'une session à l'autre), ni reprise interne qui le relirait
    // depuis le début — voir PipeStreamLoadErrorPolicy.
    val pipeSourceFactory = remember(upstream) {
        ProgressiveMediaSource.Factory(upstream).setLoadErrorHandlingPolicy(PipeStreamLoadErrorPolicy)
    }
    val softwareVideo = remember { SoftwareVideoState() }
    val exoPlayer = remember {
        val dataSourceFactory = CacheDataSource.Factory()
            .setCache((context.applicationContext as com.movviz.nx.mobile.MovvizNxMobileApplication).videoCache())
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
        ExoPlayer.Builder(
            context,
            if (passthroughEnabled) SoftwareVideoRenderersFactory(context, softwareVideo) else pcmOnlyRenderersFactory(context, softwareVideo),
        )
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
    PlayerImmersion(exoPlayer, nativePlayerView, "${current.ratingKey}|${current.localKey}", hasRenderedFrame, fillScreen, inPip)
    // Écran sans fil (Miracast) connecté : la vidéo y passe en plein écran, le téléphone garde les commandes.
    val externalScreen = rememberExternalVideoOutput(exoPlayer, nativePlayerView, enabled = !inPip)

    val mediaSession = remember(exoPlayer) {
        val sessionActivity = PendingIntent.getActivity(
            context,
            0,
            Intent(context, com.movviz.nx.mobile.MainActivity::class.java)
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
            .setArtworkUri(posterPath?.let { Uri.parse(com.movviz.nx.mobile.data.FankaiImages.rewrite("$TMDB_IMAGE_BASE$it")) })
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
        val light = level == 2 && lightTranscode
        remuxActive = (level == 1 && level1FfmpegAvailable) || light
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
        // Après le relais, tout passe par la clé Plex du titre : jamais par le fichier 4K local.
        val relayKey = plexKey.takeIf { activeMediaId != null }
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
                val url = repository.ffmpegRemuxUrl(relayKey ?: level1RemuxKey ?: item.ratingKey, activeAudioStreamId(), seekToSec = resumeMs / 1000L, mediaId = activeMediaId)
                Log.i(TAG, "load() remux ffmpeg local (audio-seul): $url (resumeMs=$resumeMs)")
                MediaItem.Builder()
                    .setUri(url)
                    .setMediaMetadata(metadata)
                    .build()
            } else {
                val url = repository.transcodeUrl(relayKey ?: item.ratingKey, activeAudioStreamId(), activeMediaId)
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
            2 -> if (light) {
                val url = repository.ffmpegRemuxUrl(relayKey ?: level1RemuxKey ?: item.ratingKey, activeAudioStreamId(), seekToSec = resumeMs / 1000L, mediaId = activeMediaId, light = true)
                Log.i(TAG, "load() transcode allégé ffmpeg: $url (resumeMs=$resumeMs)")
                MediaItem.Builder()
                    .setUri(url)
                    .setMediaMetadata(metadata)
                    .build()
            } else {
                val url = repository.transcodeFullUrl(relayKey ?: item.ratingKey, activeAudioStreamId(), activeMediaId, light = lightPlex)
                Log.i(TAG, "load() transcode complet HLS: $url (resumeMs=$resumeMs)")
                MediaItem.Builder()
                    .setUri(url)
                    .setMimeType(MimeTypes.APPLICATION_M3U8)
                    .setMediaMetadata(metadata)
                    .build()
            }
            else -> {
                val url = if (relayKey != null) repository.streamUrl(relayKey, activeMediaId) else directUrl(item)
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
        val dur = timelineDur()
        val target = targetMs.coerceAtLeast(0L).let { if (dur > 0L) it.coerceAtMost((dur - 1_000L).coerceAtLeast(0L)) else it }
        if (remuxActive) load(queue[currentIndex], target, level = if (fallbackLevel == 2) 2 else 1, autoplay = exoPlayer.playWhenReady)
        else exoPlayer.seekTo(target)
    }

    /**
     * Atomically abandons the visible media before changing Compose state.
     * Changing only currentIndex updates the overlay title immediately, while
     * the previous ExoPlayer item can keep rendering until stream-info
     * arrives. Clearing it first makes a Next action a real media transition.
     */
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
                // Session pas encore ouverte (premier cycle de 10 s, ou échec
                // d'ouverture) : on l'ouvre à la volée, avec la position réelle.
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
        // Natural end is explicit; manual exits use playbackStop.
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
        // En arrière-plan, Android peut fermer l'application sans que la 4K y soit pour rien.
        com.movviz.nx.mobile.data.SoftwareVideoPrefs.setRunning(context, false)
        val id = playbackSessionId
        val position = timelinePos()
        val item = queue[currentIndex]
        // A paused heartbeat persists an ordinary resume without ending the
        // session. This is intentionally NOT playbackEnded, even in credits:
        // only an actual exit in credits gets completion semantics.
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
        fallbackNotice = null
        softwareVideo.forced = false
        lighterVersion = null
        activeMediaId = null
        plexKey = null
        lightTranscode = false
        lightRetried = false
        lightPlex = false
        relayAudioIndex = -1
        com.movviz.nx.mobile.data.SoftwareVideoPrefs.setRunning(context, false)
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
        mainAudioStreams = serverAudioStreams
        plexKey = if (plexInfo != null) current.ratingKey else localInfo?.plexRatingKey
        softwareVideo.heavyAllowed = com.movviz.nx.mobile.data.SoftwareVideoPrefs.heavyAllowed(context, onlyOption = plexKey == null && localInfo?.lightTranscode != true)
        // Markers du média — store local Movviz. Absence = [] = player
        // strictement identique à avant, aucun message, aucune requête.
        markers = (localInfo?.markers ?: plexInfo?.markers).orEmpty()
        activeMarker = null
        // Local info currently exposes availability/markers; codec and duration
        // probing remains a Plex/Media3 concern and is optional for local direct play.
        val info = plexInfo
        lighterVersion = plexInfo?.alternative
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
        lightTranscode = info?.lightTranscode == true || localInfo?.lightTranscode == true
        remuxDurationMs = knownDuration ?: localInfo?.durationMs ?: 0L
        level1AudioStreamId = selectedAudio?.id ?: serverAudioStreams.firstOrNull { it.selected }?.id
        val startLevel = when {
            planned && !videoDecodable -> 2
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
        val restoredResume = restoredResumeMs?.takeIf {
            currentIndex == startIndex && (knownDuration == null || knownDuration <= 0L || it < knownDuration)
        }
        val resume = if (startFromBeginning && currentIndex == startIndex) 0L else restoredResume ?: playbackSession?.resumeOffsetMs ?: repository.resumeOffsetMs(
            type = type,
            tmdbId = tmdbId,
            durationMs = knownDuration,
            seasonNumber = current.seasonNumber.takeIf { it >= 0 },
            episodeNumber = current.episodeNumber.takeIf { it >= 0 },
        ) ?: 0L
        directVersion = probedUrl to probedVersion.await()
        load(current, resume, level = startLevel)
        // Épisode lu depuis la bibliothèque : sa version 1080p se demande après le départ, sans le
        // retarder. Un changement d'épisode annule cet effet, donc aussi cette demande.
        val episodeKey = plexKey
        if (plexInfo == null && episodeKey != null) {
            val found = (repository.streamInfo(episodeKey) as? ApiResult.Success)?.data
            if (activeMediaId == null && fallbackLevel < 2) {
                lighterVersion = found?.alternative
                if (remuxDurationMs <= 0L) remuxDurationMs = found?.durationMs ?: 0L
            }
        }
    }

    /** Relais : la version 1080p du titre, à la même position et dans la même langue. */
    fun lighterAudioTrack(): StreamAudioTrackDto? {
        // Fichier de la bibliothèque d'une autre durée que dans Plex : autre montage, pas de relais.
        val played = timelineDur()
        if (queue[currentIndex].localKey != null && played > 0L && remuxDurationMs > 0L && kotlin.math.abs(played - remuxDurationMs) > 5_000L) return null
        val current = serverAudioStreams.firstOrNull { it.id == activeAudioStreamId() }
        return matchingAudioTrack(current, lighterVersion?.audioStreams.orEmpty())
    }
    fun playLighterVersion(autoplay: Boolean) {
        val version = lighterVersion ?: return
        val audio = lighterAudioTrack() ?: return
        val resumePos = timelinePos()
        val item = queue[currentIndex]
        lighterVersion = null
        activeMediaId = version.mediaId
        serverAudioStreams = version.audioStreams
        chosenAudioStreamId = audio.id
        relayAudioIndex = version.audioStreams.indexOf(audio)
        softwareVideo.forced = false
        val mime = audioMimeType(audio.codec)
        val audioDecodable = mime == null || hasPlatformAudioDecoder(mime) || (passthroughEnabled && hasAudioPassthrough(context, mime, audio.channels))
        // Le remux choisit la piste ; en direct, elle est sélectionnée à l'arrivée des pistes.
        fallbackLevel = if (audioDecodable || !level1FfmpegAvailable) 0 else 1
        Log.i(TAG, "Relais ${version.height ?: "?"}p (${version.videoCodec}) pour ${item.ratingKey} à ${resumePos}ms, niveau $fallbackLevel")
        fallbackNotice = "Version 1080p"
        load(item, resumePos, level = fallbackLevel, autoplay = autoplay)
    }

    DisposableEffect(exoPlayer) {
        val listener = object : Player.Listener {
            // « En lecture » = lecture demandée, pas seulement image en cours :
            // pendant un rebuffering l'icône reste sur Pause et l'appui met bien
            // en pause (isPlaying d'ExoPlayer, lui, est faux tant que ça charge).
            override fun onIsPlayingChanged(playing: Boolean) {
                isPlaying = exoPlayer.playWhenReady && exoPlayer.playbackState != Player.STATE_ENDED
            }
            override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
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
                // Le ffmpeg de Movviz n'aboutit pas : une nouvelle tentative, puis Plex en tout dernier recours. Une coupure de réseau n'y est pour
                // rien : « Réessayer » reprend alors le même flux.
                val connectionLost = error.errorCode == PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED ||
                    error.errorCode == PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_TIMEOUT
                if (fallbackLevel == 2 && lightTranscode && !connectionLost) {
                    val resumePos = timelinePos()
                    networkRetryCount = 0
                    val item = queue[currentIndex]
                    loading = true
                    scope.launch {
                        // Serveur injoignable ou en plein redémarrage : ffmpeg n'a rien raté.
                        val serverUp = plexKey?.let { repository.streamInfo(it) is ApiResult.Success } ?: true
                        if (queue.getOrNull(currentIndex) !== item || fallbackLevel != 2 || !lightTranscode) return@launch
                        if (!serverUp) {
                            loading = false
                            errorKind = PlayerErrorKind.NETWORK
                            errorMessage = messageFor(PlayerErrorKind.NETWORK)
                            return@launch
                        }
                        if (!lightRetried) {
                            Log.w(TAG, "Transcodage allégé en échec à ${resumePos}ms : nouvelle tentative")
                            lightRetried = true
                        } else if (plexKey != null) {
                            Log.w(TAG, "Transcodage allégé en échec à ${resumePos}ms : transcodage Plex")
                            lightTranscode = false
                            lightPlex = true
                        } else {
                            // Sans liaison Plex : retour au décodage par l'appareil, moins fluide mais qui lit.
                            Log.w(TAG, "Transcodage allégé en échec à ${resumePos}ms : décodage par l'appareil")
                            lightTranscode = false
                            softwareVideo.forced = true
                            fallbackLevel = 0
                            fallbackNotice = null
                        }
                        load(item, resumePos, level = fallbackLevel, autoplay = wasPlayWhenReady)
                    }
                    return
                }
                // Format non lisible tel quel : le décodeur logiciel, puis un remux, puis une version
                // 1080p déjà présente ; le transcodage vidéo complet seulement en dernier recours.
                // Jamais de boucle : chaque étape n'est tentée qu'une fois par titre.
                if (kind == PlayerErrorKind.UNSUPPORTED) {
                    val renderer = (error as? ExoPlaybackException)?.takeIf { it.type == ExoPlaybackException.TYPE_RENDERER }
                    val failed = renderer?.rendererFormat
                    val audioFailed = failed?.sampleMimeType?.let(MimeTypes::isAudio) == true
                    val heavy = failed != null && softwareVideoHeavy(failed.width, failed.height)
                    val resumePos = timelinePos()
                    val item = queue[currentIndex]
                    val next = nextRecovery(
                        level = fallbackLevel,
                        audioFailed = audioFailed,
                        softwareAllowed = !audioFailed && !softwareVideo.forced && softwareVideo.available && softwareVideoAllowed(failed) &&
                            (!heavy || com.movviz.nx.mobile.data.SoftwareVideoPrefs.heavyAllowed(context, onlyOption = plexKey == null && !lightTranscode)),
                        softwareTried = softwareVideo.forced,
                        sensitive = softwareVideoSensitive(failed),
                        chipClaimsSupport = renderer?.rendererFormatSupport == C.FORMAT_HANDLED,
                        lighterAvailable = lighterAudioTrack() != null,
                    )
                    Log.i(TAG, "Lecture impossible au niveau $fallbackLevel pour ${item.ratingKey} à ${resumePos}ms : $next")
                    when (next) {
                        PlaybackRecovery.SOFTWARE -> {
                            softwareVideo.forced = true
                            load(item, resumePos, level = fallbackLevel, autoplay = wasPlayWhenReady)
                            return
                        }
                        PlaybackRecovery.LIGHTER_VERSION -> {
                            playLighterVersion(wasPlayWhenReady)
                            return
                        }
                        PlaybackRecovery.REMUX, PlaybackRecovery.TRANSCODE -> {
                            fallbackLevel = if (next == PlaybackRecovery.REMUX) 1 else 2
                            fallbackNotice = "Compatibilité optimisée…"
                            load(item, resumePos, level = fallbackLevel, autoplay = wasPlayWhenReady)
                            return
                        }
                        PlaybackRecovery.GIVE_UP -> Unit
                    }
                }
                errorKind = kind
                errorMessage = messageFor(kind)
            }
            override fun onTracksChanged(tracks: androidx.media3.common.Tracks) {
                tracksVersion++
                // Relais 1080p en lecture directe : la langue écoutée jusque-là, même choisie à la main.
                if (relayAudioIndex >= 0 && tracks.containsType(C.TRACK_TYPE_AUDIO)) {
                    val groups = tracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO }
                    if (fallbackLevel == 0 && groups.size == serverAudioStreams.size) {
                        groups.getOrNull(relayAudioIndex)?.takeIf { it.isTrackSupported(0) && !it.isSelected }
                            ?.let { applyTrackOverride(exoPlayer, C.TRACK_TYPE_AUDIO, it) }
                    }
                    relayAudioIndex = -1
                }
                // Image qu'aucun décodeur de l'appareil n'accepte (Dolby Vision profil 5…) : Media3
                // ne signale aucune erreur et joue le son sur un écran noir.
                if (fallbackLevel < 2 && tracks.containsType(C.TRACK_TYPE_VIDEO) && !tracks.isTypeSupported(C.TRACK_TYPE_VIDEO, true)) {
                    val resumePos = timelinePos()
                    Log.w(TAG, "Image illisible sur cet appareil à ${resumePos}ms : autre version ou serveur")
                    if (lighterAudioTrack() != null) {
                        playLighterVersion(exoPlayer.playWhenReady)
                    } else {
                        fallbackLevel = 2
                        fallbackNotice = "Compatibilité optimisée…"
                        load(queue[currentIndex], resumePos, level = 2, autoplay = exoPlayer.playWhenReady)
                    }
                }
            }
        }
        exoPlayer.addListener(listener)
        onDispose {
            exoPlayer.removeListener(listener)
            exoPlayer.release()
        }
    }

    // Décodage x265 par le processeur : surveillé, et rendu au serveur s'il ne suit pas.
    val watchdog = remember { SoftwareVideoWatchdog() }
    var softwareDecoding by remember { mutableStateOf(false) }
    var softwareHeavy by remember { mutableStateOf(false) }
    var steadySeconds by remember { mutableStateOf(0) }
    // Vitesse réelle du décodage logiciel, visible dans Diagnostics : seule une vraie tablette la donne.
    var speedFrames by remember { mutableStateOf(0) }
    var speedDropped by remember { mutableStateOf(0) }
    var speedAtMs by remember { mutableStateOf(0L) }
    var speedSession by remember { mutableStateOf("") }
    fun reportSoftwareSpeed(final: Boolean) {
        val counters = exoPlayer.videoDecoderCounters ?: return
        val now = android.os.SystemClock.elapsedRealtime()
        val seconds = (now - speedAtMs) / 1000.0
        if (speedAtMs > 0L && seconds >= 1.0) {
            val shown = (counters.renderedOutputBufferCount - speedFrames).coerceAtLeast(0) / seconds
            val lost = (counters.droppedBufferCount - speedDropped).coerceAtLeast(0) / seconds
            val event = com.movviz.nx.mobile.data.PlaybackTelemetryEvent(
                type = "sample",
                mode = "LOGICIEL ${exoPlayer.videoFormat?.let { minOf(it.width, it.height) } ?: "?"}p",
                device = "${android.os.Build.MODEL} (Android ${android.os.Build.VERSION.RELEASE})",
                bufAhead = exoPlayer.totalBufferedDuration / 1000.0,
                pos = timelinePos() / 1000.0,
                sid = speedSession + if (final) "-abandon" else "",
                diag = String.format(java.util.Locale.ROOT, "%.1f i/s affichées, %.1f perdues", shown, lost) + if (final) ", abandon" else "",
            )
            Log.i(TAG, "${event.mode} : ${event.diag}")
            scope.launch { repository.reportSoftwareDecoding(event) }
        }
        speedFrames = counters.renderedOutputBufferCount
        speedDropped = counters.droppedBufferCount
        speedAtMs = now
    }
    fun leaveSoftwareVideo(clearly: Boolean = false) {
        // Sans liaison Plex, personne ne prend le relais : une image moins fluide vaut mieux qu'une erreur.
        if (plexKey == null && !lightTranscode) return
        reportSoftwareSpeed(final = true)
        softwareDecoding = false
        if (softwareHeavy) com.movviz.nx.mobile.data.SoftwareVideoPrefs.recordTooSlow(context, clearly)
        if (lighterAudioTrack() != null) {
            Log.w(TAG, "Décodage logiciel trop lent : version 1080p")
            playLighterVersion(exoPlayer.playWhenReady)
            return
        }
        val item = queue[currentIndex]
        val resumePos = timelinePos()
        Log.w(TAG, "Décodage logiciel trop lent pour ${item.ratingKey} à ${resumePos}ms : transcodage serveur")
        fallbackLevel = 2
        fallbackNotice = "Compatibilité optimisée…"
        load(item, resumePos, level = 2, autoplay = exoPlayer.playWhenReady)
    }
    LaunchedEffect(softwareDecoding) {
        var seconds = 0
        speedAtMs = 0L
        speedSession = java.util.UUID.randomUUID().toString().take(8)
        while (softwareDecoding) {
            delay(1_000)
            // Une mesure toutes les 30 s ; une pause la fait repartir de zéro.
            if (!exoPlayer.playWhenReady) speedAtMs = 0L
            else if (speedAtMs == 0L || ++seconds % 30 == 0) reportSoftwareSpeed(final = false)
            // 30 s de lecture sans que l'application soit tuée : la mémoire tient.
            if (softwareHeavy) {
                if (exoPlayer.isPlaying) steadySeconds++
                com.movviz.nx.mobile.data.SoftwareVideoPrefs.setRunning(context, exoPlayer.playWhenReady && steadySeconds < 30)
            }
            val frames = exoPlayer.videoDecoderCounters
            if (softwareDecoding && fallbackLevel < 2 && frames != null && watchdog.onFrames(
                    android.os.SystemClock.elapsedRealtime(), frames.renderedOutputBufferCount, frames.droppedBufferCount,
                    playing = exoPlayer.playWhenReady && exoPlayer.playbackState != Player.STATE_ENDED,
                )
            ) {
                leaveSoftwareVideo(clearly = true)
                continue
            }
            if (softwareDecoding && fallbackLevel < 2 && watchdog.onProgress(
                    android.os.SystemClock.elapsedRealtime(), exoPlayer.currentPosition, exoPlayer.totalBufferedDuration,
                    playing = exoPlayer.playWhenReady && exoPlayer.playbackState != Player.STATE_ENDED,
                    speed = exoPlayer.playbackParameters.speed,
                    ready = exoPlayer.playbackState == Player.STATE_READY,
                    // Un décodeur trop lent fait aussi « charger » le lecteur, mais avec une réserve pleine.
                    waitingForNetwork = exoPlayer.playbackState == Player.STATE_BUFFERING && exoPlayer.isLoading &&
                        exoPlayer.totalBufferedDuration < 5_500L,
                )
            ) leaveSoftwareVideo()
        }
    }

    // Ce que reçoit vraiment la sortie audio : un encodage compressé (DTS, Dolby…) veut dire
    // que le son part tel quel vers l'ampli ; du PCM, que l'appareil l'a décodé lui-même.
    DisposableEffect(exoPlayer) {
        val audioPath = object : AnalyticsListener {
            override fun onVideoDecoderInitialized(eventTime: AnalyticsListener.EventTime, decoderName: String, initializedTimestampMs: Long, initializationDurationMs: Long) {
                softwareDecoding = decoderName.startsWith("ffmpeg", ignoreCase = true)
                watchdog.reset()
                Log.i(TAG, "Décodeur vidéo : $decoderName")
            }
            // La taille n'est connue qu'ici, juste après l'ouverture du décodeur.
            override fun onVideoInputFormatChanged(eventTime: AnalyticsListener.EventTime, format: Format, decoderReuseEvaluation: androidx.media3.exoplayer.DecoderReuseEvaluation?) {
                softwareHeavy = softwareDecoding && softwareVideoHeavy(format.width, format.height)
                steadySeconds = 0
                com.movviz.nx.mobile.data.SoftwareVideoPrefs.setRunning(context, softwareHeavy)
            }
            override fun onDroppedVideoFrames(eventTime: AnalyticsListener.EventTime, droppedFrames: Int, elapsedMs: Long) {
                if (!softwareDecoding || fallbackLevel >= 2 || !watchdog.onDroppedFrames(droppedFrames, elapsedMs, softwareHeavy)) return
                leaveSoftwareVideo()
            }
            override fun onAudioTrackInitialized(eventTime: AnalyticsListener.EventTime, audioTrackConfig: AudioSink.AudioTrackConfig) {
                audioPassthroughActive = !Util.isEncodingLinearPcm(audioTrackConfig.encoding) && !audioTrackConfig.offload
            }
        }
        exoPlayer.addAnalyticsListener(audioPath)
        onDispose {
            exoPlayer.removeAnalyticsListener(audioPath)
            com.movviz.nx.mobile.data.SoftwareVideoPrefs.setRunning(context, false)
        }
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
                    // Covers system-initiated Activity teardown too (not only
                    // our Back/Retour callback): credits must not resurrect a
                    // Continue Watching card.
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
            // épisode local, donc playbackSessionId reste null et aucune
            // session n'apparaît jamais dans "Sessions actives" (bug confirmé
            // : la lecture locale, chemin le plus fréquent, ne remonte
            // jamais). Dès qu'ExoPlayer connaît la vraie durée, on ouvre la
            // session a posteriori avec cette durée plutôt que de dépendre
            // de Plex.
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
        val target = pendingSeekTarget ?: return@LaunchedEffect
        delay(SEEK_COMMIT_DELAY_MS)
        if (pendingSeekTarget != target) return@LaunchedEffect
        pendingSeekTarget = null
        pendingSeekOrigin = null
        seekAbs(target)
    }

    // Surveillance de la position pour afficher le panneau "Épisode suivant"
    // en fin d'épisode — même UX que Netflix : la carte apparaît ~45s avant
    // la fin, avec le libellé du prochain épisode et un compte à rebours.
    LaunchedEffect(current.ratingKey, hasNext) {
        showNextEpisodeTeaser = false
        while (true) {
            delay(1_000L)
            if (!hasNext) { showNextEpisodeTeaser = false; continue }
            val pos = timelinePos()
            val dur = timelineDur()
            if (dur > 0 && pos > dur - 45_000L) {
                showNextEpisodeTeaser = true
                nextEpisodeCountdown = ((dur - pos) / 1000L).coerceAtLeast(0)
            } else {
                showNextEpisodeTeaser = false
            }
        }
    }

    // Détection du marker actif (intro/credits) — même cadence que la
    // position du player (500 ms), aucun timer haute fréquence. Timeline
    // décide : si la position est dans [startMs, endMs) → bouton visible ;
    // après seekTo(endMs) la position en sort → bouton disparaît ; un
    // retour arrière dans la zone fait revenir le bouton (PAS d'état
    // "consumed"). Fonctionne en reprise, en seek manuel et dans tous les
    // modes playback (direct, ffmpeg, DASH, HLS) sans conversion de
    // timeline — Plex envoie déjà des ms alignés sur ExoPlayer.
    LaunchedEffect(current, markers) {
        while (true) {
            delay(500L)
            val pos = timelinePos()
            activeMarker = pickActiveMarker(markers, pos)
        }
    }

    // Auto-hide des contrôles — toute interaction relance le minuteur.
    var lastInteraction by remember { mutableStateOf(System.currentTimeMillis()) }
    LaunchedEffect(lastInteraction, showAudioDialog, showSubtitleDialog, isPlaying, timelineScrubbing, castSheet) {
        showControls = true
        if (!isPlaying || timelineScrubbing || showAudioDialog || showSubtitleDialog || castSheet != null) return@LaunchedEffect
        delay(CONTROLS_TIMEOUT_MS)
        showControls = false
    }
    fun poke() {
        lastInteraction = System.currentTimeMillis()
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
    fun queueSeekBy(deltaMs: Long) {
        val base = pendingSeekTarget ?: timelinePos()
        val max = timelineDur().takeIf { it > 0 } ?: Long.MAX_VALUE
        if (pendingSeekOrigin == null) pendingSeekOrigin = timelinePos()
        val target = (base + deltaMs).coerceIn(0L, max)
        pendingSeekTarget = target
        pendingSeekToken++
        seekIndicator = formatSeekShift(target - (pendingSeekOrigin ?: target))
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
        pendingSeekTarget = null
        pendingSeekOrigin = null
        // Même règle que l'app TV : « Passer le générique » dans une série
        // qui a une suite = épisode suivant (pas de tri sur `final`, que Plex
        // laisse à false sur la plupart des génériques de fin).
        if (m.type == "credits" && currentIndex < queue.size - 1) {
            nextEpisodeAction()
            return
        }
        playbackSessionId?.let { id -> scope.launch { repository.playbackSeek(id, m.endMs, "skip_marker", m.type) } }
        seekAbs(m.endMs)
    }

    // Réglages de profil « Passer l'intro / le générique automatiquement » (désactivés par
    // défaut) — même règle que le bouton, sans geste. Un marqueur n'est sauté qu'une fois, pour
    // qu'un retour arrière à la main dans l'intro ne reboucle pas.
    var autoSkippedMarker by remember(current.ratingKey) { mutableStateOf<String?>(null) }
    LaunchedEffect(activeMarker?.type, activeMarker?.startMs, activeMarker?.endMs, accountPrefs) {
        val m = activeMarker ?: return@LaunchedEffect
        val prefs = accountPrefs ?: return@LaunchedEffect
        if (errorMessage != null) return@LaunchedEffect
        val wants = (m.type == "intro" && prefs.autoSkipIntro == true) ||
            ((m.type == "credits" || m.type == "preview") && prefs.autoSkipCredits == true)
        val key = "${m.type}:${m.startMs}"
        if (!wants || autoSkippedMarker == key) return@LaunchedEffect
        autoSkippedMarker = key
        if (m.type == "credits" && currentIndex < queue.size - 1) {
            advanceTo(currentIndex + 1, markOutgoingWatched = true, explicitNext = true)
            return@LaunchedEffect
        }
        playbackSessionId?.let { id -> scope.launch { repository.playbackSeek(id, m.endMs, "skip_marker", m.type) } }
        seekAbs(m.endMs)
    }

    // Les marqueurs ne sont pas de simples décorations : à l'entrée dans une
    // intro/générique, on révèle l'action et on lui donne un vrai point
    // d'entrée D-pad. La barre de contrôle reste visible en arrière-plan,
    // mais OK déclenche immédiatement le saut attendu au lieu de demander
    // une navigation spatiale hasardeuse jusqu'en bas à droite.
    val skipMarkerFocus = remember { FocusRequester() }
    LaunchedEffect(activeMarker?.type, activeMarker?.startMs, activeMarker?.endMs) {
        if (activeMarker == null || errorMessage != null) return@LaunchedEffect
        lastInteraction = System.currentTimeMillis()
        showControls = true
        repeat(6) { attempt ->
            val granted = runCatching { skipMarkerFocus.requestFocus() }.isSuccess
            if (granted) return@LaunchedEffect
            if (attempt < 5) withFrameNanos { }
        }
    }

    // Fenêtre flottante : l'Activity reçoit le ratio réel de la vidéo et l'état
    // lecture/pause (bouton de la fenêtre, entrée automatique à l'Accueil).
    var videoWidth by remember { mutableStateOf(0) }
    var videoHeight by remember { mutableStateOf(0) }
    DisposableEffect(exoPlayer) {
        val listener = object : Player.Listener {
            override fun onVideoSizeChanged(size: androidx.media3.common.VideoSize) {
                videoWidth = (size.width * size.pixelWidthHeightRatio).toInt()
                videoHeight = size.height
            }
        }
        exoPlayer.addListener(listener)
        onDispose { exoPlayer.removeListener(listener) }
    }
    LaunchedEffect(isPlaying, videoWidth, videoHeight) { onPipState?.invoke(isPlaying, videoWidth, videoHeight) }
    // Dans la fenêtre flottante, la vidéo seule : ni dialogue ni contrôles.
    // De retour en plein écran, les contrôles réapparaissent.
    var wasInPip by remember { mutableStateOf(false) }
    LaunchedEffect(inPip) {
        if (inPip) {
            showAudioDialog = false
            showSubtitleDialog = false
        } else if (wasInPip) {
            poke()
        }
        wasInPip = inPip
    }

    val latestPauseForBackground by rememberUpdatedState(::pauseForBackground)
    val latestPlaybackSnapshot by rememberUpdatedState({ currentIndex to timelinePos() })
    LaunchedEffect(Unit) {
        onRegisterMediaKeyHandler?.invoke { keyCode ->
            when (keyCode) {
                KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> { playPauseAction(); true }
                KeyEvent.KEYCODE_MEDIA_PLAY -> { poke(); exoPlayer.play(); true }
                KeyEvent.KEYCODE_MEDIA_PAUSE -> { poke(); exoPlayer.pause(); true }
                KeyEvent.KEYCODE_MEDIA_STOP -> { poke(); exoPlayer.pause(); true }
                KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> { seekForwardAction(); true }
                KeyEvent.KEYCODE_MEDIA_REWIND -> { seekBackAction(); true }
                KeyEvent.KEYCODE_MEDIA_NEXT -> { nextEpisodeAction(); true }
                KeyEvent.KEYCODE_MEDIA_PREVIOUS -> { prevEpisodeAction(); true }
                else -> false
            }
        }
        onRegisterLifecyclePauseHandler?.invoke { latestPauseForBackground() }
        onRegisterPlaybackSnapshot?.invoke { latestPlaybackSnapshot() }
    }

    val playPauseFocus = remember { FocusRequester() }
    // Le curseur est un véritable arrêt dans le graphe D-pad : il ne dépend
    // pas du choix spatial implicite de Compose, qui varie selon les TV.
    val progressFocus = remember { FocusRequester() }
    val hiddenCatcherFocus = remember { FocusRequester() }
    LaunchedEffect(showControls) {
        val target = if (showControls) playPauseFocus else hiddenCatcherFocus
        repeat(5) { attempt ->
            val ok = runCatching { target.requestFocus() }.isSuccess
            if (ok) return@LaunchedEffect
            if (attempt < 4) withFrameNanos { }
        }
    }

    // Retour doit toujours ramener immédiatement à la fiche : PlayerActivity
    // est empilée au-dessus de TitleDetailScreen, donc finish() conserve le
    // contexte et le bouton « Continuer à … » déjà calculé par la fiche.
    BackHandler(enabled = true) {
        when {
            showAudioDialog -> showAudioDialog = false
            showSubtitleDialog -> showSubtitleDialog = false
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
            .onPreviewKeyEvent { event ->
                if (event.type == KeyEventType.KeyDown) poke()
                false
            },
    ) {
        AndroidView(
            factory = { ctx ->
                PlayerView(ctx).apply {
                    nativePlayerView = this
                    player = exoPlayer
                    useController = false
                    // Keep the native container as large as the viewport.
                    // PlayerImmersion sizes the surface at the video's ratio;
                    // a fitted 16:9 parent would clip its later enlargement.
                    resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FILL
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

        // Écran sans fil connecté : la vidéo est sur la TV, le téléphone affiche où elle se lit
        // (sous les commandes, l'erreur et l'indicateur ±10 s, qui restent visibles).
        if (externalScreen != null && !inPip) {
            Box(Modifier.fillMaxSize().background(Color.Black), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(MovvizIconCast, contentDescription = null, tint = MovvizInkSoft, modifier = Modifier.size(40.dp))
                    Spacer(Modifier.height(12.dp))
                    Text("Lecture sur $externalScreen", style = MaterialTheme.typography.titleMedium, color = MovvizInk)
                    Spacer(Modifier.height(4.dp))
                    Text("Touchez l'écran pour afficher les commandes", style = MaterialTheme.typography.bodySmall, color = MovvizInkSoft)
                }
            }
        }

        // Zone invisible plein écran qui capte tout appui D-pad pour
        // réafficher les contrôles quand ils sont masqués, sans rien faire
        // d'autre (évite qu'une pression perdue dans le vide ne fasse rien).
        if (!showControls && !inPip) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .focusRequester(hiddenCatcherFocus)
                    .focusable()
                    .onPreviewKeyEvent { event ->
                        if (event.type == KeyEventType.KeyDown) poke()
                        false
                    }
                    .playerTouchGestures(
                        onTap = { poke() },
                        onSeekBack = { seekBackAction() },
                        onSeekForward = { seekForwardAction() },
                    ),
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
                        size = 28.dp,
                        modifier = Modifier.align(Alignment.TopEnd).padding(28.dp),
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
                            AnimatedLogo(size = 64.dp)
                            Spacer(modifier = Modifier.height(16.dp))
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
            visible = fallbackNotice != null && !inPip,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier.align(Alignment.TopCenter).padding(top = 28.dp),
        ) {
            Box(
                modifier = Modifier
                    .background(Color.Black.copy(alpha = 0.55f), RoundedCornerShape(20.dp))
                    .padding(horizontal = 16.dp, vertical = 8.dp),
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
                    val ok = runCatching { target.requestFocus() }.isSuccess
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
                    modifier = Modifier.padding(horizontal = 48.dp),
                ) {
                    Text(
                        text = msg,
                        style = MaterialTheme.typography.titleLarge,
                        color = Color.White,
                        textAlign = TextAlign.Center,
                    )
                    if (techDetails.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = techDetails,
                            style = MaterialTheme.typography.labelSmall,
                            color = MovvizInkDim,
                            textAlign = TextAlign.Center,
                            maxLines = 3,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    Spacer(modifier = Modifier.height(28.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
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

        // Overlay plein écran (titre haut, boutons centre, progression bas) —
        // fade pur, sans slide : un déplacement est perçu comme un saut,
        // Netflix ne fait que des fondus (alpha GPU, zéro layout).
        AnimatedVisibility(
            visible = showControls && errorMessage == null && !inPip,
            enter = fadeIn(tween(220)),
            exit = fadeOut(tween(220)),
            modifier = Modifier.fillMaxSize(),
        ) {
            ControlsOverlay(
                title = mainTitle,
                subtitle = current.label,
                logoPath = pauseLogoPath,
                onLogoError = { pauseLogoPath = null },
                isPlaying = isPlaying,
                player = exoPlayer,
                positionProvider = { timelinePos() },
                durationProvider = { timelineDur() },
                onSeekTo = { seekAbs(it) },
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
                onInteraction = { poke() },
                onScrubbingChange = { active ->
                    timelineScrubbing = active
                    if (active) {
                        pendingSeekTarget = null
                        pendingSeekOrigin = null
                        pendingSeekToken++
                        seekIndicator = null
                    }
                    poke()
                },
                onSeekCommit = { target ->
                    seekAbs(target)
                    playbackSessionId?.let { id -> scope.launch { repository.playbackSeek(id, target, "scrub") } }
                },
                onPlayPause = { playPauseAction() },
                onSeekBack = { seekBackAction() },
                onSeekForward = { seekForwardAction() },
                fillScreen = fillScreen,
                onSelectDisplayMode = { fill ->
                    poke()
                    fillScreen = fill
                    playbackPrefs.saveFillsScreen(fillScreen)
                },
                onPrevEpisode = { prevEpisodeAction() },
                onNextEpisode = { nextEpisodeAction() },
                onOpenAudio = { poke(); showAudioDialog = true },
                onOpenSubtitles = { poke(); showSubtitleDialog = true },
                onOpenCast = if (tmdbId <= 0) null else fun() {
                    poke()
                    // Position figée AU CLIC : la TV reprend exactement là où en est le téléphone.
                    val item = queue[currentIndex]
                    val series = type == "series" && item.seasonNumber > 0 && item.episodeNumber > 0
                    castSheet = com.movviz.nx.mobile.connect.CastPayload(
                        title = mainTitle,
                        mediaType = if (type == "series") "series" else "movie",
                        tmdbId = tmdbId,
                        season = item.seasonNumber.takeIf { series },
                        episode = item.episodeNumber.takeIf { series },
                        resumeSeconds = (timelinePos() / 1000.0).coerceAtLeast(0.0),
                        // La piste entendue ici, choisie à la main ou non : la TV joue la même.
                        audioTrack = serverAudioTrackOptions(exoPlayer, serverAudioStreams, activeAudioStreamId())
                            .takeIf { serverAudioStreams.isNotEmpty() }?.indexOfFirst { it.selected }
                            ?.let { if (activeMediaId == null) it else mainAudioStreams.indexOf(matchingAudioTrack(serverAudioStreams.getOrNull(it), mainAudioStreams)) }
                            ?.takeIf { it >= 0 },
                    )
                },
            )
        }

        // Indicateur centré "+10s"/"-10s" — feedback visuel quand on
        // avance/recule, fondu rapide pour ne pas gêner la lecture.
        AnimatedVisibility(
            visible = seekIndicator != null && !inPip,
            enter = fadeIn(tween(100)),
            exit = fadeOut(tween(300)),
            modifier = Modifier.fillMaxSize(),
        ) {
            Box(contentAlignment = Alignment.Center) {
                Box(
                    modifier = Modifier
                        .background(Color.Black.copy(alpha = 0.65f), CircleShape)
                        .padding(horizontal = 28.dp, vertical = 18.dp),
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
        val hasSkip = activeMarker != null
        val skipBottom = when {
            showNextEpisodeTeaser && hasNext && showControls -> 300.dp
            showNextEpisodeTeaser && hasNext -> 210.dp
            showControls -> 150.dp
            else -> 56.dp
        }
        // "Passer l'intro / générique" — bottom-right, au-dessus du
        // panneau "Épisode suivant" s'il existe. Toutes les actions s'effacent
        // avec les contrôles pour laisser la vidéo seule en lecture.
        AnimatedVisibility(
            visible = showControls && !inPip && hasSkip && !showAudioDialog && !showSubtitleDialog && errorMessage == null,
            enter = fadeIn(tween(200)) + slideInVertically(tween(220)) { it / 2 },
            exit = fadeOut(tween(160)),
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 56.dp, bottom = skipBottom),
        ) {
            val label = markerSkipLabel(activeMarker?.type ?: "credits")
            SkipMarkerButton(
                label = label,
                focusRequester = skipMarkerFocus,
                onSkip = { skipMarkerAction() },
            )
        }

        // Panneau "Épisode suivant" en bas à droite — visible dans les
        // ~45 dernières secondes d'un épisode, même pattern Netflix :
        // carte avec le libellé du prochain épisode, compte à rebours et
        // bouton "⏭". Suit l'auto-masquage des contrôles.
        AnimatedVisibility(
            visible = showControls && !inPip && showNextEpisodeTeaser && hasNext && !showAudioDialog && !showSubtitleDialog && errorMessage == null,
            enter = fadeIn(tween(300)),
            exit = fadeOut(tween(200)),
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 56.dp, bottom = 130.dp),
        ) {
            NextEpisodeTeaser(
                label = queue.getOrNull(currentIndex + 1)?.label,
                countdown = nextEpisodeCountdown,
                onNextEpisode = { nextEpisodeAction() },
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
        castSheet?.let { payload ->
            com.movviz.nx.mobile.connect.CastTransferSheet(
                baseUrl = baseUrl,
                payload = payload,
                onDismiss = { castSheet = null },
                onSent = {
                    // La TV a pris le relais : le téléphone s'arrête (avancement enregistré)
                    // et revient sur la fiche, où l'icône Caster sert de télécommande.
                    castSheet = null
                    pauseForBackground()
                    onExit()
                },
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
    val transition = rememberInfiniteTransition(label = "buffering")
    val angle by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(animation = tween(900, easing = LinearEasing), repeatMode = RepeatMode.Restart),
        label = "angle",
    )
    Canvas(modifier = modifier.size(size).graphicsLayer { rotationZ = angle }) {
        drawArc(
            brush = Brush.sweepGradient(listOf(Color.Transparent, MovvizBrand, MovvizBrand2)),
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
    onScrubbingChange: (Boolean) -> Unit,
    onSeekCommit: (Long) -> Unit,
    modifier: Modifier = Modifier,
    focusRequester: FocusRequester? = null,
    onMoveToControls: (() -> Unit)? = null,
    onInteraction: (() -> Unit)? = null,
) {
    var positionMs by remember { mutableStateOf(0L) }
    var durationMs by remember { mutableStateOf(0L) }
    var bufferedPercent by remember { mutableStateOf(0) }
    val mediaKey = player.currentMediaItem?.mediaId
    var scrubPositionMs by remember(player, mediaKey) { mutableStateOf<Long?>(null) }
    var scrubDurationMs by remember(player, mediaKey) { mutableStateOf<Long?>(null) }
    val latestInteraction by rememberUpdatedState(onInteraction)
    val latestScrubbingChange by rememberUpdatedState(onScrubbingChange)
    val latestSeekCommit by rememberUpdatedState(onSeekCommit)
    LaunchedEffect(player) {
        while (true) {
            delay(250)
            positionMs = positionProvider()
            durationMs = durationProvider()
            bufferedPercent = player.bufferedPercentage
        }
    }
    val displayedPosition = scrubPositionMs ?: positionMs
    val displayedDuration = scrubDurationMs ?: durationMs
    val progress = if (displayedDuration > 0) (displayedPosition.toFloat() / displayedDuration.toFloat()).coerceIn(0f, 1f) else 0f
    val buffered = (bufferedPercent / 100f).coerceIn(0f, 1f)
    // Piste visuelle de 4dp et poignée de 18dp, dans une cible tactile de 44dp.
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
        // Own the entire gesture from down to up, including diagonal motion.
        // The video tap detectors never receive a scrub movement.
        Box(modifier = Modifier.fillMaxWidth().height(44.dp).pointerInput(player, mediaKey) {
            awaitEachGesture {
                val down = awaitFirstDown(requireUnconsumed = false)
                down.consume()
                latestScrubbingChange(true)
                latestInteraction?.invoke()
                val gestureDuration = durationProvider().takeIf { it > 0 } ?: C.TIME_UNSET
                var target = timelineSeekPosition(down.position.x, size.width, gestureDuration)
                var released = false
                try {
                    scrubDurationMs = gestureDuration.takeIf { it > 0 }
                    scrubPositionMs = target
                    while (true) {
                        val event = awaitPointerEvent()
                        val pointer = event.changes.firstOrNull { it.id == down.id }
                        event.changes.forEach { it.consume() }
                        if (pointer == null) break
                        target = timelineSeekPosition(pointer.position.x, size.width, gestureDuration)
                        scrubPositionMs = target
                        if (!pointer.pressed) { released = true; break }
                    }
                    if (released && target != null && player.currentMediaItem?.mediaId == mediaKey) {
                        latestSeekCommit(target)
                        positionMs = target
                    }
                } finally {
                    scrubPositionMs = null
                    scrubDurationMs = null
                    latestScrubbingChange(false)
                    latestInteraction?.invoke()
                }
            }
        }, contentAlignment = Alignment.Center) {
            Box(modifier = Modifier.fillMaxWidth().height(4.dp)) {
            // Piste de fond — bg-white/14 desktop.
            Box(modifier = Modifier.fillMaxSize().background(if (focused) Color.White.copy(alpha = 0.28f) else Color.White.copy(alpha = 0.14f), RoundedCornerShape(3.dp)))
            // Zone déjà tamponnée — bg-white/20 desktop, posée sur toute la
            // largeur tamponnée (le remplissage de lecture, dessiné après,
            // recouvre la portion déjà lue : le résultat visuel est identique
            // au segment "joué → tamponné" du desktop sans matcher son calcul
            // de largeur relative).
            Box(
                modifier = Modifier
                    .fillMaxWidth(buffered)
                    .fillMaxHeight()
                    .background(Color.White.copy(alpha = 0.2f), RoundedCornerShape(3.dp)),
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
                        brush = Brush.horizontalGradient(com.movviz.nx.mobile.ui.theme.MovvizBrandGradientColors),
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
                val radius = 9.dp.toPx().coerceAtMost(size.width / 2f)
                val handleX = w.coerceIn(radius, size.width - radius)
                val handleCenter = Offset(handleX, core / 2f)
                drawCircle(color = Color(0xFF13131B), radius = radius + 1.dp.toPx(), center = handleCenter)
                drawCircle(color = if (focused) MovvizBrand2 else Color.White, radius = radius, center = handleCenter)
            }
            }
        }
        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            // tabular-nums desktop : chiffres à chasse fixe pour que le
            // libellé ne "gigote" pas seconde par seconde.
            Text(text = formatTime(displayedPosition), style = timeLabelStyle())
            StreamQualityLabels(player, Modifier.weight(1f).padding(horizontal = 12.dp))
            Text(text = formatTime(displayedDuration), style = timeLabelStyle())
        }
    }
}

@Composable
private fun StreamQualityLabels(player: ExoPlayer, modifier: Modifier = Modifier) {
    var quality by remember(player) { mutableStateOf(PlayerStreamQuality(emptyList(), emptyList())) }
    LaunchedEffect(player) {
        while (true) {
            val video = player.videoFormat
            val audio = player.audioFormat
            val hdr = when {
                video?.sampleMimeType == MimeTypes.VIDEO_DOLBY_VISION -> "Dolby Vision"
                video?.colorInfo?.colorTransfer == C.COLOR_TRANSFER_ST2084 -> "HDR10"
                video?.colorInfo?.colorTransfer == C.COLOR_TRANSFER_HLG -> "HLG"
                else -> null
            }
            quality = detectedStreamQuality(
                width = video?.width ?: -1, height = video?.height ?: -1,
                videoMime = video?.sampleMimeType, hdr = hdr,
                audioMime = audio?.sampleMimeType, channels = audio?.channelCount ?: -1,
            )
            delay(1_000)
        }
    }
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        if (quality.video.isNotEmpty()) Text(quality.video.joinToString(" · "), style = TextStyle(fontSize = 10.sp, color = Color.White.copy(alpha = 0.65f)))
        if (quality.audio.isNotEmpty()) Text(quality.audio.joinToString(" · "), style = TextStyle(fontSize = 10.sp, color = Color.White.copy(alpha = 0.65f)))
    }
}

@Composable
private fun timeLabelStyle() = MaterialTheme.typography.labelSmall.copy(
    color = Color.White.copy(alpha = 0.72f),
    fontFeatureSettings = "tnum",
)

/** Compact mobile controls. Branding and the light scrim are pause-only. */
@Composable
@OptIn(ExperimentalLayoutApi::class)
private fun ControlsOverlay(
    title: String,
    subtitle: String?,
    logoPath: String?,
    onLogoError: () -> Unit,
    isPlaying: Boolean,
    player: ExoPlayer,
    positionProvider: () -> Long,
    durationProvider: () -> Long,
    onSeekTo: (Long) -> Unit,
    hasNext: Boolean,
    hasPrev: Boolean,
    fallbackLevel: Int,
    audioCopied: Boolean = false,
    playPauseFocus: FocusRequester,
    progressFocus: FocusRequester,
    onInteraction: () -> Unit,
    onScrubbingChange: (Boolean) -> Unit,
    onSeekCommit: (Long) -> Unit,
    onPlayPause: () -> Unit,
    onSeekBack: () -> Unit,
    onSeekForward: () -> Unit,
    fillScreen: Boolean,
    onSelectDisplayMode: (Boolean) -> Unit,
    onPrevEpisode: () -> Unit,
    onNextEpisode: () -> Unit,
    onOpenAudio: () -> Unit,
    onOpenSubtitles: () -> Unit,
    onOpenCast: (() -> Unit)?,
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
            // Double appui sur un côté : voir playerTouchGestures.
            .playerTouchGestures(
                onTap = onInteraction,
                onSeekBack = onSeekBack,
                onSeekForward = onSeekForward,
            ),
    ) {
        // Branding is reserved for pause, with no exit animation on resume.
        if (!isPlaying) {
        Box(Modifier.fillMaxSize().background(Brush.verticalGradient(
            listOf(Color.Black.copy(alpha = 0.32f), Color.Transparent, Color.Black.copy(alpha = 0.12f)),
        )))
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .padding(horizontal = 24.dp)
                .padding(top = 20.dp, bottom = 16.dp),
        ) {
            if (logoPath != null) {
                AsyncImage(
                    model = "https://image.tmdb.org/t/p/w500$logoPath",
                    contentDescription = title,
                    contentScale = ContentScale.Fit,
                    alignment = Alignment.CenterStart,
                    modifier = Modifier.width(220.dp).height(76.dp),
                    onError = { onLogoError() },
                )
            } else {
            Text(
                text = title,
                style = MaterialTheme.typography.titleLarge.copy(shadow = titleShadow),
                color = MovvizInk,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            }
            if (!subtitle.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodyMedium.copy(shadow = titleShadow),
                    color = MovvizInkSoft,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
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
                .padding(horizontal = 16.dp, vertical = 12.dp)
                // rounded-[22px] desktop (VideoPlayer.tsx ~L2680) — même rayon
                // que le panneau flottant du player web. Le fond reste un
                // dégradé opaque plutôt qu'un vrai backdrop-blur : Compose n'a
                // pas d'équivalent bon marché, et un flou temps réel derrière
                // un décodeur vidéo actif est exactement le genre de coût GPU
                // à éviter sur un boîtier TV bas de gamme (priorité perf de
                // cette tâche) — le dégradé sombre approche déjà le rendu
                // "glass" sans repasser la scène entière au shader.
                .clip(RoundedCornerShape(14.dp))
                .background(
                    Brush.verticalGradient(listOf(Color(0x300E0E14), Color(0xC008080C))),
                    RoundedCornerShape(14.dp),
                )
                .padding(horizontal = 12.dp, vertical = 6.dp),
        ) {
            PlayerProgressBar(
                player = player,
                positionProvider = positionProvider,
                durationProvider = durationProvider,
                onSeekTo = onSeekTo,
                onScrubbingChange = onScrubbingChange,
                onSeekCommit = onSeekCommit,
                focusRequester = progressFocus,
                onMoveToControls = { playPauseFocus.requestFocus() },
                onInteraction = onInteraction,
            )
            Spacer(modifier = Modifier.height(4.dp))
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
                itemVerticalAlignment = Alignment.CenterVertically,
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
                PlaybackModeBadge(fallbackLevel, audioCopied)
                ControlButton(
                    label = stringResource(R.string.player_display_fit),
                    contentDescription = stringResource(R.string.player_display_switch_fit),
                    onClick = { onSelectDisplayMode(false) },
                    selected = !fillScreen,
                    small = true,
                    onMoveToProgress = { progressFocus.requestFocus() },
                )
                ControlButton(
                    label = stringResource(R.string.player_display_fill),
                    contentDescription = stringResource(R.string.player_display_switch_fill),
                    onClick = { onSelectDisplayMode(true) },
                    selected = fillScreen,
                    small = true,
                    onMoveToProgress = { progressFocus.requestFocus() },
                )
                if (onOpenCast != null) ControlButton(icon = MovvizIconCast, contentDescription = "Lire sur un autre appareil", onClick = onOpenCast, small = true, onMoveToProgress = { progressFocus.requestFocus() })
                ControlButton(icon = MovvizIconMusicNote, contentDescription = "Piste audio", onClick = onOpenAudio, small = true, onMoveToProgress = { progressFocus.requestFocus() })
                ControlButton(label = "CC", contentDescription = "Sous-titres", onClick = onOpenSubtitles, small = true, onMoveToProgress = { progressFocus.requestFocus() })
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
    selected: Boolean = false,
    small: Boolean = false,
    focusRequester: FocusRequester? = null,
    onMoveToProgress: (() -> Unit)? = null,
) {
    var focused by remember { mutableStateOf(false) }
    val size = if (primary) 48.dp else 44.dp
    Surface(
        onClick = onClick,
        modifier = Modifier
            .height(size)
            .width(if (label != null && label.length > 2) 84.dp else size)
            .semantics { this.contentDescription = contentDescription }
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            // tvFocusLift (Theme.kt) au lieu d'un scale() isolé — même lift
            // "profondeur" que les cartes posters, maxScale un peu plus
            // marqué (1.12) : un petit bouton rond a besoin d'un delta plus
            // visible qu'une grande carte pour rester lisible au focus.
            .tvFocusLift(focused, shape = CircleShape, maxScale = 1.12f)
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
            containerColor = if (primary) com.movviz.nx.mobile.ui.theme.MovvizPrimaryFill else if (selected) MovvizBrand else Color.White.copy(alpha = 0.12f),
            contentColor = if (primary) com.movviz.nx.mobile.ui.theme.MovvizOnPrimaryFill else Color.White,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, if (primary) MovvizBrand else Color.White),
                shape = CircleShape,
            ),
        ),
    ) {
        Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
            val tint = if (primary) com.movviz.nx.mobile.ui.theme.MovvizOnPrimaryFill else Color.White
            if (icon != null) {
                Icon(
                    imageVector = icon,
                    contentDescription = contentDescription,
                    tint = tint,
                    modifier = Modifier.size(if (small) 18.dp else if (primary) 28.dp else 24.dp),
                )
            } else {
                Text(
                    text = label ?: "",
                    style = TextStyle(
                        fontSize = if (small) 13.sp else if (primary) 22.sp else 18.sp,
                        fontWeight = FontWeight.Bold,
                        color = tint,
                    ),
                )
            }
        }
    }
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
            .padding(horizontal = 7.dp, vertical = 3.dp),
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
    val shape = RoundedCornerShape(10.dp)
    Surface(
        onClick = onClick,
        modifier = Modifier
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            .tvFocusLift(focused, shape = shape, maxScale = 1.06f)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = if (primary) MovvizBrand else Color.White.copy(alpha = 0.14f),
            contentColor = Color.White,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, if (primary) MovvizBrand2 else MovvizBrand),
                shape = shape,
            ),
        ),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelLarge,
            color = Color.White,
            modifier = Modifier.padding(horizontal = 28.dp, vertical = 12.dp),
        )
    }
}

/** Carte "Épisode suivant" en fin d'épisode — visible en bas à droite
 *  pendant les ~45 dernières secondes, comme Netflix. Compte à rebours
 *  en cours, même langage visuel que les autres boutons du lecteur
 *  (Surface, lift au focus, bordure accent). Pas dans la chaîne de
 *  focus D-pad pour ne pas perturber la navigation de l'overlay —
 *  cliquable/tactile et déclenchable via la touche NEXT de la
 *  télécommande. */
@Composable
private fun NextEpisodeTeaser(
    label: String?,
    countdown: Long,
    onNextEpisode: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    val titleShadow = Shadow(color = Color.Black.copy(alpha = 0.8f), offset = Offset(0f, 2f), blurRadius = 8f)
    val shape = RoundedCornerShape(12.dp)
    Surface(
        onClick = onNextEpisode,
        modifier = modifier
            .tvFocusLift(focused, shape = shape, maxScale = 1.06f)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onNextEpisode),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = MovvizSurface.copy(alpha = 0.92f),
            contentColor = Color.White,
        ),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, MovvizBrand),
                shape = shape,
            ),
        ),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 20.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Épisode suivant",
                    style = MaterialTheme.typography.labelLarge.copy(shadow = titleShadow),
                    color = MovvizInkSoft,
                )
                if (!label.isNullOrBlank()) {
                    Text(
                        text = label,
                        style = MaterialTheme.typography.bodyMedium.copy(shadow = titleShadow),
                        color = MovvizInk,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                if (countdown > 0) {
                    Text(
                        text = "dans ${countdown}s",
                        style = MaterialTheme.typography.labelSmall.copy(shadow = titleShadow),
                        color = MovvizInkDim,
                    )
                }
            }
            Icon(
                imageVector = MovvizIconSkipNext,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(28.dp),
            )
        }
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
) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(50)
    Surface(
        onClick = onSkip,
        modifier = Modifier
            .focusRequester(focusRequester)
            .tvFocusLift(focused, shape = shape, maxScale = 1.06f)
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onSkip),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(containerColor = MovvizSurface.copy(alpha = 0.92f), contentColor = Color.White),
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(border = androidx.compose.foundation.BorderStroke(2.dp, Color.White), shape = shape),
        ),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.padding(horizontal = 22.dp, vertical = 12.dp),
        ) {
            Text(text = label, style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
            Icon(imageVector = MovvizIconSkipNext, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
        }
    }
}

@Composable
private fun TrackDialog(
    title: String,
    tracks: List<TrackOption>,
    onSelect: (groupIndex: Int, trackIndex: Int) -> Unit,
    onDismiss: () -> Unit,
    includeOffOption: Boolean = false,
) {
    val firstFocus = remember { FocusRequester() }
    LaunchedEffect(Unit) {
        repeat(5) { attempt ->
            val ok = runCatching { firstFocus.requestFocus() }.isSuccess
            if (ok) return@LaunchedEffect
            if (attempt < 4) withFrameNanos { }
        }
    }
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.75f))
            .tvPointerClick { onDismiss() },
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            onClick = {},
            modifier = Modifier.widthIn(min = 320.dp, max = 420.dp),
            shape = ClickableSurfaceDefaults.shape(shape = RoundedCornerShape(16.dp)),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(containerColor = MovvizSurface),
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold, color = MovvizInk),
                )
                Spacer(modifier = Modifier.height(12.dp))
                TvLazyColumn(state = rememberTvLazyListState().withTvPrefetchDisabled(), modifier = Modifier.heightIn(max = 320.dp)) {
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
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(10.dp)
    Surface(
        onClick = onClick,
        modifier = Modifier
            .fillMaxWidth()
            .let { if (focusRequester != null) it.focusRequester(focusRequester) else it }
            .onFocusChanged { focused = it.isFocused }
            .tvPointerClick(onClick),
        shape = ClickableSurfaceDefaults.shape(shape = shape),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1f), colors = ClickableSurfaceDefaults.colors(
            containerColor = if (focused) MovvizInk.copy(alpha = 0.14f) else Color.Transparent,
            contentColor = MovvizInk,
        ),
        // Avant : seul le fond changeait légèrement au focus, contrairement
        // à toutes les autres rangées/cartes focusables de l'app qui ont
        // toutes une bordure nette (voir EpisodeChip, PosterCard) — un
        // simple changement d'opacité est trop discret au D-pad.
        border = ClickableSurfaceDefaults.border(
            focusedBorder = Border(
                border = androidx.compose.foundation.BorderStroke(2.dp, MovvizBrand),
                shape = shape,
            ),
        ),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f, fill = false)) {
                Text(text = label, style = MaterialTheme.typography.bodyMedium, color = MovvizInk)
                if (detail != null) {
                    Text(text = detail, style = MaterialTheme.typography.bodySmall, color = MovvizInk.copy(alpha = 0.65f))
                }
            }
            if (selected) {
                Icon(
                    imageVector = MovvizIconCheck,
                    contentDescription = null,
                    tint = MovvizBrand,
                    modifier = Modifier.size(18.dp),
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

/** Double appui sur le tiers gauche ou droit = -/+ 10 s ; appui = contrôles.
 * Les glissés sur la vidéo ne changent ni le volume ni la luminosité. */
private fun Modifier.playerTouchGestures(
    onTap: () -> Unit,
    onSeekBack: () -> Unit,
    onSeekForward: () -> Unit,
): Modifier = this
    .pointerInput(Unit) {
        detectTapGestures(
            onTap = { onTap() },
            onDoubleTap = { offset ->
                when {
                    offset.x < size.width / 3f -> onSeekBack()
                    offset.x > size.width * 2f / 3f -> onSeekForward()
                    else -> onTap()
                }
            },
        )
    }
