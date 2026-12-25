# softvideo — x265 décodé par le processeur

Utilisé par Movviz NX Mobile quand la puce vidéo de l'appareil refuse un fichier x265
(10 bits, 4K ou HDR sur les tablettes d'entrée de gamme), pour éviter un transcodage.

## Contenu

- `src/main/java` : décodeur et rendu Media3, repris de
  [nextlib](https://github.com/anilbeesetti/nextlib) `v1.11.0-0.14.0` et modifiés.
  `DrainingDecoder` dérive de `SimpleDecoder` (Media3, licence Apache 2.0).
- `native/*.cpp` : couche JNI réécrite. Les images au-delà de 2560x1440 sont réduites
  de moitié et ramenées à 8 bits en une seule passe.
- `native/patches` : modifications apportées à FFmpeg.
- `src/main/jniLibs` : bibliothèques compilées avec `native/build.sh`.

## Licence et sources

GPL-3.0, comme Movviz (voir `LICENSE` à la racine). FFmpeg 9.0.1 est publié sur
<https://ffmpeg.org/releases/ffmpeg-9.0.1.tar.xz>
(SHA-256 `cf38e0e28c7e5605942c4a77755349b0145804a397af37eb1fb4c77cb237f635`).

## Recompiler

À refaire après toute modification de `native/` :

```sh
ANDROID_NDK_HOME=/chemin/ndk/27.3.13750724 \
FFMPEG_TARBALL=/chemin/ffmpeg-9.0.1.tar.xz \
bash softvideo/native/build.sh
```

Sans `nasm`, la version x86_64 est compilée sans assembleur : image identique, mais plus lente.
