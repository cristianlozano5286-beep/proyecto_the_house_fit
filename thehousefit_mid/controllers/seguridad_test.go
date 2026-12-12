package controllers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	beego "github.com/beego/beego/v2/server/web"
	"github.com/beego/beego/v2/server/web/context"

	"thehousefit_mid/models"
	"thehousefit_mid/services"
)

type roundTripperFunc func(*http.Request) (*http.Response, error)

func (f roundTripperFunc) RoundTrip(req *http.Request) (*http.Response, error) {
	return f(req)
}

func configurarEntornoPrueba(t *testing.T, handlerCrud http.HandlerFunc) {
	t.Helper()
	t.Setenv("THF_JWT_SECRET", "clave-super-secreta-de-prueba-con-mas-de-32-caracteres")

	anterior := services.TransporteHTTP
	services.TransporteHTTP = roundTripperFunc(func(req *http.Request) (*http.Response, error) {
		rec := httptest.NewRecorder()
		handlerCrud(rec, req)
		return rec.Result(), nil
	})
	t.Cleanup(func() {
		services.TransporteHTTP = anterior
	})

	if err := beego.AppConfig.Set("url_crud", "http://crud.test"); err != nil {
		t.Fatalf("no se pudo fijar url_crud de prueba: %v", err)
	}
}

func generarTokenPrueba(t *testing.T, id, correo, nombre, rol string) string {
	t.Helper()
	tok, err := services.GenerarToken(id, correo, nombre, rol)
	if err != nil {
		t.Fatalf("no se pudo generar token: %v", err)
	}
	return tok
}

func ejecutarControlador(metodo, ruta, token string, cuerpo []byte, params map[string]string, invocar func(ctx *context.Context)) *httptest.ResponseRecorder {
	req := httptest.NewRequest(metodo, ruta, bytes.NewReader(cuerpo))
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	ctx := context.NewContext()
	ctx.Reset(rec, req)
	ctx.Input.RequestBody = cuerpo
	for k, v := range params {
		ctx.Input.SetParam(k, v)
	}
	invocar(ctx)
	return rec
}

func crudMockBasico(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	prop1 := 2
	prop2 := 99
	gym1 := 10
	gym2 := 20

	switch {
	case r.Method == http.MethodGet && r.URL.Path == "/usuarios/1":
		_ = json.NewEncoder(w).Encode(models.Usuario{Id: 1, Nombre: "Admin", Correo: "admin@test.com", Rol: "Administrador", CorreoVerificado: true})
	case r.Method == http.MethodGet && r.URL.Path == "/usuarios/2":
		_ = json.NewEncoder(w).Encode(models.Usuario{Id: 2, Nombre: "Creador", Correo: "creador@test.com", Rol: "Creador gym", CorreoVerificado: true})
	case r.Method == http.MethodGet && r.URL.Path == "/usuarios/3":
		_ = json.NewEncoder(w).Encode(models.Usuario{Id: 3, Nombre: "Atleta", Correo: "atleta@test.com", Rol: "Usuario", CorreoVerificado: true})
	case r.Method == http.MethodGet && r.URL.Path == "/usuarios/4":
		_ = json.NewEncoder(w).Encode(models.Usuario{Id: 4, Nombre: "Otro Atleta", Correo: "otro@test.com", Rol: "Usuario", CorreoVerificado: true})
	case r.Method == http.MethodGet && r.URL.Path == "/usuarios":
		_ = json.NewEncoder(w).Encode([]models.Usuario{
			{Id: 1, Nombre: "Admin", Correo: "admin@test.com", Password: "hash-oculto", Rol: "Administrador", CorreoVerificado: true},
		})
	case r.Method == http.MethodGet && r.URL.Path == "/gimnasios":
		_ = json.NewEncoder(w).Encode([]models.Gimnasio{
			{Id: 10, Nombre: "Gym Propio", PropietarioId: &prop1},
			{Id: 20, Nombre: "Gym Ajeno", PropietarioId: &prop2},
		})
	case r.Method == http.MethodGet && r.URL.Path == "/gimnasios/10":
		_ = json.NewEncoder(w).Encode(models.Gimnasio{Id: 10, Nombre: "Gym Propio", PropietarioId: &prop1})
	case r.Method == http.MethodGet && r.URL.Path == "/gimnasios/20":
		_ = json.NewEncoder(w).Encode(models.Gimnasio{Id: 20, Nombre: "Gym Ajeno", PropietarioId: &prop2})
	case r.Method == http.MethodGet && r.URL.Path == "/membresias-gym":
		_ = json.NewEncoder(w).Encode([]models.MembresiaGym{
			{Id: 1, GimnasioId: 10, GimnasioNombre: "Gym Propio", Nombre: "Afiliado 1", Cedula: "111111", TipoMembresia: "mensual", Monto: 100000},
			{Id: 2, GimnasioId: 20, GimnasioNombre: "Gym Ajeno", Nombre: "Afiliado 2", Cedula: "222222", TipoMembresia: "mensual", Monto: 120000},
		})
	case r.Method == http.MethodGet && r.URL.Path == "/membresias-gym/2":
		_ = json.NewEncoder(w).Encode(models.MembresiaGym{Id: 2, GimnasioId: 20, Nombre: "Afiliado 2", Cedula: "222222", TipoMembresia: "mensual"})
	case r.Method == http.MethodPost && r.URL.Path == "/membresias-gym":
		w.WriteHeader(http.StatusCreated)
		var body map[string]interface{}
		_ = json.NewDecoder(r.Body).Decode(&body)
		body["id"] = 50
		_ = json.NewEncoder(w).Encode(body)
	case r.Method == http.MethodPost && r.URL.Path == "/transacciones":
		w.WriteHeader(http.StatusCreated)
		var body map[string]interface{}
		_ = json.NewDecoder(r.Body).Decode(&body)
		body["id"] = 77
		_ = json.NewEncoder(w).Encode(body)
	case r.Method == http.MethodGet && r.URL.Path == "/instructores/5":
		_ = json.NewEncoder(w).Encode(models.Instructor{Id: 5, Nombre: "Coach Ajeno", GimnasioId: &gym2})
	case r.Method == http.MethodGet && r.URL.Path == "/noticias/8":
		_ = json.NewEncoder(w).Encode(models.Noticia{Id: 8, Titulo: "Noticia Ajena", Cuerpo: "Contenido ajeno", Tipo: "Novedad", GimnasioId: &gym2})
	case r.Method == http.MethodGet && r.URL.Path == "/noticias/9":
		_ = json.NewEncoder(w).Encode(models.Noticia{Id: 9, Titulo: "Noticia Propia", Cuerpo: "Contenido propio", Tipo: "Novedad", GimnasioId: &gym1})
	case r.Method == http.MethodGet && r.URL.Path == "/noticias/10":
		_ = json.NewEncoder(w).Encode(models.Noticia{Id: 10, Titulo: "Noticia Global", Cuerpo: "Contenido global", Tipo: "Novedad", GimnasioId: nil})
	case r.Method == http.MethodPut && (r.URL.Path == "/noticias/9" || r.URL.Path == "/noticias/10"):
		var body map[string]interface{}
		_ = json.NewDecoder(r.Body).Decode(&body)
		if r.URL.Path == "/noticias/9" {
			body["id"] = 9
		} else {
			body["id"] = 10
		}
		_ = json.NewEncoder(w).Encode(body)
	case r.Method == http.MethodPost && r.URL.Path == "/resenas":
		w.WriteHeader(http.StatusCreated)
		var body map[string]interface{}
		_ = json.NewDecoder(r.Body).Decode(&body)
		body["id"] = 31
		_ = json.NewEncoder(w).Encode(body)
	case r.Method == http.MethodGet && r.URL.Path == "/resenas/11":
		_ = json.NewEncoder(w).Encode(models.Resena{Id: 11, GimnasioId: 20, Titulo: "Reseña Ajena", Cuerpo: "Texto", Puntuacion: 5})
	case r.Method == http.MethodGet && r.URL.Path == "/resenas/12":
		_ = json.NewEncoder(w).Encode(models.Resena{Id: 12, GimnasioId: 10, Titulo: "Reseña Propia", Cuerpo: "Texto", Puntuacion: 5})
	case r.Method == http.MethodDelete && r.URL.Path == "/resenas/12":
		w.WriteHeader(http.StatusNoContent)
	default:
		w.WriteHeader(http.StatusNotFound)
		_, _ = w.Write([]byte(`{"error":"no encontrado"}`))
	}
}

func TestMembresiasSeguridad(t *testing.T) {
	configurarEntornoPrueba(t, crudMockBasico)

	tokUsuario := generarTokenPrueba(t, "3", "atleta@test.com", "Atleta", "Usuario")
	tokCreador := generarTokenPrueba(t, "2", "creador@test.com", "Creador", "Creador gym")

	// 1. Listar sin token -> 401
	rec := ejecutarControlador(http.MethodGet, "/api/v1/membresias", "", nil, nil, func(ctx *context.Context) {
		ctrl := &MembresiasController{}
		ctrl.Init(ctx, "MembresiasController", "Listar", ctrl)
		ctrl.Listar()
	})
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("esperaba 401 sin token, obtuvo %d", rec.Code)
	}

	// 2. Listar como Usuario -> 403
	rec = ejecutarControlador(http.MethodGet, "/api/v1/membresias", tokUsuario, nil, nil, func(ctx *context.Context) {
		ctrl := &MembresiasController{}
		ctrl.Init(ctx, "MembresiasController", "Listar", ctrl)
		ctrl.Listar()
	})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 para Usuario, obtuvo %d", rec.Code)
	}

	// 3. Listar como Creador gym -> 200 solo con afiliados de su gimnasio (id=10)
	rec = ejecutarControlador(http.MethodGet, "/api/v1/membresias", tokCreador, nil, nil, func(ctx *context.Context) {
		ctrl := &MembresiasController{}
		ctrl.Init(ctx, "MembresiasController", "Listar", ctrl)
		ctrl.Listar()
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("esperaba 200 para Creador gym, obtuvo %d: %s", rec.Code, rec.Body.String())
	}
	var lista []models.MembresiaGym
	if err := json.Unmarshal(rec.Body.Bytes(), &lista); err != nil {
		t.Fatalf("JSON inválido: %v", err)
	}
	if len(lista) != 1 || lista[0].GimnasioId != 10 {
		t.Fatalf("Creador gym solo debía ver su gimnasio 10, recibió: %+v", lista)
	}

	// 4. Borrar membresía de gimnasio ajeno como Creador gym -> 403
	rec = ejecutarControlador(http.MethodDelete, "/api/v1/membresias/2", tokCreador, nil, map[string]string{":id": "2"}, func(ctx *context.Context) {
		ctrl := &MembresiasController{}
		ctrl.Init(ctx, "MembresiasController", "Borrar", ctrl)
		ctrl.Borrar()
	})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al borrar membresía de otro gimnasio, obtuvo %d", rec.Code)
	}

	// 5. Crear membresía sin token -> 401
	cuerpoValido := []byte(`{"gimnasioId":10,"nombre":"Laura","cedula":"100200300","tipoMembresia":"mensual","monto":95000}`)
	rec = ejecutarControlador(http.MethodPost, "/api/v1/membresias", "", cuerpoValido, nil, func(ctx *context.Context) {
		ctrl := &MembresiasController{}
		ctrl.Init(ctx, "MembresiasController", "Crear", ctrl)
		ctrl.Crear()
	})
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("esperaba 401 al crear membresía sin sesión, obtuvo %d", rec.Code)
	}

	// 6. Crear membresía con sesión de Usuario -> 201
	rec = ejecutarControlador(http.MethodPost, "/api/v1/membresias", tokUsuario, cuerpoValido, nil, func(ctx *context.Context) {
		ctrl := &MembresiasController{}
		ctrl.Init(ctx, "MembresiasController", "Crear", ctrl)
		ctrl.Crear()
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("esperaba 201 al crear membresía autenticado, obtuvo %d: %s", rec.Code, rec.Body.String())
	}
}

func TestPagosPasarelaExigeSesion(t *testing.T) {
	configurarEntornoPrueba(t, crudMockBasico)
	tokUsuario := generarTokenPrueba(t, "3", "atleta@test.com", "Atleta", "Usuario")

	cuerpo := []byte(`{"usuario":"NombreSuplantado","concepto":"Membresía Mensual","monto":110000,"metodoNombre":"Wompi Sandbox"}`)

	// Sin token -> 401
	rec := ejecutarControlador(http.MethodPost, "/api/v1/pagos/pasarela", "", cuerpo, nil, func(ctx *context.Context) {
		ctrl := &PagosController{}
		ctrl.Init(ctx, "PagosController", "ConfirmarPasarela", ctrl)
		ctrl.ConfirmarPasarela()
	})
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("esperaba 401 en /pagos/pasarela sin sesión, obtuvo %d", rec.Code)
	}

	// Con sesión -> 201, usuarioId del JWT (3) y usuario verificado ("Atleta", ignorando el enviado por el cliente)
	rec = ejecutarControlador(http.MethodPost, "/api/v1/pagos/pasarela", tokUsuario, cuerpo, nil, func(ctx *context.Context) {
		ctrl := &PagosController{}
		ctrl.Init(ctx, "PagosController", "ConfirmarPasarela", ctrl)
		ctrl.ConfirmarPasarela()
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("esperaba 201 en /pagos/pasarela con sesión, obtuvo %d: %s", rec.Code, rec.Body.String())
	}
	if !strings.Contains(rec.Body.String(), `"usuarioId":3`) {
		t.Fatalf("esperaba usuarioId=3 en la transacción creada, obtuvo: %s", rec.Body.String())
	}
	if strings.Contains(rec.Body.String(), "NombreSuplantado") || !strings.Contains(rec.Body.String(), `"usuario":"Atleta"`) {
		t.Fatalf("debió forzar el nombre verificado de sesión JWT, obtuvo: %s", rec.Body.String())
	}
}

func TestWompiSesionExigeSesionYGeneraFirmaSHA256(t *testing.T) {
	configurarEntornoPrueba(t, crudMockBasico)
	tokUsuario := generarTokenPrueba(t, "3", "atleta@test.com", "Atleta", "Usuario")

	cuerpo := []byte(`{"monto":159900,"referencia":"HF-123456"}`)

	// Sin sesión -> 401
	rec := ejecutarControlador(http.MethodPost, "/api/v1/pagos/wompi/sesion", "", cuerpo, nil, func(ctx *context.Context) {
		ctrl := &PagosController{}
		ctrl.Init(ctx, "PagosController", "CrearSesionWompi", ctrl)
		ctrl.CrearSesionWompi()
	})
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("esperaba 401 en /pagos/wompi/sesion sin sesión, obtuvo %d", rec.Code)
	}

	// Con llaves de prueba -> 200 con firma SHA-256 exacta
	t.Setenv("THF_WOMPI_PUBLIC_KEY", "pub_test_demo123")
	t.Setenv("THF_WOMPI_INTEGRITY_SECRET", "test_integrity_demo456")

	rec = ejecutarControlador(http.MethodPost, "/api/v1/pagos/wompi/sesion", tokUsuario, cuerpo, nil, func(ctx *context.Context) {
		ctrl := &PagosController{}
		ctrl.Init(ctx, "PagosController", "CrearSesionWompi", ctrl)
		ctrl.CrearSesionWompi()
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("esperaba 200 en /pagos/wompi/sesion, obtuvo %d: %s", rec.Code, rec.Body.String())
	}
	firmaEsperada := generarFirmaIntegridadWompi("HF-123456", 15990000, "COP", "test_integrity_demo456")
	body := rec.Body.String()
	if !strings.Contains(body, `"habilitado":true`) || !strings.Contains(body, firmaEsperada) {
		t.Fatalf("esperaba habilitado=true y firma %s, obtuvo: %s", firmaEsperada, body)
	}
}

func TestPermisosUsuariosInstructoresNoticias(t *testing.T) {
	configurarEntornoPrueba(t, crudMockBasico)
	tokAdmin := generarTokenPrueba(t, "1", "admin@test.com", "Admin", "Administrador")
	tokCreador := generarTokenPrueba(t, "2", "creador@test.com", "Creador", "Creador gym")

	// GET /usuarios como Creador gym -> 403
	rec := ejecutarControlador(http.MethodGet, "/api/v1/usuarios", tokCreador, nil, nil, func(ctx *context.Context) {
		ctrl := &UsuariosController{}
		ctrl.Init(ctx, "UsuariosController", "Listar", ctrl)
		ctrl.Listar()
	})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 en GET /usuarios para Creador gym, obtuvo %d", rec.Code)
	}

	// GET /usuarios como Administrador -> 200 sin password
	rec = ejecutarControlador(http.MethodGet, "/api/v1/usuarios", tokAdmin, nil, nil, func(ctx *context.Context) {
		ctrl := &UsuariosController{}
		ctrl.Init(ctx, "UsuariosController", "Listar", ctrl)
		ctrl.Listar()
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("esperaba 200 en GET /usuarios para Admin, obtuvo %d", rec.Code)
	}
	if strings.Contains(rec.Body.String(), "hash-oculto") {
		t.Fatalf("la contraseña no debe salir en GET /usuarios")
	}

	// DELETE /instructores/5 (de gym ajeno 20) como Creador gym -> 403
	rec = ejecutarControlador(http.MethodDelete, "/api/v1/instructores/5", tokCreador, nil, map[string]string{":id": "5"}, func(ctx *context.Context) {
		ctrl := &InstructoresController{}
		ctrl.Init(ctx, "InstructoresController", "Borrar", ctrl)
		ctrl.Borrar()
	})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al borrar instructor ajeno, obtuvo %d", rec.Code)
	}

	// DELETE /noticias/8 (de gym ajeno 20) como Creador gym -> 403
	rec = ejecutarControlador(http.MethodDelete, "/api/v1/noticias/8", tokCreador, nil, map[string]string{":id": "8"}, func(ctx *context.Context) {
		ctrl := &BlogController{}
		ctrl.Init(ctx, "BlogController", "BorrarNoticia", ctrl)
		ctrl.BorrarNoticia()
	})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al borrar noticia ajena, obtuvo %d", rec.Code)
	}

	// PUT /noticias/8 (de gym ajeno 20) como Creador gym -> 403
	rec = ejecutarControlador(http.MethodPut, "/api/v1/noticias/8", tokCreador,
		[]byte(`{"titulo":"Editada","cuerpo":"Nuevo texto suficientemente largo","tipo":"Novedad"}`),
		map[string]string{":id": "8"}, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "ActualizarNoticia", ctrl)
			ctrl.ActualizarNoticia()
		})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al editar noticia ajena, obtuvo %d", rec.Code)
	}

	// PUT /noticias/10 (global) como Creador gym -> 403
	rec = ejecutarControlador(http.MethodPut, "/api/v1/noticias/10", tokCreador,
		[]byte(`{"titulo":"Editada","cuerpo":"Nuevo texto suficientemente largo","tipo":"Novedad"}`),
		map[string]string{":id": "10"}, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "ActualizarNoticia", ctrl)
			ctrl.ActualizarNoticia()
		})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al editar noticia global como Creador gym, obtuvo %d", rec.Code)
	}

	// PUT /noticias/9 (de gym propio 10) como Creador gym -> 200
	rec = ejecutarControlador(http.MethodPut, "/api/v1/noticias/9", tokCreador,
		[]byte(`{"titulo":"Noticia Propia Editada","cuerpo":"Contenido actualizado de sede propia","tipo":"Promoción","gimnasioId":10}`),
		map[string]string{":id": "9"}, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "ActualizarNoticia", ctrl)
			ctrl.ActualizarNoticia()
		})
	if rec.Code != http.StatusOK {
		t.Fatalf("esperaba 200 al editar noticia propia, obtuvo %d: %s", rec.Code, rec.Body.String())
	}

	// PUT /noticias/10 (global) como Administrador -> 200
	rec = ejecutarControlador(http.MethodPut, "/api/v1/noticias/10", tokAdmin,
		[]byte(`{"titulo":"Noticia Global Editada","cuerpo":"Contenido global actualizado","tipo":"Oferta","gimnasioId":null}`),
		map[string]string{":id": "10"}, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "ActualizarNoticia", ctrl)
			ctrl.ActualizarNoticia()
		})
	if rec.Code != http.StatusOK {
		t.Fatalf("esperaba 200 al editar noticia global como Administrador, obtuvo %d: %s", rec.Code, rec.Body.String())
	}

	tokUsuario := generarTokenPrueba(t, "3", "atleta@test.com", "Atleta", "Usuario")

	// POST /resenas como Usuario autenticado -> 201 (vinculada a su usuarioId)
	rec = ejecutarControlador(http.MethodPost, "/api/v1/resenas", tokUsuario,
		[]byte(`{"gimnasioId":10,"titulo":"Excelente","cuerpo":"Muy buen ambiente en la sede","puntuacion":5}`),
		nil, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "CrearResena", ctrl)
			ctrl.CrearResena()
		})
	if rec.Code != http.StatusCreated {
		t.Fatalf("esperaba 201 al crear reseña como Usuario autenticado, obtuvo %d: %s", rec.Code, rec.Body.String())
	}

	// POST /resenas en gym ajeno (20) como Creador gym -> 403
	rec = ejecutarControlador(http.MethodPost, "/api/v1/resenas", tokCreador,
		[]byte(`{"gimnasioId":20,"titulo":"Excelente","cuerpo":"Muy buen ambiente en la sede","puntuacion":5}`),
		nil, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "CrearResena", ctrl)
			ctrl.CrearResena()
		})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al crear reseña en gym ajeno como Creador gym, obtuvo %d", rec.Code)
	}

	// POST /resenas en gym propio (10) como Creador gym -> 201
	rec = ejecutarControlador(http.MethodPost, "/api/v1/resenas", tokCreador,
		[]byte(`{"gimnasioId":10,"titulo":"Reseña Propia","cuerpo":"Contenido de reseña de sede propia","puntuacion":5}`),
		nil, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "CrearResena", ctrl)
			ctrl.CrearResena()
		})
	if rec.Code != http.StatusCreated {
		t.Fatalf("esperaba 201 al crear reseña en gym propio como Creador gym, obtuvo %d: %s", rec.Code, rec.Body.String())
	}

	// POST /resenas como Administrador -> 201
	rec = ejecutarControlador(http.MethodPost, "/api/v1/resenas", tokAdmin,
		[]byte(`{"gimnasioId":20,"titulo":"Reseña Admin","cuerpo":"Contenido publicado por administrador","puntuacion":5}`),
		nil, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "CrearResena", ctrl)
			ctrl.CrearResena()
		})
	if rec.Code != http.StatusCreated {
		t.Fatalf("esperaba 201 al crear reseña como Administrador, obtuvo %d: %s", rec.Code, rec.Body.String())
	}

	// DELETE /resenas/11 (de gym ajeno 20) como Creador gym -> 403
	rec = ejecutarControlador(http.MethodDelete, "/api/v1/resenas/11", tokCreador, nil,
		map[string]string{":id": "11"}, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "BorrarResena", ctrl)
			ctrl.BorrarResena()
		})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al borrar reseña ajena como Creador gym, obtuvo %d", rec.Code)
	}

	// DELETE /resenas/12 (de gym propio 10) como Creador gym -> 204
	rec = ejecutarControlador(http.MethodDelete, "/api/v1/resenas/12", tokCreador, nil,
		map[string]string{":id": "12"}, func(ctx *context.Context) {
			ctrl := &BlogController{}
			ctrl.Init(ctx, "BlogController", "BorrarResena", ctrl)
			ctrl.BorrarResena()
		})
	if rec.Code != http.StatusNoContent {
		t.Fatalf("esperaba 204 al borrar reseña propia como Creador gym, obtuvo %d: %s", rec.Code, rec.Body.String())
	}
}

func TestLoginRateLimiting(t *testing.T) {
	configurarEntornoPrueba(t, crudMockBasico)
	limpiarFallosLogin("192.0.2.1|fuerza@test.com")
	t.Cleanup(func() { limpiarFallosLogin("192.0.2.1|fuerza@test.com") })

	cuerpo := []byte(`{"correo":"fuerza@test.com","password":"incorrecta"}`)

	for i := 0; i < maximoIntentosLogin; i++ {
		rec := ejecutarControlador(http.MethodPost, "/api/v1/auth/login", "", cuerpo, nil, func(ctx *context.Context) {
			ctrl := &AuthController{}
			ctrl.Init(ctx, "AuthController", "Login", ctrl)
			ctrl.Login()
		})
		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("intento %d: esperaba 401, obtuvo %d", i+1, rec.Code)
		}
	}

	recBloqueado := ejecutarControlador(http.MethodPost, "/api/v1/auth/login", "", cuerpo, nil, func(ctx *context.Context) {
		ctrl := &AuthController{}
		ctrl.Init(ctx, "AuthController", "Login", ctrl)
		ctrl.Login()
	})
	if recBloqueado.Code != http.StatusTooManyRequests {
		t.Fatalf("esperaba 429 tras exceder intentos de login, obtuvo %d", recBloqueado.Code)
	}
}

func TestCrearYBorrarResenaRelacionadaConGimnasio(t *testing.T) {
	handler := func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/resenas":
			var creada models.Resena
			_ = json.NewDecoder(r.Body).Decode(&creada)
			creada.Id = 77
			w.WriteHeader(http.StatusCreated)
			_ = json.NewEncoder(w).Encode(creada)
		case r.Method == http.MethodGet && r.URL.Path == "/resenas/77":
			_ = json.NewEncoder(w).Encode(models.Resena{
				Id:         77,
				GimnasioId: 10,
				UsuarioId:  3,
				Usuario:    "Atleta",
				Titulo:     "Excelente sede",
				Cuerpo:     "Buenas máquinas y ambiente limpio.",
				Puntuacion: 5,
			})
		case r.Method == http.MethodDelete && r.URL.Path == "/resenas/77":
			w.WriteHeader(http.StatusNoContent)
		default:
			crudMockBasico(w, r)
		}
	}

	configurarEntornoPrueba(t, handler)
	tokAtleta := generarTokenPrueba(t, "3", "atleta@test.com", "Atleta", "Usuario")
	tokOtro := generarTokenPrueba(t, "4", "otro@test.com", "Otro Atleta", "Usuario")

	// Crear reseña vinculada a gimnasio existente (10)
	cuerpo := []byte(`{"gimnasioId":10,"titulo":"Excelente sede","cuerpo":"Buenas máquinas y ambiente limpio.","puntuacion":5}`)
	recCrear := ejecutarControlador(http.MethodPost, "/api/v1/resenas", tokAtleta, cuerpo, nil, func(ctx *context.Context) {
		ctrl := &BlogController{}
		ctrl.Init(ctx, "BlogController", "CrearResena", ctrl)
		ctrl.CrearResena()
	})
	if recCrear.Code != http.StatusCreated {
		t.Fatalf("esperaba 201 al crear reseña válida, obtuvo %d: %s", recCrear.Code, recCrear.Body.String())
	}
	var creada models.Resena
	if err := json.Unmarshal(recCrear.Body.Bytes(), &creada); err != nil {
		t.Fatalf("respuesta inválida: %v", err)
	}
	if creada.UsuarioId != 3 || creada.GimnasioId != 10 {
		t.Fatalf("esperaba usuarioId=3 y gimnasioId=10, obtuvo usuarioId=%d gimnasioId=%d", creada.UsuarioId, creada.GimnasioId)
	}

	// Otro usuario no-admin no puede borrar reseña ajena
	recAjena := ejecutarControlador(http.MethodDelete, "/api/v1/resenas/77", tokOtro, nil, map[string]string{":id": "77"}, func(ctx *context.Context) {
		ctrl := &BlogController{}
		ctrl.Init(ctx, "BlogController", "BorrarResena", ctrl)
		ctrl.BorrarResena()
	})
	if recAjena.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al borrar reseña ajena, obtuvo %d", recAjena.Code)
	}

	// El autor sí puede borrar su propia reseña
	recPropia := ejecutarControlador(http.MethodDelete, "/api/v1/resenas/77", tokAtleta, nil, map[string]string{":id": "77"}, func(ctx *context.Context) {
		ctrl := &BlogController{}
		ctrl.Init(ctx, "BlogController", "BorrarResena", ctrl)
		ctrl.BorrarResena()
	})
	if recPropia.Code != http.StatusNoContent {
		t.Fatalf("esperaba 204 al borrar propia reseña, obtuvo %d", recPropia.Code)
	}
}

func TestSerAnfitrionRateLimiting(t *testing.T) {
	configurarEntornoPrueba(t, crudMockBasico)
	limpiarFallosLogin("192.0.2.1|anfitrion@test.com")
	t.Cleanup(func() { limpiarFallosLogin("192.0.2.1|anfitrion@test.com") })

	cuerpo := []byte(`{"correo":"anfitrion@test.com","password":"incorrecta"}`)

	for i := 0; i < maximoIntentosLogin; i++ {
		rec := ejecutarControlador(http.MethodPost, "/api/v1/auth/ser-anfitrion", "", cuerpo, nil, func(ctx *context.Context) {
			ctrl := &AuthController{}
			ctrl.Init(ctx, "AuthController", "SerAnfitrion", ctrl)
			ctrl.SerAnfitrion()
		})
		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("intento %d: esperaba 401, obtuvo %d", i+1, rec.Code)
		}
	}

	recBloqueado := ejecutarControlador(http.MethodPost, "/api/v1/auth/ser-anfitrion", "", cuerpo, nil, func(ctx *context.Context) {
		ctrl := &AuthController{}
		ctrl.Init(ctx, "AuthController", "SerAnfitrion", ctrl)
		ctrl.SerAnfitrion()
	})
	if recBloqueado.Code != http.StatusTooManyRequests {
		t.Fatalf("esperaba 429 en /auth/ser-anfitrion tras exceder intentos, obtuvo %d", recBloqueado.Code)
	}
}

func TestProductosSeguridad(t *testing.T) {
	propCreador := 2
	handler := func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/productos/1":
			// Producto global del catálogo oficial (sin propietarioId)
			_ = json.NewEncoder(w).Encode(models.Producto{Id: 1, Slug: "whey-gold", Nombre: "Whey Oficial", Precio: 165000, Stock: 10})
		case r.Method == http.MethodGet && r.URL.Path == "/productos/2":
			// Producto creado por el Creador gym (id=2)
			_ = json.NewEncoder(w).Encode(models.Producto{Id: 2, PropietarioId: &propCreador, Nombre: "Camiseta Sede", Precio: 55000, Stock: 8})
		case r.Method == http.MethodPut && (r.URL.Path == "/productos/1" || r.URL.Path == "/productos/2"):
			var body map[string]interface{}
			_ = json.NewDecoder(r.Body).Decode(&body)
			_ = json.NewEncoder(w).Encode(body)
		case r.Method == http.MethodDelete && (r.URL.Path == "/productos/1" || r.URL.Path == "/productos/2"):
			w.WriteHeader(http.StatusNoContent)
		default:
			crudMockBasico(w, r)
		}
	}

	configurarEntornoPrueba(t, handler)
	tokAdmin := generarTokenPrueba(t, "1", "admin@test.com", "Admin", "Administrador")
	tokCreador := generarTokenPrueba(t, "2", "creador@test.com", "Creador", "Creador gym")

	// Creador gym NO puede editar producto global -> 403
	rec := ejecutarControlador(http.MethodPut, "/api/v1/productos/1", tokCreador, []byte(`{"precio":1000}`), map[string]string{":id": "1"}, func(ctx *context.Context) {
		ctrl := &ProductosController{}
		ctrl.Init(ctx, "ProductosController", "Actualizar", ctrl)
		ctrl.Actualizar()
	})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al editar producto global como Creador gym, obtuvo %d", rec.Code)
	}

	// Creador gym NO puede borrar producto global -> 403
	rec = ejecutarControlador(http.MethodDelete, "/api/v1/productos/1", tokCreador, nil, map[string]string{":id": "1"}, func(ctx *context.Context) {
		ctrl := &ProductosController{}
		ctrl.Init(ctx, "ProductosController", "Borrar", ctrl)
		ctrl.Borrar()
	})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("esperaba 403 al borrar producto global como Creador gym, obtuvo %d", rec.Code)
	}

	// Creador gym SÍ puede editar su propio producto -> 200
	rec = ejecutarControlador(http.MethodPut, "/api/v1/productos/2", tokCreador, []byte(`{"precio":60000}`), map[string]string{":id": "2"}, func(ctx *context.Context) {
		ctrl := &ProductosController{}
		ctrl.Init(ctx, "ProductosController", "Actualizar", ctrl)
		ctrl.Actualizar()
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("esperaba 200 al editar producto propio como Creador gym, obtuvo %d: %s", rec.Code, rec.Body.String())
	}

	// Administrador SÍ puede borrar producto global -> 204
	rec = ejecutarControlador(http.MethodDelete, "/api/v1/productos/1", tokAdmin, nil, map[string]string{":id": "1"}, func(ctx *context.Context) {
		ctrl := &ProductosController{}
		ctrl.Init(ctx, "ProductosController", "Borrar", ctrl)
		ctrl.Borrar()
	})
	if rec.Code != http.StatusNoContent {
		t.Fatalf("esperaba 204 al borrar producto global como Administrador, obtuvo %d", rec.Code)
	}
}
