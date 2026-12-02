import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';

import { authGuard, registroGuard } from './auth-guard';
import { AuthService } from '../services/auth';

describe('authGuard y registroGuard', () => {
  let autenticado = false;
  let router: Router;

  const executeAuthGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => authGuard(...guardParameters));

  const executeRegistroGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => registroGuard(...guardParameters));

  beforeEach(() => {
    autenticado = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            estaAutenticado: () => autenticado,
          },
        },
      ],
    });
    router = TestBed.inject(Router);
  });

  it('authGuard permite pasar cuando hay sesión iniciada', () => {
    autenticado = true;
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/panel/dashboard' } as RouterStateSnapshot;

    expect(executeAuthGuard(route, state)).toBe(true);
  });

  it('authGuard bloquea y redirige a /login cuando no hay sesión', () => {
    const spy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/panel/dashboard' } as RouterStateSnapshot;

    expect(executeAuthGuard(route, state)).toBe(false);
    expect(spy).toHaveBeenCalledWith(['/login'], {
      queryParams: { bloqueado: '1', destino: '/panel/dashboard' },
    });
  });

  it('registroGuard redirige a /register con motivo y destino si no hay sesión', () => {
    const spy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const route = { data: { motivo: 'rutina' } } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/rutinas/5' } as RouterStateSnapshot;

    expect(executeRegistroGuard(route, state)).toBe(false);
    expect(spy).toHaveBeenCalledWith(['/register'], {
      queryParams: { destino: '/rutinas/5', motivo: 'rutina' },
    });
  });
});
