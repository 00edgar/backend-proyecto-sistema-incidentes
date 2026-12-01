import { Router } from 'express';
import * as controller from '../controllers/consultasIaController.js';
import { validarIdConsulta, validarNuevaCalificacion } from '../validator/validaciones.js';

const router = Router();

router.post('/:consultaId/calificaciones', validarIdConsulta, validarNuevaCalificacion, controller.calificar);

export default router;
