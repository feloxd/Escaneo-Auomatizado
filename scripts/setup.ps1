$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath ".env")) {
  Copy-Item -LiteralPath ".env.example" -Destination ".env"
  Write-Output "Se creó .env desde .env.example. Completa las claves y credenciales de MySQL."
}

npm.cmd install
Write-Output "Dependencias instaladas."
Write-Output "Después de crear la base MySQL ejecuta: npm run db:migrate; npm run db:seed"
