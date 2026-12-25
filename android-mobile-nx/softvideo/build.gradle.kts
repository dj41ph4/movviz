// Décodage x265 par le processeur, quand la puce de l'appareil refuse le fichier.
// Bibliothèques natives précompilées : voir README.md.
plugins {
    alias(libs.plugins.android.library)
}

android {
    namespace = "com.movviz.nx.softvideo"
    compileSdk = 35

    defaultConfig {
        minSdk = 24
        consumerProguardFiles("consumer-rules.pro")
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    implementation(libs.media3.exoplayer)
    implementation(libs.media3.common)
    implementation(libs.media3.decoder)
    implementation(libs.annotation)
}
