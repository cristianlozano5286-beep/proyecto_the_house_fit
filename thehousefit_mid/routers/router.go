package routers

import (
	"os"
	"strings"

	beego "github.com/beego/beego/v2/server/web"
	"github.com/beego/beego/v2/server/web/filter/cors"

	"thehousefit_mid/controllers"
)

func origenesPermitidosCORS() []string {
	vistos := map[string]bool{}
	origenes := []string{}
	agregar := func(valor string) {
		limpio := strings.TrimRight(strings.TrimSpace(valor), "/")
		if limpio == "" || limpio == "*" || vistos[limpio] {
			return
		}
		vistos[limpio] = true
		origenes = append(origenes, limpio)
	}

	for _, fuente := range []string{
		os.Getenv("THF_ALLOWED_ORIGINS"),
		beego.AppConfig.DefaultString("origen_cliente", "http://localhost:4200"),
	} {
		for _, item := range strings.Split(fuente, ",") {
			agregar(item)
		}
	}

	// Orígenes nativos de Capacitor (Android/iOS)
	agregar("https://localhost")
	agregar("capacitor://localhost")
	agregar("ionic://localhost")

	// En desarrollo permite pruebas desde PC y celular en red LAN local (puerto 4200)
	if beego.BConfig.RunMode == "dev" {
		agregar("http://localhost:4200")
		agregar("http://127.0.0.1:4200")
		agregar("http://192.168.*:4200")
		agregar("http://10.*:4200")
	}

	return origenes
}

func init() {
	// Permite orígenes explícitos configurados en origen_cliente / THF_ALLOWED_ORIGINS
	// sin combinar AllowAllOrigins con AllowCredentials.
	beego.InsertFilter("*", beego.BeforeRouter, cors.Allow(&cors.Options{
		AllowAllOrigins:  false,
		AllowOrigins:     origenesPermitidosCORS(),
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Authorization", "Content-Type"},
		AllowCredentials: false,
	}))

	// ---------- acceso ----------
	beego.Router("/api/v1/auth/login", &controllers.AuthController{}, "post:Login")
	beego.Router("/api/v1/auth/registro", &controllers.AuthController{}, "post:Registro")
	beego.Router("/api/v1/auth/ser-anfitrion", &controllers.AuthController{}, "post:SerAnfitrion")
	beego.Router("/api/v1/auth/codigo", &controllers.AuthController{}, "post:PedirCodigo")
	beego.Router("/api/v1/auth/verificar", &controllers.AuthController{}, "post:VerificarCodigo")
	beego.Router("/api/v1/auth/recuperar", &controllers.AuthController{}, "post:Recuperar")
	beego.Router("/api/v1/auth/recuperar/verificar", &controllers.AuthController{}, "post:VerificarRecuperacion")
	beego.Router("/api/v1/auth/restablecer", &controllers.AuthController{}, "post:Restablecer")
	beego.Router("/api/v1/auth/oauth/config", &controllers.AuthController{}, "get:OAuthConfig")
	beego.Router("/api/v1/auth/oauth/google", &controllers.AuthController{}, "post:LoginGoogle")
	beego.Router("/api/v1/auth/oauth/apple", &controllers.AuthController{}, "post:LoginApple")
	beego.Router("/api/v1/auth/perfil", &controllers.AuthController{}, "get:Perfil;put:ActualizarPerfil")
	beego.Router("/api/v1/apk/TheHouseFit.apk", &controllers.AuthController{}, "get:DescargarApk")

	// ---------- usuarios y roles (solo Administrador) ----------
	beego.Router("/api/v1/usuarios", &controllers.UsuariosController{}, "get:Listar")
	beego.Router("/api/v1/usuarios/:id/rol", &controllers.UsuariosController{}, "put:CambiarRol")
	beego.Router("/api/v1/resumen", &controllers.UsuariosController{}, "get:Resumen")

	// ---------- gimnasios y favoritos ----------
	beego.Router("/api/v1/gimnasios", &controllers.GimnasiosController{}, "get:Listar;post:Crear")
	beego.Router("/api/v1/gimnasios/ciudades", &controllers.GimnasiosController{}, "get:Ciudades")
	beego.Router("/api/v1/gimnasios/:id", &controllers.GimnasiosController{}, "get:Obtener;put:Actualizar;delete:Borrar")
	beego.Router("/api/v1/gimnasios/:id/favorito", &controllers.GimnasiosController{}, "post:AlternarFavorito")
	beego.Router("/api/v1/favoritos", &controllers.GimnasiosController{}, "get:ListarFavoritos")

	// ---------- instructores y tienda ----------
	beego.Router("/api/v1/instructores", &controllers.InstructoresController{}, "get:Listar;post:Crear")
	beego.Router("/api/v1/instructores/:id", &controllers.InstructoresController{}, "put:Actualizar;delete:Borrar")
	beego.Router("/api/v1/productos", &controllers.ProductosController{}, "get:Listar;post:Crear")
	beego.Router("/api/v1/productos/:id", &controllers.ProductosController{}, "put:Actualizar;delete:Borrar")

	// ---------- clases y reservas ----------
	beego.Router("/api/v1/clases", &controllers.ClasesController{}, "get:Listar;post:Crear")
	beego.Router("/api/v1/clases/:id", &controllers.ClasesController{}, "delete:Borrar")
	beego.Router("/api/v1/clases/:id/reservar", &controllers.ClasesController{}, "post:Reservar")
	beego.Router("/api/v1/reservas", &controllers.ClasesController{}, "get:MisReservas")
	beego.Router("/api/v1/reservas/:id/cancelar", &controllers.ClasesController{}, "put:CancelarReserva")

	// ---------- blog ----------
	beego.Router("/api/v1/resenas", &controllers.BlogController{}, "get:ListarResenas;post:CrearResena")
	beego.Router("/api/v1/resenas/promedio/:gimnasioId", &controllers.BlogController{}, "get:Promedio")
	beego.Router("/api/v1/resenas/:id", &controllers.BlogController{}, "delete:BorrarResena")
	beego.Router("/api/v1/noticias", &controllers.BlogController{}, "get:ListarNoticias;post:CrearNoticia")
	beego.Router("/api/v1/noticias/:id", &controllers.BlogController{}, "put:ActualizarNoticia;delete:BorrarNoticia")

	// ---------- rutinas, guias e IMC ----------
	beego.Router("/api/v1/rutinas", &controllers.ContenidoController{}, "get:ListarRutinas;post:CrearRutina")
	beego.Router("/api/v1/rutinas/:id", &controllers.ContenidoController{}, "delete:BorrarRutina")
	beego.Router("/api/v1/guias-fisicas", &controllers.ContenidoController{}, "get:ListarGuiasFisicas;post:CrearGuiaFisica")
	beego.Router("/api/v1/guias-fisicas/:id", &controllers.ContenidoController{}, "delete:BorrarGuiaFisica")
	beego.Router("/api/v1/guias-nutricionales", &controllers.ContenidoController{}, "get:ListarGuiasNutricionales;post:CrearGuiaNutricional")
	beego.Router("/api/v1/guias-nutricionales/:id", &controllers.ContenidoController{}, "delete:BorrarGuiaNutricional")
	beego.Router("/api/v1/imc", &controllers.ContenidoController{}, "get:CalcularIMC")

	// ---------- pagos ----------
	beego.Router("/api/v1/pagos/metodos", &controllers.PagosController{}, "get:ListarMetodos")
	beego.Router("/api/v1/pagos/transacciones", &controllers.PagosController{}, "get:MisTransacciones")
	beego.Router("/api/v1/pagos", &controllers.PagosController{}, "post:Pagar")
	beego.Router("/api/v1/pagos/pasarela", &controllers.PagosController{}, "post:ConfirmarPasarela")

	// ---------- contabilidad de membresias e ingresos por cedula ----------
	beego.Router("/api/v1/membresias", &controllers.MembresiasController{}, "get:Listar;post:Crear")
	beego.Router("/api/v1/membresias/ingresos", &controllers.MembresiasController{}, "get:ListarIngresos;post:CrearIngreso")
	beego.Router("/api/v1/membresias/:id", &controllers.MembresiasController{}, "put:Actualizar;delete:Borrar")
}
