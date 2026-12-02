package controllers

import (
	"strings"

	beego "github.com/beego/beego/v2/server/web"

	"thehousefit_mid/models"
	"thehousefit_mid/services"
)

type InstructoresController struct {
	beego.Controller
}

// GET /api/v1/instructores
func (c *InstructoresController) Listar() {
	var instructores []models.Instructor
	if !listarColeccion(&c.Controller, "instructores", &instructores) {
		return
	}

	responder(&c.Controller, 200, instructores)
}

// POST /api/v1/instructores
func (c *InstructoresController) Crear() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	var instructor models.Instructor

	if !leerCuerpo(&c.Controller, &instructor) {
		return
	}

	if strings.TrimSpace(instructor.Nombre) == "" {
		responderError(&c.Controller, 400, "El nombre es obligatorio.")
		return
	}

	if sesion.Rol == "Creador gym" {
		if instructor.GimnasioId == nil || *instructor.GimnasioId <= 0 {
			responderError(&c.Controller, 400, "Debes asociar el instructor a uno de tus gimnasios.")
			return
		}
		if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, *instructor.GimnasioId); !ok {
			return
		}
	}

	instructor.Id = 0
	crearEnColeccion(&c.Controller, "instructores", instructor)
}

// PUT /api/v1/instructores/:id
func (c *InstructoresController) Actualizar() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}

	if sesion.Rol == "Creador gym" {
		var actual models.Instructor
		if err := services.NuevoServicioCrud().Obtener("instructores", id, &actual); err != nil {
			errorCrud(&c.Controller, err)
			return
		}
		if actual.GimnasioId == nil {
			responderError(&c.Controller, 403, "Solo el administrador puede gestionar instructores sin gimnasio asignado.")
			return
		}
		if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, *actual.GimnasioId); !ok {
			return
		}
	}

	var cambios map[string]interface{}
	if !leerCuerpo(&c.Controller, &cambios) {
		return
	}
	delete(cambios, "id")

	if sesion.Rol == "Creador gym" {
		if rawGym, existe := cambios["gimnasioId"]; existe {
			if rawGym == nil {
				responderError(&c.Controller, 400, "Debes mantener un gimnasio asignado de tu propiedad.")
				return
			}
			gymNum, ok := rawGym.(float64)
			if !ok || int(gymNum) <= 0 {
				responderError(&c.Controller, 400, "El gimnasioId indicado no es válido.")
				return
			}
			if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, int(gymNum)); !ok {
				return
			}
		}
	}

	var actualizado map[string]interface{}
	if err := services.NuevoServicioCrud().Actualizar("instructores", id, cambios, &actualizado); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responder(&c.Controller, 200, actualizado)
}

// DELETE /api/v1/instructores/:id
func (c *InstructoresController) Borrar() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}

	if sesion.Rol == "Creador gym" {
		var actual models.Instructor
		if err := services.NuevoServicioCrud().Obtener("instructores", id, &actual); err != nil {
			errorCrud(&c.Controller, err)
			return
		}
		if actual.GimnasioId == nil {
			responderError(&c.Controller, 403, "Solo el administrador puede eliminar instructores sin gimnasio asignado.")
			return
		}
		if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, *actual.GimnasioId); !ok {
			return
		}
	}

	if err := services.NuevoServicioCrud().Borrar("instructores", id); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responderVacio(&c.Controller)
}
