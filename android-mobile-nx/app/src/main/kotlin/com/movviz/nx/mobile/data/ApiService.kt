package com.movviz.nx.mobile.data

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Multipart
import retrofit2.http.POST
import retrofit2.http.Part
import retrofit2.http.Path
import retrofit2.http.Query

/** Miroir des routes /api réellement utilisées côté web (src/app/api/...)
 *  — aucune nouvelle route serveur, ce client consomme l'API existante
 *  telle quelle. */
interface MovvizApiService {
    // Sert de "ping" de connectivité dans le wizard : répond vite, ne
    // nécessite pas d'être authentifié, et confirme qu'on parle bien à un
    // serveur Movviz (pas juste à un port ouvert au hasard).
    @GET("api/system/changelog")
    suspend fun ping(): Response<Map<String, Any?>>

    @POST("api/auth/login")
    suspend fun login(@Body body: LoginRequest): Response<LoginResponse>

    @POST("api/auth/register")
    suspend fun register(@Body body: RegisterRequest): Response<LoginResponse>

    @GET("api/privacy/consent")
    suspend fun privacyConsent(): Response<PrivacyConsentDto>

    /** Même PIN OAuth fort que la connexion Plex du desktop. Le flux TV
     * court est réservé aux grands écrans sans navigateur. */
    @POST("api/auth/plex/pin")
    suspend fun createPlexPin(): Response<PlexPinDto>

    @POST("api/auth/plex/poll")
    suspend fun pollPlexPin(@Body body: PlexPollRequest): Response<PlexPollDto>

    // Répond 200 même sans session ({"user": null}) — voir MeResponseDto,
    // ne jamais traiter un simple succès HTTP comme "connecté".
    @GET("api/auth/me")
    suspend fun me(): Response<MeResponseDto>

    // Profils de foyer TV encrés côté serveur — GET/POST/DELETE admin-only :
// l'admin constitue la liste du foyer en choisissant des comptes existants
// (un compte invité ne voit rien et ne peut rien ajouter).
    @GET("api/tv-profiles")
    suspend fun tvProfiles(): Response<TvProfilesResponse>

    @POST("api/tv-profiles")
    suspend fun addTvProfile(@Body body: AddTvProfileRequest): Response<Map<String, Any?>>

    @DELETE("api/tv-profiles")
    suspend fun deleteTvProfile(@Body body: AddTvProfileRequest): Response<Map<String, Any?>>

    // Liste des comptes (admin-only) — alimente l'écran "ajouter un membre
    // au foyer TV" sur l'APK.
    @GET("api/users")
    suspend fun users(): Response<UsersResponse>

    @POST("api/users")
    suspend fun createUser(@Body body: CreateUserRequest): Response<MovvizUserDto>

    @GET("api/library/movies")
    suspend fun libraryMovies(@Query("tmdbId") tmdbId: Int? = null): Response<LibraryMoviesResponse>

    @GET("api/library/series")
    suspend fun librarySeries(@Query("tmdbId") tmdbId: Int? = null): Response<LibrarySeriesResponse>

    @GET("api/metadata/detail")
    suspend fun metadataDetail(
        @Query("type") type: String,
        @Query("tmdbId") tmdbId: Int,
        @Query("seriesPart") seriesPart: String? = null,
    ): Response<MetaDetailDto>

    // Même pipeline que DashboardPosterCard desktop, mais groupé pour le
    // focus TV : détails + candidats directs + repli YouTube.
    @GET("api/tv/preview")
    suspend fun tvPreview(
        @Query("type") type: String,
        @Query("tmdbId") tmdbId: Int,
    ): Response<TvPreviewDto>

    // Fiche acteur/actrice — filmographie complète, ouverte depuis la
    // Distribution d'une fiche titre.
    @GET("api/metadata/person")
    suspend fun person(@Query("id") id: Int): Response<PersonDto>

    // locale/rich manquaient ici : sans rich=1, le serveur ne retourne QUE
    // le repli local (bibliothèque récente, non personnalisé) et n'appelle
    // jamais le vrai pipeline de recommandations du Hero — confirmé côté
    // serveur (src/app/api/dashboard/hero/route.ts). locale reste "fr" en
    // dur car l'app n'a aucun système i18n (chaînes françaises partout).
    @GET("api/dashboard/hero")
    suspend fun dashboardHero(
        @Query("locale") locale: String,
        @Query("rich") rich: String,
    ): Response<DashboardHeroResponseDto>

    @GET("api/dashboard/layout")
    suspend fun dashboardLayout(): Response<DashboardLayoutResponseDto>

    // Snapshot compact destiné aux clients Android. Il remplace les deux
    // appels complets movies() + series() au démarrage, tout en gardant les
    // routes historiques comme repli pour les anciens serveurs.
    @GET("api/interface/dashboard")
    suspend fun interfaceDashboard(): Response<InterfaceDashboardDto>

    /** Les derniers ajouts seuls. Un ancien serveur ignore le paramètre et renvoie tout. */
    @GET("api/interface/dashboard?only=head")
    suspend fun interfaceHomeHead(): Response<InterfaceDashboardDto>

    /** Seulement « Épisodes récemment ajoutés » (même calcul serveur). */
    @GET("api/interface/dashboard?only=recent")
    suspend fun interfaceRecentEpisodes(@Query("cursor") cursor: Int? = null): Response<InterfaceDashboardDto>

    @GET("api/metadata/images")
    suspend fun metadataImages(
        @Query("tmdbId") tmdbId: Int,
        @Query("type") type: String,
    ): Response<MetadataImagesDto>

    @POST("api/library/movies")
    suspend fun addMovie(@Body body: AddToLibraryRequest): Response<Map<String, Any?>>

    @POST("api/library/series")
    suspend fun addSeries(@Body body: AddToLibraryRequest): Response<Map<String, Any?>>

    @GET("api/library/series/{id}")
    suspend fun seriesDetail(@Path("id") id: String, @Query("seriesPart") seriesPart: String? = null): Response<SeriesDetailDto>

    // Même route que SeasonAccordion.tsx côté desktop. Aucun nouvel endpoint
    // serveur : ces données enrichissent les épisodes déjà connus de Plex.
    @GET("api/metadata/season")
    suspend fun metadataSeason(
        @Query("tmdbId") tmdbId: Int,
        @Query("season") seasonNumber: Int,
    ): Response<MetadataSeasonDto>

    @GET("api/metadata/search")
    suspend fun search(@Query("q") query: String, @Query("page") page: Int = 1, @Query("partViews") partViews: Int = 1): Response<SearchResponseDto>

    @GET("api/stream/{ratingKey}/info")
    suspend fun streamInfo(@Path("ratingKey") ratingKey: String): Response<StreamInfoDto>

    @GET("api/stream/local/{movvizId}/info")
    suspend fun localMovieInfo(@Path("movvizId") movvizId: String): Response<LocalPlaybackInfoDto>

    @GET("api/stream/local/episode/{seriesId}/{seasonNumber}/{episodeNumber}/info")
    suspend fun localEpisodeInfo(
        @Path("seriesId") seriesId: String,
        @Path("seasonNumber") seasonNumber: Int,
        @Path("episodeNumber") episodeNumber: Int,
    ): Response<LocalPlaybackInfoDto>

    @POST("api/stream/{ratingKey}/progress")
    suspend fun streamProgress(
        @Path("ratingKey") ratingKey: String,
        @Body body: ProgressRequest,
    ): Response<Map<String, Any?>>

    @POST("api/stream/{ratingKey}/stop")
    suspend fun streamStop(@Path("ratingKey") ratingKey: String): Response<Map<String, Any?>>

    @POST("api/perf/playback")
    suspend fun playbackTelemetry(@Body body: PlaybackTelemetryRequest): Response<Map<String, Any?>>

    @POST("api/playback/sessions")
    suspend fun playbackSession(@Body body: PlaybackSessionRequest): Response<PlaybackSessionResponse>

    @POST("api/playback/sessions/{sessionId}/heartbeat")
    suspend fun playbackHeartbeat(@Path("sessionId") sessionId: String, @Body body: PlaybackHeartbeatRequest): Response<Map<String, Any?>>

    @POST("api/playback/sessions/{sessionId}/seek")
    suspend fun playbackSeek(@Path("sessionId") sessionId: String, @Body body: Map<String, @JvmSuppressWildcards Any?>): Response<Map<String, Any?>>

    @POST("api/playback/sessions/{sessionId}/stop")
    suspend fun playbackStop(@Path("sessionId") sessionId: String, @Body body: Map<String, @JvmSuppressWildcards Any?> = emptyMap()): Response<Map<String, Any?>>

    @POST("api/playback/sessions/{sessionId}/ended")
    suspend fun playbackEnded(@Path("sessionId") sessionId: String, @Body body: Map<String, @JvmSuppressWildcards Any?> = emptyMap()): Response<Map<String, Any?>>

    @GET("api/plex/on-deck")
    suspend fun onDeck(): Response<OnDeckResponseDto>

    /** Efface la lecture en cours de l'élément (Movviz et Plex) : sa progression repart de zéro, sans le marquer vu. */
    @POST("api/plex/continue-watching/remove")
    suspend fun removeFromContinueWatching(@Body body: RemoveContinueWatchingRequest): Response<Map<String, Any?>>

    // Recherche manuelle "maintenant" pour un titre déjà en bibliothèque —
    // voir SearchTriggerResponseDto. Pas encore branché à l'UI TV, disponible
    // pour l'écran de découverte/téléchargement.
    @POST("api/library/movies/{id}/search")
    suspend fun searchMovieNow(@Path("id") libraryId: String, @Body scope: Map<String, @JvmSuppressWildcards Any> = emptyMap()): Response<SearchTriggerResponseDto>

    @POST("api/library/series/{id}/search")
    suspend fun searchSeriesNow(@Path("id") libraryId: String, @Body scope: Map<String, @JvmSuppressWildcards Any> = emptyMap()): Response<SearchTriggerResponseDto>

    @POST("api/library/series/{id}/season/{season}/search")
    suspend fun searchSeriesSeasonNow(
        @Path("id") libraryId: String,
        @Path("season") seasonNumber: Int,
        @Body scope: Map<String, @JvmSuppressWildcards Any> = emptyMap(),
    ): Response<SearchTriggerResponseDto>

    // Un seul épisode manquant — même route que le bouton desktop
    // (src/app/api/library/series/[id]/episode/[season]/[episode]/search).
    @POST("api/library/series/{id}/episode/{season}/{episode}/search")
    suspend fun searchSeriesEpisodeNow(
        @Path("id") libraryId: String,
        @Path("season") seasonNumber: Int,
        @Path("episode") episodeNumber: Int,
        @Body scope: Map<String, @JvmSuppressWildcards Any> = emptyMap(),
    ): Response<SearchTriggerResponseDto>

    // File de téléchargement en cours (moteur BitTorrent intégré) — même
    // route que l'onglet Activité desktop (QueueTab.tsx), juste le tab
    // "queue". Le cœur de Movviz n'est pas que la lecture mais aussi la
    // recherche/le téléchargement, donc l'accueil TV en a besoin.
    @GET("api/activity/v2")
    suspend fun queue(@Query("tab") tab: String = "queue"): Response<QueueResponseDto>

    // Réponse au même format que /api/metadata/search (results: [...]),
    // donc réutilisation de SearchResponseDto — sert la rangée "Découverte"
    // de l'accueil (titres tendances pas encore en bibliothèque).
    @GET("api/metadata/trending")
    suspend fun trending(@Query("type") type: String): Response<SearchResponseDto>

    @GET("api/metadata/rows")
    suspend fun metadataRows(@Query("type") type: String): Response<MetadataRowsResponseDto>

    // Tuiles logo "Plateformes"/"Studios" du bas du Discover desktop — même
    // route et même liste curated (STREAMING_PLATFORMS / MOVIE_STUDIOS),
    // "kind" vaut "watchProvider" ou "company".
    @GET("api/metadata/logos")
    suspend fun metadataLogos(@Query("kind") kind: String): Response<LogoTilesResponseDto>

    // Moteur de recommandation personnel Movviz. Les clients filtrent ensuite
    // ces identifiants contre leur bibliothèque pour construire l'onglet
    // « Suggestions pour vous » local, exactement comme LibraryRecommendedRows
    // sur desktop : aucune œuvre externe ne s'y glisse.
    // « Prochainement » : tous les films annoncés des 12 prochains mois,
    // distincts de « Vos prochaines sorties » (demandes pas encore sorties).
    @GET("api/metadata/announced")
    suspend fun announcedMovies(): Response<AnnouncedResponseDto>

    @GET("api/metadata/recommendations")
    suspend fun metadataRecommendations(@Query("type") type: String): Response<SearchResponseDto>

    // "Voir tout" d'une rangée — même route que le bouton "Tout voir" du
    // Discover desktop (discover/page.tsx loadPage). `key` est passé tel
    // quel : Retrofit form-encode chaque @Query au niveau OkHttp/HttpUrl,
    // donc le ':' de "becauseYouWatched:123456" est déjà pourcenté-encodé
    // dans la requête réelle sans rien faire de spécial ici.
    /** Rangées de la page « plateforme » (src/app/api/metadata/provider-rows). */
    @GET("api/metadata/provider-rows")
    suspend fun providerRows(@Query("provider") provider: Int): Response<ProviderRowsResponseDto>

    /** Une page d'une rangée de plateforme : films et séries mélangés. */
    @GET("api/metadata/provider-row")
    suspend fun providerRow(
        @Query("provider") provider: Int,
        @Query("key") key: String,
        @Query("page") page: Int = 1,
    ): Response<SearchResponseDto>

    @GET("api/metadata/row-page")
      suspend fun rowPage(
          @Query("type") type: String,
          @Query("key") key: String,
          @Query("page") page: Int,
          @Query("sort") sort: String? = null,
      ): Response<RowPageResponseDto>

    // Liste des genres TMDb réels pour le sélecteur Genres du Discover TV —
    // même route que le dropdown desktop (discover/page.tsx). Les deux
    // genres synthétiques (Anime/Romance ado) sont ajoutés côté client.
    @GET("api/metadata/genres")
    suspend fun genres(@Query("type") type: String): Response<GenresResponseDto>

    // Grille filtrée par genre — même route que le Discover desktop en mode
    // navigation (pas de recherche texte, pas de rangée). `genre` accepte
    // aussi bien un id TMDb numérique (as string) que l'un des deux ids
    // synthétiques "anime"/"teen" (genreTaxonomy.ts) : la route serveur les
    // route elle-même vers getAnimeRow/getTeenRow, voir discover/route.ts.
    @GET("api/metadata/discover")
    suspend fun discoverByGenre(
        @Query("type") type: String,
        @Query("genre") genre: String,
        @Query("sort") sort: String = "popularity.desc",
        @Query("page") page: Int = 1,
    ): Response<SearchResponseDto>

    // Statut "vu" manuel par utilisateur (films + épisodes) — voir
    // WatchStatusDto. Sert la fiche titre TV (badge "Vu" sur un film déjà
    // terminé, coche sur les épisodes déjà regardés).
    @GET("api/watch-status")
    suspend fun watchStatus(
        @Query("type") type: String? = null,
        @Query("tmdbId") tmdbId: Int? = null,
    ): Response<WatchStatusDto>

    @POST("api/watch/toggle")
    suspend fun toggleWatch(@Body body: WatchToggleRequestDto): Response<Map<String, Any?>>

    @GET("api/profile/media")
    suspend fun profileMedia(): Response<ProfileMediaResponseDto>

    @GET("api/watchlist")
    suspend fun dashboardWatchlist(): Response<DashboardWatchlistResponseDto>

    // Watchlist réelle (src/app/api/watchlist/route.ts,
    // src/app/api/watchlist/[type]/[id]/route.ts) — bidirectionnelle, pas un
    // simple miroir de lecture : la fiche titre/Bibliothèque écrivent ici.
    @POST("api/watchlist")
    suspend fun addWatchlistItem(@Body body: WatchlistAddRequest): Response<Map<String, Any?>>

    @DELETE("api/watchlist/{type}/{id}")
    suspend fun removeWatchlistItem(@Path("type") type: String, @Path("id") tmdbId: Int): Response<Unit>

    // Collections utilisateur + sagas TMDb calculées depuis la bibliothèque
    // possédée (src/app/api/collections/route.ts,
    // src/app/api/collections/sagas/route.ts) — onglet Collections de la
    // Bibliothèque portrait.
    @GET("api/collections")
    suspend fun collections(): Response<CollectionsResponseDto>

    @GET("api/collections/sagas")
    suspend fun collectionSagas(@Query("offset") offset: Int = 0, @Query("limit") limit: Int = 40): Response<SagasResponseDto>

    // Recherche personne (acteur/actrice) — mode dédié du même endpoint que
    // la recherche films/séries (src/app/api/metadata/search/route.ts,
    // ?type=person). Onglet Acteurs de la recherche portrait.
    @GET("api/metadata/search")
    suspend fun searchPeople(@Query("q") query: String, @Query("type") type: String = "person", @Query("page") page: Int = 1): Response<PersonSearchResponseDto>

    // Préférences de compte persistées côté serveur (voir
    // src/app/api/settings/preferences/route.ts) — écran Paramètres, section
    // Lecture (langue audio par défaut). Même route que le desktop, PATCH
    // fusionne côté serveur donc envoyer UserPrefsDto seul ne touche jamais
    // les autres champs (theme/gpuTier/...) déjà enregistrés par le client
    // web du même compte.
    @GET("api/settings/preferences")
    suspend fun preferences(): Response<PreferencesResponseDto>

    @retrofit2.http.PATCH("api/settings/preferences")
    suspend fun savePreferences(@Body body: UserPrefsDto): Response<PreferencesResponseDto>

    // Détruit la session côté serveur (voir src/app/api/auth/logout/route.ts)
    // en plus de vider le cookie jar local (ApiClient.clearSession) — sans
    // cet appel, la session restait valide côté serveur (sessions.json)
    // après une "déconnexion" purement locale.
    @POST("api/auth/logout")
    suspend fun logout(): Response<Map<String, Any?>>

    // Photo de profil perso (voir src/app/api/profile/avatar/route.ts) —
    // multipart `file` (JPEG/PNG/WebP/GIF ≤ 6 Mo). Répond { avatar }.
    @Multipart
    @POST("api/profile/avatar")
    suspend fun uploadAvatar(@Part file: okhttp3.MultipartBody.Part): Response<Map<String, String?>>

    @DELETE("api/profile/avatar")
    suspend fun deleteAvatar(): Response<Map<String, Any?>>

    /** « Effacer la lecture » du profil connecté (jamais un autre : aucun
     *  identifiant de profil n'est envoyé). Corps : {"confirm":"EFFACER"}. */
    @POST("api/profile/watch-reset")
    suspend fun watchReset(@Body body: Map<String, String>): Response<Map<String, Any?>>

    @GET("api/profile/watch-reset")
    suspend fun watchResetStatus(): Response<Map<String, Any?>>

    // IA — même conversation que le desktop, hermétique par profil (userId)
    @GET("api/ai/session")
    suspend fun aiSession(@Query("sync") sync: Int? = null): Response<AiSessionResponseDto>

    @POST("api/ai/chat")
    suspend fun aiChat(@Body body: AiChatRequestDto): Response<AiChatResponseDto>

    @POST("api/ai/session")
    suspend fun aiClearSession(@Body body: Map<String, @JvmSuppressWildcards Any>): Response<Map<String, Any?>>

    // « Déjà vu » / « Pas pour moi » sur une carte : renvoie la carte qui la remplace.
    @POST("api/ai/card")
    suspend fun aiCardAction(@Body body: AiCardActionRequestDto): Response<AiCardActionResponseDto>

    @POST("api/ai/feedback")
    suspend fun aiFeedback(@Body body: AiFeedbackRequestDto): Response<Map<String, Any?>>
}
