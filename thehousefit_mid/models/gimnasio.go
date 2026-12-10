package models

import "encoding/json"

type Gimnasio struct {
	PropietarioId *int     `json:"propietarioId,omitempty"`
	Id            int      `json:"id,omitempty"`
	Nombre        string   `json:"nombre"`
	Direccion     string   `json:"direccion"`
	Barrio        string   `json:"barrio"`
	Ciudad        string   `json:"ciudad"`
	Pais          string   `json:"pais"`
	Telefono      string   `json:"telefono"`
	Horario       string   `json:"horario"`
	Descripcion   string   `json:"descripcion"`
	Imagen        string   `json:"imagen"`
	Fotos         []string `json:"fotos"`
	Precio        float64  `json:"precio"`
	Moneda        string   `json:"moneda"`
	Servicios     []string `json:"servicios"`
	Activo        bool     `json:"activo"`
	Lat           *float64 `json:"lat"`
	Lng           *float64 `json:"lng"`
}

type Instructor struct {
	Id           int    `json:"id,omitempty"`
	Nombre       string `json:"nombre"`
	Correo       string `json:"correo"`
	Telefono     string `json:"telefono"`
	Especialidad string `json:"especialidad"`
	Experiencia  int    `json:"experiencia"`
	Biografia    string `json:"biografia"`
	Imagen       string `json:"imagen"`
	GimnasioId   *int   `json:"gimnasioId"`
	Activo       bool   `json:"activo"`
}

type Producto struct {
	Id               int             `json:"id,omitempty"`
	PropietarioId    *int            `json:"propietarioId,omitempty"`
	Slug             string          `json:"slug,omitempty"`
	Nombre           string          `json:"nombre"`
	Subtitulo        string          `json:"subtitulo,omitempty"`
	Categoria        string          `json:"categoria"`
	Precio           float64         `json:"precio"`
	PrecioAntes      *float64        `json:"precioAntes,omitempty"`
	Stock            int             `json:"stock"`
	Descripcion      string          `json:"descripcion"`
	GuiaNutricional  string          `json:"guiaNutricional"`
	Imagen           string          `json:"imagen"`
	ImagenUrl        string          `json:"imagenUrl,omitempty"`
	Etiqueta         string          `json:"etiqueta,omitempty"`
	Icono            string          `json:"icono,omitempty"`
	IncluyeSlugs     []string        `json:"incluyeSlugs,omitempty"`
	Opciones         json.RawMessage `json:"opciones,omitempty"`
	Destacados       []string        `json:"destacados,omitempty"`
	Especificaciones json.RawMessage `json:"especificaciones,omitempty"`
	Rating           float64         `json:"rating,omitempty"`
	Resenas          int             `json:"resenas,omitempty"`
}

// gimnasio favorito de un usuario
type Favorito struct {
	Id         int `json:"id,omitempty"`
	UsuarioId  int `json:"usuarioId"`
	GimnasioId int `json:"gimnasioId"`
}
