-- =============================================================================
-- BASE DE DATOS: PALABRAS DE ESPERANZA (MÓDULOS DE ORTOPEDIA Y FISIOTERAPIA)
-- Motor: PostgreSQL 12+
-- Esquema recomendado: ortopedia (con fallback a public)
-- =============================================================================

-- Creación y configuración del esquema (Descomentar CREATE SCHEMA si se ejecuta como superusuario)
-- CREATE SCHEMA IF NOT EXISTS ortopedia;
SET search_path TO ortopedia, public;

-- =============================================================================
-- 1. TABLA DE USUARIOS Y CONTROL DE ACCESO (SSO Y LOGIN LOCAL)
--    (Debe crearse al inicio porque préstamos, devoluciones y citas dependen de ella)
-- =============================================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(50) DEFAULT 'operador', -- Ej: 'admin', 'operador', 'fisioterapeuta'
    activo BOOLEAN DEFAULT TRUE,
    verificado BOOLEAN DEFAULT FALSE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Sedes de Usuarios (Asignación multisede institucional)
CREATE TABLE IF NOT EXISTS sedes_usuarios (
    id_sede_usuario SERIAL PRIMARY KEY,
    id_usuario INTEGER NOT NULL REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
    sede VARCHAR(100) NOT NULL
);

-- Tabla de Ajustes / Preferencias de Usuario
CREATE TABLE IF NOT EXISTS usuarios_ajustes (
    id_ajuste SERIAL PRIMARY KEY,
    id_usuario INTEGER NOT NULL UNIQUE REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
    tema VARCHAR(20) DEFAULT 'light',
    idioma VARCHAR(10) DEFAULT 'es',
    notificaciones_activas BOOLEAN DEFAULT TRUE,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- 2. TABLA DE GALERÍA DE IMÁGENES (Archivos adjuntos, credenciales, evidencias)
-- =============================================================================
CREATE TABLE IF NOT EXISTS galeria_imagenes (
    id SERIAL PRIMARY KEY,
    nombre_archivo VARCHAR(255) NOT NULL,
    tipo_mime VARCHAR(50) NOT NULL,       -- Ejemplo: 'image/png' o 'image/jpeg'
    imagen_binaria BYTEA NOT NULL,        -- Almacenamiento seguro del archivo en binario
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- 3. TABLA DE CATEGORÍAS DE ARTÍCULOS E INVENTARIO
-- =============================================================================
CREATE TABLE IF NOT EXISTS categorias (
    id_categoria SERIAL PRIMARY KEY,
    categoria VARCHAR(100) NOT NULL UNIQUE,
    abreviacion VARCHAR(15) NOT NULL UNIQUE
);

-- =============================================================================
-- 4. TABLA DE BENEFICIARIOS (Pacientes y usuarios del centro comunitario)
-- =============================================================================
CREATE TABLE IF NOT EXISTS beneficiarios (
    id_beneficiario SERIAL PRIMARY KEY,
    nombre_completo VARCHAR(150) NOT NULL,
    identificacion VARCHAR(50) UNIQUE NOT NULL, -- Matrícula, INE, CURP o DNI
    telefono VARCHAR(20),
    correo VARCHAR(150),
    direccion TEXT,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Relación con la galería para fotografía de la identificación oficial
    id_imagen_identificacion INTEGER REFERENCES galeria_imagenes(id) ON DELETE SET NULL
);

-- =============================================================================
-- 5. TABLA DE INVENTARIO (Aparatos ortopédicos y equipo de apoyo)
-- =============================================================================
CREATE TABLE IF NOT EXISTS inventario (
    id_articulo SERIAL PRIMARY KEY,
    codigo_articulo VARCHAR(50) UNIQUE NOT NULL, -- SKU / Código generado por categoría
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    categoria VARCHAR(100),
    cantidad_total INTEGER NOT NULL DEFAULT 1,
    cantidad_disponible INTEGER NOT NULL DEFAULT 1,
    estado_fisico VARCHAR(50) DEFAULT 'Disponible', -- 'Disponible', 'En Mantenimiento', 'Baja'
    fecha_ingreso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Relación con galería para previsualización del objeto
    id_imagen_previsualizacion INTEGER REFERENCES galeria_imagenes(id) ON DELETE SET NULL
);

-- =============================================================================
-- 6. TABLA DE PRÉSTAMOS DE APARATOS ORTOPÉDICOS
-- =============================================================================
CREATE TABLE IF NOT EXISTS prestamos (
    id_prestamo SERIAL PRIMARY KEY,
    id_articulo INTEGER NOT NULL REFERENCES inventario(id_articulo),
    id_beneficiario INTEGER NOT NULL REFERENCES beneficiarios(id_beneficiario),
    id_usuario_autoriza INTEGER NOT NULL REFERENCES usuarios(id_usuario),
    fecha_prestamo TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_limite_devolucion DATE NOT NULL,
    estado_prestamo VARCHAR(50) DEFAULT 'Activo', -- 'Activo', 'Devuelto', 'Vencido', 'Cancelado'
    observaciones TEXT,
    -- Relaciones con la galería
    id_imagen_previsualizacion INTEGER REFERENCES galeria_imagenes(id) ON DELETE SET NULL,
    id_imagen_dano INTEGER REFERENCES galeria_imagenes(id) ON DELETE SET NULL
);

-- =============================================================================
-- 7. TABLA DE DEVOLUCIONES DE PRÉSTAMOS
-- =============================================================================
CREATE TABLE IF NOT EXISTS devoluciones (
    id_devolucion SERIAL PRIMARY KEY,
    id_prestamo INTEGER NOT NULL UNIQUE REFERENCES prestamos(id_prestamo),
    id_usuario_recibe INTEGER NOT NULL REFERENCES usuarios(id_usuario),
    fecha_devolucion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    estado_fisico_recibido VARCHAR(50) NOT NULL, -- Bueno, Regular, Dañado, Pérdida
    multa_o_cargo DECIMAL(10, 2) DEFAULT 0.00,
    observaciones TEXT,
    -- Evidencia fotográfica de daño al retornar
    id_imagen_prueba_dano INTEGER REFERENCES galeria_imagenes(id) ON DELETE SET NULL
);

-- =============================================================================
-- 8. NUEVO: MÓDULO DE FISIOTERAPIA Y REHABILITACIÓN
--    (Citas, agenda diaria, asistencia y notas de evolución clínica)
-- =============================================================================

-- 8.1 Expediente / Historial clínico base de fisioterapia por beneficiario
CREATE TABLE IF NOT EXISTS expedientes_fisioterapia (
    id_expediente SERIAL PRIMARY KEY,
    id_beneficiario INTEGER NOT NULL UNIQUE REFERENCES beneficiarios(id_beneficiario) ON DELETE CASCADE,
    diagnostico_principal VARCHAR(255) NOT NULL,
    antecedentes_clinicos TEXT,
    objetivo_terapeutico TEXT,
    total_sesiones_programadas INTEGER NOT NULL DEFAULT 10,
    estado_tratamiento VARCHAR(50) DEFAULT 'En Proceso', -- 'En Proceso', 'Concluido', 'Suspendido'
    fecha_inicio DATE DEFAULT CURRENT_DATE,
    fecha_conclusion DATE,
    id_fisioterapeuta_responsable INTEGER REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
    notas_generales TEXT,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8.2 Citas y Consultas de Fisioterapia (Agenda diaria interactiva)
CREATE TABLE IF NOT EXISTS citas_fisioterapia (
    id_cita SERIAL PRIMARY KEY,
    id_beneficiario INTEGER NOT NULL REFERENCES beneficiarios(id_beneficiario) ON DELETE CASCADE,
    id_fisioterapeuta INTEGER REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
    diagnostico_tratamiento VARCHAR(255) NOT NULL, -- Motivo / Terapia (ej. 'Rehabilitación de rodilla')
    fecha DATE NOT NULL,                           -- Fecha de la consulta (YYYY-MM-DD)
    hora VARCHAR(20) NOT NULL,                     -- Hora programada (ej. '08:00 A.M.')
    sesion_actual INTEGER NOT NULL DEFAULT 1,      -- Número de sesión actual
    sesion_total INTEGER NOT NULL DEFAULT 10,      -- Total de sesiones planificadas
    estado VARCHAR(50) NOT NULL DEFAULT 'Pendiente' 
        CHECK (estado IN ('Asistió', 'Faltó', 'Pendiente')),
    notas_evolucion TEXT,                          -- Avance clínico, técnicas aplicadas y respuesta del paciente
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- 9. NUEVO: MÓDULO DEL CHATBOT ASISTENTE CON IA (Gemini API)
--    (Historial de consultas, contexto de interacción y soporte técnico)
-- =============================================================================
CREATE TABLE IF NOT EXISTS historial_chatbot (
    id_mensaje SERIAL PRIMARY KEY,
    id_usuario INTEGER REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
    session_id VARCHAR(100),                       -- Identificador de sesión para agrupar diálogos
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('user', 'model', 'assistant')),
    contenido TEXT NOT NULL,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- 10. ÍNDICES DE RENDIMIENTO Y OPTIMIZACIÓN DE BÚSQUEDA
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_prestamos_estado ON prestamos(estado_prestamo);
CREATE INDEX IF NOT EXISTS idx_prestamos_beneficiario ON prestamos(id_beneficiario);
CREATE INDEX IF NOT EXISTS idx_inventario_disponible ON inventario(cantidad_disponible);
CREATE INDEX IF NOT EXISTS idx_inventario_codigo ON inventario(codigo_articulo);
CREATE INDEX IF NOT EXISTS idx_beneficiarios_identificacion ON beneficiarios(identificacion);

-- Índices específicos para el módulo de fisioterapia
CREATE INDEX IF NOT EXISTS idx_citas_fisio_fecha ON citas_fisioterapia(fecha);
CREATE INDEX IF NOT EXISTS idx_citas_fisio_beneficiario ON citas_fisioterapia(id_beneficiario);
CREATE INDEX IF NOT EXISTS idx_citas_fisio_estado ON citas_fisioterapia(estado);
CREATE INDEX IF NOT EXISTS idx_citas_fisio_fecha_estado ON citas_fisioterapia(fecha, estado);

-- Índices para chatbot
CREATE INDEX IF NOT EXISTS idx_chatbot_session ON historial_chatbot(session_id);

-- =============================================================================
-- 11. VISTAS SQL INTEGRADAS (COMPATIBILIDAD DIRECTA CON EL FRONTEND)
-- =============================================================================

-- Vista para el listado y reportes de la Agenda de Fisioterapia
-- Proyecta los campos tal y como los espera la interfaz en React (Fisioterapia.tsx y Beneficiarios.tsx)
CREATE OR REPLACE VIEW vista_agenda_fisioterapia AS
SELECT 
    c.id_cita AS id,
    c.id_beneficiario,
    b.nombre_completo AS beneficiario,
    b.identificacion,
    b.telefono,
    c.diagnostico_tratamiento AS tratamiento,
    c.fecha,
    c.hora,
    c.sesion_actual AS "sesionActual",
    c.sesion_total AS "sesionTotal",
    c.estado,
    c.notas_evolucion AS notas,
    c.id_fisioterapeuta,
    u.nombre AS fisioterapeuta_nombre,
    c.fecha_registro
FROM citas_fisioterapia c
JOIN beneficiarios b ON c.id_beneficiario = b.id_beneficiario
LEFT JOIN usuarios u ON c.id_fisioterapeuta = u.id_usuario;

-- =============================================================================
-- 12. DATOS SEMILLA INICIALES (SEED DATA REALISTA Y COMPATIBLE)
-- =============================================================================

-- 12.1 Categorías oficiales de inventario
INSERT INTO categorias (id_categoria, categoria, abreviacion) VALUES
    (1, 'Sillas de Ruedas', 'SR'),
    (2, 'Andaderas', 'AND'),
    (3, 'Muletas', 'MUL'),
    (4, 'Bastones', 'BAS'),
    (5, 'Férulas y Ortesis', 'FER')
ON CONFLICT (id_categoria) DO NOTHING;

-- 12.2 Usuario Administrador y Terapeuta
INSERT INTO usuarios (id_usuario, nombre, correo, password_hash, rol, activo, verificado) VALUES
    (1, 'Admin Ortopedia', 'admin@palabrasdeesperanza.org', '$2a$10$wT2B18uH3mR2t6M2tW1mZeB.Z9kC0YkXvP2E0tYpI9eTzV5wY4gK2', 'admin', TRUE, TRUE),
    (2, 'Lic. Fisioterapia', 'fisioterapia@palabrasdeesperanza.org', '$2a$10$wT2B18uH3mR2t6M2tW1mZeB.Z9kC0YkXvP2E0tYpI9eTzV5wY4gK2', 'fisioterapeuta', TRUE, TRUE)
ON CONFLICT (id_usuario) DO NOTHING;

-- 12.3 Beneficiarios registrados
INSERT INTO beneficiarios (id_beneficiario, nombre_completo, identificacion, telefono, correo, direccion) VALUES
    (1, 'Mariana Estrada', 'EASM850614HDFRRN02', '638 102 3344', 'mariana.estrada@gmail.com', 'Col. Centro, Calle 5ta #120'),
    (2, 'Carlos Villalobos', 'VILC920310HJCNSL05', '638 383 1122', 'carlos.villalobos@hotmail.com', 'Col. Ferrocarrilera, Av. Juárez #45'),
    (3, 'Lucía Méndez', 'MELP781125MDFRRN09', '638 105 7788', 'lucia.mendez@outlook.com', 'Col. Brisas del Golfo, Manzana 3 Lote 8'),
    (4, 'Ricardo Rocha', 'RORR800101HDFRRN01', '638 111 2233', 'ricardo.rocha@yahoo.com', 'Col. Esperanza, Calle Sonora #505'),
    (5, 'Elena Guajardo', 'GUGE880512MDFRRN04', '638 382 9900', 'elena.guajardo@gmail.com', 'Col. San Rafael, Calle Benito Juárez #12')
ON CONFLICT (id_beneficiario) DO NOTHING;

-- 12.4 Inventario ortopédico de muestra
INSERT INTO inventario (id_articulo, codigo_articulo, nombre, descripcion, categoria, cantidad_total, cantidad_disponible, estado_fisico) VALUES
    (1, 'SR-001', 'Silla de Ruedas Estándar Plegable', 'Estructura de acero cromado con reposapiés desmontables', 'Sillas de Ruedas', 5, 3, 'Disponible'),
    (2, 'AND-001', 'Andadera de Aluminio con Ruedas', 'Andadera ortopédica ligera de doble función con frenos de mano', 'Andaderas', 4, 3, 'Disponible'),
    (3, 'MUL-001', 'Muletas Canadienses de Adulto', 'Par de muletas con coderas articuladas ajustables', 'Muletas', 6, 4, 'Disponible'),
    (4, 'BAS-001', 'Bastón de Cuatro Puntos', 'Base amplia tipo trípode/cuadrípode de alta estabilidad', 'Bastones', 8, 7, 'Disponible')
ON CONFLICT (id_articulo) DO NOTHING;

-- 12.5 Citas de Fisioterapia iniciales sincronizadas con la agenda (Días relativos a hoy)
INSERT INTO citas_fisioterapia (id_cita, id_beneficiario, id_fisioterapeuta, diagnostico_tratamiento, fecha, hora, sesion_actual, sesion_total, estado, notas_evolucion) VALUES
    -- Citas para HOY
    (1, 4, 2, 'Rehabilitación de rodilla', CURRENT_DATE, '07:30 A.M.', 3, 10, 'Asistió', 'Mejoría notable en flexión y extensión. Realizó ejercicios con banda elástica.'),
    (2, 2, 2, 'Terapia de hombro', CURRENT_DATE, '08:30 A.M.', 3, 10, 'Asistió', 'Sesión enfocada en manguito rotador y crioterapia analgésica.'),
    (3, 3, 2, 'Fortalecimiento de tobillo', CURRENT_DATE, '09:00 A.M.', 4, 8, 'Asistió', 'Reeducación de la marcha en barras paralelas sin apoyo auxiliar.'),
    (4, 1, 2, 'Terapia de columna lumbar', CURRENT_DATE, '10:30 A.M.', 2, 10, 'Pendiente', 'Aplicación de calor local y ejercicios Williams para lumbalgia.'),
    (5, 5, 2, 'Rehabilitación de muñeca y mano', CURRENT_DATE, '11:30 A.M.', 5, 12, 'Pendiente', 'Ejercicios de prensión y movilidad articular con plastilina terapéutica.'),
    
    -- Citas para MAÑANA
    (6, 4, 2, 'Terapia de hombro y espalda', CURRENT_DATE + 1, '08:00 A.M.', 4, 10, 'Pendiente', 'Seguimiento de fortalecimiento del dorsal y manguito rotador.'),
    (7, 2, 2, 'Mecanoterapia y estiramientos', CURRENT_DATE + 1, '09:30 A.M.', 4, 10, 'Pendiente', 'Continuación del protocolo de movilidad pasiva asistida.'),
    
    -- Citas de AYER
    (8, 4, 2, 'Terapia de hombro', CURRENT_DATE - 1, '08:30 A.M.', 2, 10, 'Faltó', 'Paciente no se presentó a su sesión programada sin previo aviso.'),
    (9, 2, 2, 'Terapia de hombro', CURRENT_DATE - 1, '07:30 A.M.', 2, 10, 'Asistió', 'Excelente respuesta al estiramiento activo asistido.'),
    (10, 3, 2, 'Fisioterapia de marcha', CURRENT_DATE - 1, '10:00 A.M.', 3, 8, 'Asistió', 'Ejercicios de propiocepción sobre colchoneta y plato de Freeman.'),
    
    -- Citas en 2 DÍAS
    (11, 5, 2, 'Terapia ocupacional y motricidad', CURRENT_DATE + 2, '11:00 A.M.', 6, 12, 'Pendiente', 'Entrenamiento funcional de actividades de la vida diaria.')
ON CONFLICT (id_cita) DO NOTHING;

-- Reiniciar las secuencias automáticas de IDs al valor máximo actual
SELECT setval(pg_get_serial_sequence('usuarios', 'id_usuario'), COALESCE(MAX(id_usuario), 1)) FROM usuarios;
SELECT setval(pg_get_serial_sequence('categorias', 'id_categoria'), COALESCE(MAX(id_categoria), 1)) FROM categorias;
SELECT setval(pg_get_serial_sequence('beneficiarios', 'id_beneficiario'), COALESCE(MAX(id_beneficiario), 1)) FROM beneficiarios;
SELECT setval(pg_get_serial_sequence('inventario', 'id_articulo'), COALESCE(MAX(id_articulo), 1)) FROM inventario;
SELECT setval(pg_get_serial_sequence('citas_fisioterapia', 'id_cita'), COALESCE(MAX(id_cita), 1)) FROM citas_fisioterapia;
