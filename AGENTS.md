# Reglas del proyecto `cesfam-app`

## Entorno local y compatibilidad
- Mantener siempre operativo el flujo local (`npm run dev` en `localhost:5173` + FastAPI en `127.0.0.1:8000` + SQLite `backend/cesfam.db`). Cualquier cambio de producción debe usar variables de entorno con respaldo local.

## Base de datos y migraciones
- No modificar `backend/cesfam.db` manualmente para cambios de esquema. Crear siempre scripts idempotentes numerados en `backend/migrations/` (`00X_*.py`), compatibles con SQLite y PostgreSQL, que generen respaldo `.bak` en SQLite antes de alterar la BD.

## Reglas de negocio vigentes
- **Agendamiento clínico (`AgendamientoCita.jsx` y `POST /citas/`):** los bloques horarios anteriores a la hora actual del día de hoy (y fechas pasadas) permanecen deshabilitados en el frontend y rechazados con HTTP 422 en el backend (zona horaria `America/Santiago`).
- **Disponibilidad de citas:** la prevención de choques de matrona/paciente/box aplica sobre citas activas (`id_estado_cita NOT IN (5, 6)`; estados `5 = No asiste` y `6 = Anulada` liberan el bloque).
- **Usuarios admin:** solo el rol `Matrona` exige profesional vinculado y toma nombres/apellidos bloqueados desde la ficha del profesional; `Secretaria`, `Administrador` y otros roles no se vinculan a profesional.
- **Indicaciones clínicas:** se almacenan y muestran separadas de `receta_medica`.
