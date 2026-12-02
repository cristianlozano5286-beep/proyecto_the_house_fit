import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { LegalConsentService } from '../../services/legal-consent';

@Component({
  selector: 'app-cookie-consent',
  standalone: true,
  imports: [],
  templateUrl: './cookie-consent.html',
  styleUrl: './cookie-consent.css',
})
export class CookieConsentComponent implements OnDestroy {
  readonly legalService = inject(LegalConsentService);

  @ViewChild('cookiesDialog') cookiesDialogRef?: ElementRef<HTMLDialogElement>;

  readonly funcionales = signal<boolean>(false);
  readonly analiticas = signal<boolean>(false);
  readonly marketing = signal<boolean>(false);

  private pressedOutside = false;
  private lightDismissFallbackBound = false;

  private readonly onPointerDownFallback = (event: PointerEvent): void => {
    const dialog = this.cookiesDialogRef?.nativeElement;
    if (!dialog) return;
    this.pressedOutside = this.esFueraDeDialogo(event, dialog);
  };

  private readonly onPointerUpFallback = (event: PointerEvent): void => {
    const dialog = this.cookiesDialogRef?.nativeElement;
    if (!dialog) return;
    if (this.pressedOutside && this.esFueraDeDialogo(event, dialog) && dialog.open) {
      dialog.close();
    }
    this.pressedOutside = false;
  };

  constructor() {
    effect(() => {
      const abierto = this.legalService.modalCookiesAbierto();
      if (abierto) {
        const actuales = this.legalService.preferencias();
        this.funcionales.set(actuales?.funcionales ?? false);
        this.analiticas.set(actuales?.analiticas ?? false);
        this.marketing.set(actuales?.marketing ?? false);

        setTimeout(() => {
          const dialog = this.cookiesDialogRef?.nativeElement;
          if (!dialog) return;
          this.registrarFallbackLightDismiss(dialog);
          if (!dialog.open) {
            dialog.showModal();
          }
        }, 0);
      } else {
        const dialog = this.cookiesDialogRef?.nativeElement;
        if (dialog?.open) {
          dialog.close();
        }
      }
    });
  }

  ngOnDestroy(): void {
    const dialog = this.cookiesDialogRef?.nativeElement;
    if (dialog && this.lightDismissFallbackBound) {
      dialog.removeEventListener('pointerdown', this.onPointerDownFallback);
      dialog.removeEventListener('pointerup', this.onPointerUpFallback);
      this.lightDismissFallbackBound = false;
    }
  }

  aceptarTodas(): void {
    const dialog = this.cookiesDialogRef?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.legalService.aceptarTodasCookies();
  }

  soloEsenciales(): void {
    const dialog = this.cookiesDialogRef?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.legalService.rechazarCookiesOpcionales();
  }

  guardarSeleccion(): void {
    const dialog = this.cookiesDialogRef?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.legalService.guardarPreferencias({
      funcionales: this.funcionales(),
      analiticas: this.analiticas(),
      marketing: this.marketing(),
    });
  }

  abrirConfiguracion(): void {
    this.legalService.abrirConfiguracionCookies();
  }

  cerrarModal(): void {
    const dialog = this.cookiesDialogRef?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.legalService.cerrarConfiguracionCookies();
  }

  abrirDocumentoLegal(tipo: 'terminos' | 'privacidad'): void {
    this.legalService.abrirModalLegal(tipo);
  }

  onToggle(categoria: 'funcionales' | 'analiticas' | 'marketing', event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (categoria === 'funcionales') this.funcionales.set(checked);
    if (categoria === 'analiticas') this.analiticas.set(checked);
    if (categoria === 'marketing') this.marketing.set(checked);
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    this.cerrarModal();
  }

  onDialogNativeClose(): void {
    const dialog = this.cookiesDialogRef?.nativeElement;
    if (dialog) {
      dialog.returnValue = '';
    }
    if (this.legalService.modalCookiesAbierto()) {
      this.legalService.cerrarConfiguracionCookies();
    }
  }

  private registrarFallbackLightDismiss(dialog: HTMLDialogElement): void {
    if (
      this.lightDismissFallbackBound ||
      typeof HTMLDialogElement === 'undefined' ||
      'closedBy' in HTMLDialogElement.prototype
    ) {
      return;
    }
    dialog.addEventListener('pointerdown', this.onPointerDownFallback);
    dialog.addEventListener('pointerup', this.onPointerUpFallback);
    this.lightDismissFallbackBound = true;
  }

  private esFueraDeDialogo(event: PointerEvent, dialog: HTMLDialogElement): boolean {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }
}
