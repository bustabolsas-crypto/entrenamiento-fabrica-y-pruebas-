#!/usr/bin/env bash
# Pone las llaves de las apps de TikTok, Meta (Instagram/Facebook) y YouTube en Postiz. Te las pregunta una por una
# sin mostrarlas en pantalla. Deja en blanco las que todavía no tengas. NUNCA las pegues en el chat ni en GitHub.
set -euo pipefail
cd "$HOME/postiz"
LLAVES=(TIKTOK_CLIENT_ID TIKTOK_CLIENT_SECRET FACEBOOK_APP_ID FACEBOOK_APP_SECRET YOUTUBE_CLIENT_ID YOUTUBE_CLIENT_SECRET)
declare -A VAL
for k in "${LLAVES[@]}"; do
  read -r -s -p "$k (Enter para saltar): " v; echo
  VAL[$k]="$v"
done
python3 - <<PY
import re
p = 'docker-compose.yaml'
s = open(p).read()
vals = {$(for k in "${LLAVES[@]}"; do printf "'%s': '''%s''', " "$k" "${VAL[$k]//\'/}"; done)}
for k, v in vals.items():
    if v:
        s = re.sub(rf"{k}: '[^']*'", lambda m: f"{k}: '{v}'", s)
open(p, 'w').write(s)
PY
sudo docker compose up -d
echo "✓ Llaves puestas. En Postiz → Agregar canal ya deben salir las redes que llenaste."
