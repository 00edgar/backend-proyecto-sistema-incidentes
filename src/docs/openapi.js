import { ESTADOS_ARTICULO, ESTADOS_INCIDENTE, PRIORIDADES } from '../validators/validaciones.js';

const idEnRuta = (nombre) => ({ in: 'path', name: nombre, required: true, schema: { type: 'integer', minimum: 1 } });

const cuerpoJson = (schema) => ({ required: true, content: { 'application/json': { schema } } });

const respuestaError = (descripcion) => ({
  description: descripcion,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

/** Respuestas comunes de las rutas protegidas con API key. */
const respuestasEscritura = {
  400: respuestaError('Datos inválidos.'),
  401: respuestaError('Falta el encabezado x-api-key o no es válido.'),
};

const seguridad = [{ ApiKey: [] }];

const articuloEntrada = {
  type: 'object',
  required: ['titulo', 'problema', 'sintomas', 'causa', 'solucion'],
  properties: {
    titulo: { type: 'string', maxLength: 200 },
    problema: { type: 'string' },
    sintomas: { type: 'string' },
    causa: { type: 'string' },
    solucion: { type: 'string' },
    estado: { type: 'string', enum: ESTADOS_ARTICULO, default: 'ACTIVO' },
    verificado: { type: 'boolean', default: false },
  },
};

const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'API de gestión de incidentes',
    version: '1.0.0',
    description:
      'Endpoints de incidentes, artículos técnicos e historial de consultas IA. ' +
      'Las operaciones de escritura requieren el encabezado x-api-key.',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: {
      ApiKey: { type: 'apiKey', in: 'header', name: 'x-api-key' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
          detalles: { type: 'array', items: { type: 'string' } },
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
          fecha_creacion: { type: 'string', format: 'date-time' },
          fecha_resolucion: { type: 'string', format: 'date-time', nullable: true },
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
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Estado de la API y de la conexión a la base de datos',
        responses: {
          200: { description: 'Servicio y base de datos disponibles.' },
          503: { description: 'La base de datos no responde.' },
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
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Incidente' } },
                    pagination: { $ref: '#/components/schemas/Paginacion' },
                  },
                },
              },
            },
          },
          400: respuestaError('Filtros inválidos.'),
        },
      },
      post: {
        summary: 'Registrar un incidente',
        security: seguridad,
        requestBody: cuerpoJson({
          type: 'object',
          required: ['titulo', 'descripcion', 'categoria_id', 'usuario_id'],
          properties: {
            titulo: { type: 'string', maxLength: 180 },
            descripcion: { type: 'string' },
            categoria_id: { type: 'integer' },
            usuario_id: { type: 'integer' },
            prioridad: { type: 'string', enum: PRIORIDADES, default: 'MEDIA' },
            estado: { type: 'string', enum: ESTADOS_INCIDENTE, default: 'ABIERTO' },
          },
        }),
        responses: { 201: { description: 'Incidente creado.' }, ...respuestasEscritura },
      },
    },
    '/incidentes/{id}': {
      get: {
        summary: 'Consultar un incidente',
        parameters: [idEnRuta('id')],
        responses: { 200: { description: 'Incidente.' }, 404: respuestaError('No encontrado.') },
      },
    },
    '/incidentes/{id}/estado': {
      patch: {
        summary: 'Actualizar estado (asigna o limpia fecha_resolucion)',
        security: seguridad,
        parameters: [idEnRuta('id')],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['estado'],
          properties: { estado: { type: 'string', enum: ESTADOS_INCIDENTE } },
        }),
        responses: {
          200: { description: 'Estado actualizado.' },
          ...respuestasEscritura,
          404: respuestaError('No encontrado.'),
        },
      },
    },
    '/incidentes/{incidenteId}/consultas-ia': {
      get: {
        summary: 'Consultar historial de IA por incidente',
        parameters: [idEnRuta('incidenteId')],
        responses: {
          200: { description: 'Historial con respuestas y calificaciones.' },
          404: respuestaError('Incidente no encontrado.'),
        },
      },
      post: {
        summary: 'Registrar una consulta IA',
        security: seguridad,
        parameters: [idEnRuta('incidenteId')],
        requestBody: cuerpoJson({
          type: 'object',
          required: ['pregunta'],
          properties: { pregunta: { type: 'string' } },
        }),
        responses: {
          201: { description: 'Consulta registrada.' },
          ...respuestasEscritura,
          404: respuestaError('Incidente no encontrado.'),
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
        responses: { 200: { description: 'Artículos consultados.' }, 400: respuestaError('Filtros inválidos.') },
      },
      post: {
        summary: 'Crear artículo técnico',
        security: seguridad,
        requestBody: cuerpoJson(articuloEntrada),
        responses: { 201: { description: 'Artículo creado.' }, ...respuestasEscritura },
      },
    },
    '/articulos/{id}': {
      get: {
        summary: 'Consultar un artículo',
        parameters: [idEnRuta('id')],
        responses: { 200: { description: 'Artículo técnico.' }, 404: respuestaError('No encontrado.') },
      },
      put: {
        summary: 'Reemplazar los datos de un artículo',
        security: seguridad,
        parameters: [idEnRuta('id')],
        requestBody: cuerpoJson(articuloEntrada),
        responses: {
          200: { description: 'Artículo actualizado.' },
          ...respuestasEscritura,
          404: respuestaError('No encontrado.'),
        },
      },
    },
    '/articulos/{id}/estado': {
      patch: {
        summary: 'Actualizar estado o verificación del artículo',
        security: seguridad,
        parameters: [idEnRuta('id')],
        requestBody: cuerpoJson({
          type: 'object',
          minProperties: 1,
          properties: {
            estado: { type: 'string', enum: ESTADOS_ARTICULO },
            verificado: { type: 'boolean' },
          },
        }),
        responses: {
          200: { description: 'Artículo actualizado.' },
          ...respuestasEscritura,
          404: respuestaError('No encontrado.'),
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
            comentario: { type: 'string', maxLength: 500 },
          },
        }),
        responses: {
          201: { description: 'Calificación registrada.' },
          ...respuestasEscritura,
          404: respuestaError('Consulta o respuesta no encontrada.'),
        },
      },
    },
  },
};

export default openapi;
