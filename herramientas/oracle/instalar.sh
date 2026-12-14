#!/usr/bin/env bash
# Instala todo lo de la fábrica en una máquina de Oracle (Ubuntu 24.04) y la conecta a GitHub como "runner".
# Uso (dentro de la máquina):  curl -fsSL <este archivo> | bash -s -- <TOKEN_DEL_RUNNER> <nombre: turbo|fabrica>
# El TOKEN sale en GitHub → repo privado → Settings → Actions → Runners → New self-hosted runner (dura 1 hora).
# No guarda claves en ningún archivo del repo: el token solo sirve para registrar el runner una vez.
set -euo pipefail
TOKEN="${1:?Falta el token del runner}"
NOMBRE="${2:-turbo}"
REPO_URL="https://github.com/bustabolsas-crypto/proyectos-video-v2"

echo "== 1/5 Paquetes del sistema =="
sudo DEBIAN_FRONTEND=noninteractive apt-get update -y
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y git curl jq unzip ffmpeg fonts-noto-color-emoji tesseract-ocr \
  python3-pip python3-venv build-essential \
  libnss3 libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 \
  libxfixes3 libxrandr2 libgbm1 libasound2t64 libpango-1.0-0 libcairo2

echo "== 2/5 Node 22 =="
if ! command -v node >/dev/null || ! node -v | grep -q '^v22'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
node -v

echo "== 3/5 gh (para subir los videos a la bandeja) =="
if ! command -v gh >/dev/null; then
  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg 2>/dev/null
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list >/dev/null
  sudo apt-get update -y && sudo apt-get install -y gh
fi

echo "== 4/5 Runner de GitHub =="
ARCH=$(uname -m); case "$ARCH" in x86_64) RA=x64;; aarch64) RA=arm64;; *) echo "Arquitectura rara: $ARCH"; exit 1;; esac
VER=$(curl -fsSL https://api.github.com/repos/actions/runner/releases/latest | jq -r .tag_name | sed 's/^v//')
mkdir -p ~/runner && cd ~/runner
if [ ! -f config.sh ]; then
  curl -fsSL -o runner.tgz "https://github.com/actions/runner/releases/download/v${VER}/actions-runner-linux-${RA}-${VER}.tar.gz"
  tar xzf runner.tgz && rm runner.tgz
fi
./config.sh --unattended --replace --url "$REPO_URL" --token "$TOKEN" --name "$NOMBRE" --labels "$NOMBRE,oracle" --work _work

echo "== 5/5 Que arranque solo siempre =="
sudo ./svc.sh install "$USER"
sudo ./svc.sh start
# swap de 8 GB por si un render se pasa de memoria
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 8G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile >/dev/null && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi
echo ""
echo "✅ LISTO: la máquina '$NOMBRE' ya está conectada a GitHub y trabajando."
