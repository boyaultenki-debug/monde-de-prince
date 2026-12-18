#!/bin/sh
# Met le jeu en ligne sur GitHub Pages : construit dist/ puis l'envoie sur la branche gh-pages.
#   sh outils/deployer.sh
set -e
cd "$(dirname "$0")/.."
npm run build
URL=$(git remote get-url origin)
cd dist
touch .nojekyll
rm -rf .git
git init -q
git checkout -q -b gh-pages
git add -A
git -c user.name="Enki" commit -q -m "Mise en ligne $(date '+%Y-%m-%d %H:%M')"
git push -q -f "$URL" gh-pages
rm -rf .git
echo "En ligne dans une minute : https://boyaultenki-debug.github.io/monde-de-prince/"
