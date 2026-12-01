import { Router } from 'express';
import * as controller from '../controllers/articulosController.js';
import {
  validarIdRuta,
  validarNuevoArticulo,
  validarActualizacionArticulo,
  validarListaArticulos,
} from '../validator/validaciones.js';

const router = Router();

router.get('/', validarListaArticulos, controller.listar);
router.post('/', validarNuevoArticulo, controller.crear);
router.get('/:id', validarIdRuta, controller.obtener);
router.put('/:id', validarIdRuta, validarNuevoArticulo, controller.actualizar);
router.patch('/:id/estado', validarIdRuta, validarActualizacionArticulo, controller.actualizarEstado);

export default router;
