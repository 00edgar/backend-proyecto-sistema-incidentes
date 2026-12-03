# Flujos de n8n

| Archivo                    | Disparador                                   | Qué hace                                                                                         |
| -------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `IndexacionArticulos.json` | Webhook `POST /webhook/indexacion-articulos` | Lee los artículos `ACTIVO` y verificados de MySQL, genera sus embeddings y los guarda en Qdrant. |
| `BusquedaSemantica.json`   | Webhook `POST /webhook/busqueda-semantica`   | Genera el embedding de una descripción y devuelve los artículos más parecidos.                   |
| `AsistenciaRag.json`       | Cada 15 segundos                             | Responde las consultas `PENDIENTE` de `consulta_ia` y guarda respuesta, fuentes y estado.        |

Los webhooks exigen el encabezado `x-token-secreto` con el valor de `N8N_TOKEN_SECRETO`.
Los nodos MySQL usan la credencial `mysqlIncidentes` (host, base `sistema_incidentes`, usuario y contraseña).

## Modelo de embeddings

Los flujos llaman a una API de embeddings compatible con OpenAI (`POST <PROVEEDOR_MODELO_URL_BASE>/embeddings`).
No se usa Ollama ni ningún modelo local.

| Variable (entorno de n8n)                         | Valor por defecto                     | Uso                                  |
| ------------------------------------------------- | ------------------------------------- | ------------------------------------ |
| `PROVEEDOR_MODELO_URL_BASE`                       | `https://api.openai.com/v1`           | URL base del proveedor.              |
| `PROVEEDOR_MODELO_API_KEY`                        | (obligatoria)                         | API key del proveedor.               |
| `PROVEEDOR_MODELO_NOMBRE_EMBEDDINGS`              | `text-embedding-3-small`              | Modelo de embeddings.                |
| `QDRANT_URL`                                      | —                                     | Por ejemplo `http://qdrant:6333`.    |
| `QDRANT_API_KEY`                                  | vacío                                 | Se envía en el encabezado `api-key`. |
| `QDRANT_COLECCION`                                | `articulosConocimiento`               | Colección de Qdrant.                 |
| `UMBRAL_SIMILITUD`                                | `0.6` en búsqueda, `0.5` en asistente | Similitud mínima (0 a 1).            |
| `LIMITE_MINIMO_FUENTES` / `LIMITE_MAXIMO_FUENTES` | `3` / `5`                             | Cantidad de artículos devueltos.     |

Los flujos leen estas variables con `$env`, por lo que n8n necesita `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`.

**Si cambias de modelo**, borra la colección de Qdrant y vuelve a indexar: cada modelo produce vectores de otro tamaño
(`text-embedding-3-small` = 1536) y Qdrant rechaza los que no coinciden con la colección.

## Importar y activar

```
n8n import:workflow --separate --input=<carpeta con los .json>
n8n publish:workflow --id=indexacionArticulos
n8n publish:workflow --id=busquedaSemantica
n8n publish:workflow --id=asistenciaRag
```

Después reinicia n8n y ejecuta la indexación (`{"modo":"indexarTodos"}`) antes de buscar o usar el asistente.
