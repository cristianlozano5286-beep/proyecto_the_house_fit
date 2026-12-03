# Auditoría Técnica — The House Fit

Fecha: 2026-12-02  
Rama auditada: `feature_Gaitan` (sincronizada con `origin/release`)

## 1. Arquitectura General
- **Frontend**: Angular 21 (`THE_HOUSE_FIT`, puerto `4200`, proxy `/api` → `:8080`).
- **Backend MID**: Go + Beego (`thehousefit_mid`, puerto `8080`, JWT HS256, roles, validaciones, SMTP, OAuth2).
- **Backend CRUD**: Go + Beego (`thehousefit_crud`, puerto `3000`, capa exclusiva sobre PostgreSQL `db_thehousefit`).
- **Base de datos**: PostgreSQL (`thehousefit_db/01_esquema.sql` a `08_tienda_catalogo.sql`).

## 2. Hallazgos Principales y Estado

| Módulo | Hallazgo detectado | Acción ejecutada | Estado |
| --- | --- | --- | --- |
| **Recuperación de contraseña (2.4)** | Solo exigía 6 caracteres sin validar mayúsculas, minúsculas, números ni símbolos. | Validación estricta de 12+ caracteres + mayúscula + minúscula + número + símbolo en `recuperar-password.ts/.html` y `thehousefit_mid/controllers/auth.go`. | Implementado |
| **Persistencia de sesión al volver atrás (2.5)** | `LoginComponent.ngOnInit()` cerraba sesión incondicionalmente al entrar a `/login`. | Si `estaAutenticado()` es `true`, redirige a `/panel/dashboard` sin cerrar sesión. | Implementado |
| **Dashboard — Actividad, Agenda y Ocupaciones (3.1, 3.3, 3.4, 4.1)** | Mostraba métricas simuladas (`1.218 accesos`, `Ocupación media 85%`, `92% ocup.`), metas hardcodeadas y chats simulados de Coach. | Eliminados los bloques de *Actividad y rendimiento*, *Agenda de la semana*, indicadores de ocupación y pestaña simulada *Coaches y red*. Tarjeta rediseñada enfocada en **Calificaciones reales de los gimnasios** desde `BlogService` + `GimnasiosService`. Metas iniciales en `[]` (persistidas por usuario) y guardados desde favoritos reales. | Implementado |
| **Plan Nutricional y Salud (5.3, 5.4)** | Faltaba advertencia explícita de responsabilidad y orientación profesional. | Agregado banner de aviso en `entrenamiento.html` y `nutricion.html` indicando carácter orientativo y responsabilidad del usuario. | Implementado |
| **Tienda y Base de Datos (8.2)** | Catálogo antes dependía solo de arreglo local. | Migración `08_tienda_catalogo.sql` con los 29 productos y combos persistidos en PostgreSQL; `tienda.ts` consulta `GET /api/v1/productos`. | Verificado mediante pruebas |
| **Correo de verificación y OAuth Google (2.2, 2.3)** | `enviar_correo=false` y botones sociales sin OAuth real. | SMTP Gmail activo en `conf/app.conf` + verificación JWKS para Google OAuth2 en `oauth_service.go`. | Verificado mediante pruebas |
| **Módulos heredados en rutas públicas/secundarias** | Existen rutas/referencias de `reservar-clase` en `mi-espacio-layout` / `public-nav` / `sidebar` y noticias estáticas en `blog-publico`. | Documentado en `TAREAS_PENDIENTES.md` para coordinación con el equipo antes de retirar rutas de otros colaboradores. | Pendiente |
