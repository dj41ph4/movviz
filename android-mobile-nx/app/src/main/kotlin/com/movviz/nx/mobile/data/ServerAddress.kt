package com.movviz.nx.mobile.data

import okhttp3.HttpUrl.Companion.toHttpUrlOrNull

/** Port par défaut d'un serveur Movviz joint directement, sans proxy. */
private const val DEFAULT_PORT = 9810

private val LOCAL_SUFFIXES = listOf(".local", ".lan", ".home", ".internal", ".home.arpa")
private val SCHEME = Regex("^(https?)://", RegexOption.IGNORE_CASE)

/**
 * Adresses à essayer, dans l'ordre, pour ce que l'utilisateur a saisi. Vide si la saisie est invalide.
 *
 * - « 192.168.0.2:9810 » (réseau local) : HTTP, puis HTTPS.
 * - « 192.168.0.2 » : le port 9810 d'abord, puis les ports habituels du web.
 * - « movviz.exemple.fr » : HTTPS seulement. Le mot de passe ne part jamais en clair sur Internet sans que
 *   l'utilisateur ait écrit « http:// » lui-même.
 * - Un protocole saisi est toujours respecté.
 */
fun serverUrlCandidates(input: String): List<String> {
    val typed = input.filterNot { it.isWhitespace() }
    val scheme = SCHEME.find(typed)?.groupValues?.get(1)?.lowercase()
    val address = typed.replace(SCHEME, "").trimEnd('/')
    if (address.isEmpty() || "://" in address || '@' in address) return emptyList()
    val url = "http://$address".toHttpUrlOrNull() ?: return emptyList()
    if (url.query != null || url.fragment != null || address.substringBefore('/').endsWith(':')) return emptyList()

    val local = isLocalHost(url.host)
    val authority = address.substringBefore('/')
    val hasPort = Regex(":\\d+$").containsMatchIn(authority)
    val withDefaultPort = "http://$authority:$DEFAULT_PORT" + address.removePrefix(authority)
    return when {
        scheme == "https" -> listOf("https://$address")
        scheme == "http" -> if (local && !hasPort) listOf("http://$address", withDefaultPort) else listOf("http://$address")
        !local -> listOf("https://$address")
        hasPort -> listOf("http://$address", "https://$address")
        else -> listOf(withDefaultPort, "http://$address", "https://$address")
    }
}

/** Vrai pour une adresse qui ne sort pas du réseau de l'utilisateur (IP privée, VPN Tailscale, nom sans domaine). */
internal fun isLocalHost(host: String): Boolean {
    if (':' in host) return host == "::1" || Regex("^(f[cd]|fe[89ab])").containsMatchIn(host)
    val ip = host.split('.').map { it.toIntOrNull() }
    if (ip.size == 4 && ip.all { it != null && it in 0..255 }) {
        val (a, b) = ip.map { it!! }
        return a == 10 || a == 127 || (a == 192 && b == 168) || (a == 172 && b in 16..31) ||
            (a == 169 && b == 254) || (a == 100 && b in 64..127)
    }
    return '.' !in host || LOCAL_SUFFIXES.any { host.endsWith(it) }
}
