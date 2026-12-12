#!/usr/bin/env bash
# Compila el APK del juego. Uso: android/compilar.sh [debug|release]
#
# Necesita un JDK 17 o superior (con javac) y el SDK de Android. Si JAVA_HOME no
# apunta a uno, se usa el JDK que Gradle tenga descargado en ~/.gradle/jdks.
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

if [ -z "${JAVA_HOME:-}" ] || [ ! -x "${JAVA_HOME}/bin/javac" ]; then
  for jdk in "$HOME"/.gradle/jdks/*/; do
    if [ -x "${jdk}bin/javac" ]; then
      export JAVA_HOME="${jdk%/}"
      break
    fi
  done
fi

if [ -z "${JAVA_HOME:-}" ] || [ ! -x "${JAVA_HOME}/bin/javac" ]; then
  echo "Hace falta un JDK 17 o superior con javac: define JAVA_HOME o instálalo." >&2
  exit 1
fi

variante="${1:-debug}"
case "$variante" in
  debug | release) ;;
  *) echo "Uso: $0 [debug|release]" >&2; exit 2 ;;
esac

./gradlew "assemble${variante^}"

apk="app/build/outputs/apk/$variante/app-$variante.apk"
if [ -f "$apk" ]; then
  echo
  echo "APK: $(pwd)/$apk"
fi
