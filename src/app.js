import express from 'express';
import swaggerUi from 'swagger-ui-express';
import incidentesRouter from './routers/incidentesRouter.js';
import articulosRouter from './routers/articulosRouter.js';
import consultasIaRouter from './routers/consultasIaRouter.js';
import { manejarErrores } from './middlewares/manejarErrores.js';
import limitarPeticiones from './middlewares/limitarPeticiones.js';
import { verificarConexion } from './config/db.js';
import openapi from './docs/openapi.js';

function interpretarTrustProxy(valor) {
  if (valor === undefined || valor === '' || valor === 'false') return false;
  if (valor === 'true') return true;
  if (/^\d+$/.test(valor)) return Number(valor);
  return valor;
}

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', interpretarTrustProxy(process.env.TRUST_PROXY));
app.use(express.json({ limit: '1mb' }));
app.use('/api', limitarPeticiones);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));

app.get('/api/v1/health', async (req, res) => {
  try {
    await verificarConexion();
    res.status(200).json({ estado: 'ok', baseDatos: 'ok' });
  } catch {
    res.status(503).json({ estado: 'degradado', baseDatos: 'sin conexión' });
  }
});
app.use('/api/v1/incidentes', incidentesRouter);
app.use('/api/v1/articulos', articulosRouter);
app.use('/api/v1/consultas-ia', consultasIaRouter);
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});
app.use(manejarErrores);

export default app;
