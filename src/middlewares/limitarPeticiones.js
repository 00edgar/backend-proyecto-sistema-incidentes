import { rateLimit } from 'express-rate-limit';
import { leerLimitePeticiones } from '../config/entorno.js';

const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: leerLimitePeticiones(),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas peticiones. Intenta nuevamente más tarde.' },
});

export default limitador;
