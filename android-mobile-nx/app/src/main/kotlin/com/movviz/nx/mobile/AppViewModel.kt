package com.movviz.nx.mobile

import com.movviz.nx.mobile.data.BleachPresentation

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.movviz.nx.mobile.data.ApiResult
import com.movviz.nx.mobile.data.ApiClient
import com.movviz.nx.mobile.data.LibraryMovieDto
import com.movviz.nx.mobile.data.LibrarySeriesDto
import com.movviz.nx.mobile.data.DashboardHeroSlideDto
import com.movviz.nx.mobile.data.MetaDetailDto
import com.movviz.nx.mobile.data.MetadataSeasonDto
import com.movviz.nx.mobile.data.MetadataRowDto
import com.movviz.nx.mobile.data.MovvizRepository
import com.movviz.nx.mobile.data.MovvizUserDto
import com.movviz.nx.mobile.data.OnDeckEntryDto
import com.movviz.nx.mobile.data.PersonDto
import com.movviz.nx.mobile.data.PlexPinDto
import com.movviz.nx.mobile.data.PlexPollDto
import com.movviz.nx.mobile.data.QueueItemDto
import com.movviz.nx.mobile.data.SearchResultDto
import com.movviz.nx.mobile.data.AiChatMessageDto
import com.movviz.nx.mobile.data.AiRecommendationDto
import com.movviz.nx.mobile.data.ServerPrefs
import com.movviz.nx.mobile.data.ProfilePrefs
import com.movviz.nx.mobile.data.TvProfile
import com.movviz.nx.mobile.data.SeriesSeasonDto
import com.movviz.nx.mobile.data.UserPrefsDto
import com.movviz.nx.mobile.data.WatchStatusDto
import com.movviz.nx.mobile.data.TvPreviewDto
import com.movviz.nx.mobile.data.ProfileMediaResponseDto
import com.movviz.nx.mobile.data.RecentEpisodeDto
import com.movviz.nx.mobile.data.HomeLocalStore
import com.movviz.nx.mobile.data.HomeSnapshot
import com.movviz.nx.mobile.data.withLibraryHead
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.Job
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext
import android.os.SystemClock
import android.util.Log

sealed interface SearchState {
    data object Idle : SearchState
    data object Loading : SearchState
    data object Empty : SearchState
    data object Unauthorized : SearchState
    data class Success(val results: List<SearchResultDto>) : SearchState
    data class Error(val message: String) : SearchState
}

data class HomeUiState(
    /** Source atomique du Home pendant le bootstrap. Les StateFlow détaillés
     * restent disponibles pour les autres écrans, mais Home ne doit pas se
     * recomposer dix fois pendant la publication d'une même vague réseau. */
    val snapshot: HomeSnapshot? = null,
    val hasUsableContent: Boolean = false,
    val refreshing: Boolean = false,
    val bootProgress: Int = 0,
    val bootMessage: String = "Préparation de ton cinéma…",
)

/** Vague rapide du démarrage : seulement ce que les premières rangées affichent. */
private data class HomeFastResults(
    val head: ApiResult<com.movviz.nx.mobile.data.InterfaceDashboardDto>,
    val onDeck: ApiResult<List<OnDeckEntryDto>>,
    val layout: ApiResult<com.movviz.nx.mobile.data.DashboardLayoutDto>,
    val quickHero: ApiResult<List<DashboardHeroSlideDto>>?,
) {
    val unauthorized: Boolean get() = listOf(head, onDeck, layout, quickHero).any { it is ApiResult.Unauthorized }
    val serverAnswered: Boolean get() = listOf(head, onDeck, layout, quickHero).any { it is ApiResult.Success }
}

private data class PendingHomeP1(
    val repository: MovvizRepository,
    val startedAt: Long,
)

/** Saisons chargées et la série à laquelle elles appartiennent, publiées ensemble :
 *  elles survivent à la fermeture d'une fiche, et la suivante ne doit jamais les
 *  prendre pour les siennes le temps que les bonnes arrivent. */
data class SeriesSeasonsState(
    val owner: Pair<Int, String?>? = null,
    val seasons: List<com.movviz.nx.mobile.data.SeriesSeasonDto> = emptyList(),
)

/**
 * État applicatif partagé entre les écrans (URL serveur, utilisateur
 * connecté, bibliothèque) — activity-scoped plutôt que porté par les
 * arguments de navigation, pour éviter d'encoder une URL complète
 * ("http://192.168.1.x:9810") dans une route Compose Navigation.
 */
class AppViewModel(application: Application) : AndroidViewModel(application) {
    private val prefs = ServerPrefs(application)
    private val profilePrefs = ProfilePrefs(application)
    private val homeLocalStore = HomeLocalStore(application)
    private var homeBootstrapJob: Job? = null
    private var homeP1Job: Job? = null
    private var pendingHomeP1: PendingHomeP1? = null
    private var homeFirstFrameDrawn = false
    private var homeLibraryLoaded = false
    /** Rechargements de l'accueil tentés d'affilée après une requête ratée. */
    private var homeRetries = 0
    /** Une requête a échoué : à vérifier avant de parler de panne (voir [watchConnection]). */
    private val _connectionDoubt = MutableStateFlow(false)
    val connectionDoubt: StateFlow<Boolean> = _connectionDoubt.asStateFlow()
    /** Serveur injoignable, confirmé par trois vérifications de suite. */
    private val _offline = MutableStateFlow(false)
    val offline: StateFlow<Boolean> = _offline.asStateFlow()
    private val homeSnapshotWriteLock = Mutex()
    private var queuePollingJob: Job? = null
    /** La file a été démarrée pour cette session (profil actif). */
    private var queuePollingWanted = false
    /** MainActivity au premier plan (onStart..onStop) — le lecteur, posé
     *  par-dessus, compte comme hors écran. */
    private var appVisible = true

    /** Même règle que l'app TV (mesurée là-bas : 33 requêtes/min depuis une
     *  fiche avec l'app en arrière-plan). Hors écran, la boucle de file
     *  s'arrête ; au retour elle repart et rafraîchit immédiatement. */
    fun setAppVisible(visible: Boolean) {
        appVisible = visible
        if (!visible) {
            queuePollingJob?.cancel()
            queuePollingJob = null
            liveRefreshJob?.cancel()
            liveRefreshJob = null
            liveEvents?.stop()
        } else if (queuePollingWanted) {
            startQueuePolling()
        }
    }

    private var liveRefreshJob: Job? = null

    /** « Reprendre » et les coches « vu » toujours à jour (mot d'ordre :
     *  dynamique et rapide). Ils n'étaient chargés qu'au démarrage ou à
     *  l'ouverture d'une fiche : revenir du lecteur, ou voir un épisode
     *  ailleurs (Plex, web, autre appareil), laissait l'accueil figé.
     *  Aucune minuterie : le serveur PRÉVIENT (flux temps réel, voir
     *  LiveEvents) et seulement alors l'app relit. Une seule relecture au
     *  retour à l'écran — les événements survenus app en arrière-plan n'ont
     *  pas été reçus. */
    private var liveEvents: com.movviz.nx.mobile.data.LiveEvents? = null
    private var liveEventsDebounce: Job? = null
    /** Réveille la boucle de file quand le serveur signale un téléchargement. */
    private val downloadSignal = kotlinx.coroutines.channels.Channel<Unit>(kotlinx.coroutines.channels.Channel.CONFLATED)
    private val pendingLiveChannels = mutableSetOf<String>()

    /** Un changement fait ailleurs (PC, autre appareil) arrive par le flux
     *  temps réel : regroupé 400 ms (un import massif = un seul rechargement). */
    /** Titres touchés par un événement « library » en attente de traitement. */
    private val pendingLibraryChanges = mutableListOf<org.json.JSONObject>()
    /** Épisodes disponibles par série, tels que le dernier événement les a donnés. */
    private val knownAvailableEpisodes = mutableMapOf<Int, Int>()

    private fun onLiveEvent(channel: String, data: String) {
        pendingLiveChannels += channel
        if (channel == "library") runCatching { org.json.JSONObject(data) }.getOrNull()?.let { pendingLibraryChanges += it }
        if (liveEventsDebounce?.isActive == true) return
        liveEventsDebounce = viewModelScope.launch {
            delay(400L)
            val channels = pendingLiveChannels.toSet()
            pendingLiveChannels.clear()
            if ("recommendations" in channels || "watch" in channels) refreshPersonalizedRows()
            if ("download" in channels || "resync" in channels) downloadSignal.trySend(Unit)
            if ("watch" in channels || "resync" in channels) {
                loadContinueWatching()
                loadWatchStatus()
                loadProfileMedia()
                loadDashboardWatchlist()
            }
            if ("on-deck" in channels && "watch" !in channels && "resync" !in channels) loadContinueWatching()
            if ("library" in channels) onLibraryChanges()
            if ("ai" in channels || ("resync" in channels && _aiEnabled.value)) syncAiConversation()
            if ("library" in channels && "watch" !in channels) loadContinueWatching()

        }
    }

    /** « Disponible → Lire à l'instant » : un téléchargement fini rend le titre
     *  lisible sur la fiche ouverte et l'ajoute aux épisodes récents, sans
     *  relire toute la bibliothèque — seulement les titres qui deviennent
     *  disponibles (et la fiche affichée, quoi qu'il lui arrive). */
    private fun onLibraryChanges() {
        val changes = pendingLibraryChanges.toList()
        pendingLibraryChanges.clear()
        val open = _detail.value
        var recentChanged = false
        val refresh = mutableSetOf<Pair<String, Int>>()
        for (change in changes) {
            val tmdbId = change.optInt("tmdbId", 0).takeIf { it > 0 } ?: continue
            val type = change.optString("mediaType", "")
            val isOpen = open != null && open.tmdbId == tmdbId && open.type == type
            if (type == "movie") {
                val nowAvailable = change.optString("status") == "available"
                val wasAvailable = _movies.value.firstOrNull { it.tmdbId == tmdbId }?.status == "available"
                if (isOpen || change.optBoolean("arrival") || (nowAvailable && !wasAvailable)) refresh += type to tmdbId
            } else if (type == "series") {
                val available = change.optInt("availableEpisodes", -1)
                val before = knownAvailableEpisodes[tmdbId]
                if (available >= 0) knownAvailableEpisodes[tmdbId] = available
                val gained = change.optBoolean("arrival") || available > 0 && (before == null || available > before)
                if (gained) recentChanged = true
                if (isOpen || gained) refresh += type to tmdbId
            }
        }
        val repo = repository ?: return
        viewModelScope.launch {
            for ((type, tmdbId) in refresh) {
                val isOpen = _detail.value?.let { it.tmdbId == tmdbId && it.type == type } == true
                // La fiche affichée relit tout (saisons comprises) ; un autre
                // titre ne met à jour que son entrée, sans toucher aux saisons
                // de la fiche ouverte.
                if (isOpen) resolveTitleLibraryEntry(type, tmdbId)
                else if (type == "movie") (repo.movieByTmdbId(tmdbId) as? ApiResult.Success)?.data?.let { m -> _movies.value = _movies.value.replaceOrAppend(m) { it.tmdbId } }
                else (repo.seriesByTmdbId(tmdbId) as? ApiResult.Success)?.data?.let { s -> _series.value = _series.value.replaceOrAppendSeries(s) }
            }
            if (recentChanged) (repo.interfaceRecentEpisodes() as? ApiResult.Success)?.data?.let { page ->
                _recentEpisodes.value = page.recentEpisodes.orEmpty().mapNotNull { it?.toRecentEpisodeOrNull() }.sortedByDescending { it.addedAt }
                recentCursor = page.recentEpisodesNextCursor
            }
        }
    }

    private var recommendationRefresh: Job? = null

    private fun refreshPersonalizedRows() {
        if (recommendationRefresh?.isActive == true) return
        val repo = repository ?: return
        val profileId = _activeProfile.value?.id
        recommendationRefresh = viewModelScope.launch {
            coroutineScope {
                val movies = async { repo.metadataRows("movie") }
                val series = async { repo.metadataRows("series") }
                val movieRecs = async { repo.metadataRecommendations("movie") }
                val seriesRecs = async { repo.metadataRecommendations("series") }
                val m = movies.await(); val s = series.await()
                val mr = movieRecs.await(); val sr = seriesRecs.await()
                if (repository !== repo || _activeProfile.value?.id != profileId) return@coroutineScope
                if (m is ApiResult.Success) _movieRows.value = m.data
                if (s is ApiResult.Success) _seriesRows.value = s.data
                if (mr is ApiResult.Success) _movieLibraryRecommendations.value = mr.data
                if (sr is ApiResult.Success) _seriesLibraryRecommendations.value = sr.data
            }
        }
    }

    private fun startLiveEvents() {
        val url = _serverUrl.value ?: return
        val current = liveEvents
        if (current != null && current.baseUrl != url) current.stop()
        val events = if (current?.baseUrl == url) current else com.movviz.nx.mobile.data.LiveEvents(url) { channel, data -> onLiveEvent(channel, data) }
        liveEvents = events
        events.start(viewModelScope)
    }

    private fun startLiveRefresh() {
        startLiveEvents()
        if (!appVisible || liveRefreshJob?.isActive == true) return
        liveRefreshJob = viewModelScope.launch {
            loadContinueWatching()
            loadWatchStatus()
        }
    }
    private var homeBootstrapStartedAt: Long = 0L
    private val _homeUiState = MutableStateFlow(HomeUiState())
    val homeUiState: StateFlow<HomeUiState> = _homeUiState.asStateFlow()

    private val _serverUrl = MutableStateFlow<String?>(null)
    val serverUrl: StateFlow<String?> = _serverUrl.asStateFlow()

    val autoUpdateEnabled: StateFlow<Boolean> = prefs.autoUpdateEnabled.stateIn(
        viewModelScope, SharingStarted.Eagerly, true
    )

    fun setAutoUpdateEnabled(enabled: Boolean) {
        viewModelScope.launch { prefs.setAutoUpdateEnabled(enabled) }
    }

    private val _audioPassthroughEnabled = MutableStateFlow(com.movviz.nx.mobile.data.AudioOutputPrefs.passthroughEnabled(application))
    val audioPassthroughEnabled: StateFlow<Boolean> = _audioPassthroughEnabled.asStateFlow()

    fun setAudioPassthroughEnabled(enabled: Boolean) {
        com.movviz.nx.mobile.data.AudioOutputPrefs.setPassthroughEnabled(getApplication(), enabled)
        _audioPassthroughEnabled.value = enabled
    }

    private val _currentUser = MutableStateFlow<MovvizUserDto?>(null)
    val currentUser: StateFlow<MovvizUserDto?> = _currentUser.asStateFlow()

    private val _profiles = MutableStateFlow<List<TvProfile>>(emptyList())
    val profiles: StateFlow<List<TvProfile>> = _profiles.asStateFlow()

private val _activeProfile = MutableStateFlow<TvProfile?>(null)
    val activeProfile: StateFlow<TvProfile?> = _activeProfile.asStateFlow()

    // Message d'info affiché sur l'écran profil (« Qui est-ce ? ») après un
    // ajout via le login — « compte déjà présent » ou « ajouté au foyer ».
    private val _foyerNotice = MutableStateFlow<String?>(null)
    val foyerNotice: StateFlow<String?> = _foyerNotice.asStateFlow()

    fun setFoyerNotice(message: String?) {
        _foyerNotice.value = message
    }

    fun consumeFoyerNotice() {
        _foyerNotice.value = null
    }

    private val _movies = MutableStateFlow<List<LibraryMovieDto>>(emptyList())
    val movies: StateFlow<List<LibraryMovieDto>> = _movies.asStateFlow()

    private val _series = MutableStateFlow<List<LibrarySeriesDto>>(emptyList())
    val series: StateFlow<List<LibrarySeriesDto>> = _series.asStateFlow()
    private val _recentEpisodes = MutableStateFlow<List<RecentEpisodeDto>>(emptyList())
    val recentEpisodes: StateFlow<List<RecentEpisodeDto>> = _recentEpisodes.asStateFlow()
    private var recentCursor: Int? = null
    private var recentPageLoading = false

    fun loadMoreRecentEpisodes() {
        val cursor = recentCursor ?: return
        if (recentPageLoading) return
        val repo = repository ?: return
        recentPageLoading = true
        viewModelScope.launch {
            try {
                val page = (repo.interfaceRecentEpisodes(cursor) as? ApiResult.Success)?.data ?: return@launch
                val added = page.recentEpisodes.orEmpty().mapNotNull { it?.toRecentEpisodeOrNull() }
                _recentEpisodes.value = (_recentEpisodes.value + added)
                    .distinctBy { Triple(it.tmdbId, it.seasonNumber, it.episodeNumber) }
                    .sortedByDescending { it.addedAt }
                recentCursor = page.recentEpisodesNextCursor
            } finally { recentPageLoading = false }
        }
    }

    private val _dashboardHero = MutableStateFlow<List<DashboardHeroSlideDto>>(emptyList())
    val dashboardHero: StateFlow<List<DashboardHeroSlideDto>> = _dashboardHero.asStateFlow()

    private val _dashboardLayout = MutableStateFlow(com.movviz.nx.mobile.data.DashboardLayoutDto())
    val dashboardLayout: StateFlow<com.movviz.nx.mobile.data.DashboardLayoutDto> = _dashboardLayout.asStateFlow()

    private val _heroLogos = MutableStateFlow<Map<String, String>>(emptyMap())
    val heroLogos: StateFlow<Map<String, String>> = _heroLogos.asStateFlow()
    // Requêtes logo en vol : sans ce set, un focus qui va-et-vient sur une
    // même carte avant que la 1ère réponse revienne relançait un 2e appel
    // réseau identique (le seul garde-fou était "déjà dans _heroLogos", qui
    // ne protège pas pendant que la requête est en cours).
    private val _heroLogosInFlight = mutableSetOf<String>()

    private val _detail = MutableStateFlow<MetaDetailDto?>(null)
    val detail: StateFlow<MetaDetailDto?> = _detail.asStateFlow()
    // Une fiche ne doit jamais rester indéfiniment sur « Chargement » : les
    // erreurs réseau/API sont un état visible et récupérable côté TV.
    private val _detailError = MutableStateFlow<String?>(null)
    val detailError: StateFlow<String?> = _detailError.asStateFlow()

    private val _person = MutableStateFlow<PersonDto?>(null)
    val person: StateFlow<PersonDto?> = _person.asStateFlow()

    private val _addingToLibrary = MutableStateFlow(false)
    val addingToLibrary: StateFlow<Boolean> = _addingToLibrary.asStateFlow()

    private val _seriesSeasons = MutableStateFlow(SeriesSeasonsState())
    val seriesSeasons: StateFlow<SeriesSeasonsState> = _seriesSeasons.asStateFlow()

    private val _seasonMetadata = MutableStateFlow<Map<String, MetadataSeasonDto>>(emptyMap())
    val seasonMetadata: StateFlow<Map<String, MetadataSeasonDto>> = _seasonMetadata.asStateFlow()

    private val _searchingSeason = MutableStateFlow<Int?>(null)
    val searchingSeason: StateFlow<Int?> = _searchingSeason.asStateFlow()

    private val _searchResults = MutableStateFlow<List<SearchResultDto>>(emptyList())
    val searchResults: StateFlow<List<SearchResultDto>> = _searchResults.asStateFlow()

    /** Titre réellement cherché quand le serveur a corrigé une faute de frappe. */
    private val _searchCorrection = MutableStateFlow<String?>(null)
    val searchCorrection: StateFlow<String?> = _searchCorrection.asStateFlow()

    private val _searching = MutableStateFlow(false)
    val searching: StateFlow<Boolean> = _searching.asStateFlow()

    private val _searchState = MutableStateFlow<SearchState>(SearchState.Idle)
    val searchState: StateFlow<SearchState> = _searchState.asStateFlow()
    private var searchJob: Job? = null
    private var searchRequestId = 0L
    private var activeSearchQuery: String? = null
    private var personSearchJob: Job? = null
    private var personSearchRequestId = 0L
    private var activePersonQuery: String? = null
    private var personSearchSucceeded = false

    // File de téléchargement en cours (moteur BitTorrent intégré) — le cœur
    // de Movviz n'est pas que la lecture mais aussi le téléchargement, donc
    // l'accueil TV affiche cette file au même titre que les rangées Films
    // /Séries plutôt que de la reléguer à un écran caché.
    private val _queue = MutableStateFlow<List<QueueItemDto>>(emptyList())
    val queue: StateFlow<List<QueueItemDto>> = _queue.asStateFlow()
    // Même source moteur que la file active, mais séparée afin que l'écran
    // Téléchargements puisse afficher son historique réel sans polluer les
    // rangées actives de l'accueil.
    private val _completedQueue = MutableStateFlow<List<QueueItemDto>>(emptyList())
    val completedQueue: StateFlow<List<QueueItemDto>> = _completedQueue.asStateFlow()

    // Découverte — titres TMDb tendance pas encore ajoutés à la bibliothèque,
    // pour la rangée "Découverte" de l'accueil. Chargés séparément
    // films/séries puis filtrés contre movies/series une fois affichés (voir
    // HomeScreen), pour rester à jour dès qu'un ajout réussit sans refaire
    // d'appel réseau.
    // « Prochainement » — films annoncés (TMDb), chargés avec la Découverte.
    private val _announcedMovies = MutableStateFlow<List<com.movviz.nx.mobile.data.AnnouncedMovieDto>>(emptyList())
    val announcedMovies: StateFlow<List<com.movviz.nx.mobile.data.AnnouncedMovieDto>> = _announcedMovies.asStateFlow()

    private val _trendingMovies = MutableStateFlow<List<SearchResultDto>>(emptyList())
    val trendingMovies: StateFlow<List<SearchResultDto>> = _trendingMovies.asStateFlow()

    private val _trendingSeries = MutableStateFlow<List<SearchResultDto>>(emptyList())
    val trendingSeries: StateFlow<List<SearchResultDto>> = _trendingSeries.asStateFlow()

    private val _movieRows = MutableStateFlow<List<MetadataRowDto>>(emptyList())
    val movieRows: StateFlow<List<MetadataRowDto>> = _movieRows.asStateFlow()

    private val _seriesRows = MutableStateFlow<List<MetadataRowDto>>(emptyList())
    val seriesRows: StateFlow<List<MetadataRowDto>> = _seriesRows.asStateFlow()

    // Idées calculées par le moteur personnel. Elles restent séparées des
    // rangées Découverte (qui peuvent proposer des œuvres hors bibliothèque)
    // afin que Films/Séries reproduisent le nouvel onglet desktop : des
    // suggestions qui existent déjà réellement dans la médiathèque.
    private val _movieLibraryRecommendations = MutableStateFlow<List<SearchResultDto>>(emptyList())
    val movieLibraryRecommendations: StateFlow<List<SearchResultDto>> = _movieLibraryRecommendations.asStateFlow()
    // « À revoir sans modération » — livré par /api/interface/dashboard.
    private val _rewatch = MutableStateFlow<List<SearchResultDto>>(emptyList())
    val rewatch: StateFlow<List<SearchResultDto>> = _rewatch.asStateFlow()

    // ── Assistant IA : même conversation que le desktop (session par userId) ──
    private val _aiEnabled = MutableStateFlow(false)
    val aiEnabled: StateFlow<Boolean> = _aiEnabled.asStateFlow()
    /** Voix de l'assistant, activée par l'admin (Réglages IA) : dictée / lecture. */
    private val _aiVoiceInput = MutableStateFlow(false)
    val aiVoiceInput: StateFlow<Boolean> = _aiVoiceInput.asStateFlow()
    private val _aiVoiceOutput = MutableStateFlow(false)
    val aiVoiceOutput: StateFlow<Boolean> = _aiVoiceOutput.asStateFlow()
    private val _aiMessages = MutableStateFlow<List<AiChatMessageDto>>(emptyList())
    val aiMessages: StateFlow<List<AiChatMessageDto>> = _aiMessages.asStateFlow()
    private val _aiBusy = MutableStateFlow(false)
    val aiBusy: StateFlow<Boolean> = _aiBusy.asStateFlow()
    /** Carte en cours de remplacement (« type:tmdbId »), grisée le temps de l'appel. */
    /** Titres ajoutés depuis une carte (« type:tmdbId ») : la carte affiche
     *  simplement « Ajouté », plus court que « Dans la bibliothèque ». */
    private val _aiAdded = MutableStateFlow<Set<String>>(emptySet())
    val aiAdded: StateFlow<Set<String>> = _aiAdded.asStateFlow()
    private val _aiSwapping = MutableStateFlow<String?>(null)
    val aiSwapping: StateFlow<String?> = _aiSwapping.asStateFlow()

    /** Relit la session (bulle visible seulement si l'IA est activée côté serveur). */
    /** Bumped by clearAiSession(): a session read started before an
     *  « Effacer » must never put the erased conversation back. */
    private var aiClearGeneration = 0
    /** A message was sent after the last « Effacer » (see clearAiSession). */
    private var aiSentSinceClear = false

    fun refreshAiSession() {
        val generation = aiClearGeneration
        viewModelScope.launch {
            val result = repository?.aiSession()
            if (result is ApiResult.Success) {
                _aiEnabled.value = result.data.enabled
                _aiVoiceInput.value = result.data.voiceInput
                _aiVoiceOutput.value = result.data.voiceOutput
                if (!_aiBusy.value && generation == aiClearGeneration) _aiMessages.value = result.data.messages
            }
        }
    }

    /** Chat partagé : la conversation a changé sur un autre appareil (ou ici)
     *  — on la relit. Jamais pendant une question en cours ici : sa réponse
     *  arrive par la requête elle-même. */
    private fun syncAiConversation() {
        val repo = repository ?: return
        if (_aiBusy.value) return
        val generation = aiClearGeneration
        viewModelScope.launch {
            val result = repo.aiSessionSync()
            if (result is ApiResult.Success && !_aiBusy.value && generation == aiClearGeneration) _aiMessages.value = result.data.messages
        }
    }

    /** « lance-le » : titre à lancer demandé par une réponse reçue par CET
     *  appareil — jamais par une conversation relue depuis un autre écran. */
    private val _aiPlayRequest = MutableStateFlow<com.movviz.nx.mobile.data.AiPlayDto?>(null)
    val aiPlayRequest: StateFlow<com.movviz.nx.mobile.data.AiPlayDto?> = _aiPlayRequest.asStateFlow()
    fun consumeAiPlayRequest() { _aiPlayRequest.value = null }

    fun sendAiMessage(text: String) {
        val message = text.trim()
        val repo = repository ?: return
        if (message.isEmpty() || _aiBusy.value) return
        aiSentSinceClear = true
        _aiMessages.value = _aiMessages.value + AiChatMessageDto(role = "user", content = message)
        _aiBusy.value = true
        viewModelScope.launch {
            val reply = when (val result = repo.aiChat(message)) {
                is ApiResult.Success -> result.data.message
                    ?: AiChatMessageDto(role = "assistant", content = aiErrorText(result.data.detail))
                is ApiResult.Failure -> AiChatMessageDto(role = "assistant", content = aiErrorText(null))
                ApiResult.Unauthorized -> AiChatMessageDto(role = "assistant", content = aiErrorText(null))
            }
            _aiMessages.value = _aiMessages.value + reply
            _aiBusy.value = false
            reply.play?.let { _aiPlayRequest.value = it }
        }
    }

    private fun aiErrorText(detail: String?): String =
        "Je n'ai pas réussi à répondre, réessaie dans un instant." + (detail?.takeIf { it.isNotBlank() }?.let { " ($it)" } ?: "")

    /** « Déjà vu » (action = "seen") ou « Pas pour moi » ("dislike") : la carte
     *  est remplacée par la suivante du classement, sans nouvel appel au modèle. */
    fun aiCardAction(card: AiRecommendationDto, action: String) {
        val repo = repository ?: return
        val key = "${card.type}:${card.tmdbId}"
        if (_aiSwapping.value != null) return
        _aiSwapping.value = key
        viewModelScope.launch {
            val result = repo.aiCardAction(action, card)
            if (result is ApiResult.Success) {
                val replacement = result.data.replacement
                _aiMessages.value = _aiMessages.value.map { message ->
                    val cards = message.recommendations ?: return@map message
                    val index = cards.indexOfFirst { it.type == card.type && it.tmdbId == card.tmdbId }
                    if (index < 0) return@map message
                    val next = cards.toMutableList()
                    if (replacement != null) next[index] = replacement else next.removeAt(index)
                    message.copy(recommendations = next)
                }
            }
            _aiSwapping.value = null
        }
    }

    fun aiLike(card: AiRecommendationDto) {
        val repo = repository ?: return
        viewModelScope.launch { repo.aiLike(card) }
    }

    /** « Ajouter » sur une carte : même route que partout ailleurs dans l'app. */
    fun aiAddCard(card: AiRecommendationDto) {
        val repo = repository ?: return
        viewModelScope.launch {
            if (repo.addToLibrary(card.type, card.tmdbId) is ApiResult.Success) {
                _aiAdded.value = _aiAdded.value + "${card.type}:${card.tmdbId}"
                _aiMessages.value = _aiMessages.value.map { message ->
                    val cards = message.recommendations ?: return@map message
                    if (cards.none { it.type == card.type && it.tmdbId == card.tmdbId }) return@map message
                    message.copy(recommendations = cards.map { if (it.type == card.type && it.tmdbId == card.tmdbId) it.copy(inLibrary = true) else it })
                }
            }
        }
    }

    fun clearAiSession() {
        val repo = repository ?: return
        aiClearGeneration++
        aiSentSinceClear = false
        _aiMessages.value = emptyList()
        viewModelScope.launch {
            repo.aiClearSession()
            // A session read sent while the erase was travelling may have
            // reached the server first, with the old conversation: void it too.
            aiClearGeneration++
            if (!aiSentSinceClear) _aiMessages.value = emptyList()
        }
    }

    private val _seriesLibraryRecommendations = MutableStateFlow<List<SearchResultDto>>(emptyList())
    val seriesLibraryRecommendations: StateFlow<List<SearchResultDto>> = _seriesLibraryRecommendations.asStateFlow()

    // Genres TMDb réels pour le sélecteur Genres du Discover TV (voir
    // CatalogScreen) — même route que le dropdown Genres desktop. Les deux
    // synthétiques (Anime/Romance ado) sont ajoutés côté écran, jamais ici.
    private val _movieGenres = MutableStateFlow<List<com.movviz.nx.mobile.data.GenreDto>>(emptyList())
    val movieGenres: StateFlow<List<com.movviz.nx.mobile.data.GenreDto>> = _movieGenres.asStateFlow()

    private val _seriesGenres = MutableStateFlow<List<com.movviz.nx.mobile.data.GenreDto>>(emptyList())
    val seriesGenres: StateFlow<List<com.movviz.nx.mobile.data.GenreDto>> = _seriesGenres.asStateFlow()

    fun loadGenres(type: String) {
        val repo = repository ?: return
        viewModelScope.launch {
            when (val r = repo.genres(type)) {
                is ApiResult.Success -> if (type == "series") _seriesGenres.value = r.data else _movieGenres.value = r.data
                else -> Unit
            }
        }
    }

    // Tuiles logo "Plateformes"/"Studios" du bas de Découverte — même liste
    // curated que la LogoRow desktop, indépendante du type Films/Séries
    // sélectionné (les plateformes/studios ne varient pas selon film ou
    // série sur desktop non plus).
    private val _watchProviderTiles = MutableStateFlow<List<com.movviz.nx.mobile.data.LogoTileDto>>(emptyList())
    val watchProviderTiles: StateFlow<List<com.movviz.nx.mobile.data.LogoTileDto>> = _watchProviderTiles.asStateFlow()

    private val _companyTiles = MutableStateFlow<List<com.movviz.nx.mobile.data.LogoTileDto>>(emptyList())
    val companyTiles: StateFlow<List<com.movviz.nx.mobile.data.LogoTileDto>> = _companyTiles.asStateFlow()

    fun loadDiscoverLogos() {
        val repo = repository ?: return
        viewModelScope.launch {
            coroutineScope {
                val providers = async { repo.metadataLogos("watchProvider") }
                val companies = async { repo.metadataLogos("company") }
                when (val r = providers.await()) { is ApiResult.Success -> _watchProviderTiles.value = r.data; else -> Unit }
                when (val r = companies.await()) { is ApiResult.Success -> _companyTiles.value = r.data; else -> Unit }
            }
        }
    }

    // Rangée "Continuer à regarder" de l'accueil — ordre Netflix (Continuer
    // → Bibliothèque → Découverte). Réutilise le même /api/plex/on-deck que
    // resumeOffsetMs, mais garde la liste entière plutôt qu'une seule entrée.
    private val _continueWatching = MutableStateFlow<List<OnDeckEntryDto>>(emptyList())
    val continueWatching: StateFlow<List<OnDeckEntryDto>> = _continueWatching.asStateFlow()

    // Statut "vu" manuel par utilisateur (distinct de LibraryStatus, qui dit
    // si le FICHIER existe, pas si on l'a regardé) — voir WatchStatusDto.
    // Chargé une fois par entrée sur la fiche titre, comme le reste des
    // données de fiche.
    private val _watchStatus = MutableStateFlow<WatchStatusDto?>(null)
    val watchStatus: StateFlow<WatchStatusDto?> = _watchStatus.asStateFlow()

    // Signal générique "la session a expiré/est invalide" — un 401 en cours
    // d'usage (pas au lancement) ne doit jamais se traduire par un écran
    // qui a l'air normal mais vide ("aucun résultat" alors que le vrai
    // problème est qu'on n'est plus authentifié, confirmé en live sur la
    // recherche). MainActivity observe ce flag pour renvoyer au login.
    private val _sessionExpired = MutableStateFlow(false)
    val sessionExpired: StateFlow<Boolean> = _sessionExpired.asStateFlow()

    // Déclenchement manuel d'une vérification de mise à jour (écran
    // Paramètres → À propos) — l'auto-update ne se vérifie sinon qu'une
    // seule fois au lancement, aucun moyen de relancer/diagnostiquer sans
    // redémarrer l'appli. AutoUpdateOverlay observe ce compteur ; toute
    // incrémentation relance un check. updateCheckStatus reflète le
    // résultat côté écran Paramètres (à jour / vérification / erreur).
    private val _updateCheckTrigger = MutableStateFlow(0)
    val updateCheckTrigger: StateFlow<Int> = _updateCheckTrigger.asStateFlow()
    private val _updateCheckStatus = MutableStateFlow<String?>(null)
    val updateCheckStatus: StateFlow<String?> = _updateCheckStatus.asStateFlow()
    private val _availableUpdateTag = MutableStateFlow<String?>(null)
    val availableUpdateTag: StateFlow<String?> = _availableUpdateTag.asStateFlow()
    private val _updateInstallTrigger = MutableStateFlow(0)
    val updateInstallTrigger: StateFlow<Int> = _updateInstallTrigger.asStateFlow()

    fun setAvailableUpdateTag(tag: String?) {
        _availableUpdateTag.value = tag
    }

    fun requestUpdateInstall() {
        _updateInstallTrigger.value += 1
    }

    fun requestUpdateCheck() {
        _updateCheckTrigger.value += 1
    }

    fun setUpdateCheckStatus(message: String?) {
        _updateCheckStatus.value = message
    }

    // Préférences de compte persistées côté serveur (voir UserPrefsDto) —
    // écran Paramètres, section Lecture. null = pas encore chargées.
    private val _userPrefs = MutableStateFlow<UserPrefsDto?>(null)
    val userPrefs: StateFlow<UserPrefsDto?> = _userPrefs.asStateFlow()

    private val _profileMedia = MutableStateFlow<ProfileMediaResponseDto?>(null)
    val profileMedia: StateFlow<ProfileMediaResponseDto?> = _profileMedia.asStateFlow()
    // Échec du chargement du profil (réseau, serveur, réponse illisible) : sans
    // cet état l'écran restait sur son squelette de chargement indéfiniment.
    private val _profileMediaFailed = MutableStateFlow(false)
    val profileMediaFailed: StateFlow<Boolean> = _profileMediaFailed.asStateFlow()

    private val _dashboardWatchlist = MutableStateFlow<List<com.movviz.nx.mobile.data.ProfileMediaCardDto>>(emptyList())
    val dashboardWatchlist = _dashboardWatchlist.asStateFlow()

    fun loadDashboardWatchlist() {
        val userId = _currentUser.value?.id ?: return
        val profileId = _activeProfile.value?.id
        val server = _serverUrl.value
        viewModelScope.launch {
            when (val result = repository?.dashboardWatchlist()) {
                is ApiResult.Success -> if (_currentUser.value?.id == userId && _activeProfile.value?.id == profileId && _serverUrl.value == server) {
                    _dashboardWatchlist.value = result.data.items.sortedByDescending { it.addedAt }
                }
                else -> Unit // Preserve the last known list when the server is unavailable.
            }
        }
    }

    fun loadProfileMedia() {
        _profileMediaFailed.value = false
        viewModelScope.launch {
            when (val result = repository?.profileMedia()) {
                is ApiResult.Success -> _profileMedia.value = result.data
                // Des données déjà affichées restent à l'écran ; sinon l'écran
                // passe en erreur avec « Réessayer » au lieu de charger sans fin.
                else -> if (_profileMedia.value == null) _profileMediaFailed.value = true
            }
        }
    }

    /** Watchlist bidirectionnelle (fiche média, esquisse mobile section 7) —
     *  optimiste sur `profileMedia` pour que le bouton bascule sans attendre
     *  un aller-retour réseau ; ré-appelé si le serveur refuse. */
    fun toggleWatchlist(type: String, tmdbId: Int, title: String, year: Int?, posterPath: String?, rating: Double) {
        val current = _profileMedia.value ?: com.movviz.nx.mobile.data.ProfileMediaResponseDto()
        val inWatchlist = current.watchlist.any { it.tmdbId == tmdbId && it.type == type }
        val nextWatchlist = if (inWatchlist) {
            current.watchlist.filterNot { it.tmdbId == tmdbId && it.type == type }
        } else {
            current.watchlist + com.movviz.nx.mobile.data.ProfileMediaCardDto(tmdbId = tmdbId, type = type, title = title, posterPath = posterPath)
        }
        val nextCount = current.counts.watchlist?.let { (it + (if (inWatchlist) -1 else 1)).coerceAtLeast(0) }
        _profileMedia.value = current.copy(watchlist = nextWatchlist, counts = current.counts.copy(watchlist = nextCount))
        viewModelScope.launch {
            val result = if (inWatchlist) repository?.removeFromWatchlist(type, tmdbId) else repository?.addToWatchlist(type, tmdbId, title, year, posterPath, rating)
            if (result !is ApiResult.Success) _profileMedia.value = current // repli si le serveur refuse
            else loadDashboardWatchlist()
        }
    }

    fun isInWatchlist(type: String, tmdbId: Int): Boolean =
        _profileMedia.value?.watchlist?.any { it.tmdbId == tmdbId && it.type == type } == true

    private val _collections = MutableStateFlow<List<com.movviz.nx.mobile.data.CollectionDto>>(emptyList())
    val collections: StateFlow<List<com.movviz.nx.mobile.data.CollectionDto>> = _collections.asStateFlow()

    private val _sagas = MutableStateFlow<List<com.movviz.nx.mobile.data.SagaSummaryDto>>(emptyList())
    val sagas: StateFlow<List<com.movviz.nx.mobile.data.SagaSummaryDto>> = _sagas.asStateFlow()

    /** Onglet Collections de la Bibliothèque portrait — collections
     *  utilisateur + sagas TMDb possédées, deux sources réelles distinctes. */
    fun loadCollections() {
        viewModelScope.launch {
            when (val result = repository?.collections()) {
                is ApiResult.Success -> _collections.value = result.data
                else -> Unit
            }
        }
        viewModelScope.launch {
            when (val result = repository?.collectionSagas()) {
                is ApiResult.Success -> _sagas.value = result.data.sagas
                else -> Unit
            }
        }
    }

    private val _personSearchResults = MutableStateFlow<List<com.movviz.nx.mobile.data.PersonSearchResultDto>>(emptyList())
    val personSearchResults: StateFlow<List<com.movviz.nx.mobile.data.PersonSearchResultDto>> = _personSearchResults.asStateFlow()

    // État de la recherche Acteurs, distinct de searchState : sans lui
    // l'onglet affichait « Aucun acteur » pendant le chargement et sur une
    // erreur réseau, impossible à distinguer d'une vraie absence de résultat.
    private val _personSearchState = MutableStateFlow<SearchState>(SearchState.Idle)
    val personSearchState: StateFlow<SearchState> = _personSearchState.asStateFlow()

    /** Chip "Acteurs" de la recherche portrait — mode dédié de
     *  /api/metadata/search, pas une donnée simulée. */
    fun searchPeople(query: String) {
        if (query.isBlank()) {
            personSearchJob?.cancel()
            personSearchRequestId++
            activePersonQuery = null
            personSearchSucceeded = false
            _personSearchResults.value = emptyList()
            _personSearchState.value = SearchState.Idle
            return
        }
        val normalizedQuery = query.trim()
        if (activePersonQuery == normalizedQuery && (personSearchJob?.isActive == true || personSearchSucceeded)) return
        activePersonQuery = normalizedQuery
        personSearchSucceeded = false
        val requestId = ++personSearchRequestId
        personSearchJob?.cancel()
        _personSearchState.value = SearchState.Loading
        personSearchJob = viewModelScope.launch {
            val result = repository?.searchPeople(normalizedQuery)
            if (requestId != personSearchRequestId) return@launch
            when (result) {
                is ApiResult.Success -> {
                    _personSearchResults.value = result.data
                    personSearchSucceeded = true
                    _personSearchState.value = if (result.data.isEmpty()) SearchState.Empty else SearchState.Idle
                }
                ApiResult.Unauthorized -> {
                    _personSearchResults.value = emptyList()
                    _personSearchState.value = SearchState.Unauthorized
                    _sessionExpired.value = true
                }
                else -> {
                    _personSearchResults.value = emptyList()
                    _personSearchState.value = SearchState.Error("Recherche indisponible")
                }
            }
        }
    }

    fun consumeSessionExpired() {
        _sessionExpired.value = false
    }

    private val repository: MovvizRepository?
        get() = _serverUrl.value?.let { MovvizRepository(it) }

    // Petit cache TV : une bascule D-pad ne doit pas re-résoudre ni les
    // trailers directs ni les clés YouTube déjà vus dans cette session.
    private val previewCache = LinkedHashMap<String, TvPreviewDto>()
    suspend fun loadTvPreview(type: String, tmdbId: Int): TvPreviewDto? {
        val key = "$type:$tmdbId"
        previewCache[key]?.let { return it }
        val value = (repository?.tvPreview(type, tmdbId) as? ApiResult.Success)?.data ?: return null
        if (previewCache.size >= 12) previewCache.remove(previewCache.entries.first().key)
        previewCache[key] = value
        return value
    }

    /** Fiche déjà en bibliothèque pour ce titre — même logique que
     *  TitleContent côté web (croiser tmdbId+type avec les listes déjà
     *  chargées) plutôt qu'un appel réseau dédié. */
    fun libraryPlexRatingKey(type: String, tmdbId: Int): String? =
        // plexRatingKey vit à la racine de LibraryMovieDto, pas dans .file
        // (voir le commentaire sur LibraryMovieDto dans ApiModels.kt — bug
        // corrigé, c'était .file?.plexRatingKey et retournait toujours null).
        if (type == "movie") _movies.value.firstOrNull { it.tmdbId == tmdbId }?.plexRatingKey
        else null // les séries n'ont pas de fichier unique — lecture épisode par épisode, pas encore géré côté TV

    fun isInLibrary(type: String, tmdbId: Int): Boolean =
        if (type == "movie") _movies.value.any { it.tmdbId == tmdbId }
        else _series.value.any { it.tmdbId == tmdbId }

    fun seriesLibraryId(tmdbId: Int): String? =
        _series.value.firstOrNull { it.tmdbId == tmdbId }?.id

    /** Série dont les saisons sont affichées — permet de ne vider la liste
     * que lors d'un CHANGEMENT de série, jamais pendant un simple
     * rafraîchissement (sinon l'écran clignote et le choix de saison est
     * réinitialisé toutes les 3 secondes). */
    private var seasonsKey: Pair<Int, String?>? = null

    private val seasonsCache = object : LinkedHashMap<Pair<Int, String?>, List<com.movviz.nx.mobile.data.SeriesSeasonDto>>(24, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<Pair<Int, String?>, List<com.movviz.nx.mobile.data.SeriesSeasonDto>>?): Boolean = size > 20
    }

    fun loadSeriesSeasons(tmdbId: Int, seriesPart: String? = null) {
        val repo = repository ?: return
        val seriesId = seriesLibraryId(tmdbId) ?: return
        val part = BleachPresentation.part(tmdbId, "series", seriesPart)
        val key = tmdbId to part
        if (seasonsKey != key) {
            seasonsKey = key
            // Saisons déjà vues pour cette série : tout de suite à l'écran.
            _seriesSeasons.value = SeriesSeasonsState(key, seasonsCache[key] ?: emptyList())
        }
        viewModelScope.launch {
            when (val s = repo.seriesSeasons(seriesId, part)) {
                // Garde anti-course : ouvrir A puis B vite fait renvoyer les
                // deux réponses dans n'importe quel ordre — sans ce test,
                // les saisons de A venaient écraser celles de B à l'écran
                // (« la saison n'est pas celle de la série choisie »,
                // constaté en direct).
                is ApiResult.Success -> {
                    seasonsCache[key] = s.data
                    if (seasonsKey == key) _seriesSeasons.value = SeriesSeasonsState(key, s.data)
                }
                else -> Unit
            }
        }
    }

    /** Visuels et synopsis TMDb d'UNE saison ouverte. Le statut de chaque
     *  épisode reste celui de la bibliothèque/Plex chargé ci-dessus.
     *  Clé "tmdbId-saison" (PAS la saison seule) : deux séries ont toutes
     *  les deux une saison 1 — l'ancien cache clé par numéro servait les
     *  épisodes de la première série ouverte à la seconde. */
    fun seasonMetadataKey(tmdbId: Int, seasonNumber: Int): String = "${tmdbId}-${seasonNumber}"

    fun loadSeasonMetadata(tmdbId: Int, seasonNumber: Int) {
        val key = seasonMetadataKey(tmdbId, seasonNumber)
        if (_seasonMetadata.value.containsKey(key)) return
        val repo = repository ?: return
        viewModelScope.launch {
            when (val result = repo.metadataSeason(tmdbId, seasonNumber)) {
                is ApiResult.Success -> _seasonMetadata.value = _seasonMetadata.value + (key to result.data)
                else -> Unit
            }
        }
    }

    /** Déclenche la même recherche de saison que le bouton desktop, mais ne
     * bloque pas la TV : le serveur répond immédiatement après mise en file. */
    fun downloadSeason(tmdbId: Int, seasonNumber: Int, seriesPart: String? = null, bleachPart: Int? = null) {
        val repo = repository ?: return
        val seriesId = seriesLibraryId(tmdbId) ?: return
        if (_searchingSeason.value != null) return
        _searchingSeason.value = seasonNumber
        viewModelScope.launch {
            when (repo.searchSeriesSeasonNow(seriesId, seasonNumber, seriesPart, bleachPart)) {
                is ApiResult.Success -> loadSeriesSeasons(tmdbId, seriesPart)
                ApiResult.Unauthorized -> _sessionExpired.value = true
                is ApiResult.Failure -> Unit
            }
            _searchingSeason.value = null
        }
    }

    /** Épisodes demandés à l'instant, clé "tmdbId:saison.épisode". La route
     *  répond dès la mise en file : la clé reste posée jusqu'à ce que le
     *  serveur fasse passer l'épisode en recherche puis en téléchargement
     *  (relecture des saisons), sinon le bouton redeviendrait cliquable le
     *  temps que le job démarre. Retirée au bout de 2 min quoi qu'il arrive. */
    private val _requestedEpisodes = MutableStateFlow<Set<String>>(emptySet())
    val requestedEpisodes: StateFlow<Set<String>> = _requestedEpisodes.asStateFlow()

    fun episodeRequestKey(tmdbId: Int, seasonNumber: Int, episodeNumber: Int) = "$tmdbId:$seasonNumber.$episodeNumber"

    /** L'épisode a quitté « manquant » (recherche, téléchargement…) : la
     *  demande locale n'a plus lieu d'être. Un échec de recherche le ramène
     *  ensuite à « manquant » et le bouton redevient disponible. */
    fun clearEpisodeRequests(keys: Set<String>) {
        if (keys.isNotEmpty()) _requestedEpisodes.value = _requestedEpisodes.value - keys
    }

    /** Téléchargement SANS RESTRICTION (admins uniquement, le serveur refuse
     *  sinon) : lance la recherche habituelle du titre mais ignore les mots
     *  interdits — pour obtenir par exemple une release VOSTFR malgré la règle.
     *  Film : fiche de la bibliothèque ; série : toutes les saisons manquantes ;
     *  épisode : seulement celui demandé. */
    suspend fun downloadUnrestricted(
        type: String,
        tmdbId: Int,
        seriesPart: String? = null,
        seasonNumber: Int? = null,
        episodeNumber: Int? = null,
    ): ApiResult<Unit> {
        val repo = repository ?: return ApiResult.Failure("Aucun serveur configuré")
        if (currentUser.value?.role != "admin") return ApiResult.Failure("Réservé aux administrateurs")
        val result = if (type == "movie") {
            val movieId = _movies.value.firstOrNull { it.tmdbId == tmdbId }?.id
                ?: return ApiResult.Failure("Titre absent de la bibliothèque")
            repo.searchMovieNow(movieId, unrestricted = true)
        } else {
            val seriesId = seriesLibraryId(tmdbId) ?: return ApiResult.Failure("Série absente de la bibliothèque")
            if (seasonNumber != null && episodeNumber != null) repo.searchSeriesEpisodeNow(seriesId, seasonNumber, episodeNumber, unrestricted = true)
            else repo.searchSeriesNow(seriesId, seriesPart, unrestricted = true)
        }
        when (result) {
            is ApiResult.Success -> {
                if (type != "movie") loadSeriesSeasons(tmdbId, seriesPart)
                loadQueue()
            }
            ApiResult.Unauthorized -> _sessionExpired.value = true
            is ApiResult.Failure -> Unit
        }
        return result
    }

    fun downloadEpisode(tmdbId: Int, seasonNumber: Int, episodeNumber: Int, seriesPart: String? = null) {
        val repo = repository ?: return
        val seriesId = seriesLibraryId(tmdbId) ?: return
        val key = episodeRequestKey(tmdbId, seasonNumber, episodeNumber)
        if (key in _requestedEpisodes.value) return
        _requestedEpisodes.value = _requestedEpisodes.value + key
        viewModelScope.launch {
            when (repo.searchSeriesEpisodeNow(seriesId, seasonNumber, episodeNumber)) {
                is ApiResult.Success -> {
                    loadSeriesSeasons(tmdbId, seriesPart)
                    loadQueue()
                    delay(120_000)
                }
                ApiResult.Unauthorized -> _sessionExpired.value = true
                is ApiResult.Failure -> Unit
            }
            _requestedEpisodes.value = _requestedEpisodes.value - key
        }
    }

    /** Fiches déjà ouvertes (les 40 dernières) : rouvrir une fiche l'affiche
     *  à l'instant, puis la réponse fraîche la remplace en silence. Avant,
     *  chaque ouverture repartait d'un écran de chargement plein écran. */
    private val detailCache = object : LinkedHashMap<String, MetaDetailDto>(48, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, MetaDetailDto>?): Boolean = size > 40
    }
    /** Fiche actuellement demandée : ouvrir A puis B très vite ne doit
     *  jamais afficher la réponse de A sur B. */
    private var detailKey: String? = null

    fun loadDetail(type: String, tmdbId: Int, seriesPart: String? = null) {
        val repo = repository ?: return
        val key = "$type:$tmdbId:${BleachPresentation.part(tmdbId, type, seriesPart).orEmpty()}"
        detailKey = key
        val cached = detailCache[key]
        _detail.value = cached
        _detailError.value = null
        viewModelScope.launch {
            when (val d = repo.detail(type, tmdbId, BleachPresentation.part(tmdbId, type, seriesPart))) {
                is ApiResult.Success -> {
                    detailCache[key] = d.data
                    if (detailKey == key) _detail.value = d.data
                }
                ApiResult.Unauthorized -> _sessionExpired.value = true
                // Une fiche déjà affichée depuis le cache reste affichée.
                is ApiResult.Failure -> if (detailKey == key && _detail.value == null) _detailError.value = d.message
            }
        }
    }

    fun loadPerson(id: Int) {
        val repo = repository ?: return
        _person.value = null
        viewModelScope.launch {
            when (val p = repo.person(id)) {
                is ApiResult.Success -> _person.value = p.data
                else -> Unit
            }
        }
    }

    suspend fun addCurrentToLibrary(type: String, tmdbId: Int, seriesPart: String? = null): ApiResult<Unit> {
        val repo = repository ?: return ApiResult.Failure("Aucun serveur configuré")
        if (tmdbId == BleachPresentation.TMDB_ID && type == "series" && _series.value.any {
                it.tmdbId == tmdbId && (seriesPart == null || it.seriesPart == seriesPart) && it.bleachRepairRequired
            }) return ApiResult.Failure("La numérotation de Bleach doit être vérifiée sur le serveur")
        _addingToLibrary.value = true
        try {
            val result = repo.addToLibrary(type, tmdbId, seriesPart)
            // Handle 401 explicitly -- do not silently swallow it as Success.
            if (result is ApiResult.Unauthorized) {
                _sessionExpired.value = true
                return result
            }
            if (tmdbId == BleachPresentation.TMDB_ID && type == "series") {
                resolveTitleLibraryEntry(type, tmdbId)
                return result
            }
            // Le parcours serveur crée d'abord l'entrée Movviz puis lance la
            // recherche automatique. Une erreur d'indexeur peut donc faire
            // remonter un 500 APRES création. Le web se réconcilie aussitôt
            // avec /api/library; la TV doit faire exactement la même chose,
            // sans faire croire que l'ajout a échoué ni proposer un doublon.
            refreshLibraryNow()
            var attempt = 0
            while (attempt < 2 && !isInLibrary(type, tmdbId)) {
                delay(500)
                refreshLibraryNow()
                attempt++
            }
            // Safety net: if the POST succeeded but the library refresh hasn't
            // caught up yet (server propagation delay), insert an optimistic
            // placeholder so isInLibrary() returns true and the button doesn't
            // revert. The polling LaunchedEffect (refreshTitleLibraryEntry)
            // will replace it with real data within seconds.
            if (!isInLibrary(type, tmdbId)) {
                addOptimisticEntry(type, tmdbId)
            }
            return if (result is ApiResult.Failure && !isInLibrary(type, tmdbId)) result else ApiResult.Success(Unit)
        } finally {
            _addingToLibrary.value = false
        }
    }

    /** Insert a minimal placeholder into _movies/_series so that isInLibrary()
     *  returns true immediately after a successful POST, preventing the button
     *  from reverting while the server propagates the new entry. The polling
     *  LaunchedEffect will replace it with real data via refreshTitleLibraryEntry(). */
    private fun addOptimisticEntry(type: String, tmdbId: Int) {
        val d = _detail.value
        if (type == "movie") {
            _movies.value = _movies.value.filter { it.tmdbId != tmdbId } + LibraryMovieDto(
                id = "optimistic-$tmdbId",
                tmdbId = tmdbId,
                title = d?.title ?: "",
                year = d?.year,
                overview = d?.overview ?: "",
                posterPath = d?.posterPath,
                backdropPath = d?.backdropPath,
                rating = d?.rating ?: 0.0,
                genres = d?.genres ?: emptyList(),
                status = "searching",
                file = null,
                plexRatingKey = null,
            )
        } else {
            _series.value = _series.value.filter { it.tmdbId != tmdbId } + LibrarySeriesDto(
                id = "optimistic-$tmdbId",
                tmdbId = tmdbId,
                title = d?.title ?: "",
                year = d?.year,
                overview = d?.overview ?: "",
                posterPath = d?.posterPath,
                backdropPath = d?.backdropPath,
                rating = d?.rating ?: 0.0,
                genres = d?.genres ?: emptyList(),
            )
        }
    }

    /** L'accueil lit un instantané unique (voir publishHomeSnapshot) : sans
     *  ce lien, « Reprendre », les épisodes récents et la bibliothèque
     *  rafraîchis en temps réel (ou une carte retirée au « vu ») n'arrivaient
     *  jamais jusqu'à l'accueil. Chaque changement de ces listes est reporté
     *  dans l'instantané affiché. */
    private val homeSnapshotSync = viewModelScope.launch {
        kotlinx.coroutines.flow.combine(_continueWatching, _recentEpisodes, _movies, _series) { cw, recent, movies, series ->
            listOf(cw, recent, movies, series)
        }.collect { lists ->
            @Suppress("UNCHECKED_CAST")
            val cw = lists[0] as List<OnDeckEntryDto>
            @Suppress("UNCHECKED_CAST")
            val recent = lists[1] as List<RecentEpisodeDto>
            @Suppress("UNCHECKED_CAST")
            val movies = lists[2] as List<LibraryMovieDto>
            @Suppress("UNCHECKED_CAST")
            val series = lists[3] as List<LibrarySeriesDto>
            val state = _homeUiState.value
            val snapshot = state.snapshot ?: return@collect
            if (snapshot.continueWatching === cw && snapshot.recentEpisodes === recent && snapshot.movies === movies && snapshot.series === series) return@collect
            _homeUiState.value = state.copy(snapshot = snapshot.copy(continueWatching = cw, recentEpisodes = recent, movies = movies, series = series))
        }
    }

    init {
        viewModelScope.launch {
            _serverUrl.value = prefs.serverUrl.first()
        }
    }

    /**
     * Lecture directe (bloquante côté coroutine) de l'URL persistée, à
     * utiliser pour la décision d'écran de départ. `serverUrl.first()` sur
     * un StateFlow renvoie la valeur COURANTE sans attendre — si on
     * l'appelle avant que le init{} ci-dessus ait fini de lire le
     * DataStore, on récupère `null` alors qu'une URL valide existe bel et
     * bien, et l'utilisateur retombe sur le wizard alors qu'il est déjà
     * configuré (bug confirmé : reproductible après un force-stop, la
     * connexion venait pourtant de réussir). Cette fonction lit le
     * DataStore lui-même, sans dépendre du timing du init{}.
     */
suspend fun loadPersistedServerUrl(): String? {
        val url = prefs.serverUrl.first()
        _serverUrl.value = url
        // Pas de picker local : sur un nouvel appareil l'écran de départ est
        // le login, jamais la liste des profils — ceux-ci ne reviennent
        // qu'après un login admin (voir loadProfilesFromServer).
        _profiles.value = emptyList()
        _activeProfile.value = null
        return url
    }

    /** Étape 1 du wizard — teste la connexion AVANT de sauvegarder l'URL,
     *  pour ne jamais coincer l'utilisateur sur une IP fausse au prochain
     *  lancement. */
suspend fun testAndSaveServerUrl(url: String): ApiResult<Unit> {
        val candidates = com.movviz.nx.mobile.data.serverUrlCandidates(url)
        if (candidates.isEmpty()) return ApiResult.Failure("adresse invalide. Exemple : 192.168.1.42:9810")
        var failure: ApiResult.Failure? = null
        for (candidate in candidates) {
            val result = MovvizRepository(candidate).ping()
            if (result is ApiResult.Success) {
                prefs.setServerUrl(candidate)
                _serverUrl.value = candidate
                _profiles.value = emptyList()
                _activeProfile.value = null
                return result
            }
            // La première adresse essayée est la plus probable : c'est son erreur qui aide l'utilisateur.
            if (failure == null) failure = result as? ApiResult.Failure
        }
        return failure ?: ApiResult.Failure("Impossible de joindre le serveur")
    }

suspend fun login(username: String, password: String): ApiResult<MovvizUserDto> {
        val repo = repository ?: return ApiResult.Failure("Aucun serveur configuré")
        val result = repo.login(username, password)
        if (result is ApiResult.Success) {
            _currentUser.value = result.data
            saveCurrentProfile(result.data)
            // L'admin retrouve les profils du foyer encrés côté serveur.
            if (result.data.role == "admin") loadProfilesFromServer()
        }
        return result
    }

    suspend fun privacyConsentRequired(): Boolean = repository?.privacyConsentRequired() ?: false

    /**
     * Demande de compte depuis l'écran de connexion. Un compte « pending » (cas normal : un admin doit
     * l'approuver) ne peut pas utiliser l'appli : la session que le serveur vient d'ouvrir est refermée
     * aussitôt. Un compte déjà approuvé (premier compte d'une installation) est connecté comme après login.
     */
    suspend fun register(username: String, password: String, privacyConsent: Boolean?): ApiResult<MovvizUserDto> {
        val repo = repository ?: return ApiResult.Failure("Aucun serveur configuré")
        val result = repo.register(username, password, privacyConsent)
        if (result is ApiResult.Success) {
            if (result.data.accountStatus == "pending") {
                repo.logoutServer()
                com.movviz.nx.mobile.data.ApiClient.clearSession()
            } else {
                _currentUser.value = result.data
                saveCurrentProfile(result.data)
                if (result.data.role == "admin") loadProfilesFromServer()
            }
        }
        return result
    }

    /** Identité du compte actuellement connecté (session cookie locale),
     *  sans en passer par le ViewModel — décision d'écran de départ. */
    suspend fun refreshCurrentUser(): MovvizUserDto? {
        val url = _serverUrl.value ?: return null
        val result = MovvizRepository(url).me()
        val user = (result as? ApiResult.Success)?.data
        _currentUser.value = user
        if (user != null) {
            profilePrefs.saveProfile(url, user.id, user.username, user.effectiveAvatar())
            ApiClient.sessionSnapshot(url)?.let { profilePrefs.saveSession(url, user.id, it) }
        }
        // Le profil actif doit toujours être visible (nom dans le menu de la
        // pastille, tuile en tête de l'écran profil) — même quand l'app
        // redémarre sur une session persistée sans passer par un login.
        if (user != null && (_activeProfile.value == null || _activeProfile.value?.id == user.id)) {
            _activeProfile.value = TvProfile(
                id = user.id,
                serverUrl = url,
                name = user.username,
                avatar = user.effectiveAvatar(),
                cookieSnapshot = ApiClient.sessionSnapshot(url),
            )
        }
        return user
    }

    /** Après un changement de photo (upload/suppression) : recharge /me et
     *  propage l'avatar effectif au profil actif + cache local, pour un
     *  rafraîchissement immédiat partout (badge, rail, fiche). */
    fun refreshAvatar() {
        viewModelScope.launch {
            val url = _serverUrl.value ?: return@launch
            val result = MovvizRepository(url).me()
            val user = (result as? ApiResult.Success)?.data ?: return@launch
            _currentUser.value = user
            profilePrefs.saveProfile(url, user.id, user.username, user.effectiveAvatar())
            _activeProfile.value = _activeProfile.value?.copy(avatar = user.effectiveAvatar())
        }
    }

    /** Envoi de la photo de profil perso (soi-même) — true si acceptée,
     *  refreshAvatar() suit pour répercuter l'URL partout. */
    suspend fun uploadAvatar(bytes: ByteArray, mime: String, filename: String): Boolean {
        val repo = repository ?: return false
        val ok = repo.uploadAvatar(bytes, mime, filename) is ApiResult.Success
        if (ok) refreshAvatarSync()
        return ok
    }

    suspend fun deleteAvatar(): Boolean {
        val repo = repository ?: return false
        val ok = repo.deleteAvatar() is ApiResult.Success
        if (ok) refreshAvatarSync()
        return ok
    }

    /** « Effacer la lecture » du profil connecté. Movviz est effacé tout de
     *  suite ; Plex (compte de ce profil uniquement) continue côté serveur,
     *  on suit son état quelques instants pour l'annoncer. Renvoie le message
     *  à afficher. */
    suspend fun resetWatchActivity(onPlexResult: (String) -> Unit = {}): String {
        val repo = repository ?: return "Serveur indisponible"
        return when (val result = repo.resetWatchActivity()) {
            is ApiResult.Success -> {
                _continueWatching.value = emptyList()
                _watchStatus.value = com.movviz.nx.mobile.data.WatchStatusDto()
                _profileMedia.value = com.movviz.nx.mobile.data.ProfileMediaResponseDto()
                _dashboardWatchlist.value = emptyList()
                loadProfileMedia()
                loadContinueWatching()
                loadWatchStatus()
                if (result.data == "running") viewModelScope.launch {
                    // Suivi borné : au-delà, l'effacement Plex continue
                    // simplement sans annonce.
                    repeat(60) {
                        delay(3_000L)
                        val status = repo.watchResetPlexStatus() as? ApiResult.Success ?: return@repeat
                        val (state, reason) = status.data
                        if (state == null || state == "running") return@repeat
                        onPlexResult(watchResetPlexMessage(state, reason))
                        loadProfileMedia()
                        loadContinueWatching()
                        return@launch
                    }
                }
                "Profil remis à zéro dans Movviz" + if (result.data == "running") ". Effacement dans Plex en cours…" else "."
            }
            is ApiResult.Failure -> if (result.message == "already_running") "Un effacement est déjà en cours pour ce profil." else "L'effacement a échoué. Réessaie."
            ApiResult.Unauthorized -> "Session expirée, reconnecte-toi."
        }
    }

    private fun watchResetPlexMessage(state: String, reason: String?): String = when (state) {
        "done" -> "Profil remis à zéro aussi dans Plex."
        "partial" -> "Plex n'a pas pu tout effacer : ${reason.orEmpty()}"
        "skipped" -> "Plex non modifié : ${reason.orEmpty()}"
        else -> "L'effacement dans Plex a échoué : ${reason.orEmpty()}"
    }

    private suspend fun refreshAvatarSync() {
        val url = _serverUrl.value ?: return
        val user = (MovvizRepository(url).me() as? ApiResult.Success)?.data ?: return
        _currentUser.value = user
        profilePrefs.saveProfile(url, user.id, user.username, user.effectiveAvatar())
        _activeProfile.value = _activeProfile.value?.copy(avatar = user.effectiveAvatar())
    }

    suspend fun forgetServer() {
        val url = _serverUrl.value
        clearProfileScopedState()
        prefs.clearServerUrl()
        com.movviz.nx.mobile.data.ApiClient.clearSession()
        _serverUrl.value = null
        _profiles.value = emptyList()
        _activeProfile.value = null
        if (url != null) profilePrefs.clearServer(url)
    }

    suspend fun createPlexPin(): ApiResult<PlexPinDto> =
        repository?.createPlexPin() ?: ApiResult.Failure("Aucun serveur configuré")

    suspend fun pollPlexPin(id: Long): ApiResult<PlexPollDto> {
        val result = repository?.pollPlexPin(id) ?: return ApiResult.Failure("Aucun serveur configuré")
        if (result is ApiResult.Success && result.data.done && result.data.user != null) {
            _currentUser.value = result.data.user
            saveCurrentProfile(result.data.user)
            if (result.data.user.role == "admin") loadProfilesFromServer()
        }
        return result
    }

    /** Rafraîchit nom + avatar des profils locaux depuis Movviz sans importer
     *  de nouvelles sessions sur l'appareil. customAvatar reste prioritaire
     *  côté serveur et Plex n'est qu'un fallback. */
    suspend fun loadProfilesFromServer(): List<TvProfile> {
        val url = _serverUrl.value ?: return emptyList()
        val me = _currentUser.value
        if (me != null) {
            profilePrefs.saveProfile(url, me.id, me.username, me.effectiveAvatar())
        }
        if (me?.role == "admin") {
            when (val remote = MovvizRepository(url).tvProfiles()) {
                is ApiResult.Success -> {
                    val localIds = profilePrefs.listProfiles(url).map { it.id }.toSet()
                    remote.data.filter { it.id in localIds }.forEach { profile ->
                        profilePrefs.saveProfile(url, profile.id, profile.name, profile.avatar)
                    }
                }
                else -> Unit
            }
        }
        val profiles = profilePrefs.listProfiles(url)
        _profiles.value = profiles
        _activeProfile.value = profiles.firstOrNull { it.id == _currentUser.value?.id }
        return profiles
    }

    /**
     * Réconciliation d'arrière-plan des identités affichées par le picker.
     *
     * Le démarrage est local-first : la destination est choisie depuis le
     * cache, sans réseau. Mais le cache ne vieillit jamais tout seul — une
     * photo changée sur desktop n'a aucun moyen d'arriver jusqu'ici sans
     * qu'on aille la chercher. Appelé APRÈS que la navigation soit décidée,
     * donc un serveur lent ou absent ne retarde jamais l'affichage : en cas
     * d'échec, loadProfilesFromServer retombe sur exactement la liste locale
     * déjà à l'écran.
     *
     * Limite assumée : /api/tv-profiles est admin-only, donc un compte
     * invité ne rafraîchit que SA propre identité, pas celle des autres
     * membres du foyer. C'est le contrat de sécurité du foyer, pas un oubli.
     */
    suspend fun refreshProfilesInBackground() {
        if (_serverUrl.value == null) return
        if (_currentUser.value == null) refreshCurrentUser()
        if (_currentUser.value == null) return
        val hadActiveProfile = _activeProfile.value != null
        loadProfilesFromServer()
        // Rafraîchir des identités ne doit pas en ÉLIRE une : tant que
        // personne n'a choisi dans le picker, il n'y a pas de profil actif,
        // et en désigner un poserait une pastille « Profil actif » sur une
        // tuile que l'utilisateur n'a pas sélectionnée.
        if (!hadActiveProfile) _activeProfile.value = null
    }

    /** Picker local-first : aucune requête n'est nécessaire pour montrer les
     * profils déjà connus de cet appareil. La session est validée seulement
     * après sélection, donc le cache ne contourne jamais l'authentification. */
    fun loadCachedProfiles(): List<TvProfile> {
        val url = _serverUrl.value ?: return emptyList()
        return profilePrefs.listProfiles(url).also { _profiles.value = it }
    }

    /** Active un profil déjà authentifié sans redemander ses identifiants —
     *  uniquement si cet appareil détient déjà une session locale pour lui. */
    private fun clearProfileScopedState() {
        // Un résultat réseau du profil précédent ne doit jamais pouvoir
        // repeupler l'accueil du suivant après une bascule rapide.
        homeBootstrapJob?.cancel()
        homeBootstrapJob = null
        homeRetries = 0
        _connectionDoubt.value = false
        _offline.value = false
        homeP1Job?.cancel()
        homeP1Job = null
        pendingHomeP1 = null
        homeFirstFrameDrawn = false
        queuePollingJob?.cancel()
        queuePollingJob = null
        queuePollingWanted = false
        liveRefreshJob?.cancel()
        liveRefreshJob = null
        liveEvents?.stop()
        liveEvents = null
        _currentUser.value = null
        _activeProfile.value = null
        _movies.value = emptyList()
        _series.value = emptyList()
        _recentEpisodes.value = emptyList()
        recentCursor = null
        _dashboardHero.value = emptyList()
        _heroLogos.value = emptyMap()
        _continueWatching.value = emptyList()
        _queue.value = emptyList()
        _completedQueue.value = emptyList()
        _trendingMovies.value = emptyList()
        _trendingSeries.value = emptyList()
        _movieRows.value = emptyList()
        _seriesRows.value = emptyList()
        _movieLibraryRecommendations.value = emptyList()
        _rewatch.value = emptyList()
        // Pas _aiEnabled : c'est un réglage du SERVEUR, identique pour tous
        // les profils. Le remettre à false ici (appelé à chaque sélection de
        // profil) faisait disparaître la bulle juste après son chargement —
        // elle ne revenait qu'après une rotation (écran recréé).
        _aiMessages.value = emptyList()
        _aiBusy.value = false
        _aiSwapping.value = null
        _aiAdded.value = emptySet()
        _seriesLibraryRecommendations.value = emptyList()
        _detail.value = null
        _detailError.value = null
        _person.value = null
        _seriesSeasons.value = SeriesSeasonsState()
        _seasonMetadata.value = emptyMap()
        _searchResults.value = emptyList()
        _watchStatus.value = null
        _userPrefs.value = null
        _profileMedia.value = null
        _dashboardWatchlist.value = emptyList()
        _homeUiState.value = HomeUiState()
        seasonsKey = null
    }

    suspend fun selectProfile(profile: TvProfile): ApiResult<MovvizUserDto> {
        val url = _serverUrl.value ?: profile.serverUrl
        // Même règle que le smartphone : aucun rail, hero ou recommandation
        // du profil précédent ne doit survivre pendant la restauration du
        // cookie du nouveau compte.
        clearProfileScopedState()
        if (profile.cookieSnapshot.isNullOrBlank()) {
            return ApiResult.Failure("session_manquante")
        }
        ApiClient.restoreSession(url, profile.cookieSnapshot)
        // Le profil et son cookie ont déjà été enregistrés sur CET appareil.
        // Les rétablir suffit à ouvrir immédiatement son snapshot local ;
        // attendre /me ici annulait tout le bénéfice du démarrage local-first
        // sur un serveur lent. La vérification reste impérative, mais elle
        // s'effectue en arrière-plan avant toute confiance durable.
        val optimistic = MovvizUserDto(
            id = profile.id,
            username = profile.name,
            role = "user",
            plexAvatar = profile.avatar,
        )
        _currentUser.value = optimistic
        _activeProfile.value = profile
        viewModelScope.launch {
            when (val result = MovvizRepository(url).me()) {
                is ApiResult.Success -> {
                    val user = result.data
                    if (user == null || user.id != profile.id) {
                        if (_activeProfile.value?.id == profile.id) {
                            clearProfileScopedState()
                            _sessionExpired.value = true
                        }
                    } else if (_activeProfile.value?.id == profile.id) {
                        _currentUser.value = user
                        val refreshed = profile.copy(
                            cookieSnapshot = ApiClient.sessionSnapshot(url),
                            avatar = user.effectiveAvatar() ?: profile.avatar,
                            name = user.username,
                        )
                        refreshed.cookieSnapshot?.let { profilePrefs.saveSession(url, user.id, it) }
                        // Persister le nom/avatar rafraîchis, pas seulement en
                        // mémoire : sans ça, le picker "Qui regarde ?" revenait
                        // toujours à l'ancienne photo au prochain lancement,
                        // même après un changement fait depuis le desktop.
                        profilePrefs.saveProfile(url, user.id, refreshed.name, refreshed.avatar)
                        _activeProfile.value = refreshed
                        _profiles.value = _profiles.value.map { if (it.id == refreshed.id) refreshed else it }
                        if (user.role == "admin") loadProfilesFromServer()
                    }
                }
                ApiResult.Unauthorized -> if (_activeProfile.value?.id == profile.id) {
                    clearProfileScopedState()
                    _sessionExpired.value = true
                }
                is ApiResult.Failure -> if (_activeProfile.value?.id == profile.id) {
                    // Une panne n'efface jamais le cache du profil : il reste
                    // consultable hors-ligne et sera réconcilié au retour.
                    _connectionDoubt.value = true
                }
            }
        }
        return ApiResult.Success(optimistic)
    }

    /** Migration transparente de la session unique des anciennes versions
     *  vers le premier profil TV, sans redemander les identifiants. */
    suspend fun bootstrapCurrentProfile(): Boolean {
        val url = _serverUrl.value ?: return false
        val result = MovvizRepository(url).me()
        val user = (result as? ApiResult.Success)?.data ?: return false
        saveCurrentProfile(user)
        if (user.role == "admin") loadProfilesFromServer()
        return true
    }

    /** Mémoire locale de la session (par serveur+compte) + profil actif.
     *  AUCUN appel serveur ici : le foyer côté serveur n'est alimenté que
     *  par l'admin via addProfileToFoyer() — un compte invité qui se
     *  connecte depuis un APK ne pollue jamais la liste du foyer. */
    private suspend fun saveCurrentProfile(user: MovvizUserDto) {
        val url = _serverUrl.value ?: return
        val cookie = ApiClient.sessionSnapshot(url)
        if (!cookie.isNullOrBlank()) profilePrefs.saveSession(url, user.id, cookie)
        profilePrefs.saveProfile(url, user.id, user.username, user.effectiveAvatar())
        _activeProfile.value = TvProfile(
            id = user.id,
            serverUrl = url,
            name = user.username,
            avatar = user.effectiveAvatar(),
            cookieSnapshot = cookie,
        )
    }

    /** L'admin ajoute un compte existant au foyer TV (sans son mot de
     *  passe), puis recharge la liste. Retourne le résultat du POST — le
     *  serveur fait un UPSERT (jamais de doublon). */
    suspend fun addProfileToFoyer(userId: String): ApiResult<Unit> {
        val url = _serverUrl.value ?: return ApiResult.Failure("Aucun serveur configuré")
        val result = MovvizRepository(url).addTvProfile(userId)
        loadProfilesFromServer()
        return result
    }

    /**
     * Point d'entrée unique de l'accueil. Le dernier état local est publié
     * avant le réseau, puis trois vagues le complètent, de la plus utile à la
     * moins utile : Reprendre et derniers ajouts d'abord, puis la bibliothèque
     * complète et le hero, enfin les rangées éditoriales. Aucune vague lente
     * ne retient une vague rapide. Les écrans ne lancent plus une procession
     * de loaders indépendants.
     */
    fun bootstrapHome() {
        if (homeBootstrapJob?.isActive == true) return
        val url = _serverUrl.value ?: return
        val user = _currentUser.value ?: return
        val profile = _activeProfile.value ?: return
        val serverIdentity = url.trim().trimEnd('/')
        homeBootstrapStartedAt = SystemClock.elapsedRealtime()
        homeFirstFrameDrawn = false
        homeLibraryLoaded = false
        loadWatchStatus()
        loadDashboardWatchlist()
        homeBootstrapJob = viewModelScope.launch {
            val started = homeBootstrapStartedAt
            Log.d("TV-PERF", "APP_START bootstrap")
            // Retour sur l'accueil : l'état en mémoire est plus récent que le
            // fichier. Le relire coûtait du temps et remontrait un ordre périmé.
            val inMemory = currentHomeSnapshot()?.takeIf { it.serverIdentity == serverIdentity && it.userId == user.id && it.profileId == profile.id }
            if (inMemory == null) _homeUiState.value = HomeUiState(refreshing = true, bootProgress = 15, bootMessage = "Lecture de l’état local…")
            val local = inMemory ?: withContext(Dispatchers.IO) { homeLocalStore.read(url, user.id, profile.id) }
            if (local != null) {
                publishHomeSnapshot(local)
                _homeUiState.value = HomeUiState(
                    snapshot = local,
                    hasUsableContent = hasHomeContent(local),
                    refreshing = true,
                    bootProgress = 100,
                    bootMessage = "Accueil prêt",
                )
                Log.d("TV-PERF", "LOCAL_STATE_READY ${SystemClock.elapsedRealtime() - started} ms")
            } else {
                _homeUiState.value = HomeUiState(refreshing = true, bootProgress = 25, bootMessage = "Chargement de la bibliothèque…")
            }
            _homeUiState.value = _homeUiState.value.copy(refreshing = true, bootProgress = if (local == null) 45 else 100, bootMessage = if (local == null) "Connexion au serveur…" else "Accueil prêt")
            val repo = repository ?: return@launch
            Log.d("TV-PERF", "SERVER_REFRESH_START ${SystemClock.elapsedRealtime() - started} ms")
            val emptySnapshot = HomeSnapshot(
                generatedAt = System.currentTimeMillis(), serverIdentity = serverIdentity,
                userId = user.id, profileId = profile.id,
                movies = emptyList(), series = emptyList(), recentEpisodes = emptyList(), continueWatching = emptyList(),
                dashboardLayout = com.movviz.nx.mobile.data.DashboardLayoutDto(), dashboardHero = emptyList(),
                movieRows = emptyList(), seriesRows = emptyList(),
                movieRecommendations = emptyList(), seriesRecommendations = emptyList(),
            )

            // Vague rapide. Publiée d'un seul tenant : l'accueil ne change
            // d'ordre qu'une fois, tout de suite, et non à chaque réponse. Sans
            // cache, le hero rapide (local au serveur) l'accompagne pour que le
            // premier écran garde sa forme finale et son focus initial.
            val fast = coroutineScope {
                val head = async { repo.interfaceHomeHead() }
                val onDeck = async { repo.onDeckItems() }
                val layout = async { repo.dashboardLayout() }
                val quickHero = async { if (local == null) repo.dashboardHero(rich = false) else null }
                HomeFastResults(head.await(), onDeck.await(), layout.await(), quickHero.await())
            }
            if (fast.unauthorized) {
                _sessionExpired.value = true
                return@launch
            }
            if (fast.serverAnswered) {
                _offline.value = false
                val base = currentHomeSnapshot() ?: emptySnapshot
                val headData = (fast.head as? ApiResult.Success)?.data
                if (headData != null) recentCursor = headData.recentEpisodesNextCursor
                val merged = base.withLibraryHead(
                    movies = headData?.movies.orEmpty().mapNotNull { it?.toLibraryMovieOrNull() },
                    series = headData?.series.orEmpty().mapNotNull { it?.toLibrarySeriesOrNull() },
                    recentEpisodes = headData?.recentEpisodes?.mapNotNull { it?.toRecentEpisodeOrNull() }?.sortedByDescending { it.addedAt },
                ).copy(
                    continueWatching = (fast.onDeck as? ApiResult.Success)?.data ?: base.continueWatching,
                    dashboardLayout = (fast.layout as? ApiResult.Success)?.data ?: base.dashboardLayout,
                    dashboardHero = (fast.quickHero as? ApiResult.Success)?.data ?: base.dashboardHero,
                )
                publishHomeSnapshot(merged)
                _homeUiState.value = _homeUiState.value.copy(bootProgress = 100, bootMessage = "Accueil prêt")
                Log.d("TV-PERF", "HOME_FAST_CONTENT ${SystemClock.elapsedRealtime() - started} ms")
            }

            // Vague suivante. Le hero « rich » interroge TMDb et peut prendre
            // plusieurs secondes juste après un redémarrage du serveur : il se
            // publie seul à son arrivée, sans retenir la bibliothèque ni P1.
            if (fast.serverAnswered) launch { refreshHomeHero(repo) }
            val library = if (fast.serverAnswered) repo.interfaceDashboard() else null
            if (library is ApiResult.Unauthorized) {
                _sessionExpired.value = true
                return@launch
            }
            val compact = (library as? ApiResult.Success)?.data
            compact?.let { _rewatch.value = it.rewatch.orEmpty().filterNotNull() }
            if (compact != null) {
                recentCursor = compact.recentEpisodesNextCursor
                val freshMovies = withContext(Dispatchers.Default) { compact.movies.orEmpty().mapNotNull { it?.toLibraryMovieOrNull() } }
                val freshSeries = withContext(Dispatchers.Default) { compact.series.orEmpty().mapNotNull { it?.toLibrarySeriesOrNull() } }
                val fresh = (currentHomeSnapshot() ?: emptySnapshot).copy(
                    generatedAt = System.currentTimeMillis(),
                    movies = freshMovies,
                    series = freshSeries,
                    recentEpisodes = compact.recentEpisodes.orEmpty().mapNotNull { it?.toRecentEpisodeOrNull() }.sortedByDescending { it.addedAt },
                )
                homeLibraryLoaded = true
                homeRetries = 0
                publishHomeSnapshot(fresh)
                _homeUiState.value = _homeUiState.value.copy(hasUsableContent = hasHomeContent(fresh), refreshing = true, bootProgress = 100, bootMessage = "Accueil prêt")
                Log.d("TV-PERF", "HOME_FIRST_CONTENT ${SystemClock.elapsedRealtime() - started} ms")
                // La bibliothèque suffit à rendre le prochain démarrage
                // instantané. Ne pas attendre P1 : recommandations lentes ou
                // indisponibles ne doivent jamais priver l'app d'un cache.
                persistHomeSnapshot(fresh)
                pendingHomeP1 = PendingHomeP1(repo, started)
                // Si le cache avait déjà été dessiné, le premier frame est
                // passé avant cette vague : P1 peut démarrer tout de suite.
                if (homeFirstFrameDrawn) onHomeFirstFrameDrawn()
            } else if (local != null) {
                // Requête ratée ou trop lente : il serait contre-productif de
                // relancer les endpoints historiques. Ce n'est pas encore une
                // panne : watchConnection() vérifie, puis recharge. Le snapshot complet
                // vient déjà d'être rendu et reste navigable hors ligne.
                val current = currentHomeSnapshot() ?: local
                _homeUiState.value = HomeUiState(
                    snapshot = current,
                    hasUsableContent = hasHomeContent(current),
                    bootProgress = 100,
                    bootMessage = "Accueil prêt",
                )
                _connectionDoubt.value = true
                Log.d("TV-PERF", "OFFLINE_CACHE_READY ${SystemClock.elapsedRealtime() - started} ms")
            } else {
                // Compatibilité serveur ancien : aucun cache à préserver,
                // donc les endpoints historiques restent le repli.
                refreshLibraryNow()
                _homeUiState.value = _homeUiState.value.copy(
                    hasUsableContent = _homeUiState.value.hasUsableContent || _movies.value.isNotEmpty() || _series.value.isNotEmpty(),
                    refreshing = false,
                    bootProgress = 100,
                    bootMessage = "Accueil prêt",
                )
            }
        }
    }

    /**
     * Après une requête ratée : vérifie si le serveur répond, tant que l'accueil
     * est affiché (jamais en arrière-plan, où Android coupe le réseau). « Hors
     * ligne » seulement après trois échecs de suite, et retiré dès la première
     * réponse, avec un rechargement de l'accueil s'il était resté sur le cache.
     */
    suspend fun watchConnection() {
        var misses = if (_offline.value) 3 else 0
        while (!serverAnswers()) {
            if (++misses >= 3) _offline.value = true
            delay(if (misses < 3) 4_000L else 10_000L)
        }
        _offline.value = false
        homeBootstrapJob?.join()
        if (!homeLibraryLoaded && homeRetries < 3) {
            // Le serveur répond mais l'accueil a échoué (redémarrage en cours…) : essais espacés.
            delay(3_000L * (homeRetries + 1))
            homeRetries++
            _connectionDoubt.value = false
            bootstrapHome()
        } else {
            _connectionDoubt.value = false
        }
    }

    /** Toute réponse du serveur compte ; une erreur 5xx sans version est celle d'un proxy sans serveur derrière. */
    private suspend fun serverAnswers(): Boolean = withContext(Dispatchers.IO) {
        val url = _serverUrl.value ?: return@withContext true
        runCatching {
            val request = okhttp3.Request.Builder().url("${url.trim().trimEnd('/')}/api/healthz").build()
            ApiClient.httpClient().newCall(request).execute().use { it.code < 500 || it.body?.string().orEmpty().contains("\"version\"") }
        }.getOrDefault(false)
    }

    /** Hero complet (recommandations et bandes-annonces), publié dès qu'il arrive. */
    private suspend fun refreshHomeHero(repo: MovvizRepository) {
        when (val hero = repo.dashboardHero()) {
            is ApiResult.Success -> {
                val current = currentHomeSnapshot()
                if (current == null) {
                    _dashboardHero.value = hero.data
                    return
                }
                if (current.dashboardHero == hero.data) return
                val updated = current.copy(dashboardHero = hero.data)
                publishHomeSnapshot(updated)
                // Avant la bibliothèque, sans cache, l'instantané reste partiel :
                // il sera écrit avec elle, jamais à moitié.
                if (homeLibraryLoaded) persistHomeSnapshot(updated)
            }
            ApiResult.Unauthorized -> _sessionExpired.value = true
            is ApiResult.Failure -> Unit
        }
    }

    /** Instantané affiché, avec les listes vivantes qu'il n'a pas encore reçues
     *  (voir homeSnapshotSync) : une vague qui s'y applique ne peut plus effacer
     *  une mise à jour de Reprendre arrivée pendant qu'elle attendait le réseau. */
    private fun currentHomeSnapshot(): HomeSnapshot? = _homeUiState.value.snapshot?.copy(
        continueWatching = _continueWatching.value,
        recentEpisodes = _recentEpisodes.value,
        movies = _movies.value,
        series = _series.value,
    )

    fun homeBootstrapElapsedMs(): Long =
        (SystemClock.elapsedRealtime() - homeBootstrapStartedAt).coerceAtLeast(0L)

    /** Appelé par Compose seulement après le frame qui montre P0. P1/P2 ne
     * peuvent donc pas voler réseau ou CPU au premier viewport. */
    fun onHomeFirstFrameDrawn() {
        homeFirstFrameDrawn = true
        val pending = pendingHomeP1 ?: return
        pendingHomeP1 = null
        homeP1Job?.cancel()
        homeP1Job = viewModelScope.launch {
            refreshHomeP1(pending.repository, pending.startedAt)
        }
    }

    private fun hasHomeContent(snapshot: HomeSnapshot): Boolean =
        snapshot.movies.isNotEmpty() || snapshot.series.isNotEmpty() ||
            snapshot.continueWatching.isNotEmpty() || snapshot.dashboardHero.isNotEmpty() ||
            snapshot.recentEpisodes.isNotEmpty()

    private suspend fun refreshHomeP1(repo: MovvizRepository, started: Long) = coroutineScope {
        val movieRows = async { repo.metadataRows("movie") }
        val seriesRows = async { repo.metadataRows("series") }
        val movieRecommendations = async { repo.metadataRecommendations("movie") }
        val seriesRecommendations = async { repo.metadataRecommendations("series") }
        val movieRowsResult = movieRows.await()
        val seriesRowsResult = seriesRows.await()
        val movieRecommendationsResult = movieRecommendations.await()
        val seriesRecommendationsResult = seriesRecommendations.await()
        // Appliqué à l'instantané du moment, pas à celui d'avant ces requêtes.
        val current = currentHomeSnapshot() ?: return@coroutineScope
        val refreshed = current.copy(
            generatedAt = System.currentTimeMillis(),
            movieRows = (movieRowsResult as? ApiResult.Success)?.data ?: current.movieRows,
            seriesRows = (seriesRowsResult as? ApiResult.Success)?.data ?: current.seriesRows,
            movieRecommendations = (movieRecommendationsResult as? ApiResult.Success)?.data ?: current.movieRecommendations,
            seriesRecommendations = (seriesRecommendationsResult as? ApiResult.Success)?.data ?: current.seriesRecommendations,
        )
        publishHomeSnapshot(refreshed)
        _homeUiState.value = HomeUiState(snapshot = refreshed, hasUsableContent = hasHomeContent(refreshed), bootProgress = 100, bootMessage = "Accueil prêt")
        persistHomeSnapshot(refreshed)
        Log.d("TV-PERF", "SERVER_REFRESH_END ${SystemClock.elapsedRealtime() - started} ms")
        // P2, après première publication : la queue ne peut plus concurrencer
        // le premier viewport. La chaîne Android TV reste dans NX TV ; un
        // téléphone n'a pas de dashboard EPG à publier.
        startQueuePolling()
    }

    private fun publishHomeSnapshot(snapshot: HomeSnapshot) {
        // HomeScreen lit ce snapshot unique : la carte focalisée ne peut donc
        // pas disparaître entre _movies, _series et les rangées P1. Les
        // flows détaillés sont ensuite synchronisés pour le reste de l'app.
        _homeUiState.value = _homeUiState.value.copy(
            snapshot = snapshot,
            hasUsableContent = hasHomeContent(snapshot),
        )
        _movies.value = snapshot.movies
        _series.value = snapshot.series
        _recentEpisodes.value = snapshot.recentEpisodes
        _continueWatching.value = snapshot.continueWatching
        _dashboardLayout.value = snapshot.dashboardLayout
        _dashboardHero.value = snapshot.dashboardHero
        _movieRows.value = snapshot.movieRows
        _seriesRows.value = snapshot.seriesRows
        _movieLibraryRecommendations.value = snapshot.movieRecommendations
        _seriesLibraryRecommendations.value = snapshot.seriesRecommendations
    }

    /** Plusieurs vagues peuvent écrire en même temps et partagent le même fichier temporaire. */
    private suspend fun persistHomeSnapshot(snapshot: HomeSnapshot) {
        homeSnapshotWriteLock.withLock {
            withContext(Dispatchers.IO) {
                runCatching { homeLocalStore.write(snapshot) }
                    .onFailure { Log.w("TV-PERF", "LOCAL_STATE_WRITE_FAILED", it) }
            }
        }
    }

    private var bleachLibraryHydrating = false
    /** Compact home snapshots omit seasons; resolve this one identity before projecting its parts. */
    fun hydrateBleachLibrary() {
        if (bleachLibraryHydrating || _series.value.none { it.tmdbId == BleachPresentation.TMDB_ID && it.seasons.isEmpty() }) return
        val repo = repository ?: return
        bleachLibraryHydrating = true
        val profileId = _currentUser.value?.id
        viewModelScope.launch {
            try {
                when (val result = repo.seriesByTmdbId(BleachPresentation.TMDB_ID)) {
                    is ApiResult.Success -> if (_currentUser.value?.id == profileId) result.data?.let { updated -> _series.value = _series.value.replaceOrAppendSeries(updated) }
                    ApiResult.Unauthorized -> _sessionExpired.value = true
                    is ApiResult.Failure -> Unit
                }
            } finally { bleachLibraryHydrating = false }
        }
    }

    fun loadLibrary() = bootstrapHome()

    private suspend fun refreshLibraryNow() = coroutineScope {
        val repo = repository ?: return@coroutineScope
        // Un aller-retour compact remplace les deux listes complètes sur les
        // serveurs récents. Le repli conserve la compatibilité d'un serveur
        // plus ancien ou d'une réponse momentanément indisponible.
        when (val snapshot = repo.interfaceDashboard()) {
            is ApiResult.Success -> {
                _rewatch.value = snapshot.data.rewatch.orEmpty().filterNotNull()
                // Le contrat compact est volontairement tolérant : une
                // entrée historique incomplète ne doit jamais abattre toute
                // l'application. On ignore seulement cette entrée, puis le
                // repli historique peut encore fournir la liste exhaustive
                // si la réponse optimisée est inutilisable.
                val rawMovies = snapshot.data.movies.orEmpty()
                val rawSeries = snapshot.data.series.orEmpty()
                val compactMovies = rawMovies.mapNotNull { it?.toLibraryMovieOrNull() }
                val compactSeries = rawSeries.mapNotNull { it?.toLibrarySeriesOrNull() }

                // Une réponse non vide dont aucune entrée n'est exploitable
                // signale un contrat encore incompatible (donnée Plex legacy,
                // serveur pendant une migration, etc.). Dans ce cas, ne jamais
                // laisser l'accueil vide ou dans un état de focus invalide :
                // les endpoints bibliothèque historiques restent le repli.
                val compactPayloadUnusable =
                    (rawMovies.isNotEmpty() && compactMovies.isEmpty()) ||
                        (rawSeries.isNotEmpty() && compactSeries.isEmpty())
                if (!compactPayloadUnusable) {
                    _movies.value = compactMovies
                    _series.value = compactSeries
                    _recentEpisodes.value = snapshot.data.recentEpisodes.orEmpty().mapNotNull { it?.toRecentEpisodeOrNull() }.sortedByDescending { it.addedAt }
                    recentCursor = snapshot.data.recentEpisodesNextCursor
                    return@coroutineScope
                }
            }
            ApiResult.Unauthorized -> {
                _sessionExpired.value = true
                return@coroutineScope
            }
            is ApiResult.Failure -> Unit
        }

        // Repli historique : les deux appels restent parallèles afin de ne
        // jamais pénaliser les installations qui n'ont pas encore la route.
        val moviesDeferred = async { repo.movies() }
        val seriesDeferred = async { repo.series() }
        when (val m = moviesDeferred.await()) {
            is ApiResult.Success -> _movies.value = m.data
            ApiResult.Unauthorized -> _sessionExpired.value = true
            is ApiResult.Failure -> Unit
        }
        when (val s = seriesDeferred.await()) {
            is ApiResult.Success -> _series.value = s.data
            ApiResult.Unauthorized -> _sessionExpired.value = true
            is ApiResult.Failure -> Unit
        }
    }

    /** Même sélection éditoriale personnalisée que le dashboard web. En cas
     * d'indisponibilité, HomeScreen conserve son hero issu de la bibliothèque. */
    fun loadDashboardLayout() {
        val repo = repository ?: return
        viewModelScope.launch {
            when (val result = repo.dashboardLayout()) {
                is ApiResult.Success -> _dashboardLayout.value = result.data
                ApiResult.Unauthorized -> _sessionExpired.value = true
                is ApiResult.Failure -> Unit
            }
        }
    }

    fun loadDashboardHero() {
        val repo = repository ?: return
        viewModelScope.launch {
            when (val result = repo.dashboardHero()) {
                is ApiResult.Success -> _dashboardHero.value = result.data
                ApiResult.Unauthorized -> _sessionExpired.value = true
                is ApiResult.Failure -> Unit
            }
        }
    }

    /** Équivalent TV du mutateLibrary ciblé de TitleContent : la fiche
     * reflète recherche → téléchargement → disponibilité en direct, sans
     * polling de toutes les bibliothèques. */
    fun refreshTitleLibraryEntry(type: String, tmdbId: Int) {
        viewModelScope.launch {
            resolveTitleLibraryEntry(type, tmdbId)
        }
    }

    /** Résolution prioritaire pour une fiche ouverte depuis Reprendre : le
     * fichier/index local est consulté avant de rendre le CTA, sans attendre
     * Plex qui n'est qu'un enrichisseur optionnel. */
    suspend fun resolveTitleLibraryEntry(type: String, tmdbId: Int, seriesPart: String? = null) {
        val repo = repository ?: return
        if (type == "movie") when (val result = repo.movieByTmdbId(tmdbId)) {
            is ApiResult.Success -> result.data?.let { _movies.value = _movies.value.replaceOrAppend(it) { movie -> movie.tmdbId } }
            ApiResult.Unauthorized -> _sessionExpired.value = true
            is ApiResult.Failure -> Unit
        } else when (val result = repo.seriesByTmdbId(tmdbId)) {
            is ApiResult.Success -> result.data?.let { updated ->
                _series.value = _series.value.replaceOrAppendSeries(updated)
                loadSeriesSeasons(tmdbId, seriesPart)
            }
            ApiResult.Unauthorized -> _sessionExpired.value = true
            is ApiResult.Failure -> Unit
        }
    }

    /** Charge et mémorise le meilleur logo officiel TMDb pour une vedette.
     * Une absence de logo reste un résultat valide : HomeScreen affiche alors
     * le titre texte, comme le desktop. Un échec réseau ponctuel (timeout,
     * DNS) déclenche UN retry après 1 s — les images TMDb sont en cache
     * CDN, donc un second essai quasi immédiat résout la majorité des
     * interruptions transitoires sans surcharger le serveur. */
    suspend fun loadHeroLogo(type: String, tmdbId: Int) {
        val key = "$type-$tmdbId"
        if (_heroLogos.value.containsKey(key) || key in _heroLogosInFlight) return
        val repo = repository ?: return
        _heroLogosInFlight += key
        try {
            var result = repo.metadataImages(type, tmdbId)
            if (result is ApiResult.Failure) {
                android.util.Log.w("HeroLogo", "1st attempt failed for $key: ${(result as ApiResult.Failure).message}, retrying in 1s")
                delay(1_000)
                result = repo.metadataImages(type, tmdbId)
            }
            when (result) {
                is ApiResult.Success -> {
                    val path = result.data.logos.firstOrNull()?.filePath
                    if (path != null) {
                        _heroLogos.value = _heroLogos.value + (key to path)
                    } else {
                        android.util.Log.d("HeroLogo", "No logo available for $key (empty logos list)")
                    }
                }
                is ApiResult.Failure -> {
                    android.util.Log.w("HeroLogo", "Failed to load hero logo for $key after retry: ${result.message}")
                }
                ApiResult.Unauthorized -> {
                    android.util.Log.w("HeroLogo", "Unauthorized loading hero logo for $key")
                }
            }
        } finally {
            _heroLogosInFlight -= key
        }
    }

    /** Point d'entrée non-suspendu pour les callbacks de focus D-pad
     *  (onFocusedCard des cartes) — lance [loadHeroLogo] dans viewModelScope
     *  puisque ces callbacks Compose ne sont pas des coroutines. Le cache
     *  (_heroLogos + garde anti-doublon _heroLogosInFlight) vit dans
     *  loadHeroLogo et est donc partagé par tous les écrans qui appellent ceci. */
    fun requestHeroLogo(type: String, tmdbId: Int) {
        viewModelScope.launch { loadHeroLogo(type, tmdbId) }
    }

    /** Précharge les logos de TOUTES les vedettes du hero d'un coup — au
     * lieu de les charger une par une au fil des rotations (8 s chacune),
     * ce qui laissait les 4 autres sans logo pendant le premier cycle
     * complet (40 s). Les images TMDb sont légères (< 50 KB) et le CDN
     * accepte 5 requêtes en parallèle sans throttle. */
    fun loadHeroLogos(type: String, tmdbIds: List<Int>) {
        viewModelScope.launch {
            tmdbIds.forEach { tmdbId ->
                loadHeroLogo(type, tmdbId)
                delay(100)
            }
        }
    }

    /** Rafraîchit la file de téléchargement — appelée en boucle par
     *  HomeScreen (voir polling côté QueueTab desktop) tant que l'accueil
     *  est affiché. Best-effort : un échec ponctuel laisse la dernière
     *  liste connue plutôt que de la vider. */
    fun loadQueue() {
        val repo = repository ?: return
        viewModelScope.launch {
            refreshQueue(repo)
        }
    }

    /** P2 : la file ne démarre qu'une fois le premier viewport publié. Elle
     * est annulée lors d'une déconnexion ou d'un changement de profil, et
     * suspendue tant que l'app n'est pas à l'écran (voir setAppVisible). */
    private fun startQueuePolling() {
        queuePollingWanted = true
        if (!appVisible) return
        startLiveRefresh()
        if (queuePollingJob?.isActive == true) return
        val repo = repository ?: return
        queuePollingJob = viewModelScope.launch {
            // Aucune minuterie : le serveur signale chaque changement (nouveau
            // téléchargement, fin, progression d'au moins 1 %) par le flux
            // temps réel — la file ne se relit qu'à ce moment-là.
            while (isActive) {
                refreshQueue(repo)
                downloadSignal.receive()
            }
        }
    }

    private suspend fun refreshQueue(repo: MovvizRepository) {
        when (val q = repo.queue()) {
                // Comme DownloadQueue.tsx côté desktop : "completed"/"seeding"
                // ne sont plus des téléchargements EN COURS, ce sont des
                // torrents finis qui traînent encore côté moteur en attendant
                // leur tour de nettoyage/partage — ils rejoignent l'historique,
                // pas cette rangée. Sans ce filtre, la rangée affiche des
                // dizaines d'entrées déjà terminées (confirmé en direct sur
                // la vraie file de prod) au lieu des seuls téléchargements
                // réellement actifs.
            is ApiResult.Success -> {
                _queue.value = q.data.filter { it.status != "completed" && it.status != "seeding" }
                _completedQueue.value = q.data.filter { it.status == "completed" || it.status == "seeding" }
            }
            ApiResult.Unauthorized -> _sessionExpired.value = true
            is ApiResult.Failure -> Unit
        }
    }

    /** Rangée "Continuer à regarder" — chargée une fois par entrée sur
     *  l'accueil, comme la bibliothèque (pas de polling seconde par
     *  seconde, contrairement à la file de téléchargement). */
    private fun continueWatchingEntry(tmdbId: Int, isMovie: Boolean, seasonNumber: Int?, episodeNumber: Int?): OnDeckEntryDto? =
        _continueWatching.value.firstOrNull {
            it.tmdbId == tmdbId && (it.type == "movie") == isMovie && it.seasonNumber == seasonNumber && it.episodeNumber == episodeNumber
        }

    /** Vrai si l'élément de reprise peut être retiré : le serveur n'efface que ceux qui portent une clé Plex. */
    fun canRemoveFromContinueWatching(tmdbId: Int, isMovie: Boolean, seasonNumber: Int?, episodeNumber: Int?): Boolean =
        continueWatchingEntry(tmdbId, isMovie, seasonNumber, episodeNumber)?.plexRatingKey != null

    /** Retire un élément de « Reprendre » : sa lecture en cours est effacée (Movviz et Plex) et sa progression
     *  repart de zéro, sans le marquer comme vu. La carte disparaît tout de suite ; si le serveur refuse, elle revient. */
    fun removeFromContinueWatching(tmdbId: Int, isMovie: Boolean, seasonNumber: Int?, episodeNumber: Int?) {
        val repo = repository ?: return
        val before = _continueWatching.value
        val entry = continueWatchingEntry(tmdbId, isMovie, seasonNumber, episodeNumber) ?: return
        val key = entry.plexRatingKey ?: return
        _continueWatching.value = before - entry
        viewModelScope.launch {
            when (val result = repo.removeFromContinueWatching(key, entry.movvizId)) {
                is ApiResult.Success -> loadContinueWatching()
                ApiResult.Unauthorized -> {
                    _continueWatching.value = before
                    _sessionExpired.value = true
                }
                is ApiResult.Failure -> {
                    _continueWatching.value = before
                    android.widget.Toast.makeText(getApplication(), "Impossible de retirer cet élément de la reprise.", android.widget.Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    fun loadContinueWatching() {
        val repo = repository ?: return
        viewModelScope.launch {
            when (val r = repo.onDeckItems()) {
                is ApiResult.Success -> {
                    _continueWatching.value = r.data
                }
                else -> Unit
            }
        }
    }

    /** Charge le statut "vu" manuel de l'utilisateur — best-effort comme le
     *  reste des données secondaires de la fiche : un échec laisse
     *  simplement l'état vu/pas-vu indéterminé plutôt que de bloquer
     *  l'affichage de la fiche. */
    fun loadWatchStatus(type: String? = null, tmdbId: Int? = null) {
        val repo = repository ?: return
        viewModelScope.launch {
            when (val r = repo.watchStatus(type, tmdbId)) {
                is ApiResult.Success -> _watchStatus.value = r.data
                else -> Unit
            }
        }
    }

    /** Écriture de l'état vu depuis la TV. La route partagée met à jour
     * Movviz, puis propage best-effort vers le Plex du profil connecté. */
    fun toggleMovieWatched(tmdbId: Int, title: String, watched: Boolean) {
        val repo = repository ?: return
        // Instantané : le bouton bascule à l'appui, Movviz enregistre en
        // arrière-plan. Attendre la réponse (puis relire tout l'état vu)
        // laissait le bouton figé une à plusieurs secondes.
        applyWatchedLocally(tmdbId, movie = true, episodes = emptyList(), watched = watched)
        if (watched) dropFromContinueWatching(tmdbId, movie = true, episodes = emptyList())
        viewModelScope.launch {
            if (repo.toggleWatch(tmdbId, "movie", watched, title) is ApiResult.Success) { loadWatchStatus(); loadContinueWatching() }
            else applyWatchedLocally(tmdbId, movie = true, episodes = emptyList(), watched = !watched)
        }
    }

    /** Reflète tout de suite un changement « vu » dans l'état affiché ; le
     *  serveur fait foi ensuite (rechargé après succès, annulé en cas d'échec). */
    /** Marqué vu = plus rien à reprendre : l'entrée quitte « Reprendre » dès
     *  l'appui (le serveur efface l'avancement et la reprise Plex ensuite). */
    private fun dropFromContinueWatching(tmdbId: Int, movie: Boolean, episodes: List<Pair<Int, Int>>) {
        _continueWatching.value = _continueWatching.value.filterNot { entry ->
            entry.tmdbId == tmdbId && if (movie) entry.type == "movie" else
                entry.type == "episode" && (entry.seasonNumber to entry.episodeNumber) in episodes.map { (s, e) -> s to e }
        }
    }

    private fun applyWatchedLocally(tmdbId: Int, movie: Boolean, episodes: List<com.movviz.nx.mobile.data.WatchToggleEpisodeDto>, watched: Boolean) {
        val current = _watchStatus.value ?: com.movviz.nx.mobile.data.WatchStatusDto()
        _watchStatus.value = if (movie) {
            current.copy(movies = if (watched) (current.movies + tmdbId).distinct() else current.movies.filter { it != tmdbId })
        } else {
            val keys = episodes.map { it.season to it.episode }.toSet()
            val kept = current.episodes.filterNot { it.tmdbId == tmdbId && (it.season to it.episode) in keys }
            current.copy(episodes = if (watched) kept + episodes.map { com.movviz.nx.mobile.data.WatchedEpisodeDto(tmdbId, it.season, it.episode) } else kept)
        }
    }

    fun toggleEpisodeWatched(tmdbId: Int, title: String, season: Int, episode: Int, watched: Boolean) {
        toggleEpisodesWatched(tmdbId, title, listOf(com.movviz.nx.mobile.data.WatchToggleEpisodeDto(season, episode)), watched)
    }

    fun toggleEpisodesWatched(
        tmdbId: Int,
        title: String,
        episodes: List<com.movviz.nx.mobile.data.WatchToggleEpisodeDto>,
        watched: Boolean,
        scope: String? = null,
        season: Int? = null,
    ) {
        if (episodes.isEmpty()) return
        val repo = repository ?: return
        applyWatchedLocally(tmdbId, movie = false, episodes = episodes, watched = watched)
        if (watched) dropFromContinueWatching(tmdbId, movie = false, episodes = episodes.map { it.season to it.episode })
        viewModelScope.launch {
            if (repo.toggleWatch(tmdbId, "series", watched, title, episodes, scope, season) is ApiResult.Success) { loadWatchStatus(); loadContinueWatching() }
            else applyWatchedLocally(tmdbId, movie = false, episodes = episodes, watched = !watched)
        }
    }

    /** Statut brut du film (voir LibraryStatus côté serveur : upcoming/
     *  missing/searching/downloading/available) — pour afficher un état réel
     *  sur la fiche titre plutôt que le texte générique "En attente de
     *  synchronisation" affiché jusqu'ici pour toute variante autre que
     *  "fichier prêt" ou "pas encore ajouté". */
    fun libraryMovieStatus(tmdbId: Int): String? =
        _movies.value.firstOrNull { it.tmdbId == tmdbId }?.status

    /** Fichier réel (résolution/codecs/HDR/source) du film déjà en
     *  bibliothèque, pour la zone technique secondaire de la fiche titre —
     *  déjà chargé via loadLibrary(), aucun appel réseau dédié. */
    fun libraryMovieFile(tmdbId: Int): com.movviz.nx.mobile.data.LibraryFileDto? =
        _movies.value.firstOrNull { it.tmdbId == tmdbId }?.file

    /** Charge les tendances TMDb film + série pour la rangée Découverte —
     *  une seule fois par entrée sur l'accueil (pas de polling, contrairement
     *  à la file : le contenu tendance ne change pas seconde par seconde). */
    fun loadDiscovery() {
        val repo = repository ?: return
        viewModelScope.launch {
            coroutineScope {
                val movies = async { repo.trending("movie") }
                val series = async { repo.trending("series") }
                val movieRows = async { repo.metadataRows("movie") }
                val seriesRows = async { repo.metadataRows("series") }
                val movieRecommendations = async { repo.metadataRecommendations("movie") }
                val seriesRecommendations = async { repo.metadataRecommendations("series") }
                val announced = async { repo.announcedMovies() }
                when (val m = movies.await()) { is ApiResult.Success -> _trendingMovies.value = m.data; else -> Unit }
                when (val s = series.await()) { is ApiResult.Success -> _trendingSeries.value = s.data; else -> Unit }
                when (val rows = movieRows.await()) { is ApiResult.Success -> _movieRows.value = rows.data; else -> Unit }
                when (val rows = seriesRows.await()) { is ApiResult.Success -> _seriesRows.value = rows.data; else -> Unit }
                when (val recommendations = movieRecommendations.await()) { is ApiResult.Success -> _movieLibraryRecommendations.value = recommendations.data; else -> Unit }
                when (val recommendations = seriesRecommendations.await()) { is ApiResult.Success -> _seriesLibraryRecommendations.value = recommendations.data; else -> Unit }
                when (val result = announced.await()) { is ApiResult.Success -> _announcedMovies.value = result.data; else -> Unit }
            }
        }
    }

    /** Search empty state needs trends, not the four heavier editorial feeds. */
    fun loadSearchTrending() {
        if (_trendingMovies.value.isNotEmpty() && _trendingSeries.value.isNotEmpty()) return
        val repo = repository ?: return
        viewModelScope.launch {
            coroutineScope {
                val movies = async { repo.trending("movie") }
                val series = async { repo.trending("series") }
                when (val result = movies.await()) { is ApiResult.Success -> _trendingMovies.value = result.data; else -> Unit }
                when (val result = series.await()) { is ApiResult.Success -> _trendingSeries.value = result.data; else -> Unit }
            }
        }
    }

    fun streamUrl(plexRatingKey: String): String? =
        repository?.streamUrl(plexRatingKey)

    /** Called immediately when the text changes, before the UI debounce. */
    fun invalidateSearch() {
        searchJob?.cancel()
        searchRequestId++
        _searchCorrection.value = null
        activeSearchQuery = null
        personSearchJob?.cancel()
        personSearchRequestId++
        activePersonQuery = null
        personSearchSucceeded = false
        _searchResults.value = emptyList()
        _personSearchResults.value = emptyList()
        _personSearchState.value = SearchState.Idle
        _searchState.value = SearchState.Idle
        _searching.value = false
    }

    /** Search starts after the UI debounce or on explicit IME submission. */
    fun search(query: String) {
        val repo = repository
        if (repo == null || query.isBlank()) {
            invalidateSearch()
            return
        }
        val normalizedQuery = query.trim()
        if (activeSearchQuery == normalizedQuery &&
            (_searchState.value is SearchState.Loading || _searchState.value is SearchState.Success || _searchState.value is SearchState.Empty)) return
        activeSearchQuery = normalizedQuery
        val requestId = ++searchRequestId
        searchJob?.cancel()
        _searching.value = true
        _searchState.value = SearchState.Loading
        searchJob = viewModelScope.launch {
            when (val r = repo.search(normalizedQuery)) {
                is ApiResult.Success -> {
                    if (requestId != searchRequestId) return@launch
                    val found = r.data.results
                    _searchCorrection.value = r.data.correctedQuery?.takeIf { it.isNotBlank() }
                    _searchResults.value = found
                    _searchState.value = if (found.isEmpty()) SearchState.Empty else SearchState.Success(found)
                }
                ApiResult.Unauthorized -> {
                    if (requestId != searchRequestId) return@launch
                    _searchResults.value = emptyList()
                    _searchState.value = SearchState.Unauthorized
                    _sessionExpired.value = true
                }
                is ApiResult.Failure -> {
                    if (requestId != searchRequestId) return@launch
                    _searchResults.value = emptyList()
                    _searchState.value = SearchState.Error(r.message)
                }
            }
            if (requestId == searchRequestId) _searching.value = false
        }
    }

    /** Utilisé une seule fois au lancement (voir MainActivity) pour décider
     *  si l'écran de login peut être sauté — le cookie persistant peut être
     *  encore valide d'une session précédente. */
    suspend fun hasValidSession(): Boolean = repository?.hasValidSession() ?: false

    /** Recharge l'utilisateur connecté — nécessaire après un redémarrage sur
     *  session persistée : login() est le seul autre endroit qui remplit
     *  currentUser, et il ne tourne jamais dans ce cas (hasValidSession()
     *  saute directement à l'accueil). Appelé par SettingsScreen, section
     *  Compte. */
    fun loadCurrentUser() {
        val repo = repository ?: return
        viewModelScope.launch {
            when (val r = repo.me()) {
                is ApiResult.Success -> if (r.data != null) _currentUser.value = r.data
                else -> Unit
            }
        }
    }

    /** La vérification UI est un confort ; l'autorisation réelle reste le
     * requireAdmin du serveur. Cette méthode ne conserve jamais le mot de passe. */
    suspend fun createUser(username: String, password: String): ApiResult<MovvizUserDto> {
        if (_currentUser.value?.role != "admin") return ApiResult.Failure("Accès administrateur requis")
        val repo = repository ?: return ApiResult.Failure("Aucun serveur configuré")
        return repo.createUser(username.trim(), password)
    }

    /** Charge les préférences de compte (langue audio par défaut) — écran
     *  Paramètres, section Lecture. Best-effort comme le reste des lectures
     *  de préférences : un échec laisse le sélecteur sur "Auto" plutôt que
     *  de bloquer l'écran. */
    fun loadUserPrefs() {
        val repo = repository ?: return
        viewModelScope.launch {
            when (val r = repo.preferences()) {
                is ApiResult.Success -> _userPrefs.value = r.data
                else -> Unit
            }
        }
    }

    fun setPreferredAudioLanguage(language: String) {
        val repo = repository ?: return
        // Optimiste — l'écran reflète le choix immédiatement (pas d'attente
        // réseau perceptible sur un simple bouton radio), la vraie réponse
        // serveur écrase ensuite avec la valeur confirmée.
        _userPrefs.value = (_userPrefs.value ?: UserPrefsDto()).copy(preferredAudioLanguage = language)
        viewModelScope.launch {
            when (val r = repo.savePreferredAudioLanguage(language)) {
                is ApiResult.Success -> _userPrefs.value = r.data
                else -> Unit
            }
        }
    }

    fun setAutoSubtitles(enabled: Boolean) {
        val repo = repository ?: return
        _userPrefs.value = (_userPrefs.value ?: UserPrefsDto()).copy(autoSubtitles = enabled)
        viewModelScope.launch {
            when (val r = repo.saveAutoSubtitles(enabled)) {
                is ApiResult.Success -> _userPrefs.value = r.data
                else -> Unit
            }
        }
    }

    /** « Passer l'intro », « Passer le générique », « Épisode suivant » automatiques — [key] est le nom du champ serveur. */
    fun setAutoPlayback(key: String, enabled: Boolean) {
        val repo = repository ?: return
        val patch = when (key) {
            "autoSkipIntro" -> UserPrefsDto(autoSkipIntro = enabled)
            "autoSkipCredits" -> UserPrefsDto(autoSkipCredits = enabled)
            "autoNextEpisode" -> UserPrefsDto(autoNextEpisode = enabled)
            else -> return
        }
        val current = _userPrefs.value ?: UserPrefsDto()
        _userPrefs.value = when (key) {
            "autoSkipIntro" -> current.copy(autoSkipIntro = enabled)
            "autoSkipCredits" -> current.copy(autoSkipCredits = enabled)
            else -> current.copy(autoNextEpisode = enabled)
        }
        viewModelScope.launch {
            when (val r = repo.saveAutoPlayback(patch)) {
                is ApiResult.Success -> _userPrefs.value = r.data
                else -> Unit
            }
        }
    }

    fun logout() {
        val repo = repository
        // Best-effort côté serveur (voir MovvizRepository.logoutServer) puis
        // nettoyage local systématique, même si l'appel serveur échoue (pas
        // de réseau, serveur down...) — jamais bloquer la déconnexion locale
        // sur un aller-retour réseau.
        viewModelScope.launch {
            repo?.logoutServer()
            com.movviz.nx.mobile.data.ApiClient.clearSession()
            clearProfileScopedState()
        }
    }
}

/**
 * Remplace une série par sa relecture ciblée (/api/library/series) sans perdre
 * les champs que seule la route compacte du tableau de bord calcule. Vérifié
 * sur le JSON réel : la route bibliothèque ne renvoie ni hasAvailableEpisode
 * ni latestAvailableAt. Les laisser à leur défaut faisait disparaître la série
 * de « Récemment ajouté » dès l'ouverture de sa fiche (même correctif que
 * l'app Android TV).
 */
private fun List<LibrarySeriesDto>.replaceOrAppendSeries(item: LibrarySeriesDto): List<LibrarySeriesDto> {
    val previous = firstOrNull { it.tmdbId == item.tmdbId }
    val availableNow = item.seasons.any { season -> season.episodes.any { it.status == "available" } }
    val merged = item.copy(
        // Saisons présentes : la vérité vient d'elles. Absentes : on garde l'acquis.
        hasAvailableEpisode = item.hasAvailableEpisode ||
            if (item.seasons.isNotEmpty()) availableNow else previous?.hasAvailableEpisode == true,
        latestAvailableAt = item.latestAvailableAt.takeIf { it > 0L } ?: previous?.latestAvailableAt ?: 0L,
        firstAvailableAt = item.firstAvailableAt.takeIf { it > 0L } ?: previous?.firstAvailableAt ?: 0L,
    )
    return replaceOrAppend(merged) { it.tmdbId }
}

private fun <T> List<T>.replaceOrAppend(item: T, key: (T) -> Int): List<T> {
    val index = indexOfFirst { key(it) == key(item) }
    return if (index < 0) this + item else toMutableList().also { it[index] = item }
}
