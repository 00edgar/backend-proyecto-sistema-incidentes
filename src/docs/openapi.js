const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'API de gestión de incidentes',
    version: '1.0.0',
    description: 'Endpoints de incidentes, artículos técnicos e historial de consultas IA.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': {
      get: { summary: 'Estado de la API', responses: { 200: { description: 'Servicio disponible.' } } },
    },
    '/incidentes': {
      get: {
        summary: 'Listar y filtrar incidentes',
        parameters: ['estado', 'prioridad', 'categoria_id', 'usuario_id', 'desde', 'hasta', 'page', 'limit']
          .map((name) => ({ in: 'query', name, schema: { type: 'string' } })),
        responses: { 200: { description: 'Lista paginada.' }, 400: { description: 'Filtros inválidos.' } },
      },
      post: {
        summary: 'Registrar un incidente',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['titulo', 'descripcion', 'categoria_id', 'usuario_id'],
                properties: {
                  titulo: { type: 'string' },
                  descripcion: { type: 'string' },
                  categoria_id: { type: 'integer' },
                  usuario_id: { type: 'integer' },
                  prioridad: { type: 'string', enum: ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'] },
                  estado: { type: 'string', enum: ['ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO'] },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Incidente creado.' }, 400: { description: 'Datos inválidos.' } },
      },
    },
    '/incidentes/{id}': {
      get: {
        summary: 'Consultar un incidente',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Incidente.' }, 404: { description: 'No encontrado.' } },
      },
    },
    '/incidentes/{id}/estado': {
      patch: {
        summary: 'Actualizar estado',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['estado'], properties: { estado: { type: 'string', enum: ['ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO'] } } } } },
        },
        responses: { 200: { description: 'Estado actualizado.' }, 404: { description: 'No encontrado.' } },
      },
    },
    '/articulos': {
      get: {
        summary: 'Listar artículos técnicos',
        parameters: [
          { in: 'query', name: 'estado', schema: { type: 'string', enum: ['ACTIVO', 'INACTIVO'] } },
          { in: 'query', name: 'verificado', schema: { type: 'boolean' } },
        ],
        responses: { 200: { description: 'Artículos consultados.' }, 400: { description: 'Filtros inválidos.' } },
      },
      post: {
        summary: 'Crear artículo técnico',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['titulo', 'problema', 'sintomas', 'causa', 'solucion'], properties: { titulo: { type: 'string' }, problema: { type: 'string' }, sintomas: { type: 'string' }, causa: { type: 'string' }, solucion: { type: 'string' }, estado: { type: 'string', enum: ['ACTIVO', 'INACTIVO'] }, verificado: { type: 'boolean' } } } } },
        },
        responses: { 201: { description: 'Artículo creado.' }, 400: { description: 'Datos inválidos.' } },
      },
    },
    '/articulos/{id}': {
      get: {
        summary: 'Consultar un artículo',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Artículo técnico.' }, 404: { description: 'No encontrado.' } },
      },
      put: {
        summary: 'Actualizar un artículo',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['titulo', 'problema', 'sintomas', 'causa', 'solucion'],
                properties: {
                  titulo: { type: 'string' },
                  problema: { type: 'string' },
                  sintomas: { type: 'string' },
                  causa: { type: 'string' },
                  solucion: { type: 'string' },
                  estado: { type: 'string', enum: ['ACTIVO', 'INACTIVO'] },
                  verificado: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Artículo actualizado.' }, 404: { description: 'No encontrado.' } },
      },
    },
    '/articulos/{id}/estado': {
      patch: {
        summary: 'Actualizar estado o verificación del artículo',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  estado: { type: 'string', enum: ['ACTIVO', 'INACTIVO'] },
                  verificado: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Artículo actualizado.' }, 404: { description: 'No encontrado.' } },
      },
    },
    '/incidentes/{incidenteId}/consultas-ia': {
      get: {
        summary: 'Consultar historial de IA por incidente',
        parameters: [{ in: 'path', name: 'incidenteId', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Historial con respuestas y calificaciones.' } },
      },
      post: {
        summary: 'Registrar una consulta IA',
        parameters: [{ in: 'path', name: 'incidenteId', required: true, schema: { type: 'integer' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['pregunta'], properties: { pregunta: { type: 'string' } } } } } },
        responses: { 201: { description: 'Consulta registrada.' }, 404: { description: 'Incidente no encontrado.' } },
      },
    },
    '/consultas-ia/{consultaId}/calificaciones': {
      post: {
        summary: 'Calificar respuesta de IA',
        parameters: [{ in: 'path', name: 'consultaId', required: true, schema: { type: 'integer' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['respuesta_id', 'puntuacion'], properties: { respuesta_id: { type: 'integer' }, puntuacion: { type: 'integer', minimum: 1, maximum: 5 }, comentario: { type: 'string', maxLength: 500 } } } } } },
        responses: { 201: { description: 'Calificación registrada.' }, 404: { description: 'Consulta o respuesta no encontrada.' } },
      },
    },
  },
};

export default openapi;
