import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  inject,
} from '@angular/core';
import { LegalConsentService, TipoDocumentoLegal } from '../../services/legal-consent';

@Component({
  selector: 'app-legal-modal',
  standalone: true,
  imports: [],
  templateUrl: './legal-modal.html',
  styleUrl: './legal-modal.css',
})
export class LegalModalComponent implements OnDestroy {
  readonly legalService = inject(LegalConsentService);

  @ViewChild('legalDialog') legalDialogRef?: ElementRef<HTMLDialogElement>;
  @ViewChild('legalBody') legalBodyRef?: ElementRef<HTMLDivElement>;

  private pressedOutside = false;
  private lightDismissFallbackBound = false;

  private readonly onPointerDownFallback = (event: PointerEvent): void => {
    const dialog = this.legalDialogRef?.nativeElement;
    if (!dialog) return;
    this.pressedOutside = this.esFueraDeDialogo(event, dialog);
  };

  private readonly onPointerUpFallback = (event: PointerEvent): void => {
    const dialog = this.legalDialogRef?.nativeElement;
    if (!dialog) return;
    if (this.pressedOutside && this.esFueraDeDialogo(event, dialog) && dialog.open) {
      dialog.close();
    }
    this.pressedOutside = false;
  };

  constructor() {
    effect(() => {
      const tipo = this.legalService.modalLegalTipo();
      if (tipo) {
        setTimeout(() => {
          const dialog = this.legalDialogRef?.nativeElement;
          if (!dialog) return;
          this.registrarFallbackLightDismiss(dialog);
          if (!dialog.open) {
            dialog.showModal();
          }
          if (this.legalBodyRef?.nativeElement) {
            this.legalBodyRef.nativeElement.scrollTop = 0;
          }
        }, 0);
      } else {
        const dialog = this.legalDialogRef?.nativeElement;
        if (dialog?.open) {
          dialog.close();
        }
      }
    });
  }

  ngOnDestroy(): void {
    const dialog = this.legalDialogRef?.nativeElement;
    if (dialog && this.lightDismissFallbackBound) {
      dialog.removeEventListener('pointerdown', this.onPointerDownFallback);
      dialog.removeEventListener('pointerup', this.onPointerUpFallback);
      this.lightDismissFallbackBound = false;
    }
  }

  cambiarTab(tipo: TipoDocumentoLegal): void {
    this.legalService.cambiarTabLegal(tipo);
    if (this.legalBodyRef?.nativeElement) {
      this.legalBodyRef.nativeElement.scrollTop = 0;
    }
  }

  cerrar(): void {
    const dialog = this.legalDialogRef?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.legalService.cerrarModalLegal();
  }

  aceptarYContinuar(): void {
    const dialog = this.legalDialogRef?.nativeElement;
    if (dialog?.open) {
      dialog.close('accepted');
    }
    this.legalService.confirmarAceptacionLegal();
  }

  abrirCookies(): void {
    const dialog = this.legalDialogRef?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.legalService.abrirConfiguracionCookies();
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    this.cerrar();
  }

  onDialogNativeClose(): void {
    const dialog = this.legalDialogRef?.nativeElement;
    if (dialog) {
      dialog.returnValue = '';
    }
    if (this.legalService.modalLegalTipo() !== null) {
      this.legalService.cerrarModalLegal();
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
