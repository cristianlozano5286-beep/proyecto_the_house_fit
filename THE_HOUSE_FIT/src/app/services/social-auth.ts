import { Injectable } from '@angular/core';
import { ApiService } from './api';

export interface ConfigOAuthPublica {
  googleClientId: string;
  appleClientId: string;
  appleRedirectUri: string;
}

declare global {
  interface Window {
    google?: any;
    AppleID?: any;
  }
}

@Injectable({
  providedIn: 'root',
})
export class SocialAuthService {
  private configCache: ConfigOAuthPublica | null = null;
  private scriptsCargando = new Map<string, Promise<void>>();

  constructor(private api: ApiService) {}

  async obtenerConfig(forzar = false): Promise<ConfigOAuthPublica> {
    if (!forzar && this.configCache) {
      return this.configCache;
    }
    const cfg = await this.api.obtener<ConfigOAuthPublica>('/auth/oauth/config');
    this.configCache = cfg;
    return cfg;
  }

  private cargarScript(src: string): Promise<void> {
    const existente = this.scriptsCargando.get(src);
    if (existente) return existente;

    const promesa = new Promise<void>((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        this.scriptsCargando.delete(src);
        reject(new Error(`No se pudo cargar el SDK externo: ${src}`));
      };
      document.head.appendChild(script);
    });

    this.scriptsCargando.set(src, promesa);
    return promesa;
  }

  async autenticarConGoogle(): Promise<{ accessToken: string }> {
    const cfg = await this.obtenerConfig(true);
    if (!cfg.googleClientId) {
      throw new Error(
        'Falta configurar el Google Client ID en el servidor (google_client_id en thehousefit_mid/conf/app.conf).'
      );
    }

    await this.cargarScript('https://accounts.google.com/gsi/client');

    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      throw new Error('El SDK de Google Identity Services no está disponible.');
    }

    return new Promise<{ accessToken: string }>((resolve, reject) => {
      const client = oauth2.initTokenClient({
        client_id: cfg.googleClientId,
        scope: 'openid email profile',
        prompt: 'select_account',
        callback: (resp: any) => {
          if (resp?.error) {
            reject(new Error(resp.error_description || 'Google rechazó la autenticación.'));
            return;
          }
          if (!resp?.access_token) {
            reject(new Error('Google no devolvió un token de acceso válido.'));
            return;
          }
          resolve({ accessToken: resp.access_token });
        },
        error_callback: (err: any) => {
          const tipo = err?.type || '';
          if (tipo === 'popup_closed') {
            reject(new Error('Cerraste la ventana de Google antes de completar el acceso.'));
            return;
          }
          if (tipo === 'popup_failed_to_open') {
            reject(new Error('El navegador bloqueó la ventana emergente de Google. Permite popups para este sitio.'));
            return;
          }
          reject(new Error('No se pudo completar el inicio de sesión con Google.'));
        },
      });

      client.requestAccessToken();
    });
  }

  async autenticarConApple(): Promise<{ idToken: string; nombre?: string }> {
    const cfg = await this.obtenerConfig(true);
    if (!cfg.appleClientId) {
      throw new Error(
        'Falta configurar Apple Sign-In en el servidor (apple_client_id y apple_redirect_uri en thehousefit_mid/conf/app.conf).'
      );
    }

    const redirectURI = cfg.appleRedirectUri || `${window.location.origin}/login`;
    if (window.location.protocol !== 'https:' && !redirectURI.startsWith('https://')) {
      throw new Error(
        'Apple Sign-In requiere HTTPS (Apple no permite http://localhost). Usa un túnel HTTPS como ngrok o cloudflared.'
      );
    }

    await this.cargarScript(
      'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'
    );

    const appleAuth = window.AppleID?.auth;
    if (!appleAuth) {
      throw new Error('El SDK de Apple Sign-In no está disponible.');
    }

    appleAuth.init({
      clientId: cfg.appleClientId,
      scope: 'name email',
      redirectURI,
      usePopup: true,
    });

    const data = await appleAuth.signIn();
    const idToken = data?.authorization?.id_token;
    if (!idToken) {
      throw new Error('Apple no devolvió un id_token válido.');
    }

    const firstName = data?.user?.name?.firstName || '';
    const lastName = data?.user?.name?.lastName || '';
    const nombre = `${firstName} ${lastName}`.trim();

    return { idToken, nombre: nombre || undefined };
  }
}
