package controllers

import (
	"strings"

	beego "github.com/beego/beego/v2/server/web"

	"thehousefit_mid/models"
	"thehousefit_mid/services"
)

type ProductosController struct {
	beego.Controller
}

// GET /api/v1/productos
func (c *ProductosController) Listar() {
	var productos []models.Producto
	if !listarColeccion(&c.Controller, "productos", &productos) {
		return
	}

	responder(&c.Controller, 200, productos)
}

// POST /api/v1/productos
func (c *ProductosController) Crear() {
	_, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	var producto models.Producto

	if !leerCuerpo(&c.Controller, &producto) {
		return
	}

	if strings.TrimSpace(producto.Nombre) == "" {
		responderError(&c.Controller, 400, "El nombre es obligatorio.")
		return
	}
	if !montoValido(producto.Precio, true) {
		responderError(&c.Controller, 400, "El precio indicado no es válido.")
		return
	}
	if producto.Stock < 0 {
		responderError(&c.Controller, 400, "El stock no puede ser negativo.")
		return
	}

	producto.Id = 0
	crearEnColeccion(&c.Controller, "productos", producto)
}

// PUT /api/v1/productos/:id
func (c *ProductosController) Actualizar() {
	_, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}

	var cambios map[string]interface{}
	if !leerCuerpo(&c.Controller, &cambios) {
		return
	}
	delete(cambios, "id")

	if rawPrecio, existe := cambios["precio"]; existe {
		precio, ok := rawPrecio.(float64)
		if !ok || !montoValido(precio, true) {
			responderError(&c.Controller, 400, "El precio indicado no es válido.")
			return
		}
	}
	if rawStock, existe := cambios["stock"]; existe {
		stock, ok := rawStock.(float64)
		if !ok || stock < 0 {
			responderError(&c.Controller, 400, "El stock no puede ser negativo.")
			return
		}
	}

	var actualizado map[string]interface{}
	if err := services.NuevoServicioCrud().Actualizar("productos", id, cambios, &actualizado); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responder(&c.Controller, 200, actualizado)
}

// DELETE /api/v1/productos/:id
func (c *ProductosController) Borrar() {
	_, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	borrarDeColeccion(&c.Controller, "productos")
}
