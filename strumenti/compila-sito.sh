#!/bin/sh
# Traduce il JSX del sito classico (sito/app.jsx) in JavaScript normale (sito/app.js),
# cosi' il telefono non deve farlo ogni volta che apre la pagina.
# Serve esbuild:  npx esbuild  (o installato a parte)
cd "$(dirname "$0")/.." || exit 1
ESB=${ESBUILD:-esbuild}
command -v "$ESB" >/dev/null 2>&1 || ESB="npx --yes esbuild"
$ESB sito/app.jsx --loader:.jsx=jsx --jsx=transform --target=es2018 --minify-whitespace --minify-syntax --legal-comments=none --outfile=sito/app.js
