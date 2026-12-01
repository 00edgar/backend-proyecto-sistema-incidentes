export function obtenerId(req, res) {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id < 1) {
    res.status(400).json({ mensaje: 'El id debe ser un numero entero positivo.' });
    return null;
  }

  return id;
}

/**
 * Valida el cuerpo de la solicitud y construye una instancia del model.
 * El constructor del model solo toma los campos que conoce, asi que
 * cualquier campo extra enviado por el cliente se ignora.
 */
export function construirModelo(req, res, Model, camposObligatorios) {
  const cuerpo = req.body;

  if (cuerpo === null || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
    res.status(400).json({ mensaje: 'El cuerpo de la solicitud no es valido.' });
    return null;
  }

  const modelo = new Model(cuerpo);
  const faltantes = camposObligatorios.filter(
    (campo) => modelo[campo] === undefined || modelo[campo] === null || modelo[campo] === '',
  );

  if (faltantes.length > 0) {
    res.status(400).json({
      mensaje: `Faltan campos obligatorios: ${faltantes.join(', ')}.`,
    });
    return null;
  }

  return modelo;
}

export function responderError(res, error, accion, entidad) {
  console.error(`Error al ${accion} ${entidad}:`, error);

  const conflictos = ['ER_DUP_ENTRY', 'ER_ROW_IS_REFERENCED_2'];
  const datosInvalidos = [
    'ER_NO_REFERENCED_ROW_2',
    'ER_BAD_NULL_ERROR',
    'ER_NO_DEFAULT_FOR_FIELD',
    'ER_DATA_TOO_LONG',
    'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD',
    'WARN_DATA_OUT_OF_RANGE',
    'ER_CHECK_CONSTRAINT_VIOLATED',
  ];

  if (conflictos.includes(error.code)) {
    return res.status(409).json({
      mensaje: 'La operacion entra en conflicto con datos existentes.',
    });
  }

  if (datosInvalidos.includes(error.code)) {
    return res.status(400).json({ mensaje: 'Los datos enviados no son validos.' });
  }

  return res.status(500).json({ mensaje: 'No se pudo completar la operacion.' });
}
