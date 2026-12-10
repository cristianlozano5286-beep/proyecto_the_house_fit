-- =====================================================================
-- 10_resenas_usuario_id.sql
-- Relaciona cada reseña de gimnasio con el usuario autenticado que la
-- publicó (usuario_id) y agrega índices para consultas por gimnasio y usuario.
-- =====================================================================

BEGIN;

DROP VIEW IF EXISTS crud_resenas;

ALTER TABLE resenas
    ADD COLUMN IF NOT EXISTS usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_resenas_gimnasio_id ON resenas(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_resenas_usuario_id ON resenas(usuario_id);

-- Backfill opcional para reseñas históricas cuyo nombre de usuario coincida exactamente
UPDATE resenas r
SET usuario_id = u.id
FROM usuarios u
WHERE r.usuario_id IS NULL
  AND LOWER(TRIM(r.usuario)) = LOWER(TRIM(u.nombre));

CREATE OR REPLACE VIEW crud_resenas AS SELECT * FROM resenas;

COMMIT;
