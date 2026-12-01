import { TestBed } from '@angular/core/testing';
import { LegalConsentService } from './legal-consent';

describe('LegalConsentService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.cookie = 'thf_cookie_consent=; path=/; max-age=0';
    TestBed.configureTestingModule({});
  });

  it('muestra el banner de cookies inicialmente cuando no hay decisión guardada', () => {
    const service = TestBed.inject(LegalConsentService);
    expect(service.tieneConsentimientoCookies()).toBe(false);
    expect(service.mostrarBannerCookies()).toBe(true);
  });

  it('oculta el banner mientras la intro cinemática está activa y lo muestra al terminar', () => {
    const service = TestBed.inject(LegalConsentService);
    service.setIntroActiva(true);
    expect(service.mostrarBannerCookies()).toBe(false);

    service.setIntroActiva(false);
    expect(service.mostrarBannerCookies()).toBe(true);
  });

  it('guarda preferencias de cookies y oculta el banner', () => {
    const service = TestBed.inject(LegalConsentService);
    service.guardarPreferencias({ funcionales: true, analiticas: false, marketing: false });

    expect(service.tieneConsentimientoCookies()).toBe(true);
    expect(service.mostrarBannerCookies()).toBe(false);
    expect(service.preferencias()?.esenciales).toBe(true);
    expect(service.preferencias()?.funcionales).toBe(true);
    expect(service.preferencias()?.analiticas).toBe(false);
    expect(localStorage.getItem('thf_cookie_consent_v1')).toContain('"funcionales":true');
    expect(document.cookie).toContain('thf_cookie_consent=');
  });

  it('ejecuta el callback de aceptación al confirmar los Términos desde el modal', () => {
    const service = TestBed.inject(LegalConsentService);
    let aceptado = false;

    service.abrirModalLegal('terminos', {
      mostrarAceptar: true,
      alAceptar: () => {
        aceptado = true;
      },
    });

    expect(service.modalLegalTipo()).toBe('terminos');
    expect(service.modalLegalMostrarAceptar()).toBe(true);

    service.confirmarAceptacionLegal();

    expect(aceptado).toBe(true);
    expect(service.modalLegalTipo()).toBeNull();
  });
});
