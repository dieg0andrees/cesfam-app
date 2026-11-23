---
name: deploy-v2networks-rds
description: >-
  Runbook de despliegue y diagnóstico para cesfam-app en V2Networks
  (cPanel compartido con Setup Python App / Phusion Passenger), AWS RDS PostgreSQL
  y AWS Cognito. Usar cuando el usuario despliegue cambios, configure subdominios
  o resuelva errores de producción (Passenger, 5432, SSL, CORS, .htaccess o PWA).
---

# Despliegue de `cesfam-app` (V2Networks + AWS RDS + Cognito)

## Arquitectura de producción
- **Frontend:** React + Vite + VitePWA compilado en `dist/` y servido por Apache en un subdominio de V2Networks con AutoSSL (HTTPS).
- **Backend:** FastAPI corriendo en cPanel **Setup Python App** (Python >= 3.10) vía Phusion Passenger WSGI usando `backend/passenger_wsgi.py` (`a2wsgi.ASGIMiddleware`).
- **Base de datos:** AWS RDS PostgreSQL vía `DATABASE_URL` en `backend/.env` (obligatorio `?sslmode=require`).
- **Autenticación:** AWS Cognito (sin cambios entre local y producción).

## Archivos clave ya preparados
- `src/api/axiosConfig.js`: lee `import.meta.env.VITE_API_URL` (respaldo local `http://127.0.0.1:8000`).
- `.env.example`: plantilla para crear `.env.production` (ignorado por git) antes de `npm run build`.
- `public/.htaccess`: fuerza HTTPS, redirige rutas de React Router a `/index.html` y evita caché en `index.html`, `sw.js`, `registerSW.js` y `manifest.webmanifest`.
- `backend/passenger_wsgi.py` y `a2wsgi` en `backend/requirements.txt`: adaptador ASGI → WSGI para Passenger.
- `backend/database.py`: carga `backend/.env` con ruta absoluta (Passenger puede ejecutar desde otro directorio de trabajo).
- `backend/main.py`: agrega orígenes desde `CORS_ORIGINS` (separados por coma) a la lista de CORS.

## Procedimiento de despliegue

### 1. Backend (cPanel → Setup Python App)
1. Subir `backend/` (excluyendo `venv/`, `__pycache__/` y `cesfam.db`) a una carpeta fuera de `public_html` (ej. `cesfam-api/`).
2. Configurar `cesfam-api/.env` con `DATABASE_URL` (`?sslmode=require`), `CORS_ORIGINS=https://<subdominio-frontend>`, variables de Cognito y credenciales IAM.
3. En **Setup Python App**: Python >= 3.10, startup file `passenger_wsgi.py`, entry point `application`, y ejecutar **Run Pip Install** con `requirements.txt`.
4. Activar el entorno virtual por SSH/Terminal de cPanel y ejecutar tablas/migraciones/seeds:
   ```bash
   python -c "import main; from database import Base, engine; Base.metadata.create_all(bind=engine)"
   python migrations/002_mantenedores_admin.py
   python migrations/003_indicaciones_atencion.py
   python migrations/004_disponibilidad_citas.py
   python seed_auth.py
   ```
5. Reiniciar la app en Setup Python App y verificar `GET https://<subdominio-api>/` → `{"status": "online", ...}`.

### 2. Frontend (cPanel → Administrador de Archivos)
1. Crear `.env.production` con `VITE_API_URL=https://<subdominio-api>` y ejecutar `npm run build`.
2. Subir todo el contenido de `dist/` al directorio del subdominio frontend (verificar con *"Mostrar archivos ocultos"* que subió `.htaccess`).
3. Confirmar AutoSSL activo en ambos subdominios.

## Diagnóstico rápido de errores frecuentes
- **Timeout o conexión rechazada al puerto 5432 (RDS):** verificar Security Group de AWS RDS (permitir IP compartida de V2Networks en 5432) y confirmar con soporte de V2Networks que el puerto `5432` saliente esté abierto.
- **Error SSL en PostgreSQL:** confirmar `?sslmode=require` al final de `DATABASE_URL`.
- **Error CORS en navegador:** revisar `CORS_ORIGINS` en `backend/.env` (mismo esquema `https://`, sin barra final) y reiniciar la app en Setup Python App.
- **404 al recargar `/admin` o `/citados`:** verificar que `public/.htaccess` esté presente en la raíz pública del subdominio frontend.
- **Error de arranque en Passenger:** revisar `stderr.log` de la app Python y confirmar que `a2wsgi` quedó instalado en el venv de cPanel.
