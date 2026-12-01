import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WompiCheckoutModalComponent } from './shared/wompi-checkout-modal/wompi-checkout-modal';
import { CookieConsentComponent } from './shared/cookie-consent/cookie-consent';
import { LegalModalComponent } from './shared/legal-modal/legal-modal';
import { ThemeService } from './services/theme';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, WompiCheckoutModalComponent, CookieConsentComponent, LegalModalComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('frontend_proyecto');
  private readonly themeService = inject(ThemeService);
}
