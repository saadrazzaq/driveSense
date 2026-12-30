# Two apps from one source: www is the Raize app with the real photos, www-cars the app for all other cars.
set -e; cd "$(dirname "$0")"; O="--bundle --minify --target=chrome61 --log-level=warning --legal-comments=none --loader:.jpg=dataurl --loader:.png=dataurl"
npx esbuild src/app.js $O --outfile=www/app.js --define:EDITION='"raize"' --alias:car-photos=./src/photos.js
mkdir -p www-cars; for f in www/*; do n=$(basename $f); case $n in app.js|cars|still-*) ;; *) cp $f www-cars/$n;; esac; done
npx esbuild src/app.js $O --outfile=www-cars/app.js --define:EDITION='"cars"' --alias:car-photos=./src/nophotos.js
# which car pictures are here; OWN: pictures the owner added himself
(cd www-cars/cars; O="${OWN-alto cultus mehran bolan every swift city corolla yaris vitz passo prius fortuner fit hrv vezel move picanto sportage elantra dayz alsvin mghs h6 tucson cuore civic brv rocky aqua}"; { printf 'HAVE=['; for f in *.js; do n=${f%.js}; [ $n = list ] || printf '"%s",' $n; done; printf '];OWNPICS="%s".split(" ")\n' "$O"; } > list.js); mkdir -p www/cars; echo > www/cars/list.js
