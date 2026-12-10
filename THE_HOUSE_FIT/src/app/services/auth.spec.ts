import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from './auth';

function crearJwtFalso(expSegundos: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ id: '1', exp: expSegundos }));
  return `${header}.${payload}.firma`;
}

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('cierra sesión automáticamente cuando el JWT está expirado', () => {
    const tokenExpirado = crearJwtFalso(Math.floor(Date.now() / 1000) - 60);
    service.guardarSesion({
      token: tokenExpirado,
      usuario: { id: 1, nombre: 'Test', correo: 'test@example.com', rol: 'Usuario' },
    });

    expect(service.tokenExpirado(tokenExpirado)).toBe(true);
    expect(service.estaAutenticado()).toBe(false);
    expect(service.obtenerToken()).toBe('');
  });

  it('mantiene sesión activa cuando el JWT está vigente', () => {
    const tokenVigente = crearJwtFalso(Math.floor(Date.now() / 1000) + 3600);
    service.guardarSesion({
      token: tokenVigente,
      usuario: { id: 1, nombre: 'Test', correo: 'test@example.com', rol: 'Usuario' },
    });

    expect(service.tokenExpirado(tokenVigente)).toBe(false);
    expect(service.estaAutenticado()).toBe(true);
  });
});
