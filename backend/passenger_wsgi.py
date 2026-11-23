"""
passenger_wsgi.py — Punto de entrada para cPanel (Setup Python App / Phusion Passenger).

Passenger espera un callable WSGI llamado `application`, mientras que FastAPI
es ASGI. `a2wsgi` adapta `main:app` para que funcione sin cambios en hosting compartido.
"""
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from a2wsgi import ASGIMiddleware  # noqa: E402
from main import app  # noqa: E402

application = ASGIMiddleware(app)
