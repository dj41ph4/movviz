package com.movviz.nx.mobile.data

import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import android.os.SystemClock
import android.util.Log
import kotlinx.coroutines.CancellationException

/** Résultat uniforme des appels réseau — évite de faire fuiter les
 *  exceptions Retrofit/OkHttp jusqu'aux écrans, qui n'ont qu'à gérer trois
 *  états (succès / erreur réseau / non autorisé). */
sealed class ApiResult<out T> {
    data class Success<T>(val data: T) : ApiResult<T>()
    data class Failure(val message: String) : ApiResult<Nothing>()
    data object Unauthorized : ApiResult<Nothing>()
}

class MovvizRepository(private val baseUrl: String) {
    private val api get() = ApiClient.service(baseUrl)

    suspend fun ping(): ApiResult<Unit> = safeCall { api.ping() }.let {
        when (it) {
            is ApiResult.Success -> ApiResult.Success(Unit)
            is ApiResult.Failure -> it
            ApiResult.Unauthorized -> ApiResult.Success(Unit) // 401 = vrai serveur Movviz, juste pas connecté
        }
    }

    suspend fun login(username: String, password: String): ApiResult<MovvizUserDto> {
        return safeCall { api.login(LoginRequest(username, password)) }.let { result ->
            when (result) {
                is ApiResult.Success -> {
                    val user = result.data.user
                    if (user != null) ApiResult.Success(user)
                    else ApiResult.Failure(result.data.error ?: "invalid_credentials")
                }
                is ApiResult.Failure -> result
                ApiResult.Unauthorized -> ApiResult.Failure("invalid_credentials")
            }
        }
    }

    /** Crée une demande de compte. Le serveur ouvre une session même pour un compte « pending » : l'appelant la referme. */
    suspend fun register(username: String, password: String, privacyConsent: Boolean?): ApiResult<MovvizUserDto> =
        safeCall { api.register(RegisterRequest(username, password, privacyConsent)) }.let { result ->
            when (result) {
                is ApiResult.Success -> result.data.user?.let { ApiResult.Success(it) }
                    ?: ApiResult.Failure(result.data.error ?: "register_failed")
                is ApiResult.Failure -> result
                ApiResult.Unauthorized -> ApiResult.Failure("register_failed")
            }
        }

    /** Faux en cas d'échec réseau : le serveur refusera de toute façon l'inscription sans consentement. */
    suspend fun privacyConsentRequired(): Boolean =
        (safeCall { api.privacyConsent() } as? ApiResult.Success)?.data?.required == true

    suspend fun createPlexPin(): ApiResult<PlexPinDto> =
        safeCall { api.createPlexPin() }

    suspend fun pollPlexPin(id: Long): ApiResult<PlexPollDto> =
        safeCall { api.pollPlexPin(PlexPollRequest(id)) }

    suspend fun movies(): ApiResult<List<LibraryMovieDto>> =
        safeCall { api.libraryMovies() }.map { it.movies }

    suspend fun series(): ApiResult<List<LibrarySeriesDto>> =
        safeCall { api.librarySeries() }.map { it.series }

    /** Relecture ciblée, comme TitleContent côté web. On ne recharge pas une
     * grande bibliothèque entière à chaque changement recherche/téléchargement
     * d'une seule fiche. */
    suspend fun movieByTmdbId(tmdbId: Int): ApiResult<LibraryMovieDto?> =
        safeCall { api.libraryMovies(tmdbId) }.map { response ->
            response.movies.firstOrNull { it.tmdbId == tmdbId }
        }

    suspend fun seriesByTmdbId(tmdbId: Int): ApiResult<LibrarySeriesDto?> =
        safeCall { api.librarySeries(tmdbId) }.map { response ->
            response.series.firstOrNull { it.tmdbId == tmdbId }
        }

    /** Ping authentifié — sert à savoir, au lancement, si le cookie de
     *  session persisté (voir PersistentCookieJar) est toujours valide,
     *  pour sauter l'écran de login quand c'est le cas (comme Plex/Netflix
     *  qui ne redemandent jamais les identifiants tant que la session tient).
     *  /api/auth/me répond 200 même sans être connecté (user: null) — un
     *  succès HTTP seul ne prouve rien, confirmé en live (accueil accessible
     *  sans jamais avoir saisi d'identifiants). Il faut que user soit
     *  réellement non-null. */
    suspend fun hasValidSession(): Boolean {
        val result = safeCall { api.me() }
        return result is ApiResult.Success && result.data.user != null
    }

    suspend fun detail(type: String, tmdbId: Int, seriesPart: String? = null): ApiResult<MetaDetailDto> =
        safeCall { api.metadataDetail(type, tmdbId, seriesPart) }

    suspend fun tvPreview(type: String, tmdbId: Int): ApiResult<TvPreviewDto> =
        safeCall { api.tvPreview(type, tmdbId) }

    suspend fun person(id: Int): ApiResult<PersonDto> =
        safeCall { api.person(id) }

    suspend fun dashboardHero(rich: Boolean = true): ApiResult<List<DashboardHeroSlideDto>> =
        safeCall { api.dashboardHero(locale = "fr", rich = if (rich) "1" else "0") }.map { it.slides }

    suspend fun dashboardLayout(): ApiResult<DashboardLayoutDto> =
        safeCall { api.dashboardLayout() }.map { it.layout }

    /** Bibliothèque compacte commune aux clients TV et mobile. */
    suspend fun interfaceDashboard(): ApiResult<InterfaceDashboardDto> =
        safeCall { api.interfaceDashboard() }

    /** Tête de bibliothèque : de quoi remplir les premières rangées avant le reste. */
    suspend fun interfaceHomeHead(): ApiResult<InterfaceDashboardDto> =
        safeCall { api.interfaceHomeHead() }

    suspend fun interfaceRecentEpisodes(cursor: Int? = null): ApiResult<InterfaceDashboardDto> =
        safeCall { api.interfaceRecentEpisodes(cursor) }

    suspend fun metadataImages(type: String, tmdbId: Int): ApiResult<MetadataImagesDto> =
        safeCall { api.metadataImages(tmdbId, type) }

    suspend fun seriesSeasons(seriesId: String, seriesPart: String? = null): ApiResult<List<SeriesSeasonDto>> =
        safeCall { api.seriesDetail(seriesId, seriesPart) }.map { it.seasons }

    suspend fun metadataSeason(tmdbId: Int, seasonNumber: Int): ApiResult<MetadataSeasonDto> =
        safeCall { api.metadataSeason(tmdbId, seasonNumber) }

    /** La première page est publiée sans attendre les pages suivantes : une
     * recherche interactive ne doit jamais être bloquée par la pagination. */
    /** Première page + titre corrigé par le serveur (faute de frappe), le cas échéant. */
    suspend fun search(query: String): ApiResult<SearchResponseDto> {
        return when (val response = searchPage(query, page = 1)) {
            is ApiResult.Success -> {
                if (!response.data.configured) ApiResult.Failure("metadata_not_configured")
                else response
            }
            is ApiResult.Failure -> response
            ApiResult.Unauthorized -> ApiResult.Unauthorized
        }
    }

    /** Diagnostic deliberately excludes the query text and all credentials. */
    private suspend fun searchPage(query: String, page: Int): ApiResult<SearchResponseDto> {
        val startedAt = SystemClock.elapsedRealtime()
        return try {
            val response = api.search(query, page)
            val elapsedMs = SystemClock.elapsedRealtime() - startedAt
            val body = response.body()
            when {
                response.code() == 401 -> {
                    Log.w("MovvizSearch", "search queryLength=${query.length} page=$page endpoint=/api/metadata/search http=401 durationMs=$elapsedMs reason=session_expired")
                    ApiResult.Unauthorized
                }
                response.isSuccessful && body != null -> {
                    Log.i("MovvizSearch", "search queryLength=${query.length} page=$page endpoint=/api/metadata/search http=${response.code()} durationMs=$elapsedMs results=${body.results.size} totalPages=${body.totalPages} configured=${body.configured}")
                    ApiResult.Success(body)
                }
                else -> {
                    val message = serverError(response)
                    Log.w("MovvizSearch", "search queryLength=${query.length} page=$page endpoint=/api/metadata/search http=${response.code()} durationMs=$elapsedMs failure=$message")
                    ApiResult.Failure(message)
                }
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            val elapsedMs = SystemClock.elapsedRealtime() - startedAt
            Log.e("MovvizSearch", "search queryLength=${query.length} page=$page endpoint=/api/metadata/search durationMs=$elapsedMs decodeOrNetworkError=${e.javaClass.simpleName}")
            ApiResult.Failure(e.message ?: "Impossible de joindre le serveur")
        }
    }

    /** Liste brute "Continuer à regarder" — voir OnDeckEntryDto. Distinct de
     *  resumeOffsetMs ci-dessous, qui ne fait qu'y chercher une seule entrée
     *  précise pour calculer un offset de reprise ; ici on veut la rangée
     *  entière pour l'accueil. */
    suspend fun onDeckItems(): ApiResult<List<OnDeckEntryDto>> =
        safeCall { api.onDeck() }.map { it.items }

    suspend fun removeFromContinueWatching(plexRatingKey: String, movvizId: String?): ApiResult<Unit> =
        safeCall { api.removeFromContinueWatching(RemoveContinueWatchingRequest(plexRatingKey, movvizId)) }.map { }

    /** File de téléchargement en cours — voir QueueItemDto. */
    suspend fun queue(): ApiResult<List<QueueItemDto>> =
        safeCall { api.queue() }.map { it.items }

    /** Titres tendance TMDb, tous confondus (bibliothèque ou non) — le
     *  filtrage "pas encore en bibliothèque" se fait côté AppViewModel, qui
     *  a déjà movies()/series() chargés, plutôt que de dupliquer cette
     *  logique ici. */
    suspend fun trending(type: String): ApiResult<List<SearchResultDto>> =
        safeCall { api.trending(type) }.map { it.results }

    /** Rangées éditoriales. Le serveur ne laisse que 150 ms à chaque rangée
     *  et renvoie les autres plus tard (pending=true) : le web relit toutes
     *  les 2 s, l'app relisait une seule fois et gardait un accueil sans
     *  « Tendances Movviz » après chaque redémarrage du serveur. On relit
     *  donc tant que le serveur calcule encore, 12 s au plus. */
    suspend fun metadataRows(type: String): ApiResult<List<MetadataRowDto>> {
        var result = safeCall { api.metadataRows(type) }
        var attempts = 0
        while (attempts < ROWS_PENDING_RETRIES && result.let { it is ApiResult.Success && it.data.pending }) {
            kotlinx.coroutines.delay(ROWS_PENDING_RETRY_MS)
            attempts++
            val next = safeCall { api.metadataRows(type) }
            if (next !is ApiResult.Success) break
            result = next
        }
        return result.map { it.rows }
    }

    /** Tuiles logo "Plateformes"/"Studios" — voir LogoTileDto. */
    suspend fun metadataLogos(kind: String): ApiResult<List<LogoTileDto>> =
        safeCall { api.metadataLogos(kind) }.map { it.tiles }

    suspend fun announcedMovies(): ApiResult<List<AnnouncedMovieDto>> =
        safeCall { api.announcedMovies() }.map { it.results }

    suspend fun metadataRecommendations(type: String): ApiResult<List<SearchResultDto>> =
        safeCall { api.metadataRecommendations(type) }.map { it.results }

    /** "Voir tout" d'une rangée éditoriale — voir RowPageResponseDto. */
    suspend fun providerRows(providerId: Int): ApiResult<List<ProviderRowDescDto>> =
        safeCall { api.providerRows(providerId) }.map { it.rows }

    suspend fun providerRow(providerId: Int, key: String, page: Int): ApiResult<SearchResponseDto> =
        safeCall { api.providerRow(providerId, key, page) }

    suspend fun rowPage(type: String, key: String, page: Int, sort: String? = null): ApiResult<RowPageResponseDto> =
        safeCall { api.rowPage(type, key, page, sort) }

    /** Genres TMDb réels pour un type — le sélecteur Genres y ajoute les deux
     *  entrées synthétiques (Anime/Romance ado) côté client. */
    suspend fun genres(type: String): ApiResult<List<GenreDto>> =
        safeCall { api.genres(type) }.map { it.genres }

    /** Grille filtrée par genre (réel ou synthétique) — voir discover/route.ts. */
    suspend fun discoverByGenre(type: String, genre: String, page: Int): ApiResult<SearchResponseDto> =
        safeCall { api.discoverByGenre(type, genre, page = page) }

    suspend fun addToLibrary(type: String, tmdbId: Int, seriesPart: String? = null): ApiResult<Unit> {
        val result = safeCall {
            if (type == "movie") api.addMovie(AddToLibraryRequest(tmdbId))
            else api.addSeries(AddToLibraryRequest(tmdbId, seriesPart, BleachPresentation.canonicalSeasons(seriesPart)))
        }
        return when (result) {
            is ApiResult.Success -> if (result.data.containsKey("pendingRequest") || result.data.containsKey("duplicateRequest")) ApiResult.Failure("Demande en attente de validation") else ApiResult.Success(Unit)
            is ApiResult.Failure -> result
            ApiResult.Unauthorized -> ApiResult.Unauthorized
        }
    }

    /** Construit l'URL de lecture directe — /api/stream/{ratingKey} sert les
     *  octets vidéo avec support des requêtes range (voir la route serveur),
     *  exactement ce qu'attend ExoPlayer. Le cookie de session posé au login
     *  s'applique automatiquement (même OkHttpClient/CookieJar partagé). */
    fun streamUrl(plexRatingKey: String, mediaId: String? = null): String =
        "$baseUrl/api/stream/$plexRatingKey" + if (mediaId != null) "?mediaId=$mediaId" else ""

    /** Fichier réellement servi derrière une adresse de lecture directe (1 octet demandé), null si inconnu. */
    suspend fun directFileVersion(url: String): String? = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
        runCatching {
            val request = okhttp3.Request.Builder().url(url).header("Range", "bytes=0-0").build()
            val call = ApiClient.streamingHttpClient().newCall(request)
            call.timeout().timeout(5, java.util.concurrent.TimeUnit.SECONDS)
            call.execute().use { response ->
                if (response.code != 206) null
                else com.movviz.nx.mobile.ui.player.servedFileVersion(response.header("Content-Range"), response.header("x-movviz-file-version"))
            }
        }.getOrNull()
    }

    /** Direct local playback selected by the Movviz library resolver. */
    fun localMovieUrl(movvizId: String): String = "$baseUrl/api/stream/local/${java.net.URLEncoder.encode(movvizId, "UTF-8")}"
    fun localEpisodeUrl(seriesId: String, season: Int, episode: Int): String =
        "$baseUrl/api/stream/local/episode/${java.net.URLEncoder.encode(seriesId, "UTF-8")}/$season/$episode"

    /** URL de repli quand le direct-play échoue (codec non décodable
     *  nativement par ExoPlayer) — démarre une session de transcodage Plex
     *  côté serveur. tv=0&ta=1 = la vidéo est copiée en bitstream (jamais
     *  ré-encodée : x264/x265 passent presque partout) et SEUL l'audio est
     *  ré-encodé en aac. fmt=dash pour TOUS les codecs sources (h264
     *  compris) : c'est le seul format où Plex honore le copy bitstream
     *  quel que soit le codec (les sessions HLS ré-encodent tout HEVC en
     *  libx264 ; Plex Web lui-même utilise DASH pour ce cas), et le
     *  fMP4/DASH offre un seeking par plages d'octets plus précis à
     *  ExoPlayer que le HLS-TS par segments. La vidéo n'est donc jamais
     *  transcodée à ce niveau, ffmpeg ne s'occupe que du son. Le client
     *  bascule sur ce niveau dès qu'un codec non décodable est détecté
     *  (pré-décision) ou qu'ExoPlayer signale une erreur de décodage. */
    fun transcodeUrl(plexRatingKey: String, audioStreamID: String? = null, mediaId: String? = null): String =
        "$baseUrl/api/stream/$plexRatingKey/transcode?tv=0&ta=1&fmt=dash" + audioStreamQuery(audioStreamID) + mediaQuery(mediaId)

    /** Repli "audio-seul" par remux ffmpeg LOCAL au serveur — même route que
     *  le desktop (src/app/api/playback-ffmpeg/[ratingKey]/route.ts) :
     *  process ffmpeg qui copie la vidéo bit-exacte et ne ré-encode QUE
     *  l'audio (AAC), servi en MP4 progressif simple (video/mp4, lisible
     *  directement par ExoPlayer, aucun manifeste). Ne passe JAMAIS par le
     *  moteur de décision de Plex (MDE) — contrairement à transcodeUrl()
     *  ci-dessus (fmt=dash), qui elle dépend de Plex et peut silencieusement
     *  ignorer la demande de copie vidéo pour certaines sources HEVC/
     *  conteneurs (prouvé en investigation dédiée, voir CHANGELOG). Le
     *  desktop utilise cette route EN PREMIER, avant tout transcode Plex —
     *  Android doit faire pareil dès que le serveur l'expose
     *  (StreamInfoDto.ffmpegAvailable). */
    fun ffmpegRemuxUrl(plexRatingKey: String, audioStreamID: String? = null, seekToSec: Long = 0L, mediaId: String? = null, light: Boolean = false): String {
        // `seekTo` (secondes) : le flux ffmpeg est un MP4 fragmenté en tuyau, sans
        // index — la seule façon de démarrer plus loin est de le demander au
        // serveur (même paramètre que le desktop).
        val params = buildList {
            if (audioStreamID != null) add("audioStreamID=$audioStreamID")
            if (seekToSec > 0L) add("seekTo=$seekToSec")
            if (mediaId != null) add("mediaId=$mediaId")
            // Vidéo ré-encodée en 720p au moindre coût pour le serveur, au lieu d'être copiée.
            if (light) add("quality=leger")
        }
        val qs = if (params.isEmpty()) "" else "?" + params.joinToString("&")
        return "$baseUrl/api/playback-ffmpeg/$plexRatingKey$qs"
    }

    /** Dernier recours après le repli audio-seul : tv=1&ta=1 = le serveur
     *  ré-encode vidéo ET audio dans un format universellement lisible
     *  (h264/aac) servi en HLS — réservé aux boîtiers qui ne décodent même
     *  pas la vidéo copiée (AV1 par exemple). Voir transcode/route.ts pour
     *  toute la logique de décision copy/transcode. */
    fun transcodeFullUrl(plexRatingKey: String, audioStreamID: String? = null, mediaId: String? = null, light: Boolean = false): String =
        "$baseUrl/api/stream/$plexRatingKey/transcode?tv=1&ta=1" + (if (light) "&maxVideoBitrate=4000&light=1" else "") + audioStreamQuery(audioStreamID) + mediaQuery(mediaId)

    private fun mediaQuery(mediaId: String?): String = mediaId?.let { "&mediaId=$it" }.orEmpty()

    private fun audioStreamQuery(audioStreamID: String?): String =
        audioStreamID?.takeIf { it.isNotBlank() }?.let { "&audioStreamID=$it" }.orEmpty()

    suspend fun streamInfo(plexRatingKey: String): ApiResult<StreamInfoDto> =
        safeCall { api.streamInfo(plexRatingKey) }

    suspend fun localMovieInfo(movvizId: String): ApiResult<LocalPlaybackInfoDto> =
        safeCall { api.localMovieInfo(movvizId) }

    suspend fun localEpisodeInfo(seriesId: String, seasonNumber: Int, episodeNumber: Int): ApiResult<LocalPlaybackInfoDto> =
        safeCall { api.localEpisodeInfo(seriesId, seasonNumber, episodeNumber) }

    /** Ping "best-effort" de progression — jamais fatal pour la lecture,
     *  Plex n'a besoin de savoir où on en est que pour la reprise/l'état
     *  "en cours de lecture" côté serveur, un échec réseau ponctuel ne doit
     *  jamais interrompre le lecteur. */
    suspend fun reportProgress(plexRatingKey: String, offsetMs: Long, state: String) {
        runCatching { api.streamProgress(plexRatingKey, ProgressRequest(offsetMs, state)) }
    }

    suspend fun reportStop(plexRatingKey: String) {
        runCatching { api.streamStop(plexRatingKey) }
    }

    suspend fun reportSoftwareDecoding(event: PlaybackTelemetryEvent) {
        runCatching { api.playbackTelemetry(PlaybackTelemetryRequest(listOf(event))) }
    }

    suspend fun openPlaybackSession(ratingKey: String, durationMs: Long, tmdbId: Int, title: String, mediaType: String = "movie", seasonNumber: Int? = null, episodeNumber: Int? = null): PlaybackSessionResponse? =
        runCatching { api.playbackSession(PlaybackSessionRequest(ratingKey, mediaType, durationMs.coerceAtLeast(1), tmdbId, title, seasonNumber, episodeNumber)) }.getOrNull()?.body()

    suspend fun playbackHeartbeat(sessionId: String, sequence: Long, positionMs: Long, isPlaying: Boolean) {
        runCatching { api.playbackHeartbeat(sessionId, PlaybackHeartbeatRequest(sequence, positionMs.coerceAtLeast(0), isPlaying)) }
    }

    suspend fun playbackSeek(sessionId: String, positionMs: Long, reason: String, markerType: String? = null) {
        runCatching { api.playbackSeek(sessionId, mapOf("toMs" to positionMs.coerceAtLeast(0), "reason" to reason, "markerType" to markerType)) }
    }

    suspend fun playbackStop(sessionId: String, positionMs: Long) {
        runCatching { api.playbackStop(sessionId, mapOf("positionMs" to positionMs.coerceAtLeast(0))) }
    }

    /** [explicitNext] : « Épisode suivant » demandé — le serveur marque vu
     *  sans condition ; sinon c'est une fin naturelle, qu'il vérifie. */
    suspend fun playbackEnded(sessionId: String, explicitNext: Boolean = false) {
        runCatching { api.playbackEnded(sessionId, if (explicitNext) mapOf("reason" to "next_episode") else emptyMap()) }
    }

    /** Position de reprise (ms) — l'entrée on-deck expose désormais offsetMs
     *  (viewOffset Plex brut, exact) en plus de progressPercent, donc plus
     *  besoin de reconstituer un offset approximatif à partir du pourcentage
     *  et de la durée réelle obtenue via streamInfo. durationMs (optionnel)
     *  ne sert plus qu'à ignorer une reprise aberrante (offset ≥ durée,
     *  fichier remplacé entre-temps par exemple). Retourne null si rien à
     *  reprendre (< 2%, jamais commencé, ou terminé à plus de 95% — pas la
     *  peine de "reprendre" un film déjà fini). */
    suspend fun resumeOffsetMs(
        type: String,
        tmdbId: Int,
        durationMs: Long?,
        seasonNumber: Int? = null,
        episodeNumber: Int? = null,
    ): Long? {
        val result = safeCall { api.onDeck() }
        val items = (result as? ApiResult.Success)?.data?.items ?: return null
        val match = items.firstOrNull { entry ->
            entry.tmdbId == tmdbId &&
                (type == "movie" && entry.type == "movie" ||
                    type == "series" && entry.type == "episode" &&
                        entry.seasonNumber == seasonNumber && entry.episodeNumber == episodeNumber)
        } ?: return null
        if (match.progressPercent < 2 || match.progressPercent > 95) return null
        if (match.offsetMs <= 0) return null
        if (durationMs != null && durationMs > 0 && match.offsetMs >= durationMs) return null
        return match.offsetMs
    }

    /** Déclenche une recherche indexeurs manuelle pour un film déjà en
     *  bibliothèque (ex: statut "missing"/"searching" bloqué). Réponse
     *  immédiate côté serveur, le vrai grab tourne en tâche de fond — voir
     *  SearchTriggerResponseDto. Pas encore branché à l'UI, pour l'agent
     *  découverte/téléchargement. */
    suspend fun searchMovieNow(libraryId: String, unrestricted: Boolean = false): ApiResult<Unit> =
        safeCall { api.searchMovieNow(libraryId, unrestrictedScope(unrestricted)) }.map { }

    suspend fun searchSeriesNow(libraryId: String, seriesPart: String? = null, unrestricted: Boolean = false): ApiResult<Unit> =
        safeCall { api.searchSeriesNow(libraryId, BleachPresentation.scope(seriesPart) + unrestrictedScope(unrestricted)) }.map { }

    suspend fun searchSeriesSeasonNow(libraryId: String, seasonNumber: Int, seriesPart: String? = null, bleachPart: Int? = null, unrestricted: Boolean = false): ApiResult<Unit> =
        safeCall { api.searchSeriesSeasonNow(libraryId, seasonNumber, BleachPresentation.scope(seriesPart, bleachPart) + unrestrictedScope(unrestricted)) }.map { }

    suspend fun searchSeriesEpisodeNow(libraryId: String, seasonNumber: Int, episodeNumber: Int, unrestricted: Boolean = false): ApiResult<Unit> =
        safeCall { api.searchSeriesEpisodeNow(libraryId, seasonNumber, episodeNumber, unrestrictedScope(unrestricted)) }.map { }

    /** Admins uniquement (le serveur refuse sinon) : ignore les mots interdits pour cette recherche. */
    private fun unrestrictedScope(unrestricted: Boolean): Map<String, Any> = if (unrestricted) mapOf("unrestricted" to true) else emptyMap()

    /** Statut "vu" manuel de l'utilisateur courant — voir WatchStatusDto. */
    suspend fun watchStatus(type: String? = null, tmdbId: Int? = null): ApiResult<WatchStatusDto> =
        safeCall { api.watchStatus(type, tmdbId) }

    suspend fun toggleWatch(
        tmdbId: Int,
        type: String,
        watched: Boolean,
        title: String,
        episodes: List<WatchToggleEpisodeDto> = emptyList(),
        scope: String? = null,
        season: Int? = null,
    ): ApiResult<Unit> = safeCall {
        api.toggleWatch(WatchToggleRequestDto(tmdbId, type, watched, title, episodes, scope, season))
    }.map { }

    suspend fun profileMedia(): ApiResult<ProfileMediaResponseDto> =
        safeCall { api.profileMedia() }

    suspend fun dashboardWatchlist(): ApiResult<DashboardWatchlistResponseDto> =
        safeCall { api.dashboardWatchlist() }

    /** Ajout/retrait watchlist — bidirectionnel, jamais une simple lecture
     *  (voir WatchlistAddRequest). */
    suspend fun addToWatchlist(type: String, tmdbId: Int, title: String, year: Int?, posterPath: String?, rating: Double): ApiResult<Unit> =
        safeCall { api.addWatchlistItem(WatchlistAddRequest(type, tmdbId, title, year, posterPath, rating)) }.map { }

    suspend fun removeFromWatchlist(type: String, tmdbId: Int): ApiResult<Unit> =
        safeCall { api.removeWatchlistItem(type, tmdbId) }

    suspend fun collections(): ApiResult<List<CollectionDto>> =
        safeCall { api.collections() }.map { it.collections }

    suspend fun collectionSagas(offset: Int = 0, limit: Int = 40): ApiResult<SagasResponseDto> =
        safeCall { api.collectionSagas(offset, limit) }

    suspend fun searchPeople(query: String, page: Int = 1): ApiResult<List<PersonSearchResultDto>> =
        safeCall { api.searchPeople(query, page = page) }.map { it.results }

    /** Identité du compte connecté — écran Paramètres, section Compte. Même
     *  route que hasValidSession() mais on garde cette fois l'utilisateur
     *  plutôt que de le jeter, car AppViewModel ne le charge sinon qu'au
     *  login (jamais après un redémarrage sur session persistée). */
    suspend fun me(): ApiResult<MovvizUserDto?> =
        safeCall { api.me() }.map { it.user }

    /** Profils du foyer TV (admin-only côté serveur — un compte invité reçoit
     *  un 403, l'APK affiche alors un picker vide). */
    suspend fun tvProfiles(): ApiResult<List<TvProfileDto>> =
        safeCall { api.tvProfiles() }.map { it.profiles }

    /** L'admin ajoute un compte existant au foyer TV (sans son mot de passe). */
    suspend fun addTvProfile(userId: String): ApiResult<Unit> =
        safeCall { api.addTvProfile(AddTvProfileRequest(userId)) }.map { }

    /** L'admin retire un compte du foyer TV (le compte reste intact). */
    suspend fun removeTvProfile(userId: String): ApiResult<Unit> =
        safeCall { api.deleteTvProfile(AddTvProfileRequest(userId)) }.map { }

    /** Comptes existants (admin-only) — alimente l'écran d'ajout au foyer. */
    suspend fun users(): ApiResult<List<MovvizUserDto>> =
        safeCall { api.users() }.map { it.users }

    /** Création locale réservée au serveur à la session admin (POST /api/users).
     * Le mot de passe reste dans ce corps HTTPS et n'est jamais persisté par l'APK. */
    suspend fun createUser(username: String, password: String): ApiResult<MovvizUserDto> =
        safeCall { api.createUser(CreateUserRequest(username, password)) }

    suspend fun preferences(): ApiResult<UserPrefsDto> =
        safeCall { api.preferences() }.map { it.prefs }

    suspend fun savePreferredAudioLanguage(language: String): ApiResult<UserPrefsDto> =
        safeCall { api.savePreferences(UserPrefsDto(preferredAudioLanguage = language)) }.map { it.prefs }

    suspend fun saveAutoSubtitles(enabled: Boolean): ApiResult<UserPrefsDto> =
        safeCall { api.savePreferences(UserPrefsDto(autoSubtitles = enabled)) }.map { it.prefs }

    /** Enchaînements automatiques du lecteur : `patch` ne porte que le champ modifié (le serveur fusionne). */
    suspend fun saveAutoPlayback(patch: UserPrefsDto): ApiResult<UserPrefsDto> =
        safeCall { api.savePreferences(patch) }.map { it.prefs }

    /** Détruit la session côté serveur — best-effort, une erreur réseau ne
     *  doit jamais empêcher la déconnexion locale (le cookie jar est de
     *  toute façon vidé juste après par AppViewModel.logout, voir
     *  ApiClient.clearSession). */
    suspend fun logoutServer() {
        runCatching { api.logout() }
    }

    /** Upload de la photo de profil perso (multipart `file`, validé côté
     *  serveur : JPEG/PNG/WebP/GIF ≤ 6 Mo). Retourne l'URL publique. */
    suspend fun uploadAvatar(bytes: ByteArray, mime: String, filename: String): ApiResult<String?> =
        safeCall {
            val mediaType = mime.toMediaTypeOrNull()
            val body = bytes.toRequestBody(mediaType)
            api.uploadAvatar(okhttp3.MultipartBody.Part.createFormData("file", filename, body))
        }.map { it["avatar"] }

    suspend fun deleteAvatar(): ApiResult<Unit> =
        safeCall { api.deleteAvatar() }.map { }

    /** « Effacer la lecture » : le mot de la 2e confirmation est revérifié
     *  par le serveur. Renvoie l'état Plex annoncé (« running », « skipped »…). */
    suspend fun resetWatchActivity(): ApiResult<String?> =
        safeCall { api.watchReset(mapOf("confirm" to "EFFACER")) }.map { body ->
            (body["plex"] as? Map<*, *>)?.get("state") as? String
        }

    /** Dernier effacement du profil : état Plex + raison lisible éventuelle. */
    suspend fun watchResetPlexStatus(): ApiResult<Pair<String?, String?>> =
        safeCall { api.watchResetStatus() }.map { body ->
            val plex = (body["reset"] as? Map<*, *>)?.get("plex") as? Map<*, *>
            (plex?.get("state") as? String) to (plex?.get("reason") as? String)
        }

    // ── IA — identique au desktop, hermétique par userId (même session) ──
    suspend fun aiSession(): ApiResult<AiSessionResponseDto> = safeCall { api.aiSession() }
    /** Relecture seule de la conversation (changée sur un autre appareil). */
    suspend fun aiSessionSync(): ApiResult<AiSessionResponseDto> = safeCall { api.aiSession(sync = 1) }
    suspend fun aiChat(message: String, pageContext: AiPageContextDto? = null): ApiResult<AiChatResponseDto> =
        safeCall { api.aiChat(AiChatRequestDto(message, pageContext)) }
    suspend fun aiClearSession(): ApiResult<Unit> = safeCall { api.aiClearSession(mapOf("clear" to true)) }.map { }
    suspend fun aiCardAction(action: String, card: AiRecommendationDto): ApiResult<AiCardActionResponseDto> =
        safeCall { api.aiCardAction(AiCardActionRequestDto(action, card.tmdbId, card.type, card.title, card.reason)) }
    suspend fun aiLike(card: AiRecommendationDto): ApiResult<Unit> =
        safeCall { api.aiFeedback(AiFeedbackRequestDto(card.tmdbId, card.type, card.title, true, card.reason)) }.map { }

    private fun <T, R> ApiResult<T>.map(transform: (T) -> R): ApiResult<R> = when (this) {
        is ApiResult.Success -> ApiResult.Success(transform(data))
        is ApiResult.Failure -> this
        ApiResult.Unauthorized -> ApiResult.Unauthorized
    }

    private suspend fun <T> safeCall(block: suspend () -> retrofit2.Response<T>): ApiResult<T> {
        return try {
            val response = block()
            val body = response.body()
            when {
                response.code() == 401 -> ApiResult.Unauthorized
                response.isSuccessful && body != null -> ApiResult.Success(body)
                else -> ApiResult.Failure(serverError(response))
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            ApiResult.Failure(e.message ?: "Impossible de joindre le serveur")
        }
    }

    /** Preserve the backend's actionable error (e.g. no_plex_access) instead
     * of reducing every non-2xx response to an opaque status code. */
    private fun <T> serverError(response: retrofit2.Response<T>): String {
        val raw = response.errorBody()?.string()?.trim().orEmpty()
        if (raw.isNotEmpty()) {
            runCatching {
                JSONObject(raw).optString("error").takeIf { it.isNotBlank() }
            }.getOrNull()?.let { return it }
        }
        return "Erreur serveur (${response.code()})"
    }
}

private const val ROWS_PENDING_RETRIES = 6
private const val ROWS_PENDING_RETRY_MS = 2_000L
