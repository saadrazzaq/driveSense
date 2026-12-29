set -e; npx esbuild src/app.js --bundle --minify --outfile=www/app.js --target=chrome61 --log-level=warning --legal-comments=none --loader:.jpg=dataurl --loader:.png=dataurl
