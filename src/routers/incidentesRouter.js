import { Router } from 'express';
import * as controller from '../controllers/incidentesController.js';
import {
  validarIdRuta,
  validarIdIncidente,
  validarListaIncidentes,
  validarNuevoIncidente,
  validarEstadoIncidente,
  validarNuevaConsultaIa,
} from '../validator/validaciones.js';

const router = Router();

router.get('/', validarListaIncidentes, controller.listar);
router.post('/', validarNuevoIncidente, controller.crear);
router.get('/:id', validarIdRuta, controller.obtener);
router.patch('/:id/estado', validarIdRuta, validarEstadoIncidente, controller.cambiarEstado);
router.get('/:incidenteId/consultas-ia', validarIdIncidente, controller.historialConsultas);
router.post('/:incidenteId/consultas-ia', validarIdIncidente, validarNuevaConsultaIa, controller.crearConsulta);

export default router;
