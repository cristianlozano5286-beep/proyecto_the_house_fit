package controllers

import (
	"math"
	"strconv"
	"strings"

	beego "github.com/beego/beego/v2/server/web"

	"thehousefit_mid/models"
	"thehousefit_mid/services"
)

type MembresiasController struct {
	beego.Controller
}

const montoMaximoMembresia = 50000000.0

var camposActualizablesMembresia = map[string]bool{
	"gimnasioId":          true,
	"gimnasioNombre":      true,
	"nombre":              true,
	"cedula":              true,
	"correo":              true,
	"celular":             true,
	"direccionResidencia": true,
	"tipoMembresia":       true,
	"monto":               true,
	"moneda":              true,
	"metodoPago":          true,
	"fechaPago":           true,
	"fechaVencimiento":    true,
	"totalIngresos":       true,
	"ultimoIngreso":       true,
}

func normalizarTipoMembresia(tipo string) (string, bool) {
	t := strings.ToLower(strings.TrimSpace(tipo))
	if t == "" {
		return "mensual", true
	}
	if t != "mensual" && t != "diaria" {
		return "", false
	}
	return t, true
}

func montoValido(monto float64, permitirCero bool) bool {
	if math.IsNaN(monto) || math.IsInf(monto, 0) {
		return false
	}
	if permitirCero {
		return monto >= 0 && monto <= montoMaximoMembresia
	}
	return monto > 0 && monto <= montoMaximoMembresia
}

// GET /api/v1/membresias
// Solo Administrador (ve todas) o Creador gym (ve únicamente las de sus gimnasios)
func (c *MembresiasController) Listar() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	var lista []models.MembresiaGym
	if !listarColeccion(&c.Controller, "membresias-gym", &lista) {
		return
	}

	if sesion.Rol == "Administrador" {
		responder(&c.Controller, 200, lista)
		return
	}

	propios, ok := gimnasiosDelUsuario(&c.Controller, sesion.ID)
	if !ok {
		return
	}

	filtradas := []models.MembresiaGym{}
	for _, m := range lista {
		if _, pertenece := propios[m.GimnasioId]; pertenece {
			filtradas = append(filtradas, m)
		}
	}
	responder(&c.Controller, 200, filtradas)
}

// POST /api/v1/membresias
// Requiere sesión iniciada:
// - Usuario / Entrenador: puede registrar su propia compra de membresía en cualquier gimnasio existente.
// - Creador gym: puede registrar afiliados en sus propios gimnasios (o su propia compra personal).
// - Administrador: puede registrar en cualquier gimnasio existente.
func (c *MembresiasController) Crear() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	var nueva models.MembresiaGym
	if !leerCuerpo(&c.Controller, &nueva) {
		return
	}

	nueva.Id = 0
	nueva.Nombre = truncarTexto(strings.TrimSpace(nueva.Nombre), 120)
	nueva.Cedula = truncarTexto(strings.TrimSpace(nueva.Cedula), 40)
	nueva.Correo = truncarTexto(strings.ToLower(strings.TrimSpace(nueva.Correo)), 140)
	nueva.Celular = truncarTexto(strings.TrimSpace(nueva.Celular), 40)
	nueva.DireccionResidencia = truncarTexto(strings.TrimSpace(nueva.DireccionResidencia), 300)
	nueva.Moneda = truncarTexto(strings.ToUpper(strings.TrimSpace(nueva.Moneda)), 10)
	nueva.MetodoPago = truncarTexto(strings.TrimSpace(nueva.MetodoPago), 80)
	nueva.FechaPago = truncarTexto(strings.TrimSpace(nueva.FechaPago), 20)
	nueva.FechaVencimiento = truncarTexto(strings.TrimSpace(nueva.FechaVencimiento), 20)
	nueva.UltimoIngreso = truncarTexto(strings.TrimSpace(nueva.UltimoIngreso), 80)

	if nueva.GimnasioId <= 0 {
		responderError(&c.Controller, 400, "Debes indicar un gimnasio válido.")
		return
	}
	if len(nueva.Nombre) < 2 {
		responderError(&c.Controller, 400, "El nombre del afiliado es obligatorio.")
		return
	}
	if len(nueva.Cedula) < 4 {
		responderError(&c.Controller, 400, "La cédula del afiliado es obligatoria.")
		return
	}

	tipo, okTipo := normalizarTipoMembresia(nueva.TipoMembresia)
	if !okTipo {
		responderError(&c.Controller, 400, "El tipo de membresía debe ser 'mensual' o 'diaria'.")
		return
	}
	nueva.TipoMembresia = tipo

	if !montoValido(nueva.Monto, true) {
		responderError(&c.Controller, 400, "El monto indicado no es válido.")
		return
	}

	var gimnasio models.Gimnasio
	if err := services.NuevoServicioCrud().Obtener("gimnasios", strconv.Itoa(nueva.GimnasioId), &gimnasio); err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	// Si es Usuario o Entrenador, aseguramos correo de sesión cuando viene vacío
	if sesion.Rol != "Administrador" && sesion.Rol != "Creador gym" && nueva.Correo == "" {
		nueva.Correo = strings.ToLower(strings.TrimSpace(sesion.Correo))
	}

	if nueva.GimnasioNombre == "" {
		nueva.GimnasioNombre = gimnasio.Nombre
	} else {
		nueva.GimnasioNombre = truncarTexto(strings.TrimSpace(nueva.GimnasioNombre), 150)
	}
	if nueva.Moneda == "" {
		nueva.Moneda = "COP"
	}
	if nueva.TotalIngresos < 1 {
		nueva.TotalIngresos = 1
	}

	crearEnColeccion(&c.Controller, "membresias-gym", nueva)
}

// PUT /api/v1/membresias/:id
// Solo Administrador o Creador gym propietario del gimnasio de la membresía
func (c *MembresiasController) Actualizar() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}

	var actual models.MembresiaGym
	if err := services.NuevoServicioCrud().Obtener("membresias-gym", id, &actual); err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	if sesion.Rol == "Creador gym" {
		if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, actual.GimnasioId); !ok {
			return
		}
	}

	var raw map[string]interface{}
	if !leerCuerpo(&c.Controller, &raw) {
		return
	}

	cambios := make(map[string]interface{})
	for clave, valor := range raw {
		if !camposActualizablesMembresia[clave] {
			continue
		}
		cambios[clave] = valor
	}
	if len(cambios) == 0 {
		responderError(&c.Controller, 400, "No se enviaron campos válidos para actualizar.")
		return
	}

	if rawTipo, existe := cambios["tipoMembresia"]; existe {
		tipoStr, ok := rawTipo.(string)
		if !ok {
			responderError(&c.Controller, 400, "El tipo de membresía no es válido.")
			return
		}
		tipoNorm, ok := normalizarTipoMembresia(tipoStr)
		if !ok {
			responderError(&c.Controller, 400, "El tipo de membresía debe ser 'mensual' o 'diaria'.")
			return
		}
		cambios["tipoMembresia"] = tipoNorm
	}

	if rawMonto, existe := cambios["monto"]; existe {
		montoNum, ok := rawMonto.(float64)
		if !ok || !montoValido(montoNum, true) {
			responderError(&c.Controller, 400, "El monto indicado no es válido.")
			return
		}
	}

	if rawGymId, existe := cambios["gimnasioId"]; existe {
		gymNum, ok := rawGymId.(float64)
		nuevoGymId := int(gymNum)
		if !ok || nuevoGymId <= 0 {
			responderError(&c.Controller, 400, "El gimnasioId indicado no es válido.")
			return
		}
		if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, nuevoGymId); !ok {
			return
		}
		cambios["gimnasioId"] = nuevoGymId
	}

	var actualizado models.MembresiaGym
	if err := services.NuevoServicioCrud().Actualizar("membresias-gym", id, cambios, &actualizado); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responder(&c.Controller, 200, actualizado)
}

// DELETE /api/v1/membresias/:id
// Solo Administrador o Creador gym propietario del gimnasio de la membresía
func (c *MembresiasController) Borrar() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}

	var actual models.MembresiaGym
	if err := services.NuevoServicioCrud().Obtener("membresias-gym", id, &actual); err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	if sesion.Rol == "Creador gym" {
		if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, actual.GimnasioId); !ok {
			return
		}
	}

	if err := services.NuevoServicioCrud().Borrar("membresias-gym", id); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responderVacio(&c.Controller)
}

// GET /api/v1/membresias/ingresos
// Solo Administrador (ve todos) o Creador gym (ve solo ingresos de sus gimnasios)
func (c *MembresiasController) ListarIngresos() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	var lista []models.IngresoCedula
	if !listarColeccion(&c.Controller, "ingresos-cedula", &lista) {
		return
	}

	if sesion.Rol == "Administrador" {
		responder(&c.Controller, 200, lista)
		return
	}

	propios, ok := gimnasiosDelUsuario(&c.Controller, sesion.ID)
	if !ok {
		return
	}

	filtrados := []models.IngresoCedula{}
	for _, ing := range lista {
		if _, pertenece := propios[ing.GimnasioId]; pertenece {
			filtrados = append(filtrados, ing)
		}
	}
	responder(&c.Controller, 200, filtrados)
}

// POST /api/v1/membresias/ingresos
// Solo Administrador o Creador gym propietario del gimnasio
func (c *MembresiasController) CrearIngreso() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	var ingreso models.IngresoCedula
	if !leerCuerpo(&c.Controller, &ingreso) {
		return
	}

	ingreso.Id = 0
	ingreso.Cedula = truncarTexto(strings.TrimSpace(ingreso.Cedula), 40)
	ingreso.Nombre = truncarTexto(strings.TrimSpace(ingreso.Nombre), 120)
	ingreso.GimnasioNombre = truncarTexto(strings.TrimSpace(ingreso.GimnasioNombre), 150)
	ingreso.FechaHora = truncarTexto(strings.TrimSpace(ingreso.FechaHora), 80)
	ingreso.Observacion = truncarTexto(strings.TrimSpace(ingreso.Observacion), 400)

	if len(ingreso.Cedula) < 4 {
		responderError(&c.Controller, 400, "La cédula es obligatoria para registrar un ingreso.")
		return
	}

	gimnasio, ok := verificarAccesoGimnasio(&c.Controller, sesion, ingreso.GimnasioId)
	if !ok {
		return
	}
	if ingreso.GimnasioNombre == "" {
		ingreso.GimnasioNombre = gimnasio.Nombre
	}

	tipo, okTipo := normalizarTipoMembresia(ingreso.TipoMembresia)
	if !okTipo {
		responderError(&c.Controller, 400, "El tipo de membresía debe ser 'mensual' o 'diaria'.")
		return
	}
	ingreso.TipoMembresia = tipo

	crearEnColeccion(&c.Controller, "ingresos-cedula", ingreso)
}
