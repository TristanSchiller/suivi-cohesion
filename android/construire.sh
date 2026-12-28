#!/usr/bin/env bash
# Fabrique l'APK à partir de app/. Outils (Ubuntu 24.04) : apt install aapt apksigner zipalign dalvik-exchange openjdk-17-jdk-headless zip
# Usage : CLE=chemin/cle.jks MOT_DE_PASSE=chemin/fichier android/construire.sh sortie.apk
# La clé ne va jamais dans le dépôt. Sans la même clé, une nouvelle version ne s'installe pas par-dessus l'ancienne.
set -euo pipefail
ici=$(cd "$(dirname "$0")" && pwd); sortie=$(realpath -m "$1"); t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
# Classes et ressources d'Android 13, prises sur Maven Central : l'aapt2 d'Ubuntu ne lit pas les plus récentes, et l'application n'en a pas besoin.
V=13-robolectric-9030017; SOMME=6f1de3639fb19379abaa68b9f29d10cd6653047f
android=${ANDROID_JAR:-${XDG_CACHE_HOME:-$HOME/.cache}/android-all-$V.jar}
if [ ! -f "$android" ]; then mkdir -p "$(dirname "$android")"; curl -fsSL -o "$android.tmp" "https://repo1.maven.org/maven2/org/robolectric/android-all/$V/android-all-$V.jar"; mv "$android.tmp" "$android"; fi
echo "$SOMME  $android" | sha1sum -c --quiet

# Numéro de version pris dans package.json : 1.1.1 donne aussi 10101, le nombre qu'Android compare pour accepter une mise à jour.
version=$(sed -n 's/.*"version": "\([0-9.]*\)".*/\1/p' "$ici/../package.json"); IFS=. read -r a b c <<< "$version"; code=$((a * 10000 + b * 100 + c))
# L'application web telle quelle, sans le service worker (tout est déjà dans l'APK) et avec pont.js chargé avant elle.
mkdir -p "$t/assets" "$t/gen" "$t/classes"
cp -r "$ici/../app" "$t/assets/app"; rm "$t/assets/app/sw.js"; cp "$ici/pont.js" "$t/assets/app/js/pont.js"
sed -i 's|<script type="module" src="js/app.js">|<script src="js/pont.js"></script>\n&|' "$t/assets/app/index.html"; grep -q 'js/pont.js' "$t/assets/app/index.html"

# Ressources, puis code Java traduit pour Android, le tout réuni dans l'APK.
aapt2 compile --dir "$ici/res" -o "$t/res.zip"
aapt2 link -o "$t/base.apk" -I "$android" --manifest "$ici/AndroidManifest.xml" --java "$t/gen" -A "$t/assets" --version-code "$code" --version-name "$version" "$t/res.zip"
javac -nowarn --release 8 -encoding UTF-8 -Xlint:-options -classpath "$android" -d "$t/classes" $(find "$ici/src" "$t/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$t/classes.dex" "$t/classes"
(cd "$t" && zip -q -X base.apk classes.dex)
# Alignement puis signature, dans cet ordre : modifier l'APK après la signature l'annulerait.
zipalign -f 4 "$t/base.apk" "$t/aligne.apk"
mkdir -p "$(dirname "$sortie")"
apksigner sign --ks "$CLE" --ks-pass "file:$MOT_DE_PASSE" --out "$t/signe.apk" "$t/aligne.apk"
apksigner verify "$t/signe.apk"; cp "$t/signe.apk" "$sortie"; echo "Version $version ($code) : $sortie"
