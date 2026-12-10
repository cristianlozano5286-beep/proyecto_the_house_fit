package controllers

import (
	"strconv"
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
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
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
	if sesion.Rol == "Creador gym" {
		uid, _ := strconv.Atoi(sesion.ID)
		if uid > 0 {
			producto.PropietarioId = &uid
		}
		// Solo el administrador puede asignar slugs del catálogo oficial
		producto.Slug = ""
	}
	crearEnColeccion(&c.Controller, "productos", producto)
}

func (c *ProductosController) exigirPermisoProducto() (string, *services.Claims, bool) {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return "", nil, false
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return "", nil, false
	}

	if sesion.Rol == "Administrador" {
		return id, sesion, true
	}

	var actual models.Producto
	if err := services.NuevoServicioCrud().Obtener("productos", id, &actual); err != nil {
		errorCrud(&c.Controller, err)
		return "", nil, false
	}

	if actual.PropietarioId == nil || strconv.Itoa(*actual.PropietarioId) != sesion.ID {
		responderError(&c.Controller, 403, "Solo el propietario del producto o un administrador puede gestionarlo.")
		return "", nil, false
	}

	return id, sesion, true
}

// PUT /api/v1/productos/:id
func (c *ProductosController) Actualizar() {
	id, sesion, valido := c.exigirPermisoProducto()
	if !valido {
		return
	}

	var cambios map[string]interface{}
	if !leerCuerpo(&c.Controller, &cambios) {
		return
	}
	delete(cambios, "id")
	delete(cambios, "propietarioId")
	delete(cambios, "propietario_id")
	if sesion.Rol != "Administrador" {
		delete(cambios, "slug")
	}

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
	id, _, valido := c.exigirPermisoProducto()
	if !valido {
		return
	}

	if err := services.NuevoServicioCrud().Borrar("productos", id); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responderVacio(&c.Controller)
}
