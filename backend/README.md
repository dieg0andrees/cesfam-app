# CESFAM Clinical Backend API

Este es el backend de la API RESTful para el sistema clínico del CESFAM, diseñado para ser consumido por un portal web en React y una PWA móvil.

## Tecnologías Utilizadas
- **FastAPI**: Framework web moderno, de alto rendimiento y fácil de usar.
- **SQLAlchemy 2.0**: ORM para interactuar con bases de datos relacionales (PostgreSQL, MySQL, SQLite, etc.).
- **Uvicorn**: Servidor web ASGI de alto rendimiento.
- **Pydantic v2**: Validación de datos y serialización estricta.

---

## Estructura de Carpetas

```text
backend/
│
├── requirements.txt      # Dependencias del sistema
├── database.py           # Configuración de SQLAlchemy y la dependencia get_db
├── main.py               # Punto de entrada de FastAPI y configuración de CORS
│
├── models/               # Modelos ORM de SQLAlchemy (Tablas BD)
│   ├── __init__.py       # Registro y exportación de modelos
│   ├── cita.py           # Modelo Cita (id, fecha, hora)
│   └── atencion_clinica.py # Modelo AtencionClinica (id_atencion, id_cita, etc.)
│
├── schemas/              # Modelos de Validación de Pydantic
│   ├── __init__.py       # Exportación unificada de esquemas
│   ├── cita.py           # Esquemas para Cita (Create, Response)
│   └── atencion.py       # Esquemas para AtencionClinica (Create, Response)
│
└── routers/              # Enrutadores de endpoints FastAPI
    ├── __init__.py
    └── citas.py          # Rutas de la entidad Citas
```

---

## Instrucciones de Instalación y Ejecución

### 1. Requisitos Previos
Asegúrate de tener Python 3.10 o superior instalado en tu sistema.

### 2. Crear y Activar un Entorno Virtual
Desde la carpeta `backend/`, ejecuta en tu terminal:

```powershell
# En Windows (PowerShell)
python -m venv venv
.\venv\Scripts\Activate.ps1

# En macOS/Linux (Bash/Zsh)
python3 -m venv venv
source venv/bin/activate
```

### 3. Instalar Dependencias
Una vez activado el entorno virtual, instala las librerías necesarias:
```bash
pip install -r requirements.txt
```

### 4. Iniciar el Servidor de Desarrollo
Para correr el backend de manera local:
```bash
uvicorn main:app --reload
```

El servidor estará escuchando en la dirección: [http://127.0.0.1:8000](http://127.0.0.1:8000)

### 5. Documentación Interactiva (Swagger UI)
Accede a la documentación automática y de prueba interactiva en:
- **Swagger**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc**: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)
