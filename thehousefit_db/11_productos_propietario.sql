-- =====================================================================
-- 11_productos_propietario.sql
-- Agrega propietario_id a productos para que un Creador gym solo pueda
-- editar o eliminar sus propios productos sin alterar el catálogo global.
-- =====================================================================

BEGIN;

DROP VIEW IF EXISTS crud_productos;

ALTER TABLE productos
    ADD COLUMN IF NOT EXISTS propietario_id INT REFERENCES usuarios(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_productos_propietario_id ON productos(propietario_id);

CREATE OR REPLACE VIEW crud_productos AS SELECT * FROM productos;

COMMIT;
