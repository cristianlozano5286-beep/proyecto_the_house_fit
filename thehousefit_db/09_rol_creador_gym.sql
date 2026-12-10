-- Permite el rol 'Creador gym' en instalaciones existentes (idempotente).
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_rol_check;
ALTER TABLE usuarios
    ADD CONSTRAINT usuarios_rol_check
    CHECK (rol IN ('Administrador','Entrenador','Usuario','Creador gym'));
