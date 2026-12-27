#!/bin/bash
# Prepara la carpeta que se sube al hosting: index.html (con el puente de descarga) + version.json con el mismo número que lleva el APK.
set -e; cd "$(dirname "$0")"; mkdir -p publicar
cp assets/www/index.html publicar/index.html; echo "{\"v\": $(( $(date +%s) / 60 ))}" > publicar/version.json; echo "listo: sube publicar/ a tu hosting"
