import { Router } from 'express';
import * as controller from '../controllers/articulosController.js';
import { requerirApiKey } from '../middlewares/autenticar.js';
import {
  validarIdRuta,
  validarNuevoArticulo,
  validarActualizacionArticulo,
  validarListaArticulos,
} from '../validators/validaciones.js';

const router = Router();

router.get('/', validarListaArticulos, controller.listar);
router.post('/', requerirApiKey, validarNuevoArticulo, controller.crear);
router.get('/:id', validarIdRuta, controller.obtener);
router.put('/:id', requerirApiKey, validarIdRuta, validarNuevoArticulo, controller.actualizar);
router.patch('/:id/estado', requerirApiKey, validarIdRuta, validarActualizacionArticulo, controller.actualizarEstado);

export default router;
