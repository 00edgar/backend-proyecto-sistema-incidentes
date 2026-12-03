# 3. Desarrollador 2 – Tecnología RAG y flujo de búsqueda semántica

## 1. Qué te toca explicar

Hablas en segundo lugar. Tu compañero ya mostró la base de datos, el
backend y cómo los artículos se guardan en Qdrant. Tú explicas **la
tecnología que permite buscar por significado** (RAG) y el segundo flujo
de n8n, **Búsqueda semántica**, que fue el siguiente en construirse.

**Idea central:** el sistema no busca palabras exactas. Convierte los
textos en números que representan su significado y compara esos números.
Así, "no puedo entrar a la VPN desde mi casa" encuentra el artículo
"Error de timeout al conectar a la VPN corporativa" aunque usen palabras
distintas.

**Tus archivos:**

| Grupo                               | Archivos                                                                                                                                                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Servicios RAG                       | Servicio qdrant de docker-compose.yml y el modelo de embeddings que n8n consume por API (sin Ollama)                                                                                                                          |
| Configuración RAG                   | Variables del servicio n8n en docker-compose.yml: PROVEEDOR_MODELO_URL_BASE, PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS, QDRANT_URL, QDRANT_API_KEY, QDRANT_COLECCION, UMBRAL_SIMILITUD, LIMITE_MINIMO_FUENTES, LIMITE_MAXIMO_FUENTES |
| Datos que alimentan el RAG          | Tabla articulo_conocimiento (campos estado y verificado)                                                                                                                                                                      |
| Flujo n8n                           | n8n/BusquedaSemantica.json (en el entorno: n8n/flujos/BusquedaSemantica.json)                                                                                                                                                 |
| Prueba                              | n8n/pruebas/buscar.json y la parte **== buscar** de probar-n8n.bat                                                                                                                                                            |
| Página relacionada (solo mencionar) | paginas/baseConocimiento.html, js/paginas/paginaBaseConocimiento.js, js/servicios/servicioArticulos.js                                                                                                                        |

## 2. Qué es RAG y sus piezas

**RAG** significa _Retrieval-Augmented Generation_: "generar una
respuesta apoyándose en información recuperada". En vez de dejar que una
IA invente, primero se buscan documentos confiables (nuestros artículos)
y la respuesta se arma con ellos. Por eso cada respuesta dice de qué
artículo salió.

| Pieza                      | Qué es, en simple                                                                                      | En el proyecto                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| **Embedding**              | Una lista de números que representa el significado de un texto. Textos parecidos dan listas parecidas. | Cada artículo y cada pregunta se convierten en una lista de 1536 números.                                                         |
| **API de embeddings**      | Un servicio en internet que recibe un texto y devuelve su embedding. n8n lo llama con una API key.     | OpenAI por defecto (https://api.openai.com/v1). No hay contenedor ni descarga: ya no se usa Ollama.                               |
| **text-embedding-3-small** | El modelo que crea los embeddings.                                                                     | n8n lo pide con POST \<PROVEEDOR_MODELO_URL_BASE\>/embeddings y el encabezado Authorization: Bearer \<PROVEEDOR_MODELO_API_KEY\>. |
| **Qdrant**                 | Base de datos de vectores: guarda embeddings y encuentra los más parecidos muy rápido.                 | Contenedor qdrant, puerto 6333, protegido con QDRANT_API_KEY.                                                                     |
| **Colección**              | Como una "tabla" de Qdrant. Cada fila (punto) es un vector más sus datos.                              | articulosConocimiento: el id es el id del artículo y guarda título, categoría, problema y solución.                               |
| **Similitud coseno**       | Mide qué tanto apuntan dos vectores en la misma dirección. Va de 0 (nada que ver) a 1 (igual).         | La colección se crea con distancia Cosine.                                                                                        |
| **Umbral**                 | El mínimo de similitud para aceptar un artículo.                                                       | UMBRAL_SIMILITUD = 0.5: por debajo del 50 % no se usa.                                                                            |
| **Límite de fuentes**      | Cuántos artículos se devuelven como máximo.                                                            | Entre 3 y 5 (LIMITE_MINIMO_FUENTES, LIMITE_MAXIMO_FUENTES).                                                                       |

**El ciclo completo en tres pasos:**

1.  **Indexar** (flujo de tu compañero): artículo → embedding → se
    guarda en Qdrant.

2.  **Buscar** (tu flujo): pregunta → embedding → Qdrant devuelve los
    artículos más parecidos.

3.  **Responder** (flujo del tercer compañero): con esos artículos se
    arma la respuesta y se guarda en MySQL.

**Por qué solo artículos activos y verificados:** si el RAG se alimenta
de soluciones no revisadas, recomendaría cosas incorrectas. La calidad
de la respuesta depende de la calidad de los artículos.

## 3. Archivos y configuración RAG

### docker-compose.yml: servicio qdrant y modelo por API

- Modelo de embeddings: **ya no hay contenedor de Ollama**. n8n llama
  por internet a una API compatible con OpenAI
  (https://api.openai.com/v1/embeddings) con la API key de
  PROVEEDOR_MODELO_API_KEY del .env. Si vienes de la versión con Ollama,
  migrar-sin-ollama.bat borra la colección vieja (vectores de otro
  tamaño) y vuelve a indexar.

- qdrant: imagen qdrant/qdrant. Guarda los vectores en el volumen
  qdrant_datos. La variable QDRANT\_\_SERVICE\_\_API_KEY obliga a mandar
  la clave en cada llamada (encabezado api-key).

### Variables que usan los flujos (servicio n8n)

| Variable                                      | Valor                          | Para qué                                                             |
| --------------------------------------------- | ------------------------------ | -------------------------------------------------------------------- |
| PROVEEDOR_MODELO_URL_BASE                     | https://api.openai.com/v1      | Dónde pedir los embeddings.                                          |
| PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS            | text-embedding-3-small         | Qué modelo usar.                                                     |
| PROVEEDOR_MODELO_API_KEY                      | (en .env, la pone cada equipo) | Clave del proveedor; sin ella fallan indexar, buscar y el asistente. |
| QDRANT_URL                                    | http://qdrant:6333             | Dónde está Qdrant dentro de Docker.                                  |
| QDRANT_API_KEY                                | (en .env)                      | Clave de Qdrant.                                                     |
| QDRANT_COLECCION                              | articulosConocimiento          | Nombre de la colección.                                              |
| UMBRAL_SIMILITUD                              | 0.5                            | Similitud mínima aceptada.                                           |
| LIMITE_MINIMO_FUENTES / LIMITE_MAXIMO_FUENTES | 3 / 5                          | Rango de artículos a devolver.                                       |

Los flujos las leen con \$env.NOMBRE. Por eso en el compose está
N8N_BLOCK_ENV_ACCESS_IN_NODE: "false". **Ventaja:** para cambiar de
modelo o de umbral no se toca el flujo, solo el .env.

**Importante:** el modelo de la indexación y el de la búsqueda deben ser
el mismo. Si se cambia el modelo, hay que borrar la colección e indexar
de nuevo, porque los vectores de modelos distintos no se pueden comparar
(y pueden tener otro tamaño).

### Página Base de conocimiento

baseConocimiento.html con paginaBaseConocimiento.js y
servicioArticulos.js muestra los artículos que vienen de GET
/api/v1/articulos, con su estado y si están verificados. Es la fuente de
verdad del RAG: lo que aquí está activo y verificado es lo que el
asistente puede usar después de indexar.

## 4. Flujo n8n: Búsqueda semántica

**Archivo:** n8n/BusquedaSemantica.json. **Para qué sirve:** recibe la
descripción de un problema y devuelve los artículos más parecidos con su
porcentaje de similitud.

**Cómo se activa:** POST
http://localhost:5678/webhook/busqueda-semantica con el encabezado
x-token-secreto y un cuerpo como {"descripcion":"La VPN no conecta desde
casa"}. Opcionalmente acepta umbralSimilitud (0 a 1) y limiteResultados
(3 a 5).

**Nodo por nodo:**

1.  **Webhook búsqueda**: recibe la petición.

2.  **Validar solicitud**: revisa el token, que la descripción no esté
    vacía, que el umbral esté entre 0 y 1 y el límite entre 3 y 5. Si
    no, responde 401 o 400.

3.  **Solicitud válida**: decide si seguir o responder el error.

4.  **Generar embedding de la consulta** (API de embeddings): convierte
    la descripción en un vector de 1536 números.

5.  **Buscar en Qdrant**: pide a la colección los puntos más parecidos,
    con limit = límite y score_threshold = umbral. Qdrant ya descarta
    los que no llegan al 50 %.

6.  **Armar respuesta**: ordena de mayor a menor similitud y devuelve
    id, título, categoría, similitud, problema y solución. Pone estado:
    "Con resultados" o "Sin resultados" (con el mensaje "No hay
    información suficiente").

7.  **Responder**: envía el JSON.

**Errores controlados:** si la API de embeddings falla o la API key no
sirve → "El servicio de embeddings no respondió. Revisar
PROVEEDOR_MODELO_API_KEY…" (502). Si la colección no existe → "Ejecutar
primero la indexación de artículos" (502).

**Resultado real del entorno:** con la descripción de prueba sobre la
VPN, el primer resultado fue el artículo de VPN (0.77 con el modelo
anterior). Con text-embedding-3-small los porcentajes cambian: repite la
prueba después de poner la API key y, si salen pocos resultados, baja
UMBRAL_SIMILITUD a 0.4 en el .env.

**Relación con el asistente:** el flujo Asistencia RAG hace estos mismos
pasos (embedding + búsqueda en Qdrant con el mismo umbral y límite),
pero en vez de responder por webhook guarda el resultado en MySQL.

## 5. Guion de explicación paso a paso

Tiempo sugerido: 7 a 9 minutos.

1.  **Conecta con lo anterior (20 s).** "Mi compañero dejó 8 artículos
    guardados en Qdrant como vectores. Ahora explico qué significa eso y
    cómo los buscamos."

2.  **Explica RAG con un ejemplo (1 min).** Una IA sola puede inventar;
    con RAG primero buscamos en nuestros artículos y respondemos con
    ellos. Por eso cada respuesta cita su fuente.

3.  **Explica el embedding (1 min).** Compara con coordenadas en un
    mapa: textos con significado parecido quedan cerca. Muestra que una
    frase se convierte en 1536 números.

4.  **Muestra el modelo (1 min).** En docker-compose.yml, las variables
    PROVEEDOR_MODELO_URL_BASE, PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS y
    PROVEEDOR_MODELO_API_KEY del servicio n8n. Explica que no hay modelo
    instalado: n8n lo consume por internet y cambiar de proveedor solo
    es cambiar esas variables.

5.  **Muestra Qdrant (1,5 min).** Abre http://localhost:6333/dashboard,
    entra a articulosConocimiento y abre un punto: tiene el vector y los
    datos del artículo. Explica similitud coseno y el umbral 0.5.

6.  **Recorre el flujo (2 min).** Abre Búsqueda semántica en n8n y sigue
    los nodos: validar → embedding → Qdrant → armar respuesta.

7.  **Pruébalo (1 min).** Ejecuta probar-n8n.bat y muestra en
    probar-n8n.log los artículos ordenados por similitud. Luego explica
    qué pasaría con una pregunta sin relación: "Sin resultados".

8.  **Cierre y relevo (15 s).** "Ya sabemos encontrar los artículos
    correctos. Mi compañero explica cómo n8n convierte eso en una
    respuesta automática para cada consulta."

**Preguntas probables:**

- _¿Por qué no buscar con LIKE en MySQL?_ Porque LIKE solo encuentra
  palabras iguales; el embedding encuentra frases con el mismo
  significado.

- _¿Por qué un umbral de 0.5?_ Es un punto medio: más alto deja
  preguntas sin respuesta, más bajo trae artículos que no tienen que
  ver. Se cambia en el .env sin tocar el flujo.

- _¿Qué pasa si agrego un artículo?_ Hay que marcarlo activo y
  verificado e indexar de nuevo; recién entonces el buscador lo
  encuentra.
