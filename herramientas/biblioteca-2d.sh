#!/usr/bin/env bash
# Baja paquetes 2D gratis y de dominio público (CC0) para la biblioteca 2D de la fábrica.
# Corre en GitHub (la compu del sandbox no puede entrar a estos sitios). Cada paquete queda como <id>.zip + un índice.
set -u
mkdir -p b2d && cd b2d
: > indice.txt
# Kenney (todo CC0): fondos, humo/partículas, vehículos, ciudad isométrica, caminos, etc.
KENNEY="background-elements-redux background-elements smoke-particles particle-pack pixel-vehicle-pack racing-pack road-textures isometric-city isometric-vehicles isometric-buildings isometric-landscape platformer-art-deluxe platformer-pack-redux animal-pack-redux toon-characters-1 shape-characters emotes-pack cursor-pack board-game-icons game-icons map-pack medieval-rts topdown-shooter tiny-town tiny-dungeon city-kit-commercial car-kit food-kit furniture-kit nature-kit holiday-kit space-kit pattern-pack"
for id in $KENNEY; do
  pag=$(curl -sfL "https://kenney.nl/assets/$id") || { echo "✗ $id (sin página)" | tee -a indice.txt; continue; }
  url=$(echo "$pag" | grep -oE 'https://kenney\.nl/media/pages/assets/[^"]+\.zip' | head -1)
  [ -z "$url" ] && { echo "✗ $id (sin zip)" | tee -a indice.txt; continue; }
  curl -sfL "$url" -o "kenney-$id.zip" && echo "✓ kenney-$id $(du -h kenney-$id.zip | cut -f1) $(unzip -l kenney-$id.zip | tail -1 | awk '{print $2}') archivos" | tee -a indice.txt
done
# Open Doodles y Humaaans (CC0, Pablo Stanley)
for par in "open-doodles https://www.opendoodles.com/opendoodles.zip" "humaaans https://www.humaaans.com/humaaans.zip"; do
  set -- $par; curl -sfL "$2" -o "$1.zip" && unzip -tq "$1.zip" >/dev/null 2>&1 && echo "✓ $1 $(du -h $1.zip | cut -f1)" | tee -a indice.txt || { rm -f "$1.zip"; echo "✗ $1" | tee -a indice.txt; }
done
ls -la
