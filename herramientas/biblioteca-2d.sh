#!/usr/bin/env bash
# Baja paquetes 2D gratis y de dominio público (CC0) para la biblioteca 2D de la fábrica.
# Corre en GitHub (la compu del sandbox no puede entrar a estos sitios). Cada paquete queda como <id>.zip + un índice.
set -u
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
C() { curl -sfL -A "$UA" "$@"; }
mkdir -p b2d && cd b2d
: > indice.txt
# Kenney (todo CC0): fondos, humo/partículas, vehículos, ciudad isométrica, caminos, etc.
KENNEY="background-elements-redux background-elements smoke-particles particle-pack pixel-vehicle-pack racing-pack road-textures isometric-city isometric-vehicles isometric-buildings isometric-landscape platformer-art-deluxe platformer-pack-redux animal-pack-redux toon-characters-1 shape-characters emotes-pack cursor-pack board-game-icons game-icons map-pack medieval-rts topdown-shooter tiny-town tiny-dungeon city-kit-commercial car-kit food-kit furniture-kit nature-kit holiday-kit space-kit pattern-pack"
for id in $KENNEY; do
  pag=$(C "https://kenney.nl/assets/$id") || { echo "✗ $id (sin página)" | tee -a indice.txt; continue; }
  dir=$(echo "$pag" | grep -oE "https://kenney\.nl/media/pages/assets/$id/[^/\"]+/" | head -1)
  [ -z "$dir" ] && { echo "✗ $id (sin carpeta)" | tee -a indice.txt; continue; }
  ok=
  for z in "kenney_$id.zip" "kenney_${id//-/}.zip" "kenney_${id//-/_}.zip" "kenney-$id.zip"; do
    C "$dir$z" -o "kenney-$id.zip" && unzip -tq "kenney-$id.zip" >/dev/null 2>&1 && { ok=1; break; }
  done
  [ -z "$ok" ] && { rm -f "kenney-$id.zip"; echo "✗ $id (zip no encontrado en $dir)" | tee -a indice.txt; continue; }
  echo "✓ kenney-$id $(du -h kenney-$id.zip | cut -f1) $(unzip -l kenney-$id.zip | tail -1 | awk '{print $2}') archivos" | tee -a indice.txt
done
# Open Doodles y Humaaans (CC0, Pablo Stanley)
for par in "open-doodles https://www.opendoodles.com/opendoodles.zip" "humaaans https://www.humaaans.com/humaaans.zip"; do
  set -- $par; C "$2" -o "$1.zip" && unzip -tq "$1.zip" >/dev/null 2>&1 && echo "✓ $1 $(du -h $1.zip | cut -f1)" | tee -a indice.txt || { rm -f "$1.zip"; echo "✗ $1" | tee -a indice.txt; }
done
ls -la
