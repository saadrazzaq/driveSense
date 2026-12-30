# Two apps from one source: www is the Raize app with the real photos, www-cars the app for all other cars.
set -e; cd "$(dirname "$0")"; O="--bundle --minify --target=chrome61 --log-level=warning --legal-comments=none --loader:.jpg=dataurl --loader:.png=dataurl"
npx esbuild src/app.js $O --outfile=www/app.js --define:EDITION='"raize"' --alias:car-photos=./src/photos.js
mkdir -p www-cars; for f in www/*; do n=$(basename $f); case $n in app.js|still-*) ;; *) cp $f www-cars/$n;; esac; done
npx esbuild src/app.js $O --outfile=www-cars/app.js --define:EDITION='"cars"' --alias:car-photos=./src/nophotos.js
