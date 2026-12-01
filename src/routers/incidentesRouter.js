import { Router } from 'express';
import * as controller from '../controllers/incidentesController.js';
import { requerirApiKey } from '../middlewares/autenticar.js';
import {
  validarIdRuta,
  validarIdIncidente,
  validarListaIncidentes,
  validarNuevoIncidente,
  validarEstadoIncidente,
  validarNuevaConsultaIa,
} from '../validators/validaciones.js';

const router = Router();

router.get('/', validarListaIncidentes, controller.listar);
router.post('/', requerirApiKey, validarNuevoIncidente, controller.crear);
router.get('/:id', validarIdRuta, controller.obtener);
router.patch('/:id/estado', requerirApiKey, validarIdRuta, validarEstadoIncidente, controller.actualizarEstado);
router.get('/:incidenteId/consultas-ia', validarIdIncidente, controller.historialConsultas);
router.post(
  '/:incidenteId/consultas-ia',
  requerirApiKey,
  validarIdIncidente,
  validarNuevaConsultaIa,
  controller.crearConsulta,
);

export default router;
