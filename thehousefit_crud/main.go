package main

import (
	"database/sql"
	"fmt"
	"os"
	"strings"
	"time"

	_ "github.com/lib/pq"

	beego "github.com/beego/beego/v2/server/web"

	"thehousefit_crud/controllers"
	_ "thehousefit_crud/routers"
)

func leerConfigBD(envKey, confKey, defecto string) string {
	if val := strings.TrimSpace(os.Getenv(envKey)); val != "" {
		return val
	}
	return beego.AppConfig.DefaultString(confKey, defecto)
}

func main() {
	if beego.BConfig.Listen.HTTPAddr == "" {
		beego.BConfig.Listen.HTTPAddr = "127.0.0.1"
	}
	conexion := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=%s",
		leerConfigBD("THF_DB_HOST", "bd_host", "localhost"),
		leerConfigBD("THF_DB_PORT", "bd_puerto", "5432"),
		leerConfigBD("THF_DB_USER", "bd_usuario", "postgres"),
		leerConfigBD("THF_DB_PASS", "bd_clave", ""),
		leerConfigBD("THF_DB_NAME", "bd_nombre", "db_thehousefit"),
		leerConfigBD("THF_DB_SSLMODE", "bd_sslmode", "disable"))

	bd, err := sql.Open("postgres", conexion)
	if err != nil {
		fmt.Println("No se pudo abrir la base de datos:", err)
		return
	}
	bd.SetMaxOpenConns(25)
	bd.SetMaxIdleConns(10)
	bd.SetConnMaxLifetime(5 * time.Minute)

	// probamos la conexion antes de arrancar
	err = bd.Ping()
	if err != nil {
		fmt.Println("No se pudo conectar a PostgreSQL, revisa conf/app.conf:", err)
		return
	}
	fmt.Println("Conectado a PostgreSQL")

	asegurarTablasMembresias(bd)
	asegurarCatalogoTienda(bd)
	asegurarMigracionesIncrementales(bd)

	controllers.BD = bd

	beego.Run()
}

func asegurarTablasMembresias(bd *sql.DB) {
	ddl := `
CREATE TABLE IF NOT EXISTS membresias_gym (
    id                   SERIAL PRIMARY KEY,
    gimnasio_id          INT NOT NULL DEFAULT 1,
    gimnasio_nombre      VARCHAR(150) NOT NULL DEFAULT '',
    nombre               VARCHAR(120) NOT NULL,
    cedula               VARCHAR(40)  NOT NULL,
    correo               VARCHAR(140) NOT NULL DEFAULT '',
    celular              VARCHAR(40)  NOT NULL DEFAULT '',
    direccion_residencia TEXT         NOT NULL DEFAULT '',
    tipo_membresia       VARCHAR(20)  NOT NULL DEFAULT 'mensual',
    monto                NUMERIC(12,2) NOT NULL DEFAULT 0,
    moneda               VARCHAR(10)  NOT NULL DEFAULT 'COP',
    metodo_pago          VARCHAR(80)  NOT NULL DEFAULT '',
    fecha_pago           VARCHAR(20)  NOT NULL DEFAULT '',
    fecha_vencimiento    VARCHAR(20)  NOT NULL DEFAULT '',
    total_ingresos       INT          NOT NULL DEFAULT 1,
    ultimo_ingreso       VARCHAR(80)  NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS membresias_gym_cedula_idx ON membresias_gym (cedula);
CREATE INDEX IF NOT EXISTS membresias_gym_gimnasio_idx ON membresias_gym (gimnasio_id);

CREATE TABLE IF NOT EXISTS ingresos_cedula (
    id              SERIAL PRIMARY KEY,
    afiliado_id     INT NOT NULL DEFAULT 0,
    cedula          VARCHAR(40)  NOT NULL,
    nombre          VARCHAR(120) NOT NULL DEFAULT '',
    gimnasio_id     INT NOT NULL DEFAULT 0,
    gimnasio_nombre VARCHAR(150) NOT NULL DEFAULT '',
    tipo_membresia  VARCHAR(20)  NOT NULL DEFAULT 'mensual',
    fecha_hora      VARCHAR(80)  NOT NULL DEFAULT '',
    autorizado      BOOLEAN      NOT NULL DEFAULT TRUE,
    observacion     TEXT         NOT NULL DEFAULT ''
);

CREATE OR REPLACE VIEW crud_membresias_gym AS SELECT * FROM membresias_gym;
CREATE OR REPLACE VIEW crud_ingresos_cedula AS SELECT * FROM ingresos_cedula;

INSERT INTO crud_colecciones (coleccion, tabla, solo_leer) VALUES
    ('membresias-gym', 'membresias_gym', FALSE),
    ('ingresos-cedula', 'ingresos_cedula', FALSE)
ON CONFLICT (coleccion) DO NOTHING;
`
	if _, err := bd.Exec(ddl); err != nil {
		fmt.Println("Aviso al asegurar tablas de membresias:", err)
		return
	}

	var total int
	if err := bd.QueryRow("SELECT COUNT(*) FROM membresias_gym").Scan(&total); err == nil && total == 0 {
		seed := `
INSERT INTO membresias_gym (gimnasio_id, gimnasio_nombre, nombre, cedula, correo, celular, direccion_residencia, tipo_membresia, monto, moneda, metodo_pago, fecha_pago, fecha_vencimiento, total_ingresos, ultimo_ingreso) VALUES
(12, 'KAIROS GYM', 'Alejandro Demo', '1000000100', 'afiliado.demo@example.com', '3000000100', 'Calle 34 A #678 · Yopal', 'mensual', 116351, 'COP', 'Transferencia / Nequi', TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD'), TO_CHAR(CURRENT_DATE + INTERVAL '30 days', 'YYYY-MM-DD'), 1, 'Recién registrado'),
(12, 'KAIROS GYM', 'Carlos Andrés Mendoza', '1000000101', 'carlos.demo@example.com', '3000000101', 'Calle 24 # 18-35, Barrio El Nogal · Yopal', 'mensual', 116351, 'COP', 'Transferencia / Nequi', TO_CHAR(CURRENT_DATE - INTERVAL '5 days', 'YYYY-MM-DD'), TO_CHAR(CURRENT_DATE + INTERVAL '25 days', 'YYYY-MM-DD'), 5, 'Hoy, 06:45 a. m.'),
(12, 'KAIROS GYM', 'Laura Valentina Rojas', '1000000102', 'laura.demo@example.com', '3000000102', 'Transversal 7 # 35-10, Zona Deportiva · Yopal', 'diaria', 15000, 'COP', 'Efectivo en Sede', TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD'), TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD'), 1, 'Hoy, 07:30 a. m.'),
(1, 'KAIROS GYM', 'Jhon Sebastián Pérez', '1000000103', 'jhon.demo@example.com', '3000000103', 'Carrera 19 # 14-60, Barrio Centro · Yopal', 'mensual', 120000, 'COP', 'Tarjeta Débito / Crédito', TO_CHAR(CURRENT_DATE - INTERVAL '10 days', 'YYYY-MM-DD'), TO_CHAR(CURRENT_DATE + INTERVAL '20 days', 'YYYY-MM-DD'), 8, 'Hoy, 08:15 a. m.');
`
		_, _ = bd.Exec(seed)
	}
}

func asegurarCatalogoTienda(bd *sql.DB) {
	var totalConSlug int
	err := bd.QueryRow("SELECT COUNT(*) FROM productos WHERE COALESCE(slug, '') <> ''").Scan(&totalConSlug)
	if err == nil && totalConSlug >= 29 {
		return
	}

	rutas := []string{
		"../thehousefit_db/08_tienda_catalogo.sql",
		"thehousefit_db/08_tienda_catalogo.sql",
	}
	for _, ruta := range rutas {
		contenido, errRead := os.ReadFile(ruta)
		if errRead != nil {
			continue
		}
		if _, errExec := bd.Exec(string(contenido)); errExec != nil {
			fmt.Println("Aviso al sincronizar catalogo de tienda:", errExec)
		} else {
			fmt.Println("Catalogo de tienda sincronizado en PostgreSQL desde", ruta)
		}
		return
	}
}

// asegurarMigracionesIncrementales aplica de forma idempotente las migraciones
// 09 (rol Creador gym), 10 (usuario_id en resenas) y 11 (propietario_id en productos)
// para que instalaciones existentes funcionen sin pasos manuales.
func asegurarMigracionesIncrementales(bd *sql.DB) {
	ddl := `
BEGIN;
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_rol_check;
ALTER TABLE usuarios
    ADD CONSTRAINT usuarios_rol_check
    CHECK (rol IN ('Administrador','Entrenador','Usuario','Creador gym'));

DROP VIEW IF EXISTS crud_resenas;
ALTER TABLE resenas
    ADD COLUMN IF NOT EXISTS usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_resenas_gimnasio_id ON resenas(gimnasio_id);
CREATE INDEX IF NOT EXISTS idx_resenas_usuario_id ON resenas(usuario_id);
CREATE OR REPLACE VIEW crud_resenas AS SELECT * FROM resenas;

DROP VIEW IF EXISTS crud_productos;
ALTER TABLE productos
    ADD COLUMN IF NOT EXISTS propietario_id INT REFERENCES usuarios(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_productos_propietario_id ON productos(propietario_id);
CREATE OR REPLACE VIEW crud_productos AS SELECT * FROM productos;
COMMIT;
`
	if _, err := bd.Exec(ddl); err != nil {
		fmt.Println("Aviso al aplicar migraciones incrementales:", err)
	}
}
