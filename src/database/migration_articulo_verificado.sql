-- Agrega articulo_conocimiento.verificado en bases creadas antes de esa columna.
-- Uso: mysql -u root -p < src/database/migration_articulo_verificado.sql
-- Es seguro ejecutarlo más de una vez: si la columna ya existe no hace cambios.
USE sistema_incidentes;

SET @columna_existe := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'articulo_conocimiento'
      AND COLUMN_NAME = 'verificado'
);

SET @sentencia := IF(
    @columna_existe = 0,
    'ALTER TABLE articulo_conocimiento ADD COLUMN verificado BOOLEAN NOT NULL DEFAULT FALSE',
    'SELECT ''La columna verificado ya existe; no se hicieron cambios.'' AS mensaje'
);

PREPARE migracion FROM @sentencia;
EXECUTE migracion;
DEALLOCATE PREPARE migracion;
