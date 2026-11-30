package main

import (
	"fmt"
	"log"
	"os"

	_ "thehousefit_mid/routers"
	"thehousefit_mid/services"

	beego "github.com/beego/beego/v2/server/web"
)

func main() {
	if len(os.Getenv("THF_JWT_SECRET")) < 32 {
		log.Fatal("Configura THF_JWT_SECRET con al menos 32 caracteres.")
	}
	if beego.BConfig.RunMode == "dev" && beego.AppConfig.DefaultBool("codigos_en_consola", false) && !beego.AppConfig.DefaultBool("enviar_correo", false) {
		beego.BConfig.Listen.HTTPAddr = "127.0.0.1"
	}
	// si los codigos son por correo, valida SMTP o Gmail API al inicio
	if beego.AppConfig.DefaultBool("enviar_correo", false) {
		if cfgSMTP := services.ObtenerConfigSMTP(); cfgSMTP.Configurado() {
			fmt.Println("Correo SMTP listo:", cfgSMTP.Usuario)
		} else if _, err := services.NuevoServicioGmail(); err != nil {
			fmt.Println("Correo no está listo (configura SMTP o THF_GMAIL_CREDENTIALS):", err)
			return
		}
	}

	beego.Run()
}
