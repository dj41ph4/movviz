package com.movviz.nx.mobile.ui.player

/**
 * Clé du cache vidéo de l'appareil. L'adresse d'un titre ne change pas quand
 * son fichier est remplacé : rangés sous la seule adresse, les octets de
 * l'ancien fichier étaient recollés au nouveau (erreur ExoPlayer 2008, image
 * cassée), et retélécharger l'épisode n'y changeait rien.
 *
 * `version` décrit le fichier réellement servi. Inconnue, la clé ne vaut que
 * pour cette lecture (`session`) : jamais d'octets d'une lecture précédente.
 */
internal fun videoCacheKey(url: String, version: String?, session: String): String =
    if (version != null) "$url#file=$version" else "$url#session=$session"

/** Taille totale (Content-Range « bytes 0-0/123 ») + empreinte du serveur ; null si la taille est inconnue. */
internal fun servedFileVersion(contentRange: String?, serverVersion: String?): String? {
    val total = contentRange?.substringAfterLast('/', "")?.toLongOrNull()?.takeIf { it > 0L } ?: return null
    return if (serverVersion.isNullOrBlank()) "$total" else "$total-$serverVersion"
}
