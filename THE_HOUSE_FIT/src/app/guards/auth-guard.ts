import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  if (authService.estaAutenticado()) {
    return true;
  }

  router.navigate(['/login'], {
    queryParams: {
      bloqueado: '1',
      destino: state.url || '/inicio',
    },
  });
  return false;
};

export const registroGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  if (authService.estaAutenticado()) {
    return true;
  }

  const motivo = (route.data?.['motivo'] as string) || 'acceso';
  router.navigate(['/register'], {
    queryParams: {
      destino: state.url || '/inicio',
      motivo,
    },
  });
  return false;
};
