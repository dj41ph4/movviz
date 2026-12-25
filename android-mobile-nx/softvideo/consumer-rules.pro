# Champs et méthodes lus par leur nom depuis le code natif.
-keepclasseswithmembernames class * { native <methods>; }
-keep class androidx.media3.decoder.VideoDecoderOutputBuffer { *; }
