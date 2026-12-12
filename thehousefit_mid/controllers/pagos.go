package controllers

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"

	beego "github.com/beego/beego/v2/server/web"

	"thehousefit_mid/models"
	"thehousefit_mid/services"
)

var patronIdWompi = regexp.MustCompile(`^[A-Za-z0-9_-]{6,80}$`)

func leerConfigWompi() (publicKey, integritySecret, apiUrl string) {
	publicKey = strings.TrimSpace(os.Getenv("THF_WOMPI_PUBLIC_KEY"))
	if publicKey == "" {
		publicKey = strings.TrimSpace(beego.AppConfig.DefaultString("wompi_public_key", ""))
	}
	integritySecret = strings.TrimSpace(os.Getenv("THF_WOMPI_INTEGRITY_SECRET"))
	if integritySecret == "" {
		integritySecret = strings.TrimSpace(beego.AppConfig.DefaultString("wompi_integrity_secret", ""))
	}
	apiUrl = strings.TrimSpace(os.Getenv("THF_WOMPI_API_URL"))
	if apiUrl == "" {
		apiUrl = strings.TrimSpace(beego.AppConfig.DefaultString("wompi_api_url", "https://sandbox.wompi.co/v1"))
	}
	apiUrl = strings.TrimRight(apiUrl, "/")
	return publicKey, integritySecret, apiUrl
}

func generarFirmaIntegridadWompi(referencia string, amountInCents int64, currency string, integritySecret string) string {
	cadena := fmt.Sprintf("%s%d%s%s", referencia, amountInCents, currency, integritySecret)
	suma := sha256.Sum256([]byte(cadena))
	return hex.EncodeToString(suma[:])
}

type transaccionWompiAPI struct {
	Data struct {
		ID                string `json:"id"`
		Reference         string `json:"reference"`
		AmountInCents     int64  `json:"amount_in_cents"`
		Currency          string `json:"currency"`
		Status            string `json:"status"`
		StatusMessage     string `json:"status_message"`
		PaymentMethodType string `json:"payment_method_type"`
	} `json:"data"`
}

func verificarTransaccionWompi(txID string, montoEsperado float64, referenciaEsperada string) (*transaccionWompiAPI, error) {
	txID = strings.TrimSpace(txID)
	if !patronIdWompi.MatchString(txID) {
		return nil, fmt.Errorf("El identificador de transacción Wompi no es válido.")
	}

	_, _, apiUrl := leerConfigWompi()
	endpoint := fmt.Sprintf("%s/transactions/%s", apiUrl, url.PathEscape(txID))

	cliente := &http.Client{Timeout: 10 * time.Second}
	resp, err := cliente.Get(endpoint)
	if err != nil {
		return nil, fmt.Errorf("No fue posible consultar el estado del pago en Wompi.")
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("Wompi no encontró la transacción indicada (HTTP %d).", resp.StatusCode)
	}

	var parsed transaccionWompiAPI
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
		return nil, fmt.Errorf("Respuesta inesperada al verificar la transacción en Wompi.")
	}

	estado := strings.ToUpper(strings.TrimSpace(parsed.Data.Status))
	if estado != "APPROVED" {
		if estado == "PENDING" {
			return nil, fmt.Errorf("Tu pago en Wompi aún está pendiente de confirmación.")
		}
		detalle := strings.TrimSpace(parsed.Data.StatusMessage)
		if detalle != "" {
			return nil, fmt.Errorf("Pago no aprobado por Wompi (%s): %s", estado, detalle)
		}
		return nil, fmt.Errorf("El pago no fue aprobado por Wompi (estado: %s).", estado)
	}

	esperadoCentavos := int64(math.Round(montoEsperado * 100))
	if parsed.Data.AmountInCents != esperadoCentavos || strings.ToUpper(parsed.Data.Currency) != "COP" {
		return nil, fmt.Errorf("El monto confirmado por Wompi no coincide con el total del pedido.")
	}

	if ref := strings.TrimSpace(referenciaEsperada); ref != "" && parsed.Data.Reference != "" && parsed.Data.Reference != ref {
		return nil, fmt.Errorf("La referencia confirmada por Wompi no corresponde a este pedido.")
	}

	return &parsed, nil
}

type PagosController struct {
	beego.Controller
}

// GET /api/v1/pagos/metodos
func (c *PagosController) ListarMetodos() {
	var metodos []models.MetodoPago
	if !listarColeccion(&c.Controller, "metodos-pago", &metodos) {
		return
	}

	// solo los que se pueden usar
	disponibles := []models.MetodoPago{}
	for _, m := range metodos {
		if m.Disponible {
			disponibles = append(disponibles, m)
		}
	}

	responder(&c.Controller, 200, disponibles)
}

// POST /api/v1/pagos
// el pago es simulado: no hay una pasarela de pago de verdad
func (c *PagosController) Pagar() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	var solicitud models.SolicitudPago

	if !leerCuerpo(&c.Controller, &solicitud) {
		return
	}

	if strings.TrimSpace(solicitud.Concepto) == "" {
		responderError(&c.Controller, 400, "El concepto es obligatorio.")
		return
	}

	if !montoValido(solicitud.Monto, false) {
		responderError(&c.Controller, 400, "El monto debe ser mayor a cero.")
		return
	}

	// el metodo de pago tiene que existir y estar disponible
	var metodos []models.MetodoPago
	if !listarColeccion(&c.Controller, "metodos-pago", &metodos) {
		return
	}

	metodoBueno := false
	for _, m := range metodos {
		if m.Id == solicitud.MetodoPagoId && m.Disponible {
			metodoBueno = true
		}
	}
	if !metodoBueno {
		responderError(&c.Controller, 400, "Ese método de pago no está disponible.")
		return
	}

	usuarioId, _ := strconv.Atoi(sesion.ID)
	var uidPtr *int
	if usuarioId > 0 {
		uidPtr = &usuarioId
	}
	nueva := models.TransaccionCrud{
		UsuarioId:    uidPtr,
		Usuario:      sesion.Nombre,
		Concepto:     truncarTexto(strings.TrimSpace(solicitud.Concepto), 200),
		Monto:        solicitud.Monto,
		MetodoPagoId: solicitud.MetodoPagoId,
		Estado:       "Aprobado",
		Fecha:        hoy(),
	}

	var creada map[string]interface{}
	err := services.NuevoServicioCrud().Crear("transacciones", nueva, &creada)
	if err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	creada["pagado"] = true
	creada["fechaHora"] = time.Now().Format("2006-01-02 15:04:05")
	responder(&c.Controller, 201, creada)
}

func resolverMetodoPagoId(solicitudId int, metodoNombre string) int {
	if solicitudId >= 1 && solicitudId <= 4 {
		return solicitudId
	}
	lower := strings.ToLower(metodoNombre)
	switch {
	case strings.Contains(lower, "tarjeta") || strings.Contains(lower, "visa") || strings.Contains(lower, "card"):
		return 1
	case strings.Contains(lower, "pse") || strings.Contains(lower, "bancolombia"):
		return 2
	case strings.Contains(lower, "efectivo"):
		return 3
	default:
		return 4
	}
}

func truncarTexto(valor string, maxLen int) string {
	runas := []rune(valor)
	if len(runas) <= maxLen {
		return valor
	}
	return string(runas[:maxLen])
}

// POST /api/v1/pagos/wompi/sesion
// Genera la firma SHA-256 de integridad en el servidor para abrir el Widget Checkout de Wompi Sandbox/Producción.
func (c *PagosController) CrearSesionWompi() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	var solicitud models.SolicitudSesionWompi
	if !leerCuerpo(&c.Controller, &solicitud) {
		return
	}

	if !montoValido(solicitud.Monto, false) {
		responderError(&c.Controller, 400, "El monto debe ser mayor a cero.")
		return
	}

	referencia := strings.TrimSpace(solicitud.Referencia)
	if referencia == "" {
		referencia = fmt.Sprintf("THF-%d", time.Now().UnixMilli())
	}
	amountInCents := int64(math.Round(solicitud.Monto * 100))
	currency := "COP"

	publicKey, integritySecret, _ := leerConfigWompi()
	if publicKey == "" || integritySecret == "" {
		responder(&c.Controller, 200, models.RespuestaSesionWompi{
			Habilitado:    false,
			Ambiente:      "simulado",
			Currency:      currency,
			AmountInCents: amountInCents,
			Reference:     referencia,
			CustomerEmail: strings.TrimSpace(sesion.Correo),
			CustomerName:  strings.TrimSpace(sesion.Nombre),
			Mensaje:       "Configura wompi_public_key y wompi_integrity_secret en thehousefit_mid/conf/app.conf para abrir el Widget real de Wompi Sandbox.",
		})
		return
	}

	ambiente := "sandbox"
	if strings.HasPrefix(publicKey, "pub_prod_") {
		ambiente = "produccion"
	}

	firma := generarFirmaIntegridadWompi(referencia, amountInCents, currency, integritySecret)
	responder(&c.Controller, 200, models.RespuestaSesionWompi{
		Habilitado:         true,
		Ambiente:           ambiente,
		PublicKey:          publicKey,
		Currency:           currency,
		AmountInCents:      amountInCents,
		Reference:          referencia,
		IntegritySignature: firma,
		CustomerEmail:      strings.TrimSpace(sesion.Correo),
		CustomerName:       strings.TrimSpace(sesion.Nombre),
	})
}

// POST /api/v1/pagos/pasarela
// Registra en PostgreSQL un pago aprobado desde la pasarela Sandbox (ej. Wompi Sandbox).
// Requiere sesión autenticada, vincula la transacción al usuario del JWT y si llega wompiTransaccionId
// verifica directamente el estado APPROVED y el monto contra la API de Wompi antes de guardar.
func (c *PagosController) ConfirmarPasarela() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	var solicitud models.SolicitudPasarela
	if !leerCuerpo(&c.Controller, &solicitud) {
		return
	}

	if strings.TrimSpace(solicitud.Concepto) == "" {
		responderError(&c.Controller, 400, "El concepto es obligatorio.")
		return
	}
	if !montoValido(solicitud.Monto, false) {
		responderError(&c.Controller, 400, "El monto debe ser mayor a cero.")
		return
	}

	var uidPtr *int
	if uid, err := strconv.Atoi(sesion.ID); err == nil && uid > 0 {
		uidPtr = &uid
	}
	// Siempre usar el nombre verificado de la sesión JWT (no el enviado por el cliente)
	usuarioNombre := strings.TrimSpace(sesion.Nombre)
	if usuarioNombre == "" {
		usuarioNombre = "Atleta The House Fit"
	}

	pasarela := strings.TrimSpace(solicitud.Pasarela)
	if pasarela == "" {
		pasarela = "Wompi Sandbox"
	}
	referencia := strings.TrimSpace(solicitud.Referencia)
	if referencia == "" {
		referencia = fmt.Sprintf("WMP-THF-%d", time.Now().UnixMilli())
	}
	metodoNombre := strings.TrimSpace(solicitud.MetodoNombre)
	if metodoNombre == "" {
		metodoNombre = "Wompi · Nequi Sandbox"
	}

	wompiTxID := strings.TrimSpace(solicitud.WompiTransaccionId)
	if wompiTxID != "" {
		verificada, err := verificarTransaccionWompi(wompiTxID, solicitud.Monto, solicitud.Referencia)
		if err != nil {
			responderError(&c.Controller, 402, err.Error())
			return
		}
		if verificada.Data.Reference != "" {
			referencia = verificada.Data.Reference
		}
		if tipo := strings.TrimSpace(verificada.Data.PaymentMethodType); tipo != "" {
			metodoNombre = fmt.Sprintf("Wompi Sandbox · %s", strings.ToUpper(tipo))
		}
		pasarela = "Wompi Sandbox"
	}

	metodoPagoId := resolverMetodoPagoId(solicitud.MetodoPagoId, metodoNombre)
	fechaHora := time.Now().Format("2006-01-02 15:04:05")
	etiquetaRef := referencia
	if wompiTxID != "" {
		etiquetaRef = fmt.Sprintf("%s · Tx %s", referencia, wompiTxID)
	}
	conceptoSql := truncarTexto(
		fmt.Sprintf("%s [%s · Ref %s · Pagado]", strings.TrimSpace(solicitud.Concepto), pasarela, etiquetaRef),
		200,
	)

	nueva := models.TransaccionCrud{
		UsuarioId:    uidPtr,
		Usuario:      truncarTexto(usuarioNombre, 100),
		Concepto:     conceptoSql,
		Monto:        solicitud.Monto,
		MetodoPagoId: metodoPagoId,
		Estado:       "Aprobado",
		Fecha:        hoy(),
	}

	var creada map[string]interface{}
	err := services.NuevoServicioCrud().Crear("transacciones", nueva, &creada)
	if err != nil {
		errorCrud(&c.Controller, err)
		return
	}

	creada["metodoNombre"] = metodoNombre
	creada["pasarela"] = pasarela
	creada["referencia"] = referencia
	if wompiTxID != "" {
		creada["wompiTransaccionId"] = wompiTxID
	}
	creada["pagado"] = true
	creada["fechaHora"] = fechaHora
	if strings.TrimSpace(solicitud.Cedula) != "" {
		creada["cedula"] = strings.TrimSpace(solicitud.Cedula)
	}

	responder(&c.Controller, 201, creada)
}

// GET /api/v1/pagos/transacciones
// los pagos de la persona que inicio sesion
func (c *PagosController) MisTransacciones() {
	sesion, valido := exigirSesion(&c.Controller)
	if !valido {
		return
	}

	var transacciones []models.Transaccion
	if !listarColeccion(&c.Controller, "transacciones", &transacciones) {
		return
	}

	mias := []models.Transaccion{}
	for _, t := range transacciones {
		if strconv.Itoa(t.UsuarioId) == sesion.ID {
			mias = append(mias, t)
		}
	}

	responder(&c.Controller, 200, mias)
}
