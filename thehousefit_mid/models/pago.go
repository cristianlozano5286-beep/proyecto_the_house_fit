package models

type MetodoPago struct {
	Id          int    `json:"id,omitempty"`
	Nombre      string `json:"nombre"`
	Icono       string `json:"icono"`
	Descripcion string `json:"descripcion"`
	Disponible  bool   `json:"disponible"`
}

type Transaccion struct {
	UsuarioId    int     `json:"usuarioId"`
	Id           int     `json:"id,omitempty"`
	Usuario      string  `json:"usuario"`
	Concepto     string  `json:"concepto"`
	Monto        float64 `json:"monto"`
	MetodoPagoId int     `json:"metodoPagoId"`
	MetodoNombre string  `json:"metodoNombre,omitempty"`
	Pasarela     string  `json:"pasarela,omitempty"`
	Referencia   string  `json:"referencia,omitempty"`
	Cedula       string  `json:"cedula,omitempty"`
	Estado       string  `json:"estado"`
	Pagado       bool    `json:"pagado,omitempty"`
	Fecha        string  `json:"fecha,omitempty"`
	FechaHora    string  `json:"fechaHora,omitempty"`
}

// Payload exacto compatible con columnas SQL de la tabla transacciones
type TransaccionCrud struct {
	UsuarioId    *int    `json:"usuarioId,omitempty"`
	Usuario      string  `json:"usuario"`
	Concepto     string  `json:"concepto"`
	Monto        float64 `json:"monto"`
	MetodoPagoId int     `json:"metodoPagoId"`
	Estado       string  `json:"estado"`
	Fecha        string  `json:"fecha"`
}

// lo que manda el cliente para pagar
type SolicitudPago struct {
	Concepto     string  `json:"concepto"`
	Monto        float64 `json:"monto"`
	MetodoPagoId int     `json:"metodoPagoId"`
}

// confirmacion de pasarela (ej. Wompi Sandbox) hacia PostgreSQL
type SolicitudPasarela struct {
	Concepto           string  `json:"concepto"`
	Monto              float64 `json:"monto"`
	MetodoPagoId       int     `json:"metodoPagoId"`
	MetodoNombre       string  `json:"metodoNombre"`
	Pasarela           string  `json:"pasarela"`
	Referencia         string  `json:"referencia"`
	WompiTransaccionId string  `json:"wompiTransaccionId,omitempty"`
	Usuario            string  `json:"usuario"`
	Cedula             string  `json:"cedula"`
	Correo             string  `json:"correo"`
	GimnasioNombre     string  `json:"gimnasioNombre"`
}

// Solicitud para preparar una sesión firmada del Widget Checkout de Wompi
type SolicitudSesionWompi struct {
	Monto      float64 `json:"monto"`
	Referencia string  `json:"referencia,omitempty"`
	Concepto   string  `json:"concepto,omitempty"`
}

// Parámetros públicos + firma SHA-256 para abrir WidgetCheckout de Wompi
type RespuestaSesionWompi struct {
	Habilitado         bool   `json:"habilitado"`
	Ambiente           string `json:"ambiente"`
	PublicKey          string `json:"publicKey,omitempty"`
	Currency           string `json:"currency"`
	AmountInCents      int64  `json:"amountInCents"`
	Reference          string `json:"reference"`
	IntegritySignature string `json:"integritySignature,omitempty"`
	CustomerEmail      string `json:"customerEmail,omitempty"`
	CustomerName       string `json:"customerName,omitempty"`
	Mensaje            string `json:"mensaje,omitempty"`
}
