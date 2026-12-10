package controllers

import (
	"math"
	"strconv"
	"strings"

	beego "github.com/beego/beego/v2/server/web"

	"thehousefit_mid/models"
	"thehousefit_mid/services"
)

type BlogController struct {
	beego.Controller
}

// GET /api/v1/resenas?gimnasioId=1&usuarioId=3
func (c *BlogController) ListarResenas() {
	var resenas []models.Resena
	if !listarColeccion(&c.Controller, "resenas", &resenas) {
		return
	}

	gimnasioId := strings.TrimSpace(c.GetString("gimnasioId"))
	usuarioId := strings.TrimSpace(c.GetString("usuarioId"))

	resultado := []models.Resena{}
	for _, r := range resenas {
		if gimnasioId != "" && strconv.Itoa(r.GimnasioId) != gimnasioId {
			continue
		}
		if usuarioId != "" && strconv.Itoa(r.UsuarioId) != usuarioId {
			continue
		}
		resultado = append(resultado, r)
	}

	responder(&c.Controller, 200, resultado)
}

// GET /api/v1/resenas/promedio/:gimnasioId
func (c *BlogController) Promedio() {
	gimnasioId := c.Ctx.Input.Param(":gimnasioId")

	var resenas []models.Resena
	if !listarColeccion(&c.Controller, "resenas", &resenas) {
		return
	}

	suma := 0
	total := 0
	for _, r := range resenas {
		if strconv.Itoa(r.GimnasioId) == gimnasioId {
			suma += r.Puntuacion
			total++
		}
	}

	promedio := 0.0
	if total > 0 {
		promedio = math.Round(float64(suma)/float64(total)*10) / 10
	}

	responder(&c.Controller, 200, map[string]interface{}{
		"promedio": promedio,
		"total":    total,
	})
}

// POST /api/v1/resenas
func (c *BlogController) CrearResena() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	var resena models.Resena

	if !leerCuerpo(&c.Controller, &resena) {
		return
	}

	resena.Titulo = strings.TrimSpace(resena.Titulo)
	resena.Cuerpo = strings.TrimSpace(resena.Cuerpo)

	if resena.GimnasioId <= 0 || resena.Titulo == "" || resena.Cuerpo == "" {
		responderError(&c.Controller, 400, "El gimnasio, el título y el comentario son obligatorios.")
		return
	}

	if resena.Puntuacion < 1 || resena.Puntuacion > 5 {
		responderError(&c.Controller, 400, "La puntuación debe ser de 1 a 5.")
		return
	}

	// Validar que el gimnasio reseñado existe en PostgreSQL
	var gimnasio models.Gimnasio
	if err := services.NuevoServicioCrud().Obtener("gimnasios", strconv.Itoa(resena.GimnasioId), &gimnasio); err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	if sesion.Rol == "Creador gym" {
		if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, resena.GimnasioId); !ok {
			return
		}
	}

	// el autor, usuarioId y la fecha los pone el MID, no el cliente
	uid, _ := strconv.Atoi(sesion.ID)
	resena.Id = 0
	resena.UsuarioId = uid
	resena.Usuario = sesion.Nombre
	resena.Fecha = hoy()
	if strings.TrimSpace(resena.Imagen) == "" {
		resena.Imagen = "⭐"
	}

	crearEnColeccion(&c.Controller, "resenas", resena)
}

// DELETE /api/v1/resenas/:id
func (c *BlogController) BorrarResena() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}

	crud := services.NuevoServicioCrud()
	var actual models.Resena
	if err := crud.Obtener("resenas", id, &actual); err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	uid, _ := strconv.Atoi(sesion.ID)
	esAdmin := sesion.Rol == "Administrador"
	esAutor := actual.UsuarioId > 0 && actual.UsuarioId == uid

	if !esAdmin && !esAutor {
		if sesion.Rol == "Creador gym" {
			if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, actual.GimnasioId); !ok {
				return
			}
		} else {
			responderError(&c.Controller, 403, "Solo el autor de la reseña, el propietario del gimnasio o un administrador puede eliminarla.")
			return
		}
	}

	if err := crud.Borrar("resenas", id); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responderVacio(&c.Controller)
}

// GET /api/v1/noticias
func (c *BlogController) ListarNoticias() {
	var noticias []models.Noticia
	if !listarColeccion(&c.Controller, "noticias", &noticias) {
		return
	}

	responder(&c.Controller, 200, noticias)
}

// POST /api/v1/noticias
func (c *BlogController) CrearNoticia() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	var noticia models.Noticia

	if !leerCuerpo(&c.Controller, &noticia) {
		return
	}

	if strings.TrimSpace(noticia.Titulo) == "" || strings.TrimSpace(noticia.Cuerpo) == "" {
		responderError(&c.Controller, 400, "El título y el contenido son obligatorios.")
		return
	}

	if sesion.Rol == "Creador gym" {
		if noticia.GimnasioId != nil && *noticia.GimnasioId > 0 {
			if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, *noticia.GimnasioId); !ok {
				return
			}
		} else {
			propios, ok := gimnasiosDelUsuario(&c.Controller, sesion.ID)
			if !ok {
				return
			}
			var primerId int
			for gid := range propios {
				if primerId == 0 || gid < primerId {
					primerId = gid
				}
			}
			if primerId == 0 {
				responderError(&c.Controller, 403, "Publica primero un gimnasio para crear noticias de tu sede.")
				return
			}
			noticia.GimnasioId = &primerId
		}
	}

	noticia.Id = 0
	noticia.Fecha = hoy()

	crearEnColeccion(&c.Controller, "noticias", noticia)
}

// PUT /api/v1/noticias/:id
func (c *BlogController) ActualizarNoticia() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}

	var actual models.Noticia
	if err := services.NuevoServicioCrud().Obtener("noticias", id, &actual); err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	if sesion.Rol == "Creador gym" {
		if actual.GimnasioId == nil || *actual.GimnasioId <= 0 {
			responderError(&c.Controller, 403, "Solo el administrador puede editar noticias globales.")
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
	delete(cambios, "fecha")

	if rawTitulo, existe := cambios["titulo"]; existe {
		titulo, ok := rawTitulo.(string)
		if !ok || strings.TrimSpace(titulo) == "" {
			responderError(&c.Controller, 400, "El título es obligatorio.")
			return
		}
		cambios["titulo"] = strings.TrimSpace(titulo)
	}

	if rawCuerpo, existe := cambios["cuerpo"]; existe {
		cuerpo, ok := rawCuerpo.(string)
		if !ok || strings.TrimSpace(cuerpo) == "" {
			responderError(&c.Controller, 400, "El contenido es obligatorio.")
			return
		}
		cambios["cuerpo"] = strings.TrimSpace(cuerpo)
	}

	if rawTipo, existe := cambios["tipo"]; existe {
		tipo, ok := rawTipo.(string)
		if !ok || (tipo != "Novedad" && tipo != "Oferta" && tipo != "Promoción") {
			responderError(&c.Controller, 400, "El tipo de noticia debe ser Novedad, Oferta o Promoción.")
			return
		}
	}

	if sesion.Rol == "Creador gym" {
		if rawGym, existe := cambios["gimnasioId"]; existe {
			if rawGym == nil {
				responderError(&c.Controller, 403, "Solo el administrador puede publicar noticias globales.")
				return
			}
			gidFloat, ok := rawGym.(float64)
			gid := int(gidFloat)
			if !ok || gid <= 0 {
				responderError(&c.Controller, 400, "El gimnasio indicado no es válido.")
				return
			}
			if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, gid); !ok {
				return
			}
			cambios["gimnasioId"] = gid
		}
	}

	var actualizada models.Noticia
	if err := services.NuevoServicioCrud().Actualizar("noticias", id, cambios, &actualizada); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responder(&c.Controller, 200, actualizada)
}

// DELETE /api/v1/noticias/:id
func (c *BlogController) BorrarNoticia() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}

	if sesion.Rol == "Creador gym" {
		var actual models.Noticia
		if err := services.NuevoServicioCrud().Obtener("noticias", id, &actual); err != nil {
			errorCrud(&c.Controller, err)
			return
		}
		if actual.GimnasioId == nil || *actual.GimnasioId <= 0 {
			responderError(&c.Controller, 403, "Solo el administrador puede eliminar noticias globales.")
			return
		}
		if _, ok := verificarAccesoGimnasio(&c.Controller, sesion, *actual.GimnasioId); !ok {
			return
		}
	}

	if err := services.NuevoServicioCrud().Borrar("noticias", id); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responderVacio(&c.Controller)
}
