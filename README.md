# Backend - Sistema de gestión de incidentes

API REST con Node.js, Express y MySQL. Usa las tablas de `src/database/schema.sql` y los datos de ejemplo de `src/database/data.sql`.

## Estructura

- `src/routers`: rutas, autenticación y validadores de cada endpoint.
- `src/controllers`: entrada HTTP y forma de la respuesta (`{ data }`, `{ data, pagination }`).
- `src/services`: reglas de aplicación y errores de dominio (`HttpError`).
- `src/models`: acceso a MySQL con consultas parametrizadas; devuelven filas.
- `src/validators`: validaciones de cuerpos, filtros, estados e IDs.
- `src/middlewares`: autenticación por API key, límite de peticiones y manejo centralizado de errores.
- `src/config/entorno.js`: validación de variables de entorno (se ejecuta al arrancar).
- `src/config/db.js`: pool de conexiones y verificación de conexión.
- `src/servidor.js`: arranque (valida configuración, comprueba MySQL y abre el puerto) y apagado ordenado.
- `src/docs/openapi.js`: contrato publicado por Swagger UI.
- `src/utils`: utilidades compartidas (`HttpError`, `limpiarTexto`, `describirError`).
- `tests`: pruebas de validadores, configuración, arranque, límite de peticiones y rutas HTTP (con la base de datos simulada).

## Dependencias

- `express`, `mysql2` y `dotenv`: servidor, driver de MySQL y configuración.
- `express-validator`: validación de parámetros de ruta.
- `express-rate-limit`: límite general de 100 peticiones por IP cada 15 minutos en `/api`.
- `swagger-ui-express`: documentación interactiva en `/api-docs`.
- Desarrollo: `eslint` y `prettier` para estilo y formato.

## Requisitos

- Node.js 20 o superior.
- MySQL 8.0 o superior.

## Inicio

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea la base de datos y las tablas. El script crea la base `sistema_incidentes` con `utf8mb4` y se puede ejecutar más de una vez:

   ```bash
   mysql -u root -p < src/database/schema.sql
   ```

3. (Opcional) Carga los datos de ejemplo. **Vacía las tablas antes de insertar**, así que úsalo solo en desarrollo:

   ```bash
   mysql -u root -p < src/database/data.sql
   ```

4. Copia `.env.example` a `.env` y completa los valores. `DB_NAME` debe ser `sistema_incidentes` y `API_KEY` debe tener al menos 16 caracteres:

   ```bash
   cp .env.example .env
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # genera una API_KEY
   ```

5. Arranca la API con `npm run dev` (recarga automática) o `npm start`. Al iniciar se valida la configuración, la conexión a MySQL y que el puerto esté libre; si algo falla, el proceso termina con código 1 y un mensaje claro.

6. Comprueba `GET http://localhost:3000/api/v1/health` (responde `200` si la base de datos contesta, `503` si no) y abre la documentación en `http://localhost:3000/api-docs`.

Si la base ya existía antes de agregar el atributo de verificación de artículos, ejecuta `src/database/migration_articulo_verificado.sql`; si la columna ya existe no hace cambios.

### Variables de entorno

| Variable              | Obligatoria | Descripción                                                                                                        |
| --------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------ |
| `PORT`                | No          | Puerto HTTP (por defecto `3000`).                                                                                  |
| `DB_HOST`             | Sí          | Host de MySQL.                                                                                                     |
| `DB_PORT`             | No          | Puerto de MySQL (por defecto `3306`).                                                                              |
| `DB_USER`             | Sí          | Usuario de MySQL.                                                                                                  |
| `DB_PASSWORD`         | No          | Contraseña de MySQL.                                                                                               |
| `DB_NAME`             | Sí          | Base de datos (`sistema_incidentes`).                                                                              |
| `DB_CONNECTION_LIMIT` | No          | Conexiones máximas del pool (por defecto `10`).                                                                    |
| `API_KEY`             | Sí          | Clave para las rutas de escritura; mínimo 16 caracteres.                                                           |
| `TRUST_PROXY`         | No          | Detrás de un balanceador: número de proxies de confianza (p. ej. `1`) o lista de IP/subredes. `true` no se acepta. |
| `RATE_LIMIT_MAX`      | No          | Peticiones permitidas por IP cada 15 minutos en `/api` (por defecto `100`). El health check no cuenta.             |
| `CORS_ORIGINS`        | No          | Orígenes web autorizados separados por comas, sin rutas (por ejemplo `http://localhost:5500`).                     |

`CORS_ORIGINS` compara orígenes exactos. El `.env.example` permite los dos hostnames locales del frontend; agrega explícitamente el origen del despliegue. CORS no sustituye la API key ni la autenticación.
## Autenticación

Las lecturas (`GET`) son públicas. Las operaciones de escritura (`POST`, `PUT`, `PATCH`) requieren el encabezado `x-api-key` con el valor de `API_KEY`; sin él responden `401`. Es una clave compartida para uso interno; si más adelante se necesitan usuarios con roles, se puede reemplazar el middleware `src/middlewares/autenticar.js` por autenticación con JWT sin tocar las rutas.

## Scripts

| Comando          | Uso                                             |
| ---------------- | ----------------------------------------------- |
| `npm start`      | Inicia la API.                                  |
| `npm run dev`    | Inicia la API con recarga automática.           |
| `npm test`       | Ejecuta las pruebas.                            |
| `npm run lint`   | Revisa el código con ESLint.                    |
| `npm run format` | Aplica el formato de Prettier.                  |
| `npm run check`  | Lint, verificación de formato y pruebas juntos. |

## Rutas

| Método  | Ruta                                              | Clave | Función                                             |
| ------- | ------------------------------------------------- | ----- | --------------------------------------------------- |
| `GET`   | `/api/v1/health`                                  | No    | Estado de la API y de la base de datos              |
| `GET`   | `/api/v1/categorias`                              | No    | Listar categorías (`id`, `nombre`, `descripcion`)   |
| `GET`   | `/api/v1/usuarios`                                | No    | Listar usuarios (`id`, `nombre`, `area`)            |
| `GET`   | `/api/v1/incidentes`                              | No    | Consultar y filtrar incidentes (paginado)           |
| `POST`  | `/api/v1/incidentes`                              | Sí    | Registrar incidente                                 |
| `GET`   | `/api/v1/incidentes/:id`                          | No    | Consultar un incidente                              |
| `PATCH` | `/api/v1/incidentes/:id/estado`                   | Sí    | Cambiar estado y fecha de resolución                |
| `GET`   | `/api/v1/incidentes/:incidenteId/consultas-ia`    | No    | Historial de preguntas, respuestas y calificaciones |
| `POST`  | `/api/v1/incidentes/:incidenteId/consultas-ia`    | Sí    | Registrar pregunta pendiente de IA                  |
| `GET`   | `/api/v1/articulos?estado=ACTIVO&verificado=true` | No    | Consultar artículos y filtrar                       |
| `POST`  | `/api/v1/articulos`                               | Sí    | Crear artículo técnico                              |
| `GET`   | `/api/v1/articulos/:id`                           | No    | Consultar artículo                                  |
| `PUT`   | `/api/v1/articulos/:id`                           | Sí    | Reemplazar datos del artículo                       |
| `PATCH` | `/api/v1/articulos/:id/estado`                    | Sí    | Cambiar `estado` y/o `verificado`                   |
| `POST`  | `/api/v1/consultas-ia/:consultaId/calificaciones` | Sí    | Calificar una respuesta de esa consulta             |
| `GET`   | `/api/v1/indicadores/:nombre`                     | No    | Consultar indicadores analíticos                    |

Los indicadores disponibles son `total-por-periodo`, `por-categoria`, `tendencia`, `tasa-resolucion`, `tiempo-promedio`, `categoria-mas-recurrente` y `por-prioridad`. Admiten filtros opcionales `desde`, `hasta`, `categoria_id` y `prioridad`; `total-por-periodo` agrupa por mes y `tendencia` por día. La tasa considera resueltos los estados `RESUELTO` y `CERRADO`; el tiempo promedio se expresa en horas.

```http
GET /api/v1/indicadores/por-categoria?desde=2026-11-01&hasta=2026-11-30
```

Los indicadores se entregan bajo la propiedad `data`; las métricas escalares devuelven un objeto y las agrupadas, un arreglo.

Filtros de `GET /api/v1/incidentes`: `estado`, `prioridad`, `categoria_id`, `usuario_id`, `desde` y `hasta` (`YYYY-MM-DD`, días en UTC, hasta 9998-12-31), `page` (por defecto 1) y `limit` (por defecto 20, máximo 100). La respuesta incluye la paginación:

```json
{
  "data": [{ "id": 12, "titulo": "No conecta la VPN", "estado": "ABIERTO" }],
  "pagination": { "page": 1, "limit": 20, "total": 50, "total_pages": 3 }
}
```

### Ejemplos

Crear incidente (`201 Created`):

```http
POST /api/v1/incidentes
Content-Type: application/json
x-api-key: <API_KEY>

{
  "titulo": "No conecta la VPN",
  "descripcion": "La conexión expira al iniciar sesión.",
  "categoria_id": 1,
  "prioridad": "ALTA",
  "usuario_id": 2
}
```

La prioridad predeterminada es `MEDIA` y el estado inicial predeterminado es `ABIERTO`; si se crea como `RESUELTO` o `CERRADO` se asigna `fecha_resolucion`. Los textos se guardan sin espacios al inicio ni al final. `titulo` admite hasta 180 caracteres y los campos largos (`descripcion`, `problema`, `sintomas`, `causa`, `solucion`, `pregunta`) hasta 65 535 bytes.

Actualizar estado (`200 OK`):

```http
PATCH /api/v1/incidentes/12/estado
Content-Type: application/json
x-api-key: <API_KEY>

{"estado": "RESUELTO"}
```

Al pasar a `RESUELTO` o `CERRADO` se asigna `fecha_resolucion`; al reabrir el incidente se limpia. Para una calificación:

```json
{ "respuesta_id": 4, "puntuacion": 5, "comentario": "La solución fue útil." }
```

`respuesta_id` debe corresponder a una respuesta de la consulta indicada en la URL.

`PATCH /api/v1/articulos/:id/estado` solo acepta `estado` y `verificado`; cualquier otra propiedad responde `400`. En las respuestas, `verificado` siempre es `true` o `false`.

## Fechas

La API trabaja en UTC: cada conexión fija `time_zone = '+00:00'` en MySQL y las fechas se devuelven en formato ISO con `Z` (por ejemplo `2026-10-19T08:20:04.000Z`). Los datos de ejemplo de `data.sql` también están en UTC. Convierte a la zona local en el cliente.

## Códigos HTTP y errores

- `200`: consulta o actualización completada.
- `201`: registro creado.
- `400`: datos inválidos, JSON mal formado, estado fuera del ENUM o relación inexistente.
- `401`: falta `x-api-key` o no es válida.
- `404`: incidente, artículo, ruta o respuesta/consulta no encontrada.
- `413`: cuerpo mayor a 1 MB.
- `429`: se superó el límite de peticiones.
- `500`: error inesperado; el detalle interno solo se registra en el servidor.
- `503`: la base de datos no responde (`/health`) o `API_KEY` no está configurada.

Los errores tienen la forma `{ "error": "mensaje" }`. Los de validación agregan `detalles`, con un elemento por cada problema:

```json
{
  "error": "Validación fallida.",
  "detalles": ["descripcion es obligatoria.", "usuario_id debe ser un entero positivo."]
}
```

Los estados válidos coinciden con los ENUM del esquema (`ABIERTO`, `EN_PROGRESO`, `RESUELTO`, `CERRADO`; prioridad `BAJA`, `MEDIA`, `ALTA`, `CRITICA`; artículos `ACTIVO`, `INACTIVO`). La puntuación es entera de 1 a 5. Las consultas SQL usan parámetros y los filtros dinámicos solo interpolan nombres de columnas y números de paginación definidos y validados por el servidor.
