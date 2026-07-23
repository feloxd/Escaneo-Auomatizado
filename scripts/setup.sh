#!/usr/bin/env sh
set -eu

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Se creó .env desde .env.example. Completa las claves y credenciales de MySQL."
fi

npm install
echo "Dependencias instaladas."
echo "Después de crear la base MySQL ejecuta: npm run db:migrate && npm run db:seed"
