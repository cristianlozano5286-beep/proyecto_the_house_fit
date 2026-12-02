package routers

import (
	"testing"
)

func TestOrigenesPermitidosCORS(t *testing.T) {
	t.Setenv("THF_ALLOWED_ORIGINS", "https://mi-app.github.io/, *, https://staging.thehousefit.com")

	origenes := origenesPermitidosCORS()

	encontroGithub := false
	encontroStaging := false
	for _, o := range origenes {
		if o == "*" {
			t.Fatalf("no se debe permitir '*' en los orígenes CORS")
		}
		if o == "https://mi-app.github.io" {
			encontroGithub = true
		}
		if o == "https://staging.thehousefit.com" {
			encontroStaging = true
		}
	}

	if !encontroGithub || !encontroStaging {
		t.Fatalf("faltaron orígenes esperados de THF_ALLOWED_ORIGINS, lista: %v", origenes)
	}
}
