#!/usr/bin/env bash
# Después de crear tu usuario en Postiz: cierra el registro para que nadie más pueda entrar.
set -euo pipefail
cd "$HOME/postiz"
sed -i "s/DISABLE_REGISTRATION: 'false'/DISABLE_REGISTRATION: 'true'/" docker-compose.yaml
sudo docker compose up -d
echo "✓ Registro cerrado."
