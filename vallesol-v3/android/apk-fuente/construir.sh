#!/bin/bash
# Uso: ./construir.sh [URL_DE_ACTUALIZACION]   (Ubuntu: apt install aapt apksigner android-sdk-platform-23 dalvik-exchange zipalign)
# Antes: python3 ../../build.py ../apk-fuente/assets/www/index.html y quitar el <link rel=manifest> (ver LEEME).
# Sin URL = APK sin actualización automática. Con URL: debe servir version.json y index.html (ver publicar-actualizacion.sh).
set -e; cd "$(dirname "$0")"; A=/usr/lib/android-sdk/platforms/android-23/android.jar
V=$(( $(date +%s) / 60 )); echo $V > assets/version.txt; echo -n "${1:-}" > assets/update-url.txt
rm -rf out; mkdir -p out/cls out/gen
aapt package -f -m -J out/gen -M AndroidManifest.xml -S res -A assets -I $A -F out/base.apk
javac --release 8 -cp $A -d out/cls src/com/vallesol/game/Main.java
(cd out && dalvik-exchange --dex --output=classes.dex cls && zip -q -j base.apk classes.dex && zipalign -f 4 base.apk aligned.apk)
apksigner sign --ks clave-debug.jks --ks-pass pass:android --key-pass pass:android --out vallesol.apk out/aligned.apk
echo "versión $V -> vallesol.apk"
