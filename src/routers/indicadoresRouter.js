import { Router } from 'express';
import * as controller from '../controllers/indicadoresController.js';
import { validarListaIndicadores } from '../validators/validaciones.js';

const router = Router();

router.get('/:nombre', validarListaIndicadores, controller.obtener);

export default router;
