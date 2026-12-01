-- Esquema del sistema de gestión de incidentes (MySQL 8).
-- Uso: mysql -u root -p < src/database/schema.sql
-- Se puede ejecutar varias veces: solo crea lo que no existe.
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS sistema_incidentes
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE sistema_incidentes;

-- 1. Usuarios del sistema o solicitantes/responsables de incidentes
CREATE TABLE IF NOT EXISTS usuario (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    area VARCHAR(100) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2. Categorías de incidentes tecnológicos
CREATE TABLE IF NOT EXISTS categoria (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. Incidentes tecnológicos registrados
CREATE TABLE IF NOT EXISTS incidente (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(180) NOT NULL,
    descripcion TEXT NOT NULL,
    categoria_id BIGINT NOT NULL,
    prioridad ENUM('BAJA', 'MEDIA', 'ALTA', 'CRITICA') NOT NULL DEFAULT 'MEDIA',
    estado ENUM('ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO') NOT NULL DEFAULT 'ABIERTO',
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion DATETIME NULL,
    usuario_id BIGINT NOT NULL,
    CONSTRAINT fk_incidente_categoria
        FOREIGN KEY (categoria_id) REFERENCES categoria(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_incidente_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuario(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_incidente_categoria (categoria_id),
    INDEX idx_incidente_prioridad (prioridad),
    INDEX idx_incidente_estado (estado),
    INDEX idx_incidente_fecha_creacion (fecha_creacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 4. Base de conocimiento (solo artículos activos y verificados se usan en RAG)
CREATE TABLE IF NOT EXISTS articulo_conocimiento (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    problema TEXT NOT NULL,
    sintomas TEXT NOT NULL,
    causa TEXT NOT NULL,
    solucion TEXT NOT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado ENUM('ACTIVO', 'INACTIVO') NOT NULL DEFAULT 'ACTIVO',
    verificado BOOLEAN NOT NULL DEFAULT FALSE,
    INDEX idx_articulo_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 5. Consultas enviadas al asistente inteligente (RF08: Pendiente, Respondida, Sin resultados, Error)
CREATE TABLE IF NOT EXISTS consulta_ia (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    incidente_id BIGINT NOT NULL,
    pregunta TEXT NOT NULL,
    fecha_consulta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado ENUM('PENDIENTE', 'RESPONDIDA', 'SIN_RESULTADOS', 'ERROR') NOT NULL DEFAULT 'PENDIENTE',
    CONSTRAINT fk_consulta_incidente
        FOREIGN KEY (incidente_id) REFERENCES incidente(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX idx_consulta_incidente (incidente_id),
    INDEX idx_consulta_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 6. Respuestas generadas por el asistente RAG
CREATE TABLE IF NOT EXISTS respuesta_ia (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    consulta_id BIGINT NOT NULL,
    respuesta LONGTEXT NOT NULL,
    fecha_respuesta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_respuesta_consulta
        FOREIGN KEY (consulta_id) REFERENCES consulta_ia(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX idx_respuesta_consulta (consulta_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 7. Fuentes recuperadas y su puntaje de similitud semántica
CREATE TABLE IF NOT EXISTS fuente_respuesta (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    respuesta_id BIGINT NOT NULL,
    articulo_id BIGINT NOT NULL,
    similitud DECIMAL(5,4) NOT NULL,
    CONSTRAINT fk_fuente_respuesta
        FOREIGN KEY (respuesta_id) REFERENCES respuesta_ia(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_fuente_articulo
        FOREIGN KEY (articulo_id) REFERENCES articulo_conocimiento(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_similitud_rango
        CHECK (similitud >= 0.0000 AND similitud <= 1.0000),
    UNIQUE KEY uq_fuente_respuesta_articulo (respuesta_id, articulo_id),
    INDEX idx_fuente_respuesta (respuesta_id),
    INDEX idx_fuente_articulo (articulo_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 8. Evaluación de utilidad de cada respuesta (escala de 1 a 5)
CREATE TABLE IF NOT EXISTS calificacion (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    respuesta_id BIGINT NOT NULL,
    puntuacion TINYINT NOT NULL,
    comentario VARCHAR(500),
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_calificacion_respuesta
        FOREIGN KEY (respuesta_id) REFERENCES respuesta_ia(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_puntuacion_rango
        CHECK (puntuacion BETWEEN 1 AND 5),
    INDEX idx_calificacion_respuesta (respuesta_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
