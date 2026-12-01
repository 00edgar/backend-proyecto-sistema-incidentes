import { Router } from 'express';
import * as controller from '../controllers/consultasIaController.js';
import { requerirApiKey } from '../middlewares/autenticar.js';
import { validarIdConsulta, validarNuevaCalificacion } from '../validators/validaciones.js';

const router = Router();

router.post(
  '/:consultaId/calificaciones',
  requerirApiKey,
  validarIdConsulta,
  validarNuevaCalificacion,
  controller.calificar,
);

export default router;
