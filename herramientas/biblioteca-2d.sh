#!/usr/bin/env bash
# Baja paquetes 2D de dominio público (CC0) para la biblioteca 2D de la fábrica, desde OpenGameArt (enlaces directos).
# kenney.nl no deja bajar sin pasar por su página de donación; OpenGameArt tiene copias de muchos paquetes de Kenney.
set -u
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
C() { curl -sfL -A "$UA" "$@"; }
mkdir -p b2d && cd b2d
: > indice.txt
OGA="smoke-particle-assets background-elements city-mega-pack platformer-art-complete-pack-often-updated animal-pack isometric-city isometric-vehicles-1 isometric-buildings-1 isometric-landscape seamless-sky-backgrounds cloud-set svg-apartment 2d-pixel-city-pack lowpoly-nature-pack game-icons modular-character-pack physics-assets"
for id in $OGA; do
  pag=$(C "https://opengameart.org/content/$id") || { echo "✗ $id (sin página)" | tee -a indice.txt; continue; }
  urls=$(echo "$pag" | grep -oE 'https://opengameart\.org/sites/default/files/[^"]+\.(zip|svg|png|7z)' | sort -u)
  [ -z "$urls" ] && { echo "✗ $id (sin archivos)" | tee -a indice.txt; continue; }
  mkdir -p "oga-$id"; n=0
  for u in $urls; do C "$u" -o "oga-$id/$(basename "$u")" && n=$((n+1)); done
  (cd "oga-$id" && zip -qr "../oga-$id.zip" .) && echo "✓ oga-$id: $n archivo(s) $(du -sh oga-$id | cut -f1)" | tee -a indice.txt
done
ls -la
