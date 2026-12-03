# Plan de Implementación y Reporte QA — The House Fit

## Estado por Fases

- **Fase 1 (Auditoría técnica)**: Implementado (`AUDITORIA_TECNICA.md`).
- **Fase 2 (Seguridad y autenticación)**:
  - Verificación de correo SMTP: **Verificado mediante pruebas** (`smtp_service_test.go` + arranque MID `Correo SMTP listo`).
  - OAuth Google (`GET /api/v1/auth/oauth/config`, `POST /api/v1/auth/oauth/google`): **Verificado mediante pruebas**.
  - Recuperación de contraseña (12+ caracteres, mayúscula, minúscula, número, símbolo, confirmación): **Implementado** en frontend y backend (`Restablecer()`).
  - Persistencia de sesión al usar botón Atrás hacia `/login`: **Implementado** en `login.ts`.
- **Fase 3 y 4 (Dashboard, Gimnasios y Limpieza)**:
  - Eliminación de *Actividad y rendimiento*, *Agenda de la semana*, ocupaciones simuladas y pestaña *Coaches y red*: **Implementado** en `dashboard.html`, `dashboard.ts`, `dashboard.css`.
  - Rediseño de tarjeta **Calificaciones de los gimnasios** con promedios reales de reseñas (`/resenas`): **Implementado**.
  - Estado inicial en 0 para metas y guardados reales desde favoritos: **Implementado**.
  - Retiro completo de rutas `reservar-clase` en layouts compartidos y campana de notificaciones: **Pendiente** (coordinar con equipo para no romper PRs paralelos).
- **Fase 5 (Tienda y Nutrición)**:
  - 29 productos y combos en PostgreSQL (`08_tienda_catalogo.sql` + `GET /api/v1/productos`): **Verificado mediante pruebas** (`HTTP 200`, 29 registros).
  - Avisos de orientación profesional y responsabilidad en `entrenamiento.html` y `nutricion.html`: **Implementado**.
- **Fase 6 (Noticias dinámicas)**:
  - CRUD en Go/PostgreSQL existente (`noticias`); migración de tarjetas restantes del frontend a BD: **Pendiente**.
