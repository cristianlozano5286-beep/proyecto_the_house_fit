import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalConsentService, TipoDocumentoLegal } from '../../services/legal-consent';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class FooterComponent {
  private readonly legalConsent = inject(LegalConsentService);

  anio: number = new Date().getFullYear();

  navLinks = [
    { label: 'Gimnasios', ruta: '/gimnasios' },
    { label: 'Tienda', ruta: '/tienda' },
    { label: 'Blog', ruta: '/blog' },
    { label: 'IMC', ruta: '/imc' },
    { label: 'Destacados', ruta: '/destacados' },
  ];

  redes = ['IG', 'FB', 'TK', 'YT'];

  abrirLegal(tipo: TipoDocumentoLegal): void {
    this.legalConsent.abrirModalLegal(tipo);
  }

  abrirCookies(): void {
    this.legalConsent.abrirConfiguracionCookies();
  }
}