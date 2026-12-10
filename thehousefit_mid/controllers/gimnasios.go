package controllers

import (
	"regexp"
	"sort"
	"strconv"
	"strings"
	"unicode/utf8"

	beego "github.com/beego/beego/v2/server/web"

	"thehousefit_mid/models"
	"thehousefit_mid/services"
)

type GimnasiosController struct {
	beego.Controller
}

// GET /api/v1/gimnasios?ciudad=Yopal&activo=true
func (c *GimnasiosController) Listar() {
	var gimnasios []models.Gimnasio
	if !listarColeccion(&c.Controller, "gimnasios", &gimnasios) {
		return
	}

	ciudad := strings.TrimSpace(c.GetString("ciudad"))
	soloActivos := c.GetString("activo") == "true"

	resultado := []models.Gimnasio{}
	for _, g := range gimnasios {
		if ciudad != "" && !strings.EqualFold(g.Ciudad, ciudad) {
			continue
		}
		if soloActivos && !g.Activo {
			continue
		}
		resultado = append(resultado, g)
	}

	responder(&c.Controller, 200, resultado)
}

// GET /api/v1/gimnasios/ciudades
func (c *GimnasiosController) Ciudades() {
	var gimnasios []models.Gimnasio
	if !listarColeccion(&c.Controller, "gimnasios", &gimnasios) {
		return
	}

	vistas := map[string]bool{}
	ciudades := []string{}
	for _, g := range gimnasios {
		if !vistas[g.Ciudad] {
			vistas[g.Ciudad] = true
			ciudades = append(ciudades, g.Ciudad)
		}
	}
	sort.Strings(ciudades)

	responder(&c.Controller, 200, ciudades)
}

// GET /api/v1/gimnasios/:id
func (c *GimnasiosController) Obtener() {
	obtenerDeColeccion(&c.Controller, "gimnasios")
}

// POST /api/v1/gimnasios
func (c *GimnasiosController) Crear() {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return
	}

	var gimnasio models.Gimnasio

	if !leerCuerpo(&c.Controller, &gimnasio) {
		return
	}

	if strings.TrimSpace(gimnasio.Nombre) == "" || strings.TrimSpace(gimnasio.Direccion) == "" || strings.TrimSpace(gimnasio.Ciudad) == "" {
		responderError(&c.Controller, 400, "El nombre, la dirección y la ciudad son obligatorios.")
		return
	}

	if msg := validarNombreGimnasio(gimnasio.Nombre); msg != "" {
		responderError(&c.Controller, 400, msg)
		return
	}
	gimnasio.Nombre = strings.Join(strings.Fields(gimnasio.Nombre), " ")

	propietarioId, _ := strconv.Atoi(sesion.ID)
	gimnasio.PropietarioId = &propietarioId
	gimnasio.Id = 0
	crearEnColeccion(&c.Controller, "gimnasios", gimnasio)
}

// PUT /api/v1/gimnasios/:id
func (c *GimnasiosController) Actualizar() {
	id, valido := c.exigirPropietario()
	if !valido {
		return
	}
	var cambios map[string]interface{}
	if !leerCuerpo(&c.Controller, &cambios) {
		return
	}
	if n, ok := cambios["nombre"].(string); ok {
		if msg := validarNombreGimnasio(n); msg != "" {
			responderError(&c.Controller, 400, msg)
			return
		}
		cambios["nombre"] = strings.Join(strings.Fields(n), " ")
	}
	delete(cambios, "id")
	delete(cambios, "propietarioId")
	delete(cambios, "propietario_id")
	var actualizado models.Gimnasio
	if err := services.NuevoServicioCrud().Actualizar("gimnasios", id, cambios, &actualizado); err != nil {
		errorCrud(&c.Controller, err)
		return
	}
	responder(&c.Controller, 200, actualizado)
}

var reNombreGimnasio = regexp.MustCompile(`^[\p{L}0-9]+( [\p{L}0-9]+)*$`)

// validarNombreGimnasio exige nombres cortos: 5-40 caracteres, hasta 4 palabras, solo letras y números.
func validarNombreGimnasio(nombre string) string {
	n := strings.Join(strings.Fields(nombre), " ")
	if utf8.RuneCountInString(n) < 5 || utf8.RuneCountInString(n) > 40 {
		return "El nombre del gimnasio debe tener entre 5 y 40 caracteres."
	}
	if len(strings.Fields(n)) > 4 {
		return "El nombre del gimnasio no puede tener más de 4 palabras."
	}
	if !reNombreGimnasio.MatchString(n) {
		return "El nombre del gimnasio solo puede contener letras, números y espacios."
	}
	return ""
}

// DELETE /api/v1/gimnasios/:id
func (c *GimnasiosController) Borrar() {
	if _, valido := c.exigirPropietario(); valido {
		borrarDeColeccion(&c.Controller, "gimnasios")
	}
}

func (c *GimnasiosController) exigirPropietario() (string, bool) {
	sesion, valido := exigirRol(&c.Controller, "Administrador", "Creador gym")
	if !valido {
		return "", false
	}
	id, valido := leerId(&c.Controller)
	if !valido || sesion.Rol == "Administrador" {
		return id, valido
	}
	var gimnasio models.Gimnasio
	if err := services.NuevoServicioCrud().Obtener("gimnasios", id, &gimnasio); err != nil {
		errorCrud(&c.Controller, err)
		return "", false
	}
	if gimnasio.PropietarioId == nil || strconv.Itoa(*gimnasio.PropietarioId) != sesion.ID {
		responderError(&c.Controller, 403, "Solo el propietario puede gestionar este gimnasio.")
		return "", false
	}
	return id, true
}

// GET /api/v1/favoritos
// los gimnasios que marco la persona que inicio sesion
func (c *GimnasiosController) ListarFavoritos() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	var favoritos []models.Favorito
	if !listarColeccion(&c.Controller, "favoritos", &favoritos) {
		return
	}

	var gimnasios []models.Gimnasio
	if !listarColeccion(&c.Controller, "gimnasios", &gimnasios) {
		return
	}

	resultado := []models.Gimnasio{}
	for _, f := range favoritos {
		if strconv.Itoa(f.UsuarioId) != sesion.ID {
			continue
		}
		for _, g := range gimnasios {
			if g.Id == f.GimnasioId {
				resultado = append(resultado, g)
			}
		}
	}

	responder(&c.Controller, 200, resultado)
}

// POST /api/v1/gimnasios/:id/favorito
// si ya era favorito lo quita, si no lo agrega
func (c *GimnasiosController) AlternarFavorito() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	id, valido := leerId(&c.Controller)
	if !valido {
		return
	}
	gimnasioId, _ := strconv.Atoi(id)
	usuarioId, _ := strconv.Atoi(sesion.ID)

	crud := services.NuevoServicioCrud()

	// el gimnasio tiene que existir
	var gimnasio models.Gimnasio
	err := crud.Obtener("gimnasios", id, &gimnasio)
	if err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	var favoritos []models.Favorito
	if !listarColeccion(&c.Controller, "favoritos", &favoritos) {
		return
	}

	for _, f := range favoritos {
		if f.UsuarioId == usuarioId && f.GimnasioId == gimnasioId {
			err = crud.Borrar("favoritos", strconv.Itoa(f.Id))
			if err != nil {
				errorCrud(&c.Controller, err)
				return
			}
			responder(&c.Controller, 200, map[string]interface{}{"esFavorito": false})
			return
		}
	}

	nuevo := models.Favorito{UsuarioId: usuarioId, GimnasioId: gimnasioId}
	err = crud.Crear("favoritos", nuevo, nil)
	if err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	responder(&c.Controller, 200, map[string]interface{}{"esFavorito": true})
}
