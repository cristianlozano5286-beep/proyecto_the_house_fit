package services

import (
	"crypto/rand"
	"crypto/tls"
	"encoding/hex"
	"fmt"
	"mime"
	"net"
	"net/smtp"
	"os"
	"strings"
	"time"

	beego "github.com/beego/beego/v2/server/web"
)

type ConfigSMTP struct {
	Host string
	Puerto string
	Usuario string
	Clave string
	Remitente string
}

func ObtenerConfigSMTP() ConfigSMTP {
	host := strings.TrimSpace(primerValor("THF_SMTP_HOST", "smtp_host"))
	puerto := strings.TrimSpace(primerValor("THF_SMTP_PORT", "smtp_port"))
	usuario := strings.TrimSpace(primerValor("THF_SMTP_USER", "smtp_user"))
	clave := strings.TrimSpace(primerValor("THF_SMTP_PASS", "smtp_pass"))
	remitente := strings.TrimSpace(primerValor("THF_SMTP_FROM", "smtp_from"))

	if usuario != "" && host == "" {
		host = "smtp.gmail.com"
	}
	if puerto == "" {
		puerto = "587"
	}
	if remitente == "" {
		remitente = usuario
	}

	return ConfigSMTP{
		Host:      host,
		Puerto:    puerto,
		Usuario:   usuario,
		Clave:     clave,
		Remitente: remitente,
	}
}

func (c ConfigSMTP) Configurado() bool {
	return c.Host != "" && c.Usuario != "" && c.Clave != ""
}

func primerValor(envKey string, confKey string) string {
	if val := os.Getenv(envKey); strings.TrimSpace(val) != "" {
		return val
	}
	val, err := beego.AppConfig.String(confKey)
	if err != nil {
		return ""
	}
	return val
}

func EnviarCorreoSMTP(destinatario string, asunto string, cuerpoHTML string) error {
	cfg := ObtenerConfigSMTP()
	if !cfg.Configurado() {
		return fmt.Errorf("SMTP no está configurado (define smtp_user y smtp_pass en app.conf o THF_SMTP_USER / THF_SMTP_PASS)")
	}

	// Para Gmail App Passwords el usuario suele copiarla con espacios cada 4 caracteres
	claveLimpia := strings.ReplaceAll(cfg.Clave, " ", "")
	direccion := net.JoinHostPort(cfg.Host, cfg.Puerto)
	asuntoCodificado := mime.QEncoding.Encode("UTF-8", asunto)
	idMsg := generarMessageID(cfg.Remitente)

	var sb strings.Builder
	sb.WriteString(fmt.Sprintf("From: The House Fit <%s>\r\n", cfg.Remitente))
	sb.WriteString(fmt.Sprintf("To: %s\r\n", destinatario))
	sb.WriteString(fmt.Sprintf("Subject: %s\r\n", asuntoCodificado))
	sb.WriteString(fmt.Sprintf("Date: %s\r\n", time.Now().UTC().Format(time.RFC1123Z)))
	sb.WriteString(fmt.Sprintf("Message-ID: %s\r\n", idMsg))
	sb.WriteString("MIME-Version: 1.0\r\n")
	sb.WriteString("Content-Type: text/html; charset=\"UTF-8\"\r\n")
	sb.WriteString("Content-Transfer-Encoding: 8bit\r\n")
	sb.WriteString("\r\n")
	sb.WriteString(cuerpoHTML)

	mensaje := []byte(sb.String())
	auth := smtp.PlainAuth("", cfg.Usuario, claveLimpia, cfg.Host)

	if cfg.Puerto == "465" {
		return enviarPorTLSImplícito(direccion, cfg.Host, auth, cfg.Remitente, destinatario, mensaje)
	}
	return enviarPorSTARTTLS(direccion, cfg.Host, auth, cfg.Remitente, destinatario, mensaje)
}

func enviarPorSTARTTLS(direccion, host string, auth smtp.Auth, remitente, destinatario string, mensaje []byte) error {
	conn, err := net.DialTimeout("tcp", direccion, 15*time.Second)
	if err != nil {
		return fmt.Errorf("no se pudo conectar a %s: %w", direccion, err)
	}
	cliente, err := smtp.NewClient(conn, host)
	if err != nil {
		_ = conn.Close()
		return fmt.Errorf("error iniciando cliente SMTP: %w", err)
	}
	defer cliente.Close()

	if ok, _ := cliente.Extension("STARTTLS"); ok {
		tlsCfg := &tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}
		if err := cliente.StartTLS(tlsCfg); err != nil {
			return fmt.Errorf("error en STARTTLS: %w", err)
		}
	}

	if err := cliente.Auth(auth); err != nil {
		return fmt.Errorf("autenticación SMTP rechazada (revisa usuario/App Password): %w", err)
	}
	if err := cliente.Mail(remitente); err != nil {
		return fmt.Errorf("error en MAIL FROM: %w", err)
	}
	if err := cliente.Rcpt(destinatario); err != nil {
		return fmt.Errorf("error en RCPT TO: %w", err)
	}
	w, err := cliente.Data()
	if err != nil {
		return fmt.Errorf("error iniciando DATA: %w", err)
	}
	if _, err := w.Write(mensaje); err != nil {
		return fmt.Errorf("error escribiendo cuerpo del correo: %w", err)
	}
	if err := w.Close(); err != nil {
		return fmt.Errorf("error cerrando DATA: %w", err)
	}
	return cliente.Quit()
}

func enviarPorTLSImplícito(direccion, host string, auth smtp.Auth, remitente, destinatario string, mensaje []byte) error {
	tlsCfg := &tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}
	conn, err := tls.DialWithDialer(&net.Dialer{Timeout: 15 * time.Second}, "tcp", direccion, tlsCfg)
	if err != nil {
		return fmt.Errorf("no se pudo conectar por TLS a %s: %w", direccion, err)
	}
	cliente, err := smtp.NewClient(conn, host)
	if err != nil {
		_ = conn.Close()
		return fmt.Errorf("error iniciando cliente SMTP TLS: %w", err)
	}
	defer cliente.Close()

	if err := cliente.Auth(auth); err != nil {
		return fmt.Errorf("autenticación SMTP rechazada: %w", err)
	}
	if err := cliente.Mail(remitente); err != nil {
		return err
	}
	if err := cliente.Rcpt(destinatario); err != nil {
		return err
	}
	w, err := cliente.Data()
	if err != nil {
		return err
	}
	if _, err := w.Write(mensaje); err != nil {
		return err
	}
	if err := w.Close(); err != nil {
		return err
	}
	return cliente.Quit()
}

func generarMessageID(remitente string) string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	dominio := "thehousefit.local"
	if partes := strings.Split(remitente, "@"); len(partes) == 2 && partes[1] != "" {
		dominio = partes[1]
	}
	return fmt.Sprintf("<%d.%s@%s>", time.Now().UnixNano(), hex.EncodeToString(b), dominio)
}
