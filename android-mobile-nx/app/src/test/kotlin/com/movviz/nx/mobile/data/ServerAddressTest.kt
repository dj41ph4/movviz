package com.movviz.nx.mobile.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ServerAddressTest {
    @Test fun `une IP locale avec port passe en HTTP sans rien preciser`() {
        assertEquals(listOf("http://192.168.0.2:9810", "https://192.168.0.2:9810"), serverUrlCandidates("192.168.0.2:9810"))
        assertEquals(listOf("http://192.168.0.2:9810", "https://192.168.0.2:9810"), serverUrlCandidates(" 192.168.0.2 :9810/ "))
    }

    @Test fun `une IP locale sans port essaie 9810 en premier`() {
        assertEquals(
            listOf("http://192.168.0.2:9810", "http://192.168.0.2", "https://192.168.0.2"),
            serverUrlCandidates("192.168.0.2"),
        )
        assertEquals(listOf("http://nas", "http://nas:9810"), serverUrlCandidates("http://nas"))
    }

    @Test fun `le protocole saisi est respecte`() {
        assertEquals(listOf("http://192.168.0.2:9810"), serverUrlCandidates("Http://192.168.0.2:9810"))
        assertEquals(listOf("https://192.168.0.2:9810"), serverUrlCandidates("https://192.168.0.2:9810"))
        assertEquals(listOf("http://movviz.exemple.fr"), serverUrlCandidates("http://movviz.exemple.fr"))
    }

    @Test fun `une adresse Internet ne passe jamais en clair d'office`() {
        assertEquals(listOf("https://movviz.exemple.fr"), serverUrlCandidates("movviz.exemple.fr"))
        assertEquals(listOf("https://8.8.8.8:9810"), serverUrlCandidates("8.8.8.8:9810"))
    }

    @Test fun `une saisie invalide ne donne aucune adresse`() {
        for (bad in listOf("", "http://", "ftp://nas", "192.168.0.2:99999", "a@192.168.0.2", "nas?x=1", "nas:")) {
            assertEquals(bad, emptyList<String>(), serverUrlCandidates(bad))
        }
    }

    @Test fun `reseaux prives reconnus`() {
        for (h in listOf("10.0.0.5", "172.16.1.1", "172.31.1.1", "192.168.1.9", "100.100.1.1", "127.0.0.1", "nas", "nas.local", "fd00::1"))
            assertTrue(h, isLocalHost(h))
        for (h in listOf("172.32.1.1", "100.128.0.1", "192.169.0.1", "exemple.fr", "2001:db8::1", "10.exemple.fr"))
            assertFalse(h, isLocalHost(h))
    }
}
