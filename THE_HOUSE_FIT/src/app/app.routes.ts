import { inject } from '@angular/core';
import { Routes } from '@angular/router';

import { authGuard, registroGuard } from './guards/auth-guard';
import { rolGuard } from './guards/rol-guard';
import { AuthService } from './services/auth';

export const routes: Routes = [
  // ---------- Apartado Dedicado en Pantalla Completa (Mi Perfil · Todos los Roles) ----------
  {
    path: 'mi-perfil',
    loadComponent: () => import('./pages/perfil/perfil').then((m) => m.PerfilComponent),
    canActivate: [authGuard],
  },

  // ---------- Apartados Dedicados en Pantalla Completa (Creador Gym / Admin) ----------
  {
    path: 'contabilidad-gestion',
    loadComponent: () =>
      import('./pages/contabilidad-membresias/contabilidad-membresias').then(
        (m) => m.ContabilidadMembresiasComponent,
      ),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Creador gym'] },
  },
  {
    path: 'contabilidad-membresias',
    loadComponent: () =>
      import('./pages/contabilidad-membresias/contabilidad-membresias').then(
        (m) => m.ContabilidadMembresiasComponent,
      ),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Creador gym'] },
  },
  {
    path: 'publicar-gimnasio',
    loadComponent: () =>
      import('./pages/publicar-gimnasio/publicar-gimnasio').then(
        (m) => m.PublicarGimnasioComponent,
      ),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Creador gym'] },
  },
  {
    path: 'editar-gimnasio',
    loadComponent: () =>
      import('./pages/publicar-gimnasio/publicar-gimnasio').then(
        (m) => m.PublicarGimnasioComponent,
      ),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Creador gym'] },
  },
  {
    path: 'instructores-gestion',
    loadComponent: () =>
      import('./pages/instructores-admin/instructores-admin').then(
        (m) => m.InstructoresAdminComponent,
      ),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Creador gym'] },
  },
  {
    path: 'productos-gestion',
    loadComponent: () =>
      import('./pages/productos-admin/productos-admin').then((m) => m.ProductosAdminComponent),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Creador gym'] },
  },
  {
    path: 'contenido-gestion',
    loadComponent: () =>
      import('./pages/contenido-admin/contenido-admin').then((m) => m.ContenidoAdminComponent),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Creador gym', 'Entrenador'] },
  },
  {
    path: 'noticias-gestion',
    loadComponent: () =>
      import('./pages/noticias-admin/noticias-admin').then((m) => m.NoticiasAdminComponent),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Creador gym'] },
  },

  // ---------- Apartados Dedicados en Pantalla Completa (Usuario) ----------
  {
    path: 'mi-espacio',
    loadComponent: () =>
      import('./layout/mi-espacio-layout/mi-espacio-layout').then(
        (m) => m.MiEspacioLayoutComponent,
      ),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'entrenamiento', pathMatch: 'full' },
      {
        path: 'entrenamiento',
        loadComponent: () =>
          import('./pages/entrenamiento/entrenamiento').then((m) => m.EntrenamientoComponent),
      },
      {
        path: 'reservar-clase',
        loadComponent: () =>
          import('./pages/reservar-clase/reservar-clase').then((m) => m.ReservarClaseComponent),
      },
      {
        path: 'resenas',
        loadComponent: () => import('./pages/resenas/resenas').then((m) => m.ResenasComponent),
      },
      {
        path: 'pagos',
        loadComponent: () => import('./pages/pagos/pagos').then((m) => m.PagosComponent),
      },
      {
        path: 'tienda',
        loadComponent: () => import('./pages/tienda/tienda').then((m) => m.TiendaComponent),
      },
    ],
  },

  // ---------- Sitio principal público (navegación libre; acciones clave redirigen a registro) ----------
  {
    path: '',
    loadComponent: () =>
      import('./layout/public-layout/public-layout').then((m) => m.PublicLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: () => (inject(AuthService).estaAutenticado() ? '/inicio' : '/login'),
      },
      {
        path: 'inicio',
        loadComponent: () => import('./pages/inicio/inicio').then((m) => m.InicioComponent),
      },
      {
        path: 'gimnasios',
        loadComponent: () =>
          import('./pages/catalogo-gimnasios/catalogo-gimnasios').then(
            (m) => m.CatalogoGimnasiosComponent,
          ),
      },
      {
        path: 'rutinas',
        loadComponent: () => import('./pages/rutinas/rutinas').then((m) => m.RutinasComponent),
      },
      {
        path: 'rutina/:id',
        loadComponent: () =>
          import('./pages/detalle-rutinas/detalle-rutinas').then(
            (m) => m.DetalleRutinasComponent,
          ),
        canActivate: [registroGuard],
        data: { motivo: 'rutina' },
      },
      {
        path: 'rutinas/:id',
        loadComponent: () =>
          import('./pages/detalle-rutinas/detalle-rutinas').then(
            (m) => m.DetalleRutinasComponent,
          ),
        canActivate: [registroGuard],
        data: { motivo: 'rutina' },
      },
      {
        path: 'tienda',
        loadComponent: () => import('./pages/tienda/tienda').then((m) => m.TiendaComponent),
      },
      {
        path: 'noticias',
        loadComponent: () =>
          import('./pages/blog-publico/blog-publico').then((m) => m.BlogPublicoComponent),
      },
      { path: 'blog', redirectTo: 'noticias', pathMatch: 'full' },
      {
        path: 'imc',
        loadComponent: () =>
          import('./pages/calculadora-imc/calculadora-imc').then(
            (m) => m.CalculadoraImcComponent,
          ),
      },
      {
        path: 'destacados',
        loadComponent: () =>
          import('./pages/contenido-destacado/contenido-destacado').then(
            (m) => m.ContenidoDestacadoComponent,
          ),
      },
      {
        path: 'nutricion',
        loadComponent: () =>
          import('./pages/nutricion/nutricion').then((m) => m.NutricionComponent),
      },
    ],
  },

  // ---------- Autenticación ----------
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register').then((m) => m.RegisterComponent),
  },
  {
    path: 'recuperar-password',
    loadComponent: () =>
      import('./pages/recuperar-password/recuperar-password').then(
        (m) => m.RecuperarPasswordComponent,
      ),
  },

  // ---------- Panel administrativo (requiere sesión) ----------
  {
    path: 'panel',
    loadComponent: () => import('./layout/layout/layout').then((m) => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard').then((m) => m.DashboardComponent),
      },
      { path: 'perfil', redirectTo: '/mi-perfil', pathMatch: 'full' },
      { path: 'contabilidad-membresias', redirectTo: '/contabilidad-gestion', pathMatch: 'full' },
      {
        path: 'usuarios',
        loadComponent: () => import('./pages/users/users').then((m) => m.UsersComponent),
        canActivate: [rolGuard],
        data: { roles: ['Administrador', 'Creador gym'] },
      },
      { path: 'gimnasios', redirectTo: '/editar-gimnasio', pathMatch: 'full' },
      { path: 'mi-gimnasio', redirectTo: '/editar-gimnasio', pathMatch: 'full' },
      { path: 'gimnasios-admin', redirectTo: '/editar-gimnasio', pathMatch: 'full' },
      { path: 'instructores', redirectTo: '/instructores-gestion', pathMatch: 'full' },
      { path: 'productos', redirectTo: '/productos-gestion', pathMatch: 'full' },
      {
        path: 'tienda',
        loadComponent: () => import('./pages/tienda/tienda').then((m) => m.TiendaComponent),
      },
      { path: 'contenido', redirectTo: '/contenido-gestion', pathMatch: 'full' },
      { path: 'entrenamiento', redirectTo: '/mi-espacio/entrenamiento', pathMatch: 'full' },
      { path: 'reservar-clase', redirectTo: '/mi-espacio/reservar-clase', pathMatch: 'full' },
      { path: 'resenas', redirectTo: '/mi-espacio/resenas', pathMatch: 'full' },
      { path: 'noticias', redirectTo: '/noticias-gestion', pathMatch: 'full' },
      { path: 'pagos', redirectTo: '/mi-espacio/pagos', pathMatch: 'full' },
      {
        path: 'roles',
        loadComponent: () => import('./pages/roles/roles').then((m) => m.RolesComponent),
        canActivate: [rolGuard],
        data: { roles: ['Administrador'] },
      },
    ],
  },

  // ---------- Ruta comodín ----------
  { path: '**', redirectTo: 'login' },
];
