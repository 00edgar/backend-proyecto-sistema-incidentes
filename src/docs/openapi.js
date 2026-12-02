import { BYTES_MAXIMOS_TEXT, ESTADOS_ARTICULO, ESTADOS_INCIDENTE, PRIORIDADES } from '../validators/validaciones.js';

const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` });
const json = (schema) => ({ 'application/json': { schema } });
const conData = (schema) => json({ type: 'object', properties: { data: schema } });
const exito = (descripcion, schema) => ({ description: descripcion, content: conData(schema) });
const error = (descripcion) => ({ description: descripcion, content: json(ref('Error')) });

const idEnRuta = (nombre) => ({ in: 'path', name: nombre, required: true, schema: { type: 'integer', minimum: 1 } });
const cuerpoJson = (schema) => ({ required: true, content: json(schema) });
const textoLargo = (descripcion) => ({
  type: 'string',
  description: `${descripcion} Máximo ${BYTES_MAXIMOS_TEXT} bytes (UTF-8).`,
});

/** Respuestas que puede dar cualquier ruta de /api. */
const respuestasComunes = {
  429: error('Se superó el límite de peticiones.'),
  500: error('Error interno del servidor.'),
};

const respuestasLectura = { ...respuestasComunes };
const respuestasLecturaPorId = { 400: error('Id inválido.'), 404: error('No encontrado.'), ...respuestasComunes };

/** Respuestas de las rutas protegidas con API key. */
const respuestasEscritura = {
  400: error('Datos inválidos, JSON mal formado o relación inexistente.'),
  401: error('Falta el encabezado x-api-key o no es válido.'),
  413: error('El cuerpo excede 1 MB.'),
  ...respuestasComunes,
  503: error('La autenticación no está configurada en el servidor.'),
};

const seguridad = [{ ApiKey: [] }];

const articuloEntrada = {
  type: 'object',
  required: ['titulo', 'problema', 'sintomas', 'causa', 'solucion'],
  properties: {
    titulo: { type: 'string', maxLength: 200 },
    problema: textoLargo('Problema.'),
    sintomas: textoLargo('Síntomas.'),
    causa: textoLargo('Causa.'),
    solucion: textoLargo('Solución.'),
    estado: { type: 'string', enum: ESTADOS_ARTICULO, default: 'ACTIVO' },
    verificado: { type: 'boolean', default: false },
  },
};

const fecha = { type: 'string', format: 'date-time' };

const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'API de gestión de incidentes',
    version: '1.0.0',
    description:
      'Endpoints de incidentes, artículos técnicos e historial de consultas IA. ' +
      'Las operaciones de escritura requieren el encabezado x-api-key. ' +
      'Los textos se guardan sin espacios al inicio ni al final. ' +
      'Todas las fechas están en UTC; los filtros desde/hasta se interpretan como días UTC.',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: {
      ApiKey: { type: 'apiKey', in: 'header', name: 'x-api-key' },
    },
    schemas: {
      Error: {
        type: 'object',
        required: ['error'],
        properties: {
          error: { type: 'string' },
          detalles: {
            type: 'array',
            items: { type: 'string' },
            description: 'Un elemento por cada error de validación.',
          },
        },
      },
      Incidente: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          titulo: { type: 'string' },
          descripcion: { type: 'string' },
          categoria_id: { type: 'integer' },
          prioridad: { type: 'string', enum: PRIORIDADES },
          estado: { type: 'string', enum: ESTADOS_INCIDENTE },
          fecha_creacion: fecha,
          fecha_resolucion: { ...fecha, nullable: true },
          usuario_id: { type: 'integer' },
        },
      },
      Paginacion: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          limit: { type: 'integer' },
          total: { type: 'integer' },
          total_pages: { type: 'integer' },
        },
      },
      Articulo: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          titulo: { type: 'string' },
          problema: { type: 'string' },
          sintomas: { type: 'string' },
          causa: { type: 'string' },
          solucion: { type: 'string' },
          fecha_creacion: fecha,
          estado: { type: 'string', enum: ESTADOS_ARTICULO },
          verificado: { type: 'boolean' },
        },
      },
      Categoria: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nombre: { type: 'string' },
          descripcion: { type: 'string', nullable: true },
        },
      },
      Usuario: {
        type: 'object',
        properties: { id: { type: 'integer' }, nombre: { type: 'string' }, area: { type: 'string' } },
      },
      IndicadorPorPeriodo: {
        type: 'object',
        properties: {
          periodo: { type: 'string', example: '2026-12' },
          total: { type: 'integer' },
        },
      },
      IndicadorCategoria: {
        type: 'object',
        properties: {
          categoria_id: { type: 'integer' },
          categoria: { type: 'string' },
          total: { type: 'integer' },
        },
      },
      IndicadorPrioridad: {
        type: 'object',
        properties: {
          prioridad: { type: 'string', enum: PRIORIDADES },
          total: { type: 'integer' },
        },
      },
      IndicadorTasaResolucion: {
        type: 'object',
        properties: {
          total: { type: 'integer' },
          resueltos: { type: 'integer' },
          tasa_porcentaje: { type: 'number' },
        },
      },
      IndicadorTiempoPromedio: {
        type: 'object',
        properties: {
          total_resueltos: { type: 'integer' },
          horas_promedio: { type: 'number', nullable: true },
        },
      },
      ConsultaIa: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          incidente_id: { type: 'integer' },
          pregunta: { type: 'string' },
          fecha_consulta: fecha,
          estado: { type: 'string', enum: ['PENDIENTE', 'RESPONDIDA', 'SIN_RESULTADOS', 'ERROR'] },
        },
      },
      Calificacion: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          respuesta_id: { type: 'integer' },
          puntuacion: { type: 'integer', minimum: 1, maximum: 5 },
          comentario: { type: 'string', nullable: true },
          creado_en: fecha,
        },
      },
      ConsultaConRespuestas: {
        allOf: [
          ref('ConsultaIa'),
          {
            type: 'object',
            properties: {
              respuestas: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'integer' },
                    respuesta: { type: 'string' },
                    fecha_respuesta: fecha,
                    calificaciones: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer' },
                          puntuacion: { type: 'integer' },
                          comentario: { type: 'string', nullable: true },
                          creado_en: fecha,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Estado de la API y de la conexión a la base de datos',
        responses: {
          200: {
            description: 'Servicio y base de datos disponibles.',
            content: json({
              type: 'object',
              properties: { estado: { type: 'string', example: 'ok' }, baseDatos: { type: 'string', example: 'ok' } },
            }),
          },
          503: {
            description: 'La base de datos no responde.',
            content: json({
              type: 'object',
              properties: {
                estado: { type: 'string', example: 'degradado' },
                baseDatos: { type: 'string', example: 'sin conexión' },
              },
            }),
          },
        },
      },
    },
    '/categorias': {
      get: {
        summary: 'Listar categorías de incidentes',
        responses: {
          200: exito('Categorías ordenadas por nombre.', { type: 'array', items: ref('Categoria') }),
          ...respuestasLectura,
        },
      },
    },
    '/usuarios': {
      get: {
        summary: 'Listar usuarios (id, nombre y área)',
        responses: {
          200: exito('Usuarios ordenados por nombre.', { type: 'array', items: ref('Usuario') }),
          ...respuestasLectura,
        },
      },
    },
    '/indicadores/{nombre}': {
      get: {
        summary: 'Consultar un indicador analítico',
        parameters: [
          {
            in: 'path',
            name: 'nombre',
            required: true,
            schema: {
              type: 'string',
              enum: [
                'total-por-periodo',
                'por-categoria',
                'tendencia',
                'tasa-resolucion',
                'tiempo-promedio',
                'categoria-mas-recurrente',
                'por-prioridad',
              ],
            },
          },
          { in: 'query', name: 'desde', schema: { type: 'string', format: 'date' } },
          { in: 'query', name: 'hasta', schema: { type: 'string', format: 'date' } },
          { in: 'query', name: 'categoria_id', schema: { type: 'integer', minimum: 1 } },
          { in: 'query', name: 'prioridad', schema: { type: 'string', enum: PRIORIDADES } },
        ],
        responses: {
          200: {
            description: 'Métrica calculada con datos de incidentes.',
            content: json({
              type: 'object',
              properties: {
                data: {
                  oneOf: [
                    {
                      type: 'array',
                      items: {
                        oneOf: [
                          ref('IndicadorPorPeriodo'),
                          ref('IndicadorCategoria'),
                          ref('IndicadorPrioridad'),
                        ],
                      },
                    },
                    ref('IndicadorTasaResolucion'),
                    ref('IndicadorTiempoPromedio'),
                    ref('IndicadorCategoria'),
                  ],
                },
              },
            }),
          },
          400: error('Filtros inválidos.'),
          404: error('Indicador no encontrado.'),
          ...respuestasLectura,
        },
      },
    },
    '/incidentes': {
      get: {
        summary: 'Listar y filtrar incidentes (paginado)',
        parameters: [
          { in: 'query', name: 'estado', schema: { type: 'string', enum: ESTADOS_INCIDENTE } },
          { in: 'query', name: 'prioridad', schema: { type: 'string', enum: PRIORIDADES } },
          { in: 'query', name: 'categoria_id', schema: { type: 'integer', minimum: 1 } },
          { in: 'query', name: 'usuario_id', schema: { type: 'integer', minimum: 1 } },
          { in: 'query', name: 'desde', schema: { type: 'string', format: 'date' } },
          { in: 'query', name: 'hasta', schema: { type: 'string', format: 'date' } },
          { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
          { in: 'query', name: 'limit', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
        ],
        responses: {
          200: {
            description: 'Página de incidentes con el total de registros.',
            content: json({
              type: 'object',
              properties: { data: { type: 'array', items: ref('Incidente') }, pagination: ref('Paginacion') },
            }),
          },
          400: error('Filtros inválidos.'),
          ...respuestasLectura,
        },
      },
      post: {
        summary: 'Registrar un incidente',
        description: 'Si se crea con estado RESUELTO o CERRADO se asigna fecha_resolucion.',
        security: seguridad,
        requestBody: cuerpoJson({
          type: 'object',
          required: ['titulo', 'descripcion', 'categoria_id', 'usuario_id'],
          properties: {
            titulo: { type: 'string', maxLength: 180 },
            descripcion: textoLargo('Descripción.'),
            categoria_id: { type: 'integer' },
            usuario_id: { type: 'integer' },
            prioridad: { type: 'string', enum: PRIORIDADES, default: 'MEDIA' },
            estado: { type: 'string', enum: ESTADOS_INCIDENTE, default: 'ABIERTO' },
          },
        }),
        responses: { 201: exito('Incidente creado.', ref('Incidente')), ...respuestasEscritura },
      },
    },
    '/incidentes/{id}': {
      get: {
        summary: 'Consultar un incidente',
        parameters: [idEnRuta('id')],
        responses: { 200: exito('Incidente.', ref('Incidente')), ...respuestasLecturaPorId },
      },
    },
    '/incidentes/{id}/estado': {
      patch: {
        summary: 'Actualizar estado',
        description: 'RESUELTO o CERRADO asignan fecha_resolucion; reabrir el incidente la limpia.',
        security: seguridad,
        parameters: [idEnRuta('id')],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['estado'],
          properties: { estado: { type: 'string', enum: ESTADOS_INCIDENTE } },
        }),
        responses: {
          200: exito('Estado actualizado.', ref('Incidente')),
          ...respuestasEscritura,
          404: error('No encontrado.'),
        },
      },
    },
    '/incidentes/{incidenteId}/consultas-ia': {
      get: {
        summary: 'Consultar historial de IA por incidente',
        parameters: [idEnRuta('incidenteId')],
        responses: {
          200: exito('Historial con respuestas y calificaciones.', {
            type: 'array',
            items: ref('ConsultaConRespuestas'),
          }),
          ...respuestasLecturaPorId,
        },
      },
      post: {
        summary: 'Registrar una consulta IA (queda PENDIENTE)',
        security: seguridad,
        parameters: [idEnRuta('incidenteId')],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['pregunta'],
          properties: { pregunta: textoLargo('Pregunta.') },
        }),
        responses: {
          201: exito('Consulta registrada.', ref('ConsultaIa')),
          ...respuestasEscritura,
          404: error('Incidente no encontrado.'),
        },
      },
    },
    '/articulos': {
      get: {
        summary: 'Listar artículos técnicos',
        parameters: [
          { in: 'query', name: 'estado', schema: { type: 'string', enum: ESTADOS_ARTICULO } },
          { in: 'query', name: 'verificado', schema: { type: 'boolean' } },
        ],
        responses: {
          200: exito('Artículos consultados.', { type: 'array', items: ref('Articulo') }),
          400: error('Filtros inválidos.'),
          ...respuestasLectura,
        },
      },
      post: {
        summary: 'Crear artículo técnico',
        security: seguridad,
        requestBody: cuerpoJson(articuloEntrada),
        responses: { 201: exito('Artículo creado.', ref('Articulo')), ...respuestasEscritura },
      },
    },
    '/articulos/{id}': {
      get: {
        summary: 'Consultar un artículo',
        parameters: [idEnRuta('id')],
        responses: { 200: exito('Artículo técnico.', ref('Articulo')), ...respuestasLecturaPorId },
      },
      put: {
        summary: 'Reemplazar los datos de un artículo',
        description: 'Los campos opcionales omitidos vuelven a su valor por defecto (ACTIVO, no verificado).',
        security: seguridad,
        parameters: [idEnRuta('id')],
        requestBody: cuerpoJson(articuloEntrada),
        responses: {
          200: exito('Artículo actualizado.', ref('Articulo')),
          ...respuestasEscritura,
          404: error('No encontrado.'),
        },
      },
    },
    '/articulos/{id}/estado': {
      patch: {
        summary: 'Actualizar estado o verificación del artículo',
        description: 'Solo admite las propiedades estado y verificado.',
        security: seguridad,
        parameters: [idEnRuta('id')],
        requestBody: cuerpoJson({
          type: 'object',
          minProperties: 1,
          additionalProperties: false,
          properties: {
            estado: { type: 'string', enum: ESTADOS_ARTICULO },
            verificado: { type: 'boolean' },
          },
        }),
        responses: {
          200: exito('Artículo actualizado.', ref('Articulo')),
          ...respuestasEscritura,
          404: error('No encontrado.'),
        },
      },
    },
    '/consultas-ia/{consultaId}/calificaciones': {
      post: {
        summary: 'Calificar una respuesta de IA de esa consulta',
        security: seguridad,
        parameters: [idEnRuta('consultaId')],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['respuesta_id', 'puntuacion'],
          properties: {
            respuesta_id: { type: 'integer' },
            puntuacion: { type: 'integer', minimum: 1, maximum: 5 },
            comentario: { type: 'string', maxLength: 500, nullable: true },
          },
        }),
        responses: {
          201: exito('Calificación registrada.', ref('Calificacion')),
          ...respuestasEscritura,
          404: error('La respuesta no existe o no pertenece a esa consulta.'),
        },
      },
    },
  },
};

export default openapi;
