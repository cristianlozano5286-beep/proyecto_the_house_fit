package models

type MembresiaGym struct {
	Id                  int     `json:"id,omitempty"`
	GimnasioId          int     `json:"gimnasioId"`
	GimnasioNombre      string  `json:"gimnasioNombre"`
	Nombre              string  `json:"nombre"`
	Cedula              string  `json:"cedula"`
	Correo              string  `json:"correo"`
	Celular             string  `json:"celular"`
	DireccionResidencia string  `json:"direccionResidencia"`
	TipoMembresia       string  `json:"tipoMembresia"`
	Monto               float64 `json:"monto"`
	Moneda              string  `json:"moneda"`
	MetodoPago          string  `json:"metodoPago"`
	FechaPago           string  `json:"fechaPago"`
	FechaVencimiento    string  `json:"fechaVencimiento"`
	TotalIngresos       int     `json:"totalIngresos"`
	UltimoIngreso       string  `json:"ultimoIngreso"`
}

type IngresoCedula struct {
	Id             int    `json:"id,omitempty"`
	AfiliadoId     int    `json:"afiliadoId"`
	Cedula         string `json:"cedula"`
	Nombre         string `json:"nombre"`
	GimnasioId     int    `json:"gimnasioId"`
	GimnasioNombre string `json:"gimnasioNombre"`
	TipoMembresia  string `json:"tipoMembresia"`
	FechaHora      string `json:"fechaHora"`
	Autorizado     bool   `json:"autorizado"`
	Observacion    string `json:"observacion"`
}
