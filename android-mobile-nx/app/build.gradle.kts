import java.util.Properties

// NX Mobile est le port direct de NX TV.  Il reste signé avec la même clé
// retail, mais possède son package et son asset de mise à jour propres.
val releasePropsFile = rootProject.file("keystore.properties")

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

// Source unique de vérité : package.json (version desktop). Les 4 APK
// suivent automatiquement la version desktop, sans valeur figée à maintenir
// dans chaque module. La CI garde la priorité via -PmovvizVersionCode /
// -PmovvizVersionName dérivés du tag Git (voir android-*-build.yml).
val desktopPackageJson = groovy.json.JsonSlurper().parse(rootProject.file("../package.json")) as Map<*, *>
val desktopVersionName: String = (project.findProperty("movvizVersionName") as String?)
    ?: desktopPackageJson["version"] as String
val desktopVersionCode: Int = (project.findProperty("movvizVersionCode") as String?)?.toIntOrNull()
    ?: desktopVersionName.split(".").let { parts -> parts[0].toInt() * 100000 + parts[1].toInt() * 1000 + parts[2].toInt() }

android {
    namespace = "com.movviz.nx.mobile"
    compileSdk = 36 // exigé par nextlib ; targetSdk reste à 35

    defaultConfig {
        // Variante expérimentale indépendante : elle s'installe à côté de
        // Movviz TV sans remplacer son APK, ses préférences ou ses données.
        applicationId = "com.movviz.nx.mobile"
        minSdk = 24 // Android TV / Fire TV coverage — la grande majorité des boîtiers en circulation
        targetSdk = 35
        // Dérivés du tag Git par la CI (voir android-tv-build.yml, propriétés
        // movvizVersionCode/movvizVersionName) pour rester synchronisés avec
        // les releases GitHub que UpdateManager.checkForUpdate() compare.
        // Avant ce correctif, ces deux valeurs étaient figées en dur : chaque
        // build restait étiqueté avec une ancienne valeur quel que soit le tag réellement
        // publié, donc checkForUpdate() se croyait perpétuellement en retard
        // et proposait/installait une "mise à jour" à chaque lancement, même
        // juste après l'avoir déjà installée — boucle infinie constatée.
        // Repli local (Android Studio sans CI) : version lue dans package.json
        // (version desktop) — les 4 APK suivent toujours le desktop.
        versionCode = desktopVersionCode
        versionName = desktopVersionName
        // Canal NX retail distinct : même clé de signature que TV classique,
        // mais asset GitHub et applicationId propres, donc jamais d'écrasement.
        buildConfigField("boolean", "AUTO_UPDATE", "true")
    }

    signingConfigs {
        if (releasePropsFile.exists()) {
            create("release") {
                val props = Properties().apply { releasePropsFile.inputStream().use { load(it) } }
                storeFile = file(props.getProperty("storeFile"))
                storePassword = props.getProperty("storePassword")
                keyAlias = props.getProperty("keyAlias")
                keyPassword = props.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // Compose TV/R8 still has an unresolved startup cast in this
            // application. Keep the release signed and optimized by the
            // Android toolchain, but do not shrink until the mapped crash
            // is fixed.
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (releasePropsFile.exists()) signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        // Expose versionName à Compose (BuildConfig.VERSION_NAME) — écran
        // Paramètres, section "À propos" : un seul point de vérité pour le
        // numéro de version plutôt qu'une chaîne dupliquée à la main.
        buildConfig = true
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    implementation(libs.core.ktx)
    implementation(libs.lifecycle.runtime.ktx)
    implementation(libs.lifecycle.viewmodel.compose)
    implementation(libs.activity.compose)

    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    debugImplementation(libs.compose.ui.tooling)
    implementation(libs.compose.ui.tooling.preview)
    implementation(libs.compose.material.icons.core)

    // Compose for TV — composants focus-first (TvLazyRow, Carousel, gestion
    // D-pad native) plutôt que le vieux Leanback (View-based, legacy).
    implementation(libs.tv.foundation)
    implementation(libs.tv.material)

    implementation(libs.navigation.compose)

    // Media3/ExoPlayer — décodage matériel, HDR, pistes audio/sous-titres :
    // un <video> web n'offre aucune de ces garanties sur boîtier TV.
    implementation(libs.media3.exoplayer)
    implementation(libs.media3.session)
    implementation(libs.media3.ui)
    implementation(libs.media3.common)
    implementation(libs.media3.datasource.okhttp)
    implementation(libs.media3.datasource)
    implementation(libs.media3.database)
    // HLS — nécessaire pour le repli transcodage serveur (/api/stream/{ratingKey}/transcode,
    // manifeste .m3u8) quand le direct-play échoue (codec non décodable nativement).
    implementation(libs.media3.exoplayer.hls)
    // DASH — repli audio/vidéo servi par le transcodage FFmpeg/Plex.
    implementation(libs.media3.exoplayer.dash)
    // Décodeur x265 logiciel (FFmpeg, GPL-3 comme Movviz) — voir SoftwareVideoFallback.kt.
    // Non transitive : sinon elle ferait monter Media3 en 1.11.
    implementation(libs.nextlib.media3ext) { isTransitive = false }

    implementation(libs.retrofit)
    implementation(libs.retrofit.converter.moshi)
    implementation(libs.okhttp)
    implementation(libs.okhttp.logging.interceptor)
    implementation(libs.moshi.kotlin)

    implementation(libs.coil.compose)
    implementation(libs.coil.svg)

    // Persistance légère : URL du serveur + préférences utilisateur (le
    // cookie de session, lui, vit dans le CookieJar OkHttp — voir ApiClient).
    implementation(libs.datastore.preferences)

    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.zxing.core)
    // Google Cast côté téléphone : écrans du réseau où se trouve le téléphone, même loin du serveur.
    implementation(libs.cast.framework)
    implementation(libs.mediarouter)
}
