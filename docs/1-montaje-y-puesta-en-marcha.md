# 1. Montaje y puesta en marcha del Sistema de Incidentes

## 1. Qué es el proyecto y de dónde parte

El Sistema de Incidentes registra fallas de TI (por ejemplo "no conecta
la VPN"), las muestra en un tablero y usa un asistente con inteligencia
artificial que busca soluciones en una base de conocimiento. Todo corre
en tu computadora con Docker, en 6 contenedores que se comunican entre
sí; el modelo de inteligencia artificial lo consume n8n por internet con
una API key.

**Todo el proyecto parte de la base de datos.** Si la base no existe o
está vacía, nada más funciona: el backend no arranca, el tablero no
tiene datos y el asistente no tiene artículos para buscar.

| Archivo base               | Dónde está            | Para qué sirve                                                                                                   |
| -------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| schema.sql                 | backend/src/database/ | Crea la base sistema_incidentes y sus 8 tablas. Es el punto de partida de todo.                                  |
| data.sql                   | backend/src/database/ | Carga datos de ejemplo: 10 usuarios, 6 categorías, 10 artículos, 50 incidentes y algunas consultas al asistente. |
| docker-compose.yml         | sistema-incidentes/   | Dice qué contenedores existen, en qué puerto escucha cada uno y cómo se conectan.                                |
| .env                       | sistema-incidentes/   | Guarda las contraseñas y claves (MySQL, API del backend, Qdrant, n8n). No se sube a GitHub.                      |
| n8n/flujos/ y n8n/privado/ | sistema-incidentes/   | Los flujos de n8n que se importan y la credencial de MySQL que usan.                                             |
| conectar.bat               | sistema-incidentes/   | Script que levanta todo en orden y prueba cada conexión.                                                         |

**Las 8 tablas de la base de datos** (en el orden en que dependen unas
de otras):

1.  usuario y categoria: catálogos. Un incidente siempre tiene un
    responsable y una categoría.

2.  incidente: la falla reportada, con prioridad (BAJA a CRITICA) y
    estado (ABIERTO a CERRADO).

3.  articulo_conocimiento: soluciones documentadas. Solo las que están
    ACTIVO y verificado sirven al asistente.

4.  consulta_ia: la pregunta que se le hace al asistente sobre un
    incidente. Empieza en PENDIENTE.

5.  respuesta_ia: lo que contestó el asistente.

6.  fuente_respuesta: qué artículos usó para contestar y qué tan
    parecidos eran (similitud de 0 a 1).

7.  calificacion: la nota de 1 a 5 que el usuario le pone a una
    respuesta.

**Los servicios y sus puertos:**

| Servicio                    | Dirección en tu navegador                   | Qué hace                                                                                                                                |
| --------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| MySQL 8.4                   | localhost:3307                              | Guarda todos los datos.                                                                                                                 |
| Backend (Node.js + Express) | http://localhost:3000/api/v1/health         | La API: el único que lee y escribe en MySQL por pedido de las páginas.                                                                  |
| Swagger                     | http://localhost:3000/api-docs              | Documentación interactiva de la API.                                                                                                    |
| Frontend HTML               | http://localhost:5500                       | Las páginas principales del sistema.                                                                                                    |
| Frontend React              | http://localhost:5501                       | Una segunda interfaz que usa la misma API.                                                                                              |
| Qdrant                      | http://localhost:6333/dashboard             | Base de datos de vectores: guarda los artículos convertidos en números para buscarlos por significado.                                  |
| Modelo de embeddings (API)  | https://api.openai.com/v1 (fuera de Docker) | n8n lo llama para convertir textos en vectores (modelo text-embedding-3-small). Necesita PROVEEDOR_MODELO_API_KEY. Ya no se usa Ollama. |
| n8n                         | http://localhost:5678                       | Automatiza los flujos del asistente: indexar artículos, buscar y responder.                                                             |
|                             |                                             |                                                                                                                                         |

## 2. Requisitos e instalación

Necesitas Windows 10 u 11 con al menos 8 GB de RAM y unos 15 GB libres
en disco. No hace falta instalar Node.js ni MySQL: todo corre dentro de
Docker.

1.  **Instala Git** desde https://git-scm.com. Comprueba en una terminal
    (PowerShell o CMD): git --version.

2.  **Instala Docker Desktop** desde
    https://www.docker.com/products/docker-desktop. Durante la
    instalación deja marcada la opción de WSL 2.

3.  **Abre Docker Desktop** y espera a que abajo a la izquierda diga
    **Engine running**. Comprueba en la terminal: docker --version y
    docker compose version.

4.  **Crea la carpeta del entorno** y entra en ella:

> cd %USERPROFILE%  
> mkdir sistema-incidentes  
> cd sistema-incidentes

5.  **Clona los tres repositorios** desde la rama main:

> git clone -b main
> https://github.com/00edgar/backend-proyecto-sistema-incidentes.git
> backend  
> git clone -b main
> https://github.com/00edgar/frontend-sistema-incidentes.git  
> cd ..  
> git clone -b main
> https://github.com/00edgar/frontend-proyecto-sistema-incidentes.git  
> cd sistema-incidentes

El frontend React queda a un lado de sistema-incidentes porque
docker-compose.yml lo busca en ../frontend-proyecto-sistema-incidentes.

6.  **Copia los archivos del entorno** dentro de sistema-incidentes:
    docker-compose.yml, .env, infra/backend.Dockerfile, la carpeta n8n/
    (con flujos/ y privado/credenciales.json) y los scripts .bat. Estos
    archivos no están en GitHub porque llevan claves; pídelos al
    responsable del entorno.

7.  **Revisa el .env.** Debe tener estas claves con valor:
    MYSQL_ROOT_PASSWORD, MYSQL_USER, MYSQL_PASSWORD,
    MYSQL_DATABASE=sistema_incidentes, API_KEY (mínimo 16 caracteres),
    QDRANT_API_KEY, N8N_ENCRYPTION_KEY, N8N_TOKEN_SECRETO y
    PROVEEDOR_MODELO_URL_BASE=https://api.openai.com/v1,
    PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS=text-embedding-3-small y
    PROVEEDOR_MODELO_API_KEY (tu API key).

Al final la carpeta debe verse así:

C:\Users\\tu usuario\>\\  
├── frontend-proyecto-sistema-incidentes\\ (frontend React)  
└── sistema-incidentes\\  
├── backend\\ (repo backend: aquí están schema.sql y data.sql)  
├── frontend-sistema-incidentes\\ (repo frontend HTML)  
├── infra\backend.Dockerfile  
├── n8n\flujos\\ (IndexacionArticulos, BusquedaSemantica, AsistenciaRag)
y n8n\privado\\  
├── docker-compose.yml  
├── .env  
└── conectar.bat, iniciar.bat, estado.bat, detener.bat, probar-n8n.bat,
reconstruir-backend.bat,  
publicar-flujos.bat, importar-asistente.bat, diagnostico-n8n.bat

## 3. Montaje manual paso a paso

Todos los comandos se escriben en una terminal abierta **dentro de la
carpeta sistema-incidentes**. El orden importa: cada servicio necesita
que el anterior ya esté listo.

> **Atajo:** doble clic en conectar.bat hace los pasos 1 a 8 solo y deja
> el detalle en conectar.log. Aun así conviene saber hacerlo a mano para
> explicarlo y para corregir fallas.

### Paso 1. Levantar MySQL (la base de todo)

docker compose up -d mysql  
docker compose ps mysql

Espera hasta que la columna STATUS diga **healthy** (de 20 a 60 segundos
la primera vez). En ese primer arranque MySQL ejecuta solo schema.sql
(crea las 8 tablas) y luego data.sql (carga los datos de ejemplo).
**Esto pasa una sola vez**: si el volumen ya tiene datos, los archivos
no se vuelven a ejecutar.

Comprueba que hay datos:

docker compose exec mysql sh -c "mysql -u\$MYSQL_USER -p\$MYSQL_PASSWORD
sistema_incidentes -e 'SELECT COUNT(\*) FROM incidente'"

Debe responder **50**.

### Paso 2. Levantar Qdrant

docker compose up -d qdrant

Abre http://localhost:6333/dashboard y escribe el valor de
QDRANT_API_KEY del .env cuando lo pida. Al principio no hay colecciones:
la crea el flujo de indexación en el paso 7.

### Paso 3. Construir y levantar el backend

docker compose up -d --build backend

Abre http://localhost:3000/api/v1/health. Debe responder que el servicio
y la base están bien. Si da error, el backend no pudo entrar a MySQL:
revisa que MySQL esté healthy y que MYSQL_USER y MYSQL_PASSWORD del .env
sean los correctos.

### Paso 4. Levantar los dos frontends

docker compose up -d frontend  
docker compose up -d --build frontend-react

- http://localhost:5500 → páginas HTML. El servidor
  servidorDesarrollo.js reenvía cada llamada /api al backend y le agrega
  la API_KEY, así la clave nunca queda en el navegador.

- http://localhost:5501 → la versión React, servida por nginx, que
  también reenvía /api al backend.

Entra a **Incidentes** en el puerto 5500: deben aparecer los 50
incidentes.

### Paso 5. Configurar el modelo de embeddings (API key)

PROVEEDOR_MODELO_URL_BASE=https://api.openai.com/v1  
PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS=text-embedding-3-small  
PROVEEDOR_MODELO_API_KEY=\<tu API key\>

Abre el archivo .env con el Bloc de notas y deja esas tres líneas así
(la clave se crea en https://platform.openai.com/api-keys). No hay que
instalar ni descargar ningún modelo: n8n lo consume por internet. Sin la
clave no funcionan la indexación, la búsqueda ni el asistente. Si vienes
de la versión con Ollama, después de poner la clave ejecuta una sola vez
migrar-sin-ollama.bat: quita Ollama, borra la colección vieja de Qdrant
(sus vectores eran de otro tamaño) y vuelve a indexar.

### Paso 6. Levantar n8n e importar credencial y flujos

docker compose up -d n8n  
docker compose exec n8n n8n import:credentials
--input=/home/node/importar/privado/credenciales.json  
docker compose exec n8n n8n import:workflow --separate
--input=/home/node/importar/flujos  
docker compose exec n8n n8n publish:workflow --id=indexacionArticulos  
docker compose exec n8n n8n publish:workflow --id=busquedaSemantica  
docker compose exec n8n n8n publish:workflow --id=asistenciaRag  
docker compose restart n8n

Espera unos 40 segundos y verifica que los tres flujos están activos:

docker compose exec n8n n8n list:workflow --active=true

Deben salir indexacionArticulos, busquedaSemantica y asistenciaRag. Si
falta alguno, ejecuta publicar-flujos.bat (vuelve a publicar los tres y
reinicia n8n).

**Primera vez en n8n:** abre http://localhost:5678 y crea la cuenta de
propietario (correo y contraseña). Sirve para entrar al editor y ver los
flujos y sus ejecuciones; los flujos funcionan aunque no la crees.

### Paso 7. Indexar los artículos en Qdrant

Ejecuta probar-n8n.bat (doble clic) y abre probar-n8n.log. En la parte
**== indexar** debe salir algo como:

{"indexados":8,"actualizados":0,"eliminados":0} \[HTTP 200\]

Se indexan 8 artículos y no 10 porque solo entran los que están ACTIVO y
con verificado = 1. Después de esto el dashboard de Qdrant ya muestra la
colección articulosConocimiento.

### Paso 8. Probar la búsqueda semántica

En el mismo probar-n8n.log, la parte **== buscar** debe devolver
"estado":"Con resultados" y una lista de artículos ordenados por
similitud (el de VPN debe salir primero).

### Paso 9. Probar el asistente completo

1.  Abre http://localhost:5500/paginas/asistenteRag.html.

2.  Elige **\#22 VPN no conecta desde casa** y escribe: _¿Cómo soluciono
    que la VPN no conecte desde casa?_

3.  Pulsa **Consultar**. La consulta se guarda como PENDIENTE.

4.  En menos de 30 segundos el flujo **Asistencia RAG** la toma, busca
    en Qdrant y guarda la respuesta. Entra a **Historial**: la consulta
    aparece como RESPONDIDA, con la solución sugerida y los artículos
    usados.

### Si cambias el flujo del asistente

Después de editar n8n/flujos/AsistenciaRag.json, ejecuta
importar-asistente.bat: importa el flujo, lo publica, reinicia n8n y
deja en importar-asistente.log la lista de flujos activos.

## 4. Lo que ya está conectado y lo que falta

### Conectado y probado

| Conexión                                                             | Cómo se comprobó                                                                                                                                                 |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MySQL ← schema.sql + data.sql                                        | 50 incidentes, 10 artículos y 10 usuarios cargados.                                                                                                              |
| Backend → MySQL                                                      | /api/v1/health correcto y los 18 endpoints responden.                                                                                                            |
| Frontend HTML (5500) → backend                                       | Las 5 páginas cargan datos reales; el dashboard muestra los indicadores.                                                                                         |
| Frontend React (5501) → backend                                      | La app abre y lista los incidentes.                                                                                                                              |
| n8n → MySQL                                                          | Con la credencial mysqlIncidentes importada.                                                                                                                     |
| n8n → modelo de embeddings → Qdrant (indexación)                     | 8 artículos indexados en articulosConocimiento.                                                                                                                  |
| n8n → modelo de embeddings → Qdrant (búsqueda)                       | Devuelve artículos parecidos, por ejemplo VPN con similitud 0.77 (prueba hecha con Ollama; con el modelo por API los valores cambian y hay que repetirla).       |
| Asistente completo (página → backend → MySQL → n8n → Qdrant → MySQL) | La consulta 7 del incidente \#22 pasó de PENDIENTE a RESPONDIDA sola, con el artículo de VPN al 88 % (prueba hecha con Ollama; repetirla tras poner la API key). |

### Cómo se cerró el asistente

En el repositorio del backend el archivo n8n/AsistenciaRag.json estaba
**vacío** (solo tenía el nombre y el responsable). Por eso las consultas
se quedaban para siempre en PENDIENTE. Se construyó el flujo en
sistema-incidentes/n8n/flujos/AsistenciaRag.json **sin tocar el
backend**:

- Cada 15 segundos revisa si hay una consulta PENDIENTE en MySQL.

- Convierte la pregunta en vector con el modelo de embeddings y busca
  los artículos más parecidos en Qdrant.

- Arma la respuesta con la solución del artículo más parecido y lista
  los demás como relacionados.

- Guarda la respuesta en respuesta_ia, las fuentes en fuente_respuesta y
  cambia la consulta a RESPONDIDA (o SIN_RESULTADOS si nada se parece lo
  suficiente, o ERROR si falla el modelo de embeddings o Qdrant).

### Lo que falta o queda pendiente

1.  **Subir el flujo al repositorio.** AsistenciaRag.json y los otros
    dos flujos (ya sin Ollama) están en el PR \#20 del backend:
    https://github.com/00edgar/backend-proyecto-sistema-incidentes/pull/20.
    Falta aprobarlo y fusionarlo a dev y main para que queden en
    backend/n8n/AsistenciaRag.json.

2.  **Crear la cuenta de propietario de n8n** la primera vez que entres
    a http://localhost:5678 (solo para ver el editor).

3.  **El backend no avisa a n8n.** Por eso el asistente revisa cada 15
    segundos en lugar de responder al instante. Funciona, pero hay que
    esperar unos segundos y recargar.

4.  **El backend no muestra las fuentes.** Se guardan en
    fuente_respuesta, pero la API no las devuelve; en la página se ven
    dentro del texto de la respuesta ("Artículos relacionados").

5.  **Respuesta sin redacción con IA.** El asistente copia la solución
    del artículo más parecido. Para que la redacte un modelo de lenguaje
    habría que agregar un modelo de chat (por ejemplo gpt-4o-mini con la
    misma API key) y un nodo más en el flujo. Es opcional: la
    demostración funciona sin esto.

## 5. Guion de demostración 100 % funcional

Antes de presentar, corre conectar.bat (o los pasos 1 a 8) y confirma
que docker compose ps muestra los 6 servicios en **running**. La demo
dura unos 10 minutos y sigue el mismo orden en que se construyó el
proyecto.

| \#  | Qué mostrar                        | Dónde                                                                          | Qué debe verse                                                                     |
| --- | ---------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| 1   | La base de datos                   | MySQL Workbench o la terminal (localhost:3307)                                 | Las 8 tablas y los 50 incidentes.                                                  |
| 2   | La API funcionando                 | http://localhost:3000/api-docs                                                 | Swagger con todos los endpoints. Probar GET /incidentes.                           |
| 3   | Registrar un incidente             | http://localhost:5500 → **Incidentes** → Nuevo                                 | El incidente aparece en la lista con estado ABIERTO.                               |
| 4   | Cambiar su estado                  | Misma página, botón de estado                                                  | Pasa a EN_PROGRESO o RESUELTO.                                                     |
| 5   | Base de conocimiento               | **Base de conocimiento**                                                       | Los artículos con su estado y si están verificados.                                |
| 6   | Indexar en Qdrant                  | Doble clic en probar-n8n.bat y abrir probar-n8n.log                            | indexados: 8 y la colección en http://localhost:6333/dashboard.                    |
| 7   | Búsqueda semántica                 | El mismo probar-n8n.log, parte **== buscar**                                   | Artículos ordenados por similitud.                                                 |
| 8   | Preguntar al asistente             | **Asistente inteligente** → incidente \#22 → pregunta sobre la VPN → Consultar | La consulta queda PENDIENTE.                                                       |
| 9   | Ver la respuesta                   | Esperar 15–30 s y abrir **Historial** con el incidente \#22                    | RESPONDIDA, con la solución del artículo de VPN y los artículos relacionados.      |
| 10  | Calificar                          | En **Historial**, poner de 1 a 5 estrellas y un comentario                     | La calificación queda guardada debajo de la respuesta.                             |
| 11  | Dashboard                          | **Dashboard**                                                                  | Total de incidentes, por categoría, por prioridad, tendencia y tasa de resolución. |
| 12  | Ver el flujo por dentro (opcional) | http://localhost:5678 → **Asistencia RAG** → Executions                        | Cada ejecución con el recorrido por los nodos.                                     |
| 13  | Interfaz React (opcional)          | http://localhost:5501                                                          | La misma información con otra interfaz.                                            |

**Verificación final:** si los pasos 3, 6, 9 y 11 salen bien, están
probadas todas las conexiones: página → backend → MySQL → n8n → modelo
de embeddings → Qdrant → MySQL → página.

## 6. Solución de problemas

| Lo que ves                                            | Por qué pasa                                                                                            | Qué hacer                                                                                                                                                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| docker no se reconoce o "Docker no está en ejecución" | Docker Desktop está cerrado.                                                                            | Ábrelo y espera a **Engine running**.                                                                                                                                                         |
| El backend responde 503 o no arranca                  | No puede entrar a MySQL.                                                                                | docker compose ps mysql debe decir healthy. Revisa usuario y contraseña en .env. Luego reconstruir-backend.bat.                                                                               |
| La base está vacía o le faltan tablas                 | El volumen de MySQL se creó antes con otros archivos; schema.sql y data.sql solo corren la primera vez. | docker compose down, luego docker volume rm sistema-incidentes_mysql_datos y vuelve al paso 1. **Borra todos los datos.**                                                                     |
| El puerto 3307, 3000, 5500 o 5678 está ocupado        | Otro programa (XAMPP, otro MySQL) lo usa.                                                               | Ciérralo o cambia el puerto en .env (MYSQL_PUERTO_HOST, BACKEND_PUERTO_HOST, FRONTEND_PUERTO_HOST).                                                                                           |
| Las páginas cargan pero sin datos                     | El frontend no llega al backend o la API_KEY no coincide.                                               | Abre http://localhost:5500/api/v1/categorias: debe dar datos. Revisa API_KEY en .env y reinicia frontend.                                                                                     |
| Al indexar sale 401 "Token no autorizado"             | El encabezado x-token-secreto no coincide con N8N_TOKEN_SECRETO.                                        | Usa probar-n8n.bat, que lee el token del .env.                                                                                                                                                |
| Al indexar sale 404                                   | n8n aún no registró el webhook o el flujo no está publicado.                                            | Espera 30 s y repite. Si sigue, ejecuta publicar-flujos.bat.                                                                                                                                  |
| "El servicio de embeddings no está disponible"        | Falta la API key, es incorrecta, no tiene saldo o no hay internet.                                      | Revisa PROVEEDOR_MODELO_API_KEY en .env y que haya internet. Luego docker compose up -d n8n para que n8n tome la clave.                                                                       |
| Búsqueda: "La colección no existe"                    | Nunca se indexó.                                                                                        | Ejecuta primero la indexación (paso 7).                                                                                                                                                       |
| Qdrant dice "API Key is invalid"                      | Escribiste otra clave en el dashboard.                                                                  | Usa exactamente el valor de QDRANT_API_KEY del .env.                                                                                                                                          |
| La consulta se queda en PENDIENTE                     | El flujo Asistencia RAG no está activo o falló.                                                         | docker compose exec n8n n8n list:workflow --active=true debe mostrar asistenciaRag. Si no, publicar-flujos.bat. Para ver el error: docker compose logs --tail 50 n8n (o diagnostico-n8n.bat). |
| La consulta queda en ERROR                            | El modelo de embeddings o Qdrant no respondieron.                                                       | Revisa esos dos servicios y crea una consulta nueva.                                                                                                                                          |
| La consulta queda en SIN_RESULTADOS                   | Ningún artículo se parece al menos un 50 %.                                                             | Es correcto: falta un artículo sobre ese tema. Regístralo, márcalo verificado e indexa otra vez.                                                                                              |

**Frontend React (5501) no guarda cambios:** esa interfaz pide la clave
una vez. Abre la opción **Acceso** y escribe el valor de API_KEY del
.env; después ya puede crear y editar.

**Comandos útiles:** docker compose ps (estado), docker compose logs
--tail 50 \<servicio\> (errores), detener.bat (apaga todo sin borrar
datos), estado.bat (muestra el estado).
