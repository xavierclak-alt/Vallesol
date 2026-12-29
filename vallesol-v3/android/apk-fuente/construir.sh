#!/bin/bash
# Uso: ./construir.sh [salida.apk]   Empaqueta el index.html publicado (raíz del repo) en un APK firmado.
# Necesita el SDK de Android (build-tools y una plataforma), un JDK, y la clave en ~/.local/share/valletropolis (no va en el repo: sin ella no se puede actualizar la app instalada).
set -e; cd "$(dirname "$0")"; SAL="$(realpath -m "${1:-valletropolis.apk}")"; K=~/.local/share/valletropolis; SDK="${ANDROID_HOME:-$HOME/Android/Sdk}"
BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1); A=$(ls -d "$SDK"/platforms/* | sort -V | tail -1)/android.jar; R=../../..
V=$(tr -dc 0-9 < $R/version.json); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cp -r assets "$T/assets"; echo "$V" > "$T/assets/version.txt"; mkdir -p "$T/assets/www" "$T/cls"
sed 's/<link rel="manifest"[^>]*>//' $R/index.html > "$T/assets/www/index.html"
cp -r $R/musica "$T/assets/www/musica"
"$BT/aapt" package -f -0 mp3 -M AndroidManifest.xml -S res -A "$T/assets" -I "$A" --version-code "$V" --version-name "alpha-$V" --replace-version -F "$T/base.apk"
javac -nowarn --release 11 -cp "$A" -d "$T/cls" src/com/valletropolis/game/Main.java
"$BT/d8" --release --min-api 21 --lib "$A" --output "$T" $(find "$T/cls" -name '*.class')
jar --update --no-manifest --file "$T/base.apk" -C "$T" classes.dex; "$BT/zipalign" -f 4 "$T/base.apk" "$T/al.apk"
"$BT/apksigner" sign --ks $K/clave.jks --ks-pass file:$K/clave.txt --out "$SAL" "$T/al.apk"; rm -f "$SAL.idsig"
echo "versión $V -> $SAL"
