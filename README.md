# Expediente Digital

Sistema web para digitalizar, clasificar, revisar, renombrar y resguardar documentos. Este repositorio contiene el **MVP completo en sus cinco fases**: autenticación, catálogos, expedientes, carga individual y masiva, OCR, clasificación, revisión humana, almacenamiento definitivo, auditoría y métricas.

## Arquitectura

- **Next.js 16 + TypeScript** con App Router.
- **Tailwind CSS 4** para estilos.
- **Route Handlers** REST en `app/api`.
- **MySQL + Sequelize** con migraciones y seeders de Sequelize CLI.
- Capas separadas en `src`: configuración, modelos, repositorios, servicios, middleware, validadores y utilidades.
- **Tesseract.js** con datos de idioma español incluidos localmente; no descarga modelos durante la operación.
- Extracción de texto embebido y rasterización OCR de PDF con `pdfjs-dist` y `@napi-rs/canvas`.
- Abstracciones `OCRProvider`, `DocumentClassifier`, `StorageProvider` y `FileNamingService`.
- Cola en memoria de un trabajador para que la carga responda sin esperar al OCR.
- Interfaz `ProcessingQueue` preparada para sustituir la cola local por Redis, BullMQ o RabbitMQ.
- Flujo de revisión humana con correcciones, aprobación/rechazo y trazabilidad del responsable.
- Nomenclatura definitiva por reglas configurables y control de colisiones mediante sufijos de versión.
- Dashboard operativo con tiempos de proceso, estados, clasificaciones frecuentes y actividad reciente.
- Bitácora administrativa con filtros, valores anterior/nuevo, usuario, documento, IP y resultado.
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

## API disponible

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
| GET | `/api/documents` | Autenticado | Listar y filtrar documentos |
| POST | `/api/documents/upload` | Autenticado | Carga individual y encolado |
| POST | `/api/documents/bulk-upload` | Autenticado | Carga de hasta 20 archivos |
| GET/PATCH | `/api/documents/:id` | Autenticado | Detalle y corrección de metadatos |
| POST | `/api/documents/:id/process` | Autenticado | Encolar procesamiento |
| POST | `/api/documents/:id/retry` | Autenticado | Reintentar un documento |
| GET | `/api/documents/:id/file` | Autenticado | Previsualizar o descargar el archivo |
| POST | `/api/documents/:id/approve` | Autenticado | Aprobar, renombrar y resguardar |
| POST | `/api/documents/:id/reject` | Autenticado | Rechazar con motivo trazable |
| DELETE | `/api/documents/:id` | Propietario/Admin | Eliminar documento y archivo |
| GET | `/api/audit-logs` | Administrador | Consultar y filtrar auditoría |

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

## Digitalización y controles de archivo

- Formatos admitidos: PDF, JPG, JPEG y PNG.
- Tamaño máximo configurable con `MAX_FILE_SIZE` (10 MB por defecto).
- Validación coordinada de extensión, MIME y firma binaria real.
- Nombres originales saneados; las rutas internas nunca se exponen al cliente.
- Hash SHA-256 para rechazar documentos duplicados.
- PDFs con texto embebido se procesan directamente; PDFs escaneados e imágenes usan OCR.
- Clasificación por palabras clave configurables y confianza combinada de 0 a 100.
- Extracción de nombre, apellidos, fecha, folio, expediente, matrícula, CURP, RFC e identificación.
- Los errores quedan registrados y pueden reintentarse desde la bandeja documental.
- Los metadatos pueden corregirse antes de aprobar; las correcciones quedan marcadas como humanas.
- La aprobación mueve el archivo a `processed/<expediente>/<carpeta_tipo>/` usando la regla de nombre activa.
- Si el nombre ya existe, se conserva el archivo previo y se genera una versión `_V2`, `_V3`, etc.
- Los documentos completados quedan bloqueados para evitar cambios posteriores al resguardo.
- Los operadores solo pueden consultar y modificar los documentos que cargaron; el administrador conserva visibilidad global.
- La carga masiva procesa cada archivo de forma independiente, muestra su avance y permite reintentar únicamente los fallidos.

El almacenamiento local vive en `storage/`, que está ignorado por Git. La interfaz
`StorageProvider` permite sustituirlo por S3, Google Drive, OneDrive u otro destino
sin cambiar los controladores HTTP.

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
- [x] Fase 3: carga individual/masiva, OCR, clasificación, extracción y reintentos.
- [x] Fase 4: revisión, corrección, aprobación/rechazo, renombrado y almacenamiento.
- [x] Fase 5: carga masiva con seguimiento, auditoría, dashboard, pruebas y documentación.

El MVP queda funcional de extremo a extremo. Para una operación distribuida de mayor escala, la interfaz de cola permite incorporar Redis/BullMQ o RabbitMQ sin modificar los controladores HTTP ni el procesamiento documental.
