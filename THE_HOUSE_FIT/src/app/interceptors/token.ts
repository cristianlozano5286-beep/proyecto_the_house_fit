import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';

const RUTAS_AUTH_PUBLICAS = [
  '/auth/login',
  '/auth/registro',
  '/auth/codigo',
  '/auth/verificar',
  '/auth/recuperar',
  '/auth/restablecer',
  '/auth/oauth/',
];

// Agrega el token a cada petición para que el MID sepa quién es el usuario
// y cierra sesión automáticamente si el MID responde 401 por token vencido.
export const tokenInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.obtenerToken();

  if (token && !authService.tokenExpirado(token)) {
    peticion = peticion.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return siguiente(peticion).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        const esRutaAuthPublica = RUTAS_AUTH_PUBLICAS.some((ruta) =>
          peticion.url.includes(ruta),
        );
        if (!esRutaAuthPublica && authService.obtenerToken()) {
          authService.cerrarSesion();
          const urlActual = router.url || '/inicio';
          if (!urlActual.startsWith('/login') && !urlActual.startsWith('/register')) {
            void router.navigate(['/login'], {
              queryParams: { bloqueado: '1', destino: urlActual },
            });
          }
        }
      }
      return throwError(() => error);
    }),
  );
};
