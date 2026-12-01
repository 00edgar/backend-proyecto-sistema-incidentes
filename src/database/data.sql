-- Datos de ejemplo del sistema de gestión de incidentes.
-- Uso: mysql -u root -p < src/database/data.sql  (después de schema.sql)
-- ATENCIÓN: vacía las tablas antes de insertar, así los IDs siempre empiezan en 1
-- y el script se puede volver a ejecutar. No lo uses en una base con datos reales.
SET NAMES utf8mb4;
-- Las fechas de ejemplo están en UTC, igual que las que guarda la API.
SET time_zone = '+00:00';

USE sistema_incidentes;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE calificacion;
TRUNCATE TABLE fuente_respuesta;
TRUNCATE TABLE respuesta_ia;
TRUNCATE TABLE consulta_ia;
TRUNCATE TABLE incidente;
TRUNCATE TABLE articulo_conocimiento;
TRUNCATE TABLE categoria;
TRUNCATE TABLE usuario;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Usuarios (10 registros)
INSERT INTO usuario (nombre, correo, area) VALUES
('Carlos Méndez', 'cmendez@empresa.com', 'Soporte Nivel 1'),
('Sofía Ramírez', 'sramirez@empresa.com', 'Infraestructura y Redes'),
('Diego Morales', 'dmorales@empresa.com', 'Sistemas y Aplicaciones'),
('Valeria Castro', 'vcastro@empresa.com', 'Recursos Humanos'),
('Andrés López', 'alopez@empresa.com', 'Finanzas'),
('Lucía Herrera', 'lherrera@empresa.com', 'Operaciones y Logística'),
('Mateo Castillo', 'mcastillo@empresa.com', 'Ventas y Comercial'),
('Elena Mendoza', 'emendoza@empresa.com', 'Contabilidad'),
('Javier Ortiz', 'jortiz@empresa.com', 'Atención al Cliente'),
('Camila Navarro', 'cnavarro@empresa.com', 'Gerencia General');

-- 2. Categorías (6 registros)
INSERT INTO categoria (nombre, descripcion) VALUES
('Conectividad y Redes', 'Fallas de Wi-Fi, VPN, DNS, cableado estructurado e internet'),
('Software y Aplicaciones', 'Errores de ejecución, bloqueos, licencias y actualizaciones'),
('Hardware y Equipos', 'Fallas en laptops, monitores, impresoras y periféricos'),
('Accesos y Seguridad', 'Bloqueo de cuentas, permisos, credenciales y autenticación MFA'),
('Bases de Datos y Servidores', 'Lentitud en consultas, caídas de servicios y respaldos'),
('Correo y Colaboración', 'Problemas con correo corporativo, calendarios y videollamadas');

-- 3. Artículos de conocimiento (10 registros: 8 activos y 2 inactivos)
INSERT INTO articulo_conocimiento (titulo, problema, sintomas, causa, solucion, fecha_creacion, estado, verificado) VALUES
('Pérdida de conexión Wi-Fi y error DNS en Windows', 'El equipo se conecta al Wi-Fi pero indica Sin acceso a internet.', 'Navegadores no cargan páginas; falla resolución de nombres.', 'Caché DNS corrupta o conflicto de IP.', '1. Abrir CMD como administrador. 2. Ejecutar ipconfig /flushdns. 3. Ejecutar netsh int ip reset. 4. Reiniciar adaptador.', '2026-10-01 09:00:00', 'ACTIVO', TRUE),
('Error de timeout al conectar a la VPN corporativa', 'El cliente VPN no completa la conexión remota.', 'Queda en Conectando y luego muestra tiempo agotado.', 'Certificado vencido o bloqueo de puerto UDP 1194.', '1. Verificar internet local. 2. Actualizar perfil VPN. 3. Reiniciar servicio de red. 4. Validar token MFA.', '2026-10-03 10:15:00', 'ACTIVO', TRUE),
('Cierre inesperado de aplicación ERP al exportar', 'La app se cierra al generar reportes PDF o Excel.', 'Crash repentino o error de memoria insuficiente.', 'Temporales saturados y módulo de exportación desactualizado.', '1. Cerrar procesos colgados. 2. Limpiar %temp%. 3. Actualizar módulo v2.4.1. 4. Reintentar exportación.', '2026-10-05 11:00:00', 'ACTIVO', TRUE),
('Desbloqueo de cuenta corporativa por intentos fallidos', 'Usuario bloqueado al intentar iniciar sesión.', 'Mensaje de cuenta bloqueada temporalmente.', 'Política de seguridad tras 5 intentos erróneos.', '1. Validar identidad del usuario. 2. Desbloquear en directorio. 3. Solicitar cambio de clave.', '2026-10-07 08:30:00', 'ACTIVO', TRUE),
('Lentitud en consultas de base de datos de inventario', 'El módulo de inventario tarda demasiado en responder.', 'Consultas superan los 90 segundos o dan timeout.', 'Falta de índice compuesto o bloqueo de tabla.', '1. Revisar plan de ejecución. 2. Crear índice en columna de filtro. 3. Reiniciar sesión bloqueada.', '2026-10-10 15:00:00', 'ACTIVO', TRUE),
('Monitor externo con parpadeo intermitente', 'La pantalla secundaria se apaga y prende sola.', 'Parpadeo al mover el cable o cambiar resolución.', 'Cable HDMI/DisplayPort flojo o tasa de refresco mal ajustada.', '1. Revisar y ajustar cable de video. 2. Probar otro puerto/cable. 3. Configurar frecuencia estándar a 60Hz.', '2026-10-12 13:20:00', 'ACTIVO', TRUE),
('Falla al sincronizar correo corporativo en móvil', 'No llegan ni salen correos en el teléfono.', 'Error de autenticación o carpeta sin actualizar.', 'Token expirado o contraseña actualizada recientemente.', '1. Eliminar y volver a agregar cuenta. 2. Aprobar autenticación MFA. 3. Forzar sincronización.', '2026-10-14 16:40:00', 'ACTIVO', TRUE),
('Error de permisos en carpeta compartida de red', 'Acceso denegado al intentar abrir archivos del área.', 'Mensaje de acceso denegado al entrar a carpeta de red.', 'Grupo de seguridad mal asignado en el directorio.', '1. Confirmar área del usuario. 2. Asignar permiso de lectura/escritura al grupo. 3. Cerrar y abrir sesión.', '2026-10-16 09:50:00', 'ACTIVO', TRUE),
('Guía antigua de impresora matricial serie 100', 'Falla en impresión de formatos antiguos.', 'Caracteres corruptos en hojas continuas.', 'Controlador obsoleto fuera de soporte.', 'Procedimiento dado de baja; migrar a impresora de red actual.', '2026-08-20 10:00:00', 'INACTIVO', FALSE),
('Configuración legacy de proxy manual HTTP', 'Navegación bloqueada por proxy antiguo.', 'Error de conexión al proxy interno.', 'Regla de proxy reemplazada por autoconfiguración.', 'Artículo desactivado por cambio de arquitectura de red.', '2026-08-25 14:00:00', 'INACTIVO', FALSE);

-- 4. 50 Incidentes distribuidos entre octubre y noviembre de 2026
INSERT INTO incidente (titulo, descripcion, categoria_id, prioridad, estado, fecha_creacion, fecha_resolucion, usuario_id) VALUES
('Sin internet en sala de juntas piso 2', 'Conectado a Wi-Fi pero no abre páginas web ni correo.', 1, 'ALTA', 'RESUELTO', '2026-10-19 08:15:00', '2026-10-19 09:05:00', 2),
('VPN no conecta desde trabajo remoto', 'Error de tiempo de espera al intentar abrir la VPN.', 1, 'ALTA', 'RESUELTO', '2026-10-19 10:10:00', '2026-10-19 12:00:00', 4),
('ERP se cierra al exportar balance', 'La aplicación se cierra sola al generar el reporte en PDF.', 2, 'CRITICA', 'RESUELTO', '2026-10-20 09:00:00', '2026-10-20 11:45:00', 8),
('Cuenta bloqueada tras cambio de clave', 'No permite ingresar al correo institucional por bloqueo.', 4, 'MEDIA', 'RESUELTO', '2026-10-20 14:10:00', '2026-10-20 14:40:00', 7),
('Monitor externo parpadea al mover cable', 'Pantalla secundaria pierde señal intermitentemente.', 3, 'BAJA', 'CERRADO', '2026-10-21 08:50:00', '2026-10-21 09:30:00', 5),
('Consultas de inventario tardan más de 2 min', 'Búsqueda de existencias muy lenta en hora pico.', 5, 'ALTA', 'RESUELTO', '2026-10-21 11:20:00', '2026-10-21 15:10:00', 6),
('Correo móvil no sincroniza mensajes nuevos', 'El teléfono solicita autenticación repetidamente.', 6, 'MEDIA', 'RESUELTO', '2026-10-22 09:40:00', '2026-10-22 10:25:00', 9),
('Sin acceso a carpeta de contabilidad', 'Sale permiso denegado al abrir archivos compartidos.', 4, 'ALTA', 'RESUELTO', '2026-10-22 13:15:00', '2026-10-22 14:00:00', 8),
('Error de DNS en equipos de recepción', 'No resuelve dominios internos ni externos por momentos.', 1, 'MEDIA', 'CERRADO', '2026-10-23 08:20:00', '2026-10-23 09:15:00', 1),
('Módulo de facturación se congela al guardar', 'Pantalla queda sin respuesta al emitir factura.', 2, 'CRITICA', 'RESUELTO', '2026-10-23 15:00:00', '2026-10-23 17:30:00', 5),
('Falla de Wi-Fi en área de ventas', 'Desconexiones frecuentes de la red inalámbrica.', 1, 'ALTA', 'RESUELTO', '2026-10-26 08:30:00', '2026-10-26 09:45:00', 7),
('VPN desconecta cada 10 minutos', 'Sesión remota cae inesperadamente durante llamadas.', 1, 'MEDIA', 'RESUELTO', '2026-10-26 11:05:00', '2026-10-26 13:20:00', 2),
('Error al exportar listado de empleados a Excel', 'Aplicación lanza excepción al generar archivo.', 2, 'MEDIA', 'RESUELTO', '2026-10-27 09:15:00', '2026-10-27 11:00:00', 4),
('Usuario sin acceso a sistema de compras', 'Indica falta de permisos en el menú principal.', 4, 'MEDIA', 'RESUELTO', '2026-10-27 14:20:00', '2026-10-27 15:05:00', 6),
('Bloqueo en tabla de movimientos de bodega', 'Operaciones de almacén esperan respuesta del servidor.', 5, 'CRITICA', 'RESUELTO', '2026-10-28 08:45:00', '2026-10-28 11:30:00', 6),
('Teclado inalámbrico de laptop no responde', 'Algunas teclas dejan de escribir sin razón aparente.', 3, 'BAJA', 'CERRADO', '2026-10-28 12:10:00', '2026-10-28 12:50:00', 3),
('No llegan invitaciones de calendario', 'Correos de reuniones no aparecen en bandeja.', 6, 'MEDIA', 'RESUELTO', '2026-10-29 10:00:00', '2026-10-29 10:55:00', 10),
('Error de conexión con servidor de reportes', 'Tiempo de espera agotado al cargar tablero.', 5, 'ALTA', 'RESUELTO', '2026-10-29 14:30:00', '2026-10-29 16:40:00', 5),
('Sin acceso a internet en piso 3', 'Caída de navegación en estaciones del tercer nivel.', 1, 'ALTA', 'RESUELTO', '2026-10-30 09:00:00', '2026-10-30 10:15:00', 2),
('Actualización de aplicación pide reinicio continuo', 'Bucle de actualización al abrir el programa.', 2, 'MEDIA', 'CERRADO', '2026-10-30 15:10:00', '2026-10-30 16:20:00', 9),
('Sin internet en sala de capacitación', 'Equipos conectados al Wi-Fi sin salida a internet.', 1, 'ALTA', 'RESUELTO', '2026-11-02 08:15:00', '2026-11-02 09:00:00', 2),
('VPN no conecta desde casa', 'Error de timeout al autenticar acceso remoto.', 1, 'ALTA', 'RESUELTO', '2026-11-02 10:30:00', '2026-11-02 12:15:00', 3),
('ERP se cierra al generar estado financiero', 'Cierre inesperado al exportar reporte mensual.', 2, 'CRITICA', 'RESUELTO', '2026-11-03 09:20:00', '2026-11-03 12:00:00', 8),
('Cuenta bloqueada tras olvidar contraseña', 'Usuario bloqueado por múltiples intentos.', 4, 'MEDIA', 'RESUELTO', '2026-11-03 13:45:00', '2026-11-03 14:15:00', 9),
('Monitor secundario parpadea constantemente', 'Imagen intermitente al mover el equipo.', 3, 'BAJA', 'RESUELTO', '2026-11-04 08:40:00', '2026-11-04 09:25:00', 7),
('Lentitud extrema en consulta de stock', 'Reporte de inventario tarda más de 2 minutos.', 5, 'ALTA', 'RESUELTO', '2026-11-04 11:00:00', '2026-11-04 14:30:00', 6),
('Correo en celular no sincroniza carpetas', 'No descarga mensajes recientes en dispositivo móvil.', 6, 'MEDIA', 'RESUELTO', '2026-11-05 09:10:00', '2026-11-05 09:55:00', 1),
('Denegado el acceso a carpeta de proyectos', 'Falta permiso de lectura en unidad de red.', 4, 'ALTA', 'RESUELTO', '2026-11-05 14:00:00', '2026-11-05 14:50:00', 3),
('Falla de resolución DNS en área financiera', 'No abre sitios web corporativos por momentos.', 1, 'MEDIA', 'CERRADO', '2026-11-06 08:25:00', '2026-11-06 09:10:00', 5),
('Aplicación de ventas se cierra al buscar cliente', 'Error inesperado al filtrar catálogo extenso.', 2, 'ALTA', 'RESUELTO', '2026-11-06 11:30:00', '2026-11-06 13:45:00', 7),
('Wi-Fi inestable en sala de reuniones', 'Cortes de señal durante presentaciones.', 1, 'ALTA', 'RESUELTO', '2026-11-09 08:50:00', '2026-11-09 10:05:00', 10),
('VPN muestra error de certificado al conectar', 'No permite establecer túnel seguro remoto.', 1, 'ALTA', 'RESUELTO', '2026-11-09 13:10:00', '2026-11-09 15:00:00', 4),
('Error al exportar reporte de nómina a PDF', 'La ventana de exportación se cierra sin guardar.', 2, 'CRITICA', 'RESUELTO', '2026-11-10 09:00:00', '2026-11-10 11:20:00', 4),
('Cuenta bloqueada en portal de recursos humanos', 'No puede iniciar sesión por intentos fallidos.', 4, 'MEDIA', 'RESUELTO', '2026-11-10 15:00:00', '2026-11-10 15:35:00', 4),
('Pantalla externa sin señal al conectar HDMI', 'No detecta segundo monitor en Windows.', 3, 'BAJA', 'RESUELTO', '2026-11-11 08:30:00', '2026-11-11 09:15:00', 2),
('Consulta de historial de pedidos muy lenta', 'Demora excesiva al cargar registros del mes.', 5, 'ALTA', 'RESUELTO', '2026-11-11 10:40:00', '2026-11-11 13:50:00', 6),
('No se envían correos con adjuntos grandes', 'Mensaje queda atascado en bandeja de salida.', 6, 'MEDIA', 'RESUELTO', '2026-11-12 09:20:00', '2026-11-12 10:10:00', 8),
('Permiso denegado en carpeta compartida RRHH', 'Usuario no puede modificar documentos del área.', 4, 'ALTA', 'RESUELTO', '2026-11-12 13:30:00', '2026-11-12 14:20:00', 4),
('Sin acceso a internet en estación de soporte', 'Cableado o Wi-Fi sin salida externa.', 1, 'MEDIA', 'CERRADO', '2026-11-13 08:15:00', '2026-11-13 09:00:00', 1),
('Error de ejecución al abrir módulo de compras', 'Mensaje de error al cargar vista principal.', 2, 'ALTA', 'RESUELTO', '2026-11-13 14:00:00', '2026-11-13 16:10:00', 6),
('Falla de red inalámbrica en piso 1', 'Equipos pierden conexión Wi-Fi periódicamente.', 1, 'ALTA', 'RESUELTO', '2026-11-16 08:20:00', '2026-11-16 09:30:00', 9),
('VPN no responde al intentar conectar', 'Tiempo de espera agotado en cliente VPN.', 1, 'ALTA', 'RESUELTO', '2026-11-16 11:15:00', '2026-11-16 13:00:00', 7),
('ERP se cierra al exportar anexo contable', 'Crash de aplicación al generar archivo PDF.', 2, 'CRITICA', 'EN_PROGRESO', '2026-11-17 09:40:00', NULL, 8),
('Cuenta bloqueada por intentos fallidos en correo', 'Acceso restringido temporalmente.', 4, 'MEDIA', 'RESUELTO', '2026-11-17 14:05:00', '2026-11-17 14:40:00', 5),
('Monitor secundario parpadea en escritorio', 'Parpadeo constante al cambiar ventanas.', 3, 'BAJA', 'CERRADO', '2026-11-18 09:00:00', '2026-11-18 09:45:00', 10),
('Lentitud en consultas de base de datos de ventas', 'Reportes tardan más de lo habitual en cargar.', 5, 'ALTA', 'EN_PROGRESO', '2026-11-18 11:30:00', NULL, 7),
('Correo corporativo no sincroniza en teléfono', 'Error al actualizar bandeja de entrada móvil.', 6, 'MEDIA', 'RESUELTO', '2026-11-19 10:15:00', '2026-11-19 11:00:00', 3),
('Error de permisos en carpeta compartida de ventas', 'Acceso denegado a archivos de cotizaciones.', 4, 'ALTA', 'ABIERTO', '2026-11-20 08:50:00', NULL, 7),
('Sin internet en sala de juntas principal', 'Conectado a la red pero sin navegación web.', 1, 'ALTA', 'ABIERTO', '2026-11-20 13:20:00', NULL, 10),
('Error al exportar reporte de cierre en ERP', 'Aplicación se cierra al intentar exportar.', 2, 'CRITICA', 'ABIERTO', '2026-11-21 09:10:00', NULL, 8);

-- 5. Consultas IA de ejemplo (6 registros cubriendo estados del proyecto)
INSERT INTO consulta_ia (incidente_id, pregunta, fecha_consulta, estado) VALUES
(1, 'El equipo está conectado al Wi-Fi pero no abre páginas web ni correo.', '2026-10-19 08:20:00', 'RESPONDIDA'),
(2, 'La VPN marca error de tiempo de espera al intentar conectar.', '2026-10-19 10:15:00', 'RESPONDIDA'),
(3, 'El sistema ERP se cierra solo cuando exporto el balance a PDF.', '2026-10-20 09:05:00', 'RESPONDIDA'),
(5, 'El monitor externo parpadea cuando muevo el cable de video.', '2026-10-21 08:55:00', 'RESPONDIDA'),
(49, 'Conectado a la red inalámbrica pero sin salida a internet en sala de juntas.', '2026-11-20 13:25:00', 'SIN_RESULTADOS'),
(50, 'Falla de conexión con servicio externo de generación de reportes.', '2026-11-21 09:15:00', 'ERROR');

-- 6. Respuestas IA (4 registros)
INSERT INTO respuesta_ia (consulta_id, respuesta, fecha_respuesta) VALUES
(1, 'Solución sugerida: Limpiar caché DNS y restablecer la red en Windows. Pasos recomendados: 1. Abrir CMD como administrador. 2. Ejecutar ipconfig /flushdns. 3. Ejecutar netsh int ip reset. 4. Reiniciar el adaptador.', '2026-10-19 08:20:04'),
(2, 'Solución sugerida: Revisar conectividad base, actualizar perfil VPN y validar autenticación MFA. Pasos recomendados: 1. Verificar conexión local. 2. Actualizar perfil VPN. 3. Reiniciar servicio de red. 4. Reintentar con MFA.', '2026-10-19 10:15:05'),
(3, 'Solución sugerida: Limpiar temporales y actualizar el módulo de exportación del ERP. Pasos recomendados: 1. Cerrar procesos colgados. 2. Limpiar %temp%. 3. Actualizar módulo v2.4.1. 4. Reintentar exportación.', '2026-10-20 09:05:04'),
(4, 'Solución sugerida: Verificar conexión física del cable y ajustar frecuencia del monitor. Pasos recomendados: 1. Revisar y ajustar cable. 2. Probar otro puerto o cable. 3. Configurar a 60Hz.', '2026-10-21 08:55:03');

-- 7. Fuentes utilizadas y similitud (4 registros)
INSERT INTO fuente_respuesta (respuesta_id, articulo_id, similitud) VALUES
(1, 1, 0.9240),
(2, 2, 0.8975),
(3, 3, 0.9110),
(4, 6, 0.8630);

-- 8. Calificaciones (4 registros)
INSERT INTO calificacion (respuesta_id, puntuacion, comentario) VALUES
(1, 5, 'Resolvió el problema de DNS rápido y sin complicaciones.'),
(2, 4, 'Pasos claros; al reiniciar el servicio conectó bien.'),
(3, 5, 'La limpieza de temporales y actualización corrigió el cierre.'),
(4, 4, 'Revisar el cable y ajustar a 60Hz eliminó el parpadeo.');
