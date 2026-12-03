# 4. Desarrollador 3 – n8n y flujo del asistente RAG

## 1. Qué te toca explicar

Hablas al final porque explicas **lo último que se construyó y lo que
une todo**: la plataforma n8n (cómo está montada y cómo se cargan los
flujos) y el tercer flujo, **Asistencia RAG**, que toma cada pregunta
hecha en la página, busca la solución y deja la respuesta guardada.

**Idea central:** el usuario solo escribe una pregunta. n8n hace el
resto sin que nadie intervenga: revisa la base cada 15 segundos, busca
en Qdrant y guarda la respuesta con sus fuentes.

**Tus archivos:**

| Grupo                                 | Archivos                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Servicio n8n                          | Servicio n8n de docker-compose.yml                                                                                                                                                                                                                                                                                          |
| Flujos y credencial                   | n8n/flujos/ (los 3 flujos), n8n/privado/credenciales.json, n8n/pruebas/indexar.json, n8n/pruebas/buscar.json                                                                                                                                                                                                                |
| Tu flujo                              | n8n/flujos/AsistenciaRag.json (en el repo del backend va en n8n/AsistenciaRag.json, PR \#20)                                                                                                                                                                                                                                |
| Scripts                               | conectar.bat, publicar-flujos.bat, importar-asistente.bat, probar-n8n.bat, diagnostico-n8n.bat                                                                                                                                                                                                                              |
| Páginas relacionadas (solo mencionar) | paginas/asistenteRag.html, js/paginas/paginaAsistenteRag.js, js/servicios/servicioAsistenteInteligente.js, js/componentes/vistaRespuestaAsistente.js, paginas/historialYCalificacion.html, js/paginas/paginaHistorialYCalificacion.js, js/servicios/servicioHistorialYCalificacion.js, js/componentes/widgetCalificacion.js |

## 2. Qué es n8n y cómo está montado

**n8n** es una herramienta para automatizar tareas uniendo bloques
llamados **nodos**. Cada nodo hace una sola cosa (leer MySQL, llamar a
una URL, ejecutar un poco de código) y se conectan con flechas. A ese
dibujo se le llama **flujo**. Se ve y se edita en http://localhost:5678.

**Dos formas de iniciar un flujo:**

| Disparador                  | Cómo funciona                                                         | Quién lo usa                                                                    |
| --------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Webhook**                 | El flujo tiene una URL; arranca cuando alguien le manda una petición. | Indexación y Búsqueda semántica. Se protegen con el encabezado x-token-secreto. |
| **Programado** (_Schedule_) | Arranca solo cada cierto tiempo.                                      | Asistencia RAG, cada 15 segundos.                                               |

**Cómo está montado en Docker** (servicio n8n de docker-compose.yml):

- Imagen n8nio/n8n, puerto 5678.

- N8N_ENCRYPTION_KEY: cifra las credenciales guardadas. Si cambia, n8n
  no puede leer las credenciales viejas.

- Volumen n8n_datos: guarda flujos, credenciales y ejecuciones aunque se
  apague el contenedor.

- La carpeta ./n8n del entorno se monta como /home/node/importar (solo
  lectura): de ahí se importan flujos y credencial.

- Variables del RAG (QDRANT_URL, UMBRAL_SIMILITUD, etc.) y
  N8N_TOKEN_SECRETO. Los flujos las leen con \$env.

- Dentro de Docker, n8n llama a los otros servicios por su nombre:
  mysql:3306 y qdrant:6333. El modelo de embeddings **no es un
  contenedor**: n8n lo consume por internet (https://api.openai.com/v1,
  modelo text-embedding-3-small) con la API key
  PROVEEDOR_MODELO_API_KEY. Ya no se usa Ollama; migrar-sin-ollama.bat
  hace el cambio en un entorno viejo.

**Credencial:** mysqlIncidentes guarda cómo entrar a MySQL (host mysql,
base sistema_incidentes). Los nodos MySQL de los tres flujos la usan por
su id; así ninguna contraseña queda escrita dentro de los flujos.

**Importar y publicar por consola** (sin hacer clic en el editor):

n8n import:credentials
--input=/home/node/importar/privado/credenciales.json  
n8n import:workflow --separate --input=/home/node/importar/flujos  
n8n publish:workflow --id=asistenciaRag

_Publicar_ deja el flujo activo. Después se reinicia n8n para que
registre los webhooks y el disparador programado.

## 3. Archivos y configuración de n8n

| Archivo                             | Qué hace                                                                                                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| n8n/flujos/IndexacionArticulos.json | Flujo de indexación de artículos (lo explica el desarrollador 1).                                                                                                    |
| n8n/flujos/BusquedaSemantica.json   | Flujo de búsqueda semántica (lo explica el desarrollador 2).                                                                                                         |
| n8n/flujos/AsistenciaRag.json       | **Tu flujo.** Responde las consultas del asistente.                                                                                                                  |
| n8n/privado/credenciales.json       | La credencial mysqlIncidentes. Tiene la contraseña: no se sube a GitHub.                                                                                             |
| n8n/pruebas/indexar.json            | Cuerpo de prueba {"modo":"indexarTodos"}.                                                                                                                            |
| n8n/pruebas/buscar.json             | Cuerpo de prueba con una descripción sobre la VPN.                                                                                                                   |
| conectar.bat                        | Levanta todo; en su paso 6 importa la credencial y los 3 flujos, los publica, reinicia n8n y espera 30 s a que registre los webhooks. Luego prueba indexar y buscar. |
| publicar-flujos.bat                 | Vuelve a publicar los 3 flujos y reinicia n8n. Úsalo si un flujo aparece inactivo.                                                                                   |
| importar-asistente.bat              | Importa solo AsistenciaRag.json, lo publica, reinicia n8n y lista los flujos activos en importar-asistente.log.                                                      |
| probar-n8n.bat                      | Llama a los webhooks de indexación y búsqueda y guarda las respuestas en probar-n8n.log.                                                                             |
| diagnostico-n8n.bat                 | Guarda en diagnostico-n8n.log los últimos mensajes de n8n y el estado de las consultas y fuentes en MySQL.                                                           |

**Por qué las llamadas a Qdrant llevan el encabezado api-key:** Qdrant
está protegido con clave. Los flujos de n8n/flujos/ son los del repo con
ese encabezado agregado.

**Detalle técnico que vale la pena contar:** el nodo MySQL de n8n separa
los parámetros por comas. Como las respuestas tienen comas, el flujo
manda el texto codificado en **base64** y MySQL lo decodifica con
FROM_BASE64. Así la respuesta se guarda completa.

## 4. Flujo n8n: Asistencia RAG

**Archivo:** n8n/flujos/AsistenciaRag.json (id asistenciaRag). Cubre los
requisitos RF04 y RF05: responder consultas con fuentes y similitudes.
**Cómo se conecta con la página:** la página Asistente guarda la
pregunta con POST /api/v1/incidentes/:id/consultas-ia; el backend la
deja en consulta_ia con estado PENDIENTE. El flujo la recoge desde
MySQL, así que **no hubo que cambiar el backend**.

**Nodo por nodo:**

1.  **Cada 15 segundos** (programado): inicia el flujo.

2.  **Tomar consulta pendiente** (MySQL): busca la consulta PENDIENTE
    más antigua, junto con el título y la descripción de su incidente.
    Si no hay ninguna, el flujo termina ahí.

3.  **Generar embedding de la pregunta** (API de embeddings): une
    pregunta + título + descripción y la convierte en vector. Con más
    contexto, la búsqueda acierta más.

4.  **Buscar en Qdrant**: pide hasta 5 artículos con similitud de al
    menos 0.5.

5.  **Armar respuesta** (código):

    - Si no hay artículos → estado SIN_RESULTADOS y el mensaje "No hay
      información suficiente en la base de conocimiento…".

    - Si hay → estado RESPONDIDA y el texto: _Solución sugerida según el
      artículo "…" (similitud N %): …_ más la lista de artículos
      relacionados.

6.  **Guardar respuesta** (MySQL): inserta en respuesta_ia, solo si la
    consulta sigue PENDIENTE y aún no tiene respuesta (evita
    duplicados).

7.  **Guardar fuentes** (MySQL): inserta en fuente_respuesta cada
    artículo usado con su similitud.

8.  **Marcar consulta respondida** (MySQL): cambia el estado a
    RESPONDIDA o SIN_RESULTADOS.

9.  **Marcar consulta con error**: si la API de embeddings (por ejemplo,
    sin API key) o Qdrant fallan, la consulta pasa a ERROR y no se queda
    pendiente para siempre.

**Resultado real del entorno:** la consulta 7 del incidente \#22 ("¿Cómo
soluciono que la VPN no conecte desde casa?") pasó sola a RESPONDIDA,
con el artículo "Error de timeout al conectar a la VPN corporativa" al
88 % y cinco fuentes guardadas (0.88, 0.75, 0.67, 0.65, 0.63). Esa
prueba se hizo con el modelo anterior; con text-embedding-3-small los
porcentajes cambian, así que repítela después de poner la API key.

**Límites que debes mencionar con honestidad:**

- Revisa cada 15 segundos, así que la respuesta no es instantánea (el
  backend no avisa a n8n).

- La respuesta toma la solución del artículo más parecido; no la redacta
  un modelo de lenguaje. Agregar un modelo de chat sería la mejora
  siguiente.

- Las fuentes se guardan en la base, pero la API no las devuelve
  todavía; en la página se ven dentro del texto como "Artículos
  relacionados".

## 5. Guion de explicación paso a paso

Tiempo sugerido: 8 a 10 minutos.

1.  **Conecta con lo anterior (20 s).** "Ya tenemos los artículos en
    Qdrant y sabemos buscarlos. Falta que el sistema responda solo cada
    pregunta. Eso lo hace n8n."

2.  **Qué es n8n (1 min).** Abre http://localhost:5678 y muestra la
    lista con los 3 flujos activos. Explica nodo, flujo, webhook y
    disparador programado.

3.  **Cómo está montado (1,5 min).** En docker-compose.yml, el servicio
    n8n: puerto, volumen, carpeta montada, variables \$env. Muestra la
    credencial mysqlIncidentes sin abrir la contraseña.

4.  **Cómo se cargan los flujos (1 min).** Muestra el paso 6 de
    conectar.bat: importar, publicar, reiniciar. Menciona
    publicar-flujos.bat e importar-asistente.bat.

5.  **Recorre tu flujo (2,5 min).** Abre Asistencia RAG y sigue los 9
    nodos con la sección 4. Detente en **Armar respuesta** y en la rama
    de error.

6.  **Demostración en vivo (2 min).** En http://localhost:5500 →
    Asistente inteligente, elige el incidente \#22, pregunta por la VPN
    y pulsa Consultar. Muestra que queda PENDIENTE. Mientras esperas,
    abre en n8n la pestaña **Executions** de Asistencia RAG. A los 15–30
    s abre **Historial**: aparece RESPONDIDA con la solución y los
    artículos relacionados.

7.  **Cierra el ciclo (1 min).** Califica la respuesta con estrellas en
    Historial y abre el Dashboard. Resume el recorrido completo: página
    → backend → MySQL → n8n → API de embeddings → Qdrant → MySQL →
    página.

8.  **Mejoras futuras (30 s).** Que el backend avise a n8n por webhook
    (respuesta inmediata), mostrar las fuentes en la API y agregar un
    modelo de chat que redacte la respuesta.

**Preguntas probables:**

- _¿Por qué cada 15 segundos y no al instante?_ Para no modificar el
  backend: n8n revisa la base. Con un webhook desde el backend sería
  inmediato.

- _¿Qué pasa si se cae Qdrant?_ La consulta queda en ERROR y se puede
  volver a preguntar; nada se queda colgado.

- _¿Se puede responder dos veces la misma consulta?_ No: el flujo solo
  guarda si la consulta sigue PENDIENTE y no tiene respuesta.
