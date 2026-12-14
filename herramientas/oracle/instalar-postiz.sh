#!/usr/bin/env bash
# Instala Postiz (publicador gratis, sin límites) en una compu de Oracle Cloud con Ubuntu, con HTTPS de verdad.
# Guía paso a paso: POSTIZ-ORACLE.md. Se corre UNA vez:
#
#   bash instalar-postiz.sh tu-nombre.duckdns.org TU_TOKEN_DE_DUCKDNS
#
# Qué hace: instala Docker, abre los puertos 80 y 443 del firewall de Ubuntu, baja el docker-compose oficial de Postiz,
# le pone contraseñas propias, le pone Caddy enfrente (certificado HTTPS gratis de Let's Encrypt, que piden TikTok, Meta y
# Google) y deja corriendo todo. Las llaves de las redes se ponen después con poner-llaves.sh (nunca en el chat).
set -euo pipefail

DOMINIO="${1:-}"
DUCK_TOKEN="${2:-}"
if [[ -z "$DOMINIO" || -z "$DUCK_TOKEN" ]]; then
  echo "Uso: bash instalar-postiz.sh tu-nombre.duckdns.org TU_TOKEN_DE_DUCKDNS"; exit 1
fi
CARPETA="$HOME/postiz"
SUB="${DOMINIO%%.duckdns.org}"

paso() { echo; echo "==> $*"; }

paso "1/7 Actualizando Ubuntu e instalando lo básico"
sudo apt-get update -y
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y curl git python3 iptables-persistent openssl

paso "2/7 Instalando Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
fi
sudo usermod -aG docker "$USER" || true

paso "3/7 Abriendo los puertos 80 y 443 en el firewall de Ubuntu (Oracle los trae cerrados)"
for p in 80 443; do
  sudo iptables -C INPUT -p tcp --dport $p -j ACCEPT 2>/dev/null || sudo iptables -I INPUT 6 -p tcp -m state --state NEW --dport $p -j ACCEPT
done
sudo netfilter-persistent save

paso "4/7 DuckDNS: que $DOMINIO apunte a esta compu (y se actualice cada 5 min)"
mkdir -p "$HOME/duckdns"
cat > "$HOME/duckdns/duck.sh" <<DUCK
#!/usr/bin/env bash
curl -s "https://www.duckdns.org/update?domains=$SUB&token=$DUCK_TOKEN&ip=" -o "$HOME/duckdns/duck.log"
DUCK
chmod 700 "$HOME/duckdns/duck.sh"
bash "$HOME/duckdns/duck.sh"
grep -q OK "$HOME/duckdns/duck.log" || { echo "DuckDNS no respondió OK: revisa el nombre y el token"; exit 1; }
# (sin tareas previas, "crontab -l" falla y con pipefail tumbaba el script sin avisar: error real 14 dic)
{ crontab -l 2>/dev/null | grep -v duckdns/duck.sh || true; echo "*/5 * * * * $HOME/duckdns/duck.sh >/dev/null 2>&1"; } | crontab -

paso "5/7 Bajando el docker-compose oficial de Postiz"
if [[ ! -d "$CARPETA" ]]; then git clone --depth 1 https://github.com/gitroomhq/postiz-docker-compose "$CARPETA"; fi
cd "$CARPETA"
JWT=$(openssl rand -hex 32)
PG=$(openssl rand -hex 16)
python3 - "$DOMINIO" "$JWT" "$PG" <<'PY'
import sys, re
dom, jwt, pg = sys.argv[1:4]
p = 'docker-compose.yaml'
s = open(p).read()
s = s.replace("MAIN_URL: 'http://localhost:4007'", f"MAIN_URL: 'https://{dom}'")
s = s.replace("FRONTEND_URL: 'http://localhost:4007'", f"FRONTEND_URL: 'https://{dom}'")
s = s.replace("NEXT_PUBLIC_BACKEND_URL: 'http://localhost:4007/api'", f"NEXT_PUBLIC_BACKEND_URL: 'https://{dom}/api'")
s = re.sub(r"JWT_SECRET: '[^']*'", f"JWT_SECRET: '{jwt}'", s)
# contraseña propia para la base de datos de Postiz (la del ejemplo la conoce todo el mundo)
s = s.replace('postiz-user:postiz-password@', f'postiz-user:{pg}@').replace('POSTGRES_PASSWORD: postiz-password', f'POSTGRES_PASSWORD: {pg}')
# el puerto 4007 solo hacia adentro: desde afuera se entra por Caddy (HTTPS)
s = s.replace('- "4007:5000"', '- "127.0.0.1:4007:5000"')
open(p, 'w').write(s)
PY
cat > Caddyfile <<CADDY
$DOMINIO {
  encode gzip
  reverse_proxy postiz:5000
}
CADDY
cat > docker-compose.override.yaml <<'OVR'
services:
  caddy:
    image: caddy:2
    container_name: postiz-caddy
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy-data:/data
      - caddy-config:/config
    networks:
      - postiz-network
    depends_on:
      - postiz
volumes:
  caddy-data:
  caddy-config:
OVR

paso "6/7 Revisando que las imágenes existan para el procesador de esta compu ($(uname -m))"
if [[ "$(uname -m)" == "aarch64" ]]; then
  if ! sudo docker manifest inspect ghcr.io/gitroomhq/postiz-app:latest 2>/dev/null | grep -q arm64; then
    echo "OJO: la imagen oficial de Postiz no trae versión ARM. Pásale este mensaje a Claude (hay que usar otra imagen o una compu AMD)."; exit 1
  fi
fi

paso "7/7 Arrancando Postiz (la primera vez tarda 3 a 6 minutos)"
sudo docker compose up -d
for i in $(seq 1 60); do
  if curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4007/ | grep -qE '^(2|3)'; then break; fi
  sleep 10
done
echo
echo "✓ Listo. Abre https://$DOMINIO y crea tu usuario (el primero que se registra es el dueño)."
echo "  Después corre:  bash $(dirname "$0")/cerrar-registro.sh   (para que nadie más se pueda registrar)"
echo "  Y para las llaves de TikTok, Meta y YouTube:  bash $(dirname "$0")/poner-llaves.sh"
