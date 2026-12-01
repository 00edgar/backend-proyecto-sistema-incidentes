import express from 'express';
import incidentesRouter from './routers/incidentesRouter.js';
import articulosRouter from './routers/articulosRouter.js';
import consultasIaRouter from './routers/consultasIaRouter.js';
import { manejarErrores } from './middlewares/manejarErrores.js';
import limitarPeticiones from './middlewares/limitarPeticiones.js';
import swaggerUi from 'swagger-ui-express';
import openapi from './docs/openapi.js';

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use('/api', limitarPeticiones);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ estado: 'ok' });
});
app.use('/api/v1/incidentes', incidentesRouter);
app.use('/api/v1/articulos', articulosRouter);
app.use('/api/v1/consultas-ia', consultasIaRouter);
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});
app.use(manejarErrores);

export default app;
