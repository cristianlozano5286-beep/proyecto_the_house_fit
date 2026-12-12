import { Injectable } from '@angular/core';
import { ApiService, mensajeDeError } from './api';

export interface SesionWompi {
  habilitado: boolean;
  ambiente: 'sandbox' | 'produccion' | 'simulado';
  publicKey?: string;
  currency: string;
  amountInCents: number;
  reference: string;
  integritySignature?: string;
  customerEmail?: string;
  customerName?: string;
  mensaje?: string;
}

export interface DatosClienteWompi {
  email?: string;
  fullName?: string;
  phoneNumber?: string;
  phoneNumberPrefix?: string;
  legalId?: string;
  legalIdType?: string;
}

export interface ResultadoWidgetWompi {
  estado: 'APPROVED' | 'DECLINED' | 'PENDING' | 'VOIDED' | 'ERROR' | 'CANCELLED';
  transaccionId?: string;
  referencia: string;
  metodoPago?: string;
  mensaje?: string;
}

interface WompiWidgetResult {
  transaction?: {
    id?: string;
    status?: string;
    statusMessage?: string;
    reference?: string;
    paymentMethodType?: string;
  };
}

interface WompiWidgetInstance {
  open(callback: (result: WompiWidgetResult) => void): void;
}

type WompiWidgetConstructor = new (config: Record<string, unknown>) => WompiWidgetInstance;

interface VentanaConWompi {
  WidgetCheckout?: WompiWidgetConstructor;
}

const WOMPI_WIDGET_SRC = 'https://checkout.wompi.co/widget.js';

@Injectable({ providedIn: 'root' })
export class WompiWidgetService {
  private cargaScriptPromesa: Promise<void> | null = null;

  constructor(private api: ApiService) {}

  private obtenerConstructor(): WompiWidgetConstructor | undefined {
    if (typeof window === 'undefined') return undefined;
    return (window as unknown as VentanaConWompi).WidgetCheckout;
  }

  async solicitarSesion(
    monto: number,
    concepto: string,
    referencia?: string,
  ): Promise<SesionWompi | string> {
    try {
      return await this.api.crear<SesionWompi>('/pagos/wompi/sesion', {
        monto,
        concepto,
        referencia,
      });
    } catch (error) {
      return mensajeDeError(error);
    }
  }

  private cargarScriptWidget(): Promise<void> {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return Promise.reject(new Error('El Widget de Wompi requiere entorno de navegador.'));
    }
    if (this.obtenerConstructor()) {
      return Promise.resolve();
    }
    if (this.cargaScriptPromesa) {
      return this.cargaScriptPromesa;
    }

    this.cargaScriptPromesa = new Promise<void>((resolve, reject) => {
      const existente = document.querySelector<HTMLScriptElement>(
        `script[src="${WOMPI_WIDGET_SRC}"]`,
      );
      if (existente) {
        if (this.obtenerConstructor()) {
          resolve();
          return;
        }
        existente.addEventListener('load', () => resolve(), { once: true });
        existente.addEventListener(
          'error',
          () => {
            this.cargaScriptPromesa = null;
            reject(new Error('No se pudo cargar el script oficial de Wompi.'));
          },
          { once: true },
        );
        return;
      }

      const script = document.createElement('script');
      script.src = WOMPI_WIDGET_SRC;
      script.async = true;
      script.onload = () => {
        if (this.obtenerConstructor()) {
          resolve();
        } else {
          this.cargaScriptPromesa = null;
          reject(new Error('El Widget de Wompi no se inicializó correctamente.'));
        }
      };
      script.onerror = () => {
        this.cargaScriptPromesa = null;
        reject(new Error('No fue posible conectar con checkout.wompi.co.'));
      };
      document.head.appendChild(script);
    });

    return this.cargaScriptPromesa;
  }

  async abrirWidget(
    sesion: SesionWompi,
    cliente?: DatosClienteWompi,
  ): Promise<ResultadoWidgetWompi> {
    if (!sesion.habilitado || !sesion.publicKey || !sesion.integritySignature) {
      return {
        estado: 'ERROR',
        referencia: sesion.reference,
        mensaje:
          sesion.mensaje ||
          'Wompi Sandbox aún no tiene llaves configuradas en el servidor.',
      };
    }

    try {
      await this.cargarScriptWidget();
    } catch (error) {
      return {
        estado: 'ERROR',
        referencia: sesion.reference,
        mensaje:
          error instanceof Error
            ? error.message
            : 'No fue posible abrir la pasarela Wompi.',
      };
    }

    const WidgetCheckout = this.obtenerConstructor();
    if (!WidgetCheckout) {
      return {
        estado: 'ERROR',
        referencia: sesion.reference,
        mensaje: 'WidgetCheckout de Wompi no está disponible.',
      };
    }

    const customerData: Record<string, string> = {};
    const email = (cliente?.email || sesion.customerEmail || '').trim();
    const fullName = (cliente?.fullName || sesion.customerName || '').trim();
    const phone = (cliente?.phoneNumber || '').replace(/\D/g, '');
    const legalId = (cliente?.legalId || '').trim();
    if (email) customerData['email'] = email;
    if (fullName) customerData['fullName'] = fullName;
    if (phone.length >= 10) {
      customerData['phoneNumber'] = phone.slice(-10);
      customerData['phoneNumberPrefix'] = cliente?.phoneNumberPrefix || '+57';
    }
    if (legalId.length >= 5) {
      customerData['legalId'] = legalId;
      customerData['legalIdType'] = cliente?.legalIdType || 'CC';
    }

    const config: Record<string, unknown> = {
      currency: sesion.currency || 'COP',
      amountInCents: sesion.amountInCents,
      reference: sesion.reference,
      publicKey: sesion.publicKey,
      signature: {
        integrity: sesion.integritySignature,
      },
    };
    if (Object.keys(customerData).length > 0) {
      config['customerData'] = customerData;
    }

    return new Promise<ResultadoWidgetWompi>((resolve) => {
      try {
        const checkout = new WidgetCheckout(config);
        checkout.open((result: WompiWidgetResult) => {
          const tx = result?.transaction;
          if (!tx || !tx.id) {
            resolve({
              estado: 'CANCELLED',
              referencia: sesion.reference,
              mensaje: 'Cerraste la ventana de Wompi antes de completar el pago.',
            });
            return;
          }
          const estadoBruto = (tx.status || 'ERROR').toUpperCase();
          const estado = (
            ['APPROVED', 'DECLINED', 'PENDING', 'VOIDED', 'ERROR'].includes(estadoBruto)
              ? estadoBruto
              : 'ERROR'
          ) as ResultadoWidgetWompi['estado'];

          resolve({
            estado,
            transaccionId: tx.id,
            referencia: tx.reference || sesion.reference,
            metodoPago: tx.paymentMethodType,
            mensaje: tx.statusMessage,
          });
        });
      } catch (error) {
        resolve({
          estado: 'ERROR',
          referencia: sesion.reference,
          mensaje:
            error instanceof Error
              ? error.message
              : 'Error al iniciar el Widget de Wompi.',
        });
      }
    });
  }
}
