import { Router } from 'express';
import * as controller from '../controllers/catalogosController.js';

const router = Router();

router.get('/categorias', controller.listarCategorias);
router.get('/usuarios', controller.listarUsuarios);

export default router;
