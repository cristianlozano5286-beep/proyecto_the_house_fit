import { Injectable, computed, signal } from '@angular/core';

export interface PreferenciasCookies {
  version: string;
  esenciales: true;
  funcionales: boolean;
  analiticas: boolean;
  marketing: boolean;
  fechaDecision: string;
}

export type TipoDocumentoLegal = 'terminos' | 'privacidad';

export interface OpcionesModalLegal {
  mostrarAceptar?: boolean;
  alAceptar?: () => void;
}

export interface RegistroAceptacionTerminos {
  correo: string;
  rol: string;
  version: string;
  fechaAceptacion: string;
}

const COOKIE_STORAGE_KEY = 'thf_cookie_consent_v1';
const COOKIE_NAME = 'thf_cookie_consent';
const TERMINOS_STORAGE_KEY = 'thf_terminos_aceptados_v1';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 días

@Injectable({
  providedIn: 'root',
})
export class LegalConsentService {
  readonly versionLegal = '1.0';
  readonly fechaActualizacion = 'Noviembre 2026';

  private readonly preferenciasSignal = signal<PreferenciasCookies | null>(null);
  private readonly introActivaSignal = signal<boolean>(false);
  private readonly modalCookiesAbiertoSignal = signal<boolean>(false);
  private readonly modalLegalTipoSignal = signal<TipoDocumentoLegal | null>(null);
  private readonly modalLegalMostrarAceptarSignal = signal<boolean>(false);
  private alAceptarLegalCallback: (() => void) | null = null;

  readonly preferencias = this.preferenciasSignal.asReadonly();
  readonly introActiva = this.introActivaSignal.asReadonly();
  readonly modalCookiesAbierto = this.modalCookiesAbiertoSignal.asReadonly();
  readonly modalLegalTipo = this.modalLegalTipoSignal.asReadonly();
  readonly modalLegalMostrarAceptar = this.modalLegalMostrarAceptarSignal.asReadonly();

  readonly tieneConsentimientoCookies = computed(() => this.preferenciasSignal() !== null);

  readonly mostrarBannerCookies = computed(
    () =>
      this.preferenciasSignal() === null &&
      !this.introActivaSignal() &&
      !this.modalCookiesAbiertoSignal() &&
      this.modalLegalTipoSignal() === null,
  );

  constructor() {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    const guardadas = this.leerPreferenciasGuardadas();
    if (guardadas) {
      this.preferenciasSignal.set(guardadas);
    }
  }

  setIntroActiva(activa: boolean): void {
    this.introActivaSignal.set(activa);
  }

  aceptarTodasCookies(): void {
    this.guardarPreferencias({
      funcionales: true,
      analiticas: true,
      marketing: true,
    });
  }

  rechazarCookiesOpcionales(): void {
    this.guardarPreferencias({
      funcionales: false,
      analiticas: false,
      marketing: false,
    });
  }

  guardarPreferencias(opciones: {
    funcionales: boolean;
    analiticas: boolean;
    marketing: boolean;
  }): void {
    const prefs: PreferenciasCookies = {
      version: this.versionLegal,
      esenciales: true,
      funcionales: Boolean(opciones.funcionales),
      analiticas: Boolean(opciones.analiticas),
      marketing: Boolean(opciones.marketing),
      fechaDecision: new Date().toISOString(),
    };

    this.preferenciasSignal.set(prefs);
    this.modalCookiesAbiertoSignal.set(false);
    this.persistirPreferencias(prefs);
  }

  abrirConfiguracionCookies(): void {
    this.modalLegalTipoSignal.set(null);
    this.modalLegalMostrarAceptarSignal.set(false);
    this.alAceptarLegalCallback = null;
    this.modalCookiesAbiertoSignal.set(true);
  }

  cerrarConfiguracionCookies(): void {
    this.modalCookiesAbiertoSignal.set(false);
  }

  abrirModalLegal(tipo: TipoDocumentoLegal, opciones?: OpcionesModalLegal): void {
    this.modalCookiesAbiertoSignal.set(false);
    this.modalLegalMostrarAceptarSignal.set(Boolean(opciones?.mostrarAceptar));
    this.alAceptarLegalCallback = opciones?.alAceptar ?? null;
    this.modalLegalTipoSignal.set(tipo);
  }

  cambiarTabLegal(tipo: TipoDocumentoLegal): void {
    if (this.modalLegalTipoSignal() !== null) {
      this.modalLegalTipoSignal.set(tipo);
    }
  }

  cerrarModalLegal(): void {
    this.modalLegalTipoSignal.set(null);
    this.modalLegalMostrarAceptarSignal.set(false);
    this.alAceptarLegalCallback = null;
  }

  confirmarAceptacionLegal(): void {
    const cb = this.alAceptarLegalCallback;
    this.cerrarModalLegal();
    cb?.();
  }

  registrarAceptacionTerminos(correo: string, rol: string): void {
    if (typeof window === 'undefined') return;
    try {
      const registro: RegistroAceptacionTerminos = {
        correo: correo.trim().toLowerCase(),
        rol,
        version: this.versionLegal,
        fechaAceptacion: new Date().toISOString(),
      };
      localStorage.setItem(TERMINOS_STORAGE_KEY, JSON.stringify(registro));
    } catch {
      // Si el almacenamiento está restringido, el registro continúa con normalidad.
    }
  }

  private persistirPreferencias(prefs: PreferenciasCookies): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Continuar con persistencia en cookie del navegador.
    }

    try {
      const valorCompacto = `v${prefs.version}:e1,f${prefs.funcionales ? 1 : 0},a${prefs.analiticas ? 1 : 0},m${prefs.marketing ? 1 : 0}`;
      const seguro = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${COOKIE_NAME}=${encodeURIComponent(valorCompacto)}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${seguro}`;
    } catch {
      // Ignorar si el navegador bloquea cookies en el contexto actual.
    }
  }

  private leerPreferenciasGuardadas(): PreferenciasCookies | null {
    try {
      const raw = localStorage.getItem(COOKIE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PreferenciasCookies>;
        if (parsed && typeof parsed.funcionales === 'boolean') {
          return {
            version: parsed.version || this.versionLegal,
            esenciales: true,
            funcionales: Boolean(parsed.funcionales),
            analiticas: Boolean(parsed.analiticas),
            marketing: Boolean(parsed.marketing),
            fechaDecision: parsed.fechaDecision || new Date().toISOString(),
          };
        }
      }
    } catch {
      // Intentar respaldo desde document.cookie.
    }

    try {
      const cookies = document.cookie ? document.cookie.split(';') : [];
      for (const item of cookies) {
        const [k, ...rest] = item.trim().split('=');
        if (k === COOKIE_NAME && rest.length > 0) {
          const valor = decodeURIComponent(rest.join('='));
          const match = /^v([^:]+):e1,f([01]),a([01]),m([01])$/.exec(valor);
          if (match) {
            return {
              version: match[1],
              esenciales: true,
              funcionales: match[2] === '1',
              analiticas: match[3] === '1',
              marketing: match[4] === '1',
              fechaDecision: new Date().toISOString(),
            };
          }
        }
      }
    } catch {
      return null;
    }

    return null;
  }
}
