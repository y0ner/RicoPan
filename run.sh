#!/usr/bin/env bash
# Atajos de RicoPan.
#   ./run.sh web        servidor de desarrollo (http://localhost:5173)
#   ./run.sh test       pruebas (Vitest) y lint (oxlint)
#   ./run.sh apk        APK release firmada (android/key.properties) en dist-apk/
#   ./run.sh apk-debug  APK debug
#   ./run.sh install    instala la APK release en el celular conectado (adb)
set -euo pipefail
cd "$(dirname "$0")"

# Capacitor 8 compila con Java 21. Si JAVA_HOME no es 21, se usa el JDK que
# Gradle descarga solo (foojay) en ~/.gradle/jdks.
java21() {
  if [ -n "${JAVA_HOME:-}" ] && "$JAVA_HOME/bin/java" -version 2>&1 | grep -q '"21\.'; then
    return
  fi
  local j
  j="$(ls -d "$HOME"/.gradle/jdks/*21*/ 2>/dev/null | grep -v lock | head -1 || true)"
  if [ -z "$j" ]; then
    echo "Falta un JDK 21. Ejecuta una vez: (cd android && ./gradlew --version) o instala openjdk-21-jdk." >&2
    exit 1
  fi
  export JAVA_HOME="${j%/}"
}

android_build() {
  local tarea="$1"
  java21
  export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
  [ -f android/local.properties ] || echo "sdk.dir=$ANDROID_HOME" > android/local.properties
  npm run build
  npx cap sync android
  (cd android && ./gradlew "$tarea")
}

version() { node -p "require('./package.json').version"; }

case "${1:-}" in
  web) npm run dev ;;
  test) npx vitest run && npm run lint ;;
  apk)
    android_build assembleRelease
    mkdir -p dist-apk
    cp android/app/build/outputs/apk/release/app-release.apk "dist-apk/ricopan-v$(version).apk"
    echo "APK: dist-apk/ricopan-v$(version).apk"
    ;;
  apk-debug) android_build assembleDebug ;;
  install) adb install -r "dist-apk/ricopan-v$(version).apk" ;;
  *) sed -n '2,7p' "$0" | sed 's/^# //'; exit 1 ;;
esac
