# 2. Desarrollador 1 – Base de datos, backend y flujo de indexación

## 1. Qué te toca explicar y en qué orden

Eres quien abre la presentación porque explicas **lo primero que se
construyó**: la base de datos, luego el backend que la usa y al final el
primer flujo de n8n, que lleva los artículos de la base a Qdrant. Así
quedó el historial del repositorio:

1.  Configuración del proyecto (package.json, .env.example,
    src/config/).

2.  Base de datos (schema.sql y data.sql).

3.  Modelos (acceso a la base).

4.  Rutas, validaciones, controladores y servicios (la API completa).

5.  Endpoints para el frontend (catálogos) y los indicadores del
    dashboard.

6.  Flujo n8n **Indexación de artículos**.

**Idea central que debes dejar clara:** todo el sistema parte de la base
de datos. El backend es la única puerta para leer y escribir en ella
desde las páginas, y la indexación es la que prepara los artículos para
que la inteligencia artificial pueda buscarlos.

**Tus archivos** (todos dentro del repo del backend):

| Grupo                                     | Archivos                                                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Base de datos                             | src/database/schema.sql, src/database/data.sql, src/database/migration_articulo_verificado.sql                |
| Arranque y configuración                  | server.js, src/servidor.js, src/app.js, src/config/entorno.js, src/config/db.js, .env.example, package.json   |
| Capas de la API                           | src/routers/\*, src/validators/validaciones.js, src/controllers/\*, src/services/\*, src/models/\*            |
| Seguridad y errores                       | src/middlewares/autenticar.js, cors.js, limitarPeticiones.js, manejarErrores.js, src/utils/\*                 |
| Documentación y pruebas                   | src/docs/openapi.js, tests/\*                                                                                 |
| Flujo n8n                                 | n8n/IndexacionArticulos.json                                                                                  |
| Conexión con el frontend (solo mencionar) | frontend-sistema-incidentes/js/configuracionApi.js, clienteApi.js, adaptadorBackend.js, servidorDesarrollo.js |

## 2. Base de datos: tablas y relaciones

**Archivo principal: src/database/schema.sql.** Crea la base
sistema_incidentes y sus 8 tablas en un orden que respeta las
dependencias: primero las tablas que no dependen de nadie y después las
que apuntan a ellas con una llave foránea.

| Tabla                 | Guarda                                                                                                  | Depende de                          |
| --------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| usuario               | Personas del sistema (correo único).                                                                    | —                                   |
| categoria             | Tipos de incidente: Red, Software, Hardware, etc. (nombre único).                                       | —                                   |
| incidente             | La falla: título, descripción, prioridad, estado, fechas.                                               | categoria, usuario                  |
| articulo_conocimiento | Soluciones documentadas: título, problema, síntomas, causa, solución, estado y verificado.              | —                                   |
| consulta_ia           | La pregunta al asistente sobre un incidente y su estado (PENDIENTE, RESPONDIDA, SIN_RESULTADOS, ERROR). | incidente                           |
| respuesta_ia          | El texto que contestó el asistente.                                                                     | consulta_ia                         |
| fuente_respuesta      | Qué artículos se usaron y con qué similitud (0 a 1). Un artículo no se repite en la misma respuesta.    | respuesta_ia, articulo_conocimiento |
| calificacion          | Nota de 1 a 5 y comentario sobre una respuesta.                                                         | respuesta_ia                        |

**Cómo explicarlo:** sigue la cadena _incidente → consulta → respuesta →
fuentes y calificación_. Es el camino que recorre una pregunta al
asistente. Señala que las reglas viven en la propia base: CHECK impide
una similitud fuera de 0–1 o una nota fuera de 1–5, y UNIQUE impide
correos o categorías repetidas.

**data.sql** carga los datos de ejemplo: 10 usuarios, 6 categorías, 10
artículos (8 activos y verificados), 50 incidentes y algunas consultas
con respuesta. Gracias a él la demo tiene datos desde el primer minuto.

**migration_articulo_verificado.sql** agrega la columna verificado a
bases antiguas que no la tenían. Se puede ejecutar varias veces sin
dañar nada.

**Dato clave para la demo:** Docker ejecuta schema.sql y data.sql solo
la primera vez que se crea MySQL (lo indica docker-compose.yml).

## 3. Backend por capas: archivos y función

El backend está hecho con **Node.js y Express**. Cada petición pasa por
capas, y cada capa tiene un solo trabajo. Explícalo con este recorrido:
_router → validador → controlador → servicio → modelo → MySQL_.

### Arranque

| Archivo               | Qué hace                                                                                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| server.js             | Punto de entrada: carga el .env y llama a iniciar().                                                                                                                                                           |
| src/servidor.js       | Valida la configuración, prueba la conexión a MySQL y recién entonces abre el puerto 3000. Si algo falla, muestra un mensaje claro y se detiene.                                                               |
| src/config/entorno.js | Revisa las variables: DB_HOST, DB_USER, DB_NAME obligatorias, API_KEY de al menos 16 caracteres, puertos válidos, orígenes CORS válidos. Junta todos los errores en un solo mensaje.                           |
| src/config/db.js      | Crea el _pool_ de conexiones a MySQL (varias conexiones reutilizables) y trabaja todas las fechas en UTC.                                                                                                      |
| src/app.js            | Arma la aplicación: activa CORS, lee JSON, publica /api/v1/health, aplica el límite de peticiones, monta Swagger en /api-docs y conecta cada router. Al final pone la respuesta 404 y el manejador de errores. |

### Las cinco capas

| Capa          | Archivos                                                                                                | Trabajo                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Rutas         | incidentesRouter.js, articulosRouter.js, consultasIaRouter.js, catalogosRouter.js, indicadoresRouter.js | Dicen qué URL y qué método atiende cada función.                                                                                              |
| Validación    | validators/validaciones.js                                                                              | Rechaza datos mal escritos antes de tocar la base: prioridad inexistente, id no numérico, texto vacío o demasiado largo.                      |
| Controladores | controllers/\*Controller.js                                                                             | Reciben la petición, llaman al servicio y devuelven la respuesta con su código HTTP (200, 201, 404…).                                         |
| Servicios     | services/\*Service.js                                                                                   | La lógica: por ejemplo, consultasIaService comprueba que el incidente exista y agrupa consultas, respuestas y calificaciones en un historial. |
| Modelos       | models/\*Model.js                                                                                       | Las consultas SQL. Son los únicos que hablan con MySQL y siempre usan ? para que nadie pueda inyectar SQL.                                    |

### Endpoints principales (/api/v1)

| Recurso     | Lectura                                                                                                                                           | Escritura (requiere x-api-key)                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Incidentes  | GET /incidentes, GET /incidentes/:id                                                                                                              | POST /incidentes, PATCH /incidentes/:id/estado                           |
| Asistente   | GET /incidentes/:id/consultas-ia                                                                                                                  | POST /incidentes/:id/consultas-ia, POST /consultas-ia/:id/calificaciones |
| Artículos   | GET /articulos, GET /articulos/:id                                                                                                                | POST /articulos, PUT /articulos/:id, PATCH /articulos/:id/estado         |
| Catálogos   | GET /categorias, GET /usuarios                                                                                                                    | —                                                                        |
| Indicadores | GET /indicadores/:nombre (total-por-periodo, por-categoria, tendencia, tasa-resolucion, tiempo-promedio, categoria-mas-recurrente, por-prioridad) | —                                                                        |

### Seguridad y errores

- autenticar.js: toda escritura exige el encabezado x-api-key igual a la
  API_KEY; la compara de forma segura.

- cors.js: solo deja entrar a las páginas de los puertos 5500 y 5501.

- limitarPeticiones.js: pone un tope de peticiones por IP para evitar
  abusos.

- manejarErrores.js con utils/HttpError.js y utils/errores.js: convierte
  cualquier error en un JSON claro; nunca muestra detalles internos.

- utils/texto.js: limpia los textos antes de guardarlos.

- docs/openapi.js: la descripción de la API que muestra Swagger.

- tests/\*: pruebas automáticas (npm test) de rutas, validaciones, CORS,
  límite, conexión y configuración.

### Cómo lo usa el frontend

Las páginas no llaman directamente al puerto 3000. servidorDesarrollo.js
recibe /api/... en el puerto 5500, le agrega la API_KEY y lo reenvía al
backend. configuracionApi.js define la ruta base /api/v1, clienteApi.js
hace las peticiones y adaptadorBackend.js traduce los nombres de campos
del backend a los que usan las páginas.

## 4. Flujo n8n: Indexación de artículos

**Archivo:** n8n/IndexacionArticulos.json (en el entorno:
n8n/flujos/IndexacionArticulos.json). **Para qué sirve:** copia los
artículos útiles de MySQL a Qdrant, convertidos en vectores, para que
después el asistente pueda buscarlos por significado. Sin este flujo
Qdrant está vacío y el asistente no encuentra nada.

**Cómo se activa:** con una petición POST
http://localhost:5678/webhook/indexacion-articulos, el encabezado
x-token-secreto y un cuerpo como {"modo":"indexarTodos"}. También acepta
indexarSeleccionados y eliminarDelIndice con una lista de ids.

**Nodo por nodo:**

1.  **Webhook indexación**: recibe la petición.

2.  **Validar solicitud**: revisa el token y el modo. Si algo está mal
    responde 401 o 400.

3.  **Consultar artículos** (MySQL): lee los artículos de
    articulo_conocimiento.

4.  **Clasificar artículos**: separa los **elegibles** (ACTIVO y
    verificado = 1) de los que hay que **dar de baja**. Une título,
    problema, síntomas, causa y solución en un solo texto por artículo.

5.  **Consultar puntos existentes** (Qdrant): pregunta qué artículos ya
    están guardados.

6.  **Determinar operaciones**: cuenta cuáles son nuevos, cuáles se
    actualizan y cuáles se eliminan.

7.  **Generar embeddings de artículos** (modelo de embeddings por API,
    text-embedding-3-small con PROVEEDOR_MODELO_API_KEY): convierte cada
    texto en un vector de 1536 números.

8.  **Preparar puntos**: junta cada vector con su artículo (id, título,
    categoría, problema, solución, fecha).

9.  **Asegurar colección**: crea la colección articulosConocimiento si
    no existe, del tamaño del vector y con distancia coseno.

10. **Guardar puntos en Qdrant** y **Eliminar puntos del índice**.

11. **Armar respuesta** y **Responder**: devuelve {indexados,
    actualizados, eliminados}.

Si falla MySQL, el modelo de embeddings (por ejemplo, falta la API key)
o Qdrant, los nodos **Error de MySQL / embeddings / Qdrant** responden
502 con un mensaje claro en vez de quedarse colgados.

**Prueba en la demo:** probar-n8n.bat → en probar-n8n.log debe salir
indexados: 8. Son 8 y no 10 porque solo entran los artículos activos y
verificados.

## 5. Guion de explicación paso a paso

Tiempo sugerido: 8 a 10 minutos.

1.  **Presenta el problema (30 s).** "El sistema registra fallas de TI y
    ayuda a resolverlas con soluciones ya documentadas. Todo empieza en
    la base de datos."

2.  **Muestra schema.sql (2 min).** Recorre las 8 tablas con la cadena
    incidente → consulta → respuesta → fuentes y calificación. Señala
    una llave foránea y un CHECK.

3.  **Muestra los datos (1 min).** En MySQL Workbench o la terminal:
    SELECT COUNT(\*) FROM incidente; → 50. Di que salen de data.sql.

4.  **Explica el arranque (1 min).** server.js → servidor.js →
    entorno.js y db.js. Abre http://localhost:3000/api/v1/health.

5.  **Sigue una petición por las capas (2 min).** Toma POST /incidentes:
    router → validación → controlador → servicio → modelo → MySQL.
    Muestra cada archivo un momento.

6.  **Prueba en Swagger (1 min).** http://localhost:3000/api-docs → GET
    /incidentes. Luego intenta un POST sin clave y muestra el 401: así
    funciona autenticar.js.

7.  **Conexión con las páginas (1 min).** Abre http://localhost:5500 →
    Incidentes y crea uno. Explica que pasa por servidorDesarrollo.js,
    que agrega la clave.

8.  **Indexación (2 min).** Abre IndexacionArticulos.json en n8n (o en
    el editor) y recorre los nodos. Ejecuta probar-n8n.bat y muestra
    indexados: 8 y la colección en Qdrant.

9.  **Cierre y relevo (15 s).** "Ya tenemos los artículos convertidos en
    vectores dentro de Qdrant. Mi compañero explica cómo funciona esa
    tecnología y cómo se buscan."

**Preguntas probables:**

- _¿Por qué capas?_ Para que cada archivo tenga un solo trabajo y se
  pueda cambiar o probar sin romper lo demás.

- _¿Por qué una API key?_ Para que nadie pueda crear o cambiar datos sin
  permiso. La lectura queda abierta.

- _¿Por qué solo se indexan los verificados?_ Para que el asistente no
  recomiende soluciones que nadie revisó.
