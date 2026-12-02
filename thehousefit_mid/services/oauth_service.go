package services

import (
	"crypto/rsa"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math/big"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
	beego "github.com/beego/beego/v2/server/web"
	"os"
)

func primerValorOAuth(envKey string, confKey string) string {
	if val := os.Getenv(envKey); strings.TrimSpace(val) != "" {
		return val
	}
	if beego.AppConfig != nil {
		if val, err := beego.AppConfig.String(confKey); err == nil {
			return val
		}
	}
	return ""
}

type IdentidadOAuth struct {
	Proveedor        string
	Subject          string
	Correo           string
	Nombre           string
	FotoPerfil       string
	CorreoVerificado bool
}

type ConfigOAuthPublica struct {
	GoogleClientID   string `json:"googleClientId"`
	AppleClientID    string `json:"appleClientId"`
	AppleRedirectURI string `json:"appleRedirectUri"`
}

func ObtenerConfigOAuthPublica() ConfigOAuthPublica {
	return ConfigOAuthPublica{
		GoogleClientID:   strings.TrimSpace(primerValorOAuth("THF_GOOGLE_CLIENT_ID", "google_client_id")),
		AppleClientID:    strings.TrimSpace(primerValorOAuth("THF_APPLE_CLIENT_ID", "apple_client_id")),
		AppleRedirectURI: strings.TrimSpace(primerValorOAuth("THF_APPLE_REDIRECT_URI", "apple_redirect_uri")),
	}
}

// ---------- Cache de llaves públicas JWKS (Google & Apple) ----------

type jwkItem struct {
	Kty string `json:"kty"`
	Kid string `json:"kid"`
	Use string `json:"use"`
	Alg string `json:"alg"`
	N   string `json:"n"`
	E   string `json:"e"`
}

type jwksResponse struct {
	Keys []jwkItem `json:"keys"`
}

type cacheJWKS struct {
	mu     sync.RWMutex
	llaves map[string]map[string]*rsa.PublicKey
	expira map[string]time.Time
}

var jwksCache = &cacheJWKS{
	llaves: make(map[string]map[string]*rsa.PublicKey),
	expira: make(map[string]time.Time),
}

var clienteHTTPOAuth = &http.Client{Timeout: 10 * time.Second}

func obtenerLlaveRSA(jwksURL string, kid string, forzarRefresco bool) (*rsa.PublicKey, error) {
	if !forzarRefresco {
		jwksCache.mu.RLock()
		mapa, ok := jwksCache.llaves[jwksURL]
		exp := jwksCache.expira[jwksURL]
		if ok && time.Now().Before(exp) {
			if llave, existe := mapa[kid]; existe {
				jwksCache.mu.RUnlock()
				return llave, nil
			}
		}
		jwksCache.mu.RUnlock()
	}

	resp, err := clienteHTTPOAuth.Get(jwksURL)
	if err != nil {
		return nil, fmt.Errorf("no se pudieron descargar las llaves públicas de %s: %w", jwksURL, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("el servidor JWKS %s respondió HTTP %d", jwksURL, resp.StatusCode)
	}

	var data jwksResponse
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil, fmt.Errorf("respuesta JWKS inválida: %w", err)
	}

	nuevoMapa := make(map[string]*rsa.PublicKey)
	for _, k := range data.Keys {
		if k.Kty != "RSA" || k.Kid == "" || k.N == "" || k.E == "" {
			continue
		}
		pub, err := parsearRSAPublica(k.N, k.E)
		if err == nil {
			nuevoMapa[k.Kid] = pub
		}
	}

	jwksCache.mu.Lock()
	jwksCache.llaves[jwksURL] = nuevoMapa
	jwksCache.expira[jwksURL] = time.Now().Add(1 * time.Hour)
	jwksCache.mu.Unlock()

	if llave, existe := nuevoMapa[kid]; existe {
		return llave, nil
	}
	return nil, fmt.Errorf("no se encontró la llave pública con kid=%s", kid)
}

func parsearRSAPublica(nB64 string, eB64 string) (*rsa.PublicKey, error) {
	nBytes, err := base64.RawURLEncoding.DecodeString(nB64)
	if err != nil {
		return nil, err
	}
	eBytes, err := base64.RawURLEncoding.DecodeString(eB64)
	if err != nil {
		return nil, err
	}
	n := new(big.Int).SetBytes(nBytes)
	e := int(new(big.Int).SetBytes(eBytes).Int64())
	if e <= 0 {
		return nil, fmt.Errorf("exponente RSA inválido")
	}
	return &rsa.PublicKey{N: n, E: e}, nil
}

func verificarJWTConJWKS(tokenStr string, jwksURL string) (jwt.MapClaims, error) {
	keyFunc := func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodRSA); !ok {
			return nil, fmt.Errorf("algoritmo inesperado: %v", t.Header["alg"])
		}
		kid, _ := t.Header["kid"].(string)
		if kid == "" {
			return nil, fmt.Errorf("token sin kid en cabecera")
		}
		llave, err := obtenerLlaveRSA(jwksURL, kid, false)
		if err != nil {
			// Reintentar refrescando cache por rotación de llaves
			llave, err = obtenerLlaveRSA(jwksURL, kid, true)
		}
		return llave, err
	}

	parsed, err := jwt.Parse(
		tokenStr,
		keyFunc,
		jwt.WithValidMethods([]string{"RS256"}),
		jwt.WithExpirationRequired(),
	)
	if err != nil || !parsed.Valid {
		return nil, fmt.Errorf("token inválido o expirado: %w", err)
	}

	claims, ok := parsed.Claims.(jwt.MapClaims)
	if !ok {
		return nil, fmt.Errorf("claims de token inválidos")
	}
	return claims, nil
}

// ---------- Verificación Google ----------

const googleJWKS = "https://www.googleapis.com/oauth2/v3/certs"

func VerificarGoogleIDToken(idToken string) (*IdentidadOAuth, error) {
	cfg := ObtenerConfigOAuthPublica()
	if cfg.GoogleClientID == "" {
		return nil, fmt.Errorf("Google Sign-In no está configurado en el servidor (falta google_client_id / THF_GOOGLE_CLIENT_ID)")
	}

	claims, err := verificarJWTConJWKS(idToken, googleJWKS)
	if err != nil {
		return nil, err
	}

	iss, _ := claims["iss"].(string)
	if iss != "https://accounts.google.com" && iss != "accounts.google.com" {
		return nil, fmt.Errorf("emisor de Google inválido")
	}

	if !audienciaCoincide(claims["aud"], cfg.GoogleClientID) {
		return nil, fmt.Errorf("el token de Google no pertenece a esta aplicación")
	}

	email, _ := claims["email"].(string)
	email = strings.ToLower(strings.TrimSpace(email))
	if email == "" {
		return nil, fmt.Errorf("Google no devolvió un correo electrónico")
	}

	verificado, _ := claims["email_verified"].(bool)
	if !verificado {
		return nil, fmt.Errorf("tu correo de Google no está verificado")
	}

	nombre, _ := claims["name"].(string)
	if strings.TrimSpace(nombre) == "" {
		nombre = strings.Split(email, "@")[0]
	}
	foto, _ := claims["picture"].(string)
	sub, _ := claims["sub"].(string)

	return &IdentidadOAuth{
		Proveedor:        "google",
		Subject:          sub,
		Correo:           email,
		Nombre:           strings.TrimSpace(nombre),
		FotoPerfil:       strings.TrimSpace(foto),
		CorreoVerificado: true,
	}, nil
}

func VerificarGoogleAccessToken(accessToken string) (*IdentidadOAuth, error) {
	cfg := ObtenerConfigOAuthPublica()
	if cfg.GoogleClientID == "" {
		return nil, fmt.Errorf("Google Sign-In no está configurado en el servidor (falta google_client_id / THF_GOOGLE_CLIENT_ID)")
	}

	// 1. Validar que el access_token fue emitido para nuestro Client ID
	tokenInfoURL := "https://oauth2.googleapis.com/tokeninfo?access_token=" + url.QueryEscape(accessToken)
	respInfo, err := clienteHTTPOAuth.Get(tokenInfoURL)
	if err != nil {
		return nil, fmt.Errorf("no se pudo validar el token con Google: %w", err)
	}
	defer respInfo.Body.Close()

	if respInfo.StatusCode != 200 {
		return nil, fmt.Errorf("el token de acceso de Google es inválido o expiró")
	}

	var tokenInfo struct {
		Aud           string `json:"aud"`
		Azp           string `json:"azp"`
		Email         string `json:"email"`
		EmailVerified string `json:"email_verified"`
	}
	if err := json.NewDecoder(respInfo.Body).Decode(&tokenInfo); err != nil {
		return nil, fmt.Errorf("respuesta inválida de Google tokeninfo")
	}
	if tokenInfo.Aud != cfg.GoogleClientID && tokenInfo.Azp != cfg.GoogleClientID {
		return nil, fmt.Errorf("el token de Google no corresponde a este Client ID")
	}

	// 2. Obtener perfil completo (nombre y foto) desde userinfo
	req, err := http.NewRequest("GET", "https://www.googleapis.com/oauth2/v3/userinfo", nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)
	respUser, err := clienteHTTPOAuth.Do(req)
	if err != nil {
		return nil, fmt.Errorf("no se pudo obtener el perfil de Google: %w", err)
	}
	defer respUser.Body.Close()

	if respUser.StatusCode != 200 {
		body, _ := io.ReadAll(respUser.Body)
		log.Printf("Google userinfo falló (%d): %s", respUser.StatusCode, string(body))
		return nil, fmt.Errorf("no se pudo obtener el perfil verificado de Google")
	}

	var userInfo struct {
		Sub           string `json:"sub"`
		Email         string `json:"email"`
		EmailVerified bool   `json:"email_verified"`
		Name          string `json:"name"`
		Picture       string `json:"picture"`
	}
	if err := json.NewDecoder(respUser.Body).Decode(&userInfo); err != nil {
		return nil, fmt.Errorf("perfil de Google inválido")
	}

	email := strings.ToLower(strings.TrimSpace(userInfo.Email))
	if email == "" || !userInfo.EmailVerified {
		return nil, fmt.Errorf("la cuenta de Google no tiene un correo verificado")
	}

	nombre := strings.TrimSpace(userInfo.Name)
	if nombre == "" {
		nombre = strings.Split(email, "@")[0]
	}

	return &IdentidadOAuth{
		Proveedor:        "google",
		Subject:          userInfo.Sub,
		Correo:           email,
		Nombre:           nombre,
		FotoPerfil:       strings.TrimSpace(userInfo.Picture),
		CorreoVerificado: true,
	}, nil
}

// ---------- Verificación Apple ----------

const appleJWKS = "https://appleid.apple.com/auth/keys"

func VerificarAppleIDToken(idToken string, nombreOpcional string) (*IdentidadOAuth, error) {
	cfg := ObtenerConfigOAuthPublica()
	if cfg.AppleClientID == "" {
		return nil, fmt.Errorf("Apple Sign-In no está configurado en el servidor (falta apple_client_id / THF_APPLE_CLIENT_ID)")
	}

	claims, err := verificarJWTConJWKS(idToken, appleJWKS)
	if err != nil {
		return nil, err
	}

	iss, _ := claims["iss"].(string)
	if iss != "https://appleid.apple.com" {
		return nil, fmt.Errorf("emisor de Apple inválido")
	}

	if !audienciaCoincide(claims["aud"], cfg.AppleClientID) {
		return nil, fmt.Errorf("el token de Apple no pertenece a esta aplicación")
	}

	email, _ := claims["email"].(string)
	email = strings.ToLower(strings.TrimSpace(email))
	if email == "" {
		return nil, fmt.Errorf("Apple no incluyó el correo en el token")
	}

	// Apple puede enviar email_verified como bool o como string "true".
	// Si no viene el claim, fallar cerrado (false) para no aceptar correos sin verificar.
	verificado := false
	switch v := claims["email_verified"].(type) {
	case bool:
		verificado = v
	case string:
		verificado = strings.EqualFold(v, "true")
	default:
		verificado = false
	}
	if !verificado {
		return nil, fmt.Errorf("el correo de Apple no está verificado")
	}

	nombre := strings.TrimSpace(nombreOpcional)
	if nombre == "" {
		nombre = strings.Split(email, "@")[0]
	}
	sub, _ := claims["sub"].(string)

	return &IdentidadOAuth{
		Proveedor:        "apple",
		Subject:          sub,
		Correo:           email,
		Nombre:           nombre,
		CorreoVerificado: true,
	}, nil
}

func audienciaCoincide(aud interface{}, esperado string) bool {
	switch v := aud.(type) {
	case string:
		return v == esperado
	case []interface{}:
		for _, item := range v {
			if s, ok := item.(string); ok && s == esperado {
				return true
			}
		}
	}
	return false
}
