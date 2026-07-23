# Expediente Digital

Sistema web para digitalizar, clasificar, revisar, renombrar y resguardar documentos. Este repositorio contiene las **Fases 1 y 2 funcionales**: base técnica, autenticación, usuarios, expedientes, tipos documentales y reglas configurables de nombres.

## Arquitectura

- **Next.js 16 + TypeScript** con App Router.
- **Tailwind CSS 4** para estilos.
- **Route Handlers** REST en `app/api`.
- **MySQL + Sequelize** con migraciones y seeders de Sequelize CLI.
- Capas separadas en `src`: configuración, modelos, repositorios, servicios, middleware, validadores y utilidades.
- JWT con access token de corta duración y refresh token rotatorio.
- Cookies `httpOnly`, `SameSite=Strict`; `Secure` se activa en producción.
- Refresh tokens almacenados únicamente como hash SHA-256.
- Contraseñas protegidas con bcrypt (12 rondas).

## Requisitos

- Node.js 22.13 o superior
- MySQL 8
- npm

## Instalación

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Copia y configura variables:

   ```bash
   copy .env.example .env
   ```

3. Crea la base:

   ```sql
   CREATE DATABASE expediente_digital
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```

4. Ejecuta migraciones y datos iniciales:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Inicia el proyecto:

   ```bash
   npm run dev
   ```

Abre `http://localhost:3000`.

También puedes ejecutar `scripts/setup.ps1` en Windows o `scripts/setup.sh` en macOS/Linux.

## Usuarios de desarrollo

Los usuarios iniciales se configuran únicamente mediante las variables locales
`DEMO_ADMIN_*` y `DEMO_OPERATOR_*`. No guardes credenciales reales en el
repositorio. El archivo `.env.local` está ignorado por Git.

## API disponible en Fase 1

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/auth/login` | Público, limitado | Iniciar sesión |
| POST | `/api/auth/refresh` | Refresh cookie | Rotar tokens |
| POST | `/api/auth/logout` | Sesión | Revocar sesión |
| GET | `/api/auth/me` | Autenticado | Usuario actual |
| GET | `/api/users` | Administrador | Listar usuarios |
| POST | `/api/users` | Administrador | Crear usuario |
| PATCH | `/api/users/:id` | Administrador | Activar/desactivar |
| GET/POST | `/api/cases` | Autenticado | Buscar y crear expedientes |
| GET/PATCH | `/api/cases/:id` | Autenticado | Consultar y actualizar expediente |
| GET/POST | `/api/document-types` | Autenticado/Admin | Listar y crear tipos |
| GET/PATCH | `/api/document-types/:id` | Autenticado/Admin | Consultar y actualizar tipos |
| GET/POST | `/api/naming-rules` | Autenticado/Admin | Listar y crear reglas |
| GET/PATCH | `/api/naming-rules/:id` | Autenticado/Admin | Consultar y actualizar reglas |
| POST | `/api/naming-rules/preview` | Autenticado | Generar vista previa segura |

Las respuestas siguen el formato:

```json
{ "success": true, "data": {} }
```

o:

```json
{
  "success": false,
  "error": { "code": "ERROR_CODE", "message": "Descripción" }
}
```

## Modelo de datos

La migración inicial crea:

- `roles`
- `users`
- `refresh_tokens`
- `document_types`
- `naming_rules`
- `cases`
- `documents`
- `document_extracted_fields`
- `document_processing_logs`
- `storage_destinations`
- `audit_logs`

Se usa borrado lógico en usuarios, documentos y tipos de documento.

## Verificación

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

La conexión real y la ejecución de migraciones requieren un servidor MySQL configurado en `.env`.

## Estado de fases

- [x] Fase 1: configuración, datos, migraciones, seeders, autenticación y usuarios.
- [x] Fase 2: expedientes, tipos de documento y reglas de nombres.
- [ ] Fase 3: carga, OCR, clasificación y extracción.
- [ ] Fase 4: revisión, aprobación, renombrado y almacenamiento.
- [ ] Fase 5: carga masiva, auditoría completa, métricas y cobertura integral.

La estructura ya incluye las tablas que utilizarán las siguientes fases, evitando una migración disruptiva del núcleo.
