"""
security.py — Validación de tokens JWT emitidos por AWS Cognito.

Flujo:
  1. Se descargan las llaves públicas (JWKS) del User Pool y se cachean en memoria.
  2. Se lee el `kid` del header del token y se selecciona la llave correspondiente.
  3. python-jose verifica matemáticamente la firma RS256, la expiración (`exp`),
     la audiencia (`aud` == CLIENT_ID) y el emisor (`iss` == User Pool).
  4. Se exige `token_use == "id"`: sólo los ID Tokens contienen `aud` y `email`.

Las llaves rotan ocasionalmente en Cognito: si llega un `kid` desconocido,
se fuerza una recarga del JWKS (con un intervalo mínimo para evitar abusos).
"""
import os
import threading
import time
from typing import Any

import httpx
from jose import jwt, JWTError, ExpiredSignatureError
from jose.exceptions import JWTClaimsError

# ─── Configuración Cognito ─────────────────────────────────────────────────────
# Valores públicos (no son secretos); se permiten sobrescribir vía .env.
COGNITO_REGION: str       = os.getenv("COGNITO_REGION", "us-east-2")
COGNITO_USER_POOL_ID: str = os.getenv("COGNITO_USER_POOL_ID", "us-east-2_j9KzpfQRi")
COGNITO_CLIENT_ID: str    = os.getenv("COGNITO_CLIENT_ID", "45etehu5l76tpbdfbtbk80g4mg")

COGNITO_ISSUER: str   = f"https://cognito-idp.{COGNITO_REGION}.amazonaws.com/{COGNITO_USER_POOL_ID}"
COGNITO_JWKS_URL: str = f"{COGNITO_ISSUER}/.well-known/jwks.json"

ALLOWED_ALGORITHMS = ["RS256"]

JWKS_CACHE_TTL_SECONDS     = 6 * 60 * 60   # Refresco preventivo cada 6 horas
JWKS_MIN_REFRESH_INTERVAL  = 60            # Mínimo entre recargas forzadas (kid desconocido)
JWKS_HTTP_TIMEOUT_SECONDS  = 5.0


class CognitoTokenError(Exception):
    """Token ausente, malformado, expirado o con firma/claims inválidos."""


class JWKSUnavailableError(Exception):
    """No fue posible obtener las llaves públicas de Cognito."""


# ─── Caché de JWKS ─────────────────────────────────────────────────────────────
_jwks_lock = threading.Lock()
_jwks_keys: dict[str, dict[str, Any]] = {}   # kid → JWK
_jwks_fetched_at: float = 0.0


def _fetch_jwks() -> dict[str, dict[str, Any]]:
    """Descarga el JWKS del User Pool y lo indexa por `kid`."""
    try:
        response = httpx.get(COGNITO_JWKS_URL, timeout=JWKS_HTTP_TIMEOUT_SECONDS)
        response.raise_for_status()
        keys = response.json().get("keys", [])
    except (httpx.HTTPError, ValueError) as exc:
        raise JWKSUnavailableError(f"No se pudo descargar el JWKS de Cognito: {exc}") from exc

    indexed = {key["kid"]: key for key in keys if "kid" in key}
    if not indexed:
        raise JWKSUnavailableError("El JWKS de Cognito no contiene llaves válidas.")
    return indexed


def get_jwks(force_refresh: bool = False) -> dict[str, dict[str, Any]]:
    """
    Retorna las llaves públicas cacheadas, descargándolas si:
      - aún no se han cargado,
      - el TTL expiró, o
      - se solicita una recarga forzada (respetando el intervalo mínimo).
    Si la recarga falla pero existe una copia previa, se reutiliza (resiliencia).
    """
    global _jwks_keys, _jwks_fetched_at

    with _jwks_lock:
        age = time.monotonic() - _jwks_fetched_at
        needs_refresh = (
            not _jwks_keys
            or age > JWKS_CACHE_TTL_SECONDS
            or (force_refresh and age > JWKS_MIN_REFRESH_INTERVAL)
        )
        if needs_refresh:
            try:
                _jwks_keys = _fetch_jwks()
                _jwks_fetched_at = time.monotonic()
            except JWKSUnavailableError:
                if not _jwks_keys:
                    raise
                # Se mantiene la caché anterior si Cognito no responde momentáneamente.
        return _jwks_keys


def _get_signing_key(token: str) -> dict[str, Any]:
    """Obtiene la JWK que firmó el token a partir del `kid` de su header."""
    try:
        header = jwt.get_unverified_header(token)
    except JWTError as exc:
        raise CognitoTokenError("Token malformado.") from exc

    kid = header.get("kid")
    if not kid:
        raise CognitoTokenError("El token no incluye 'kid' en su header.")
    if header.get("alg") not in ALLOWED_ALGORITHMS:
        raise CognitoTokenError("Algoritmo de firma no permitido.")

    key = get_jwks().get(kid)
    if key is None:
        # Posible rotación de llaves en Cognito → recarga forzada.
        key = get_jwks(force_refresh=True).get(kid)
    if key is None:
        raise CognitoTokenError("El token fue firmado con una llave desconocida.")
    return key


def verify_cognito_token(token: str) -> dict[str, Any]:
    """
    Valida un ID Token de AWS Cognito y retorna sus claims.

    Verifica:
      - Firma RS256 contra el JWKS del User Pool.
      - Expiración (`exp`) — obligatoria.
      - Audiencia (`aud`) == COGNITO_CLIENT_ID — obligatoria.
      - Emisor (`iss`) == User Pool configurado — obligatorio.
      - `token_use` == "id".

    Raises:
        CognitoTokenError: si el token no es válido por cualquier motivo.
        JWKSUnavailableError: si no se pueden obtener las llaves públicas.
    """
    if not token:
        raise CognitoTokenError("Token ausente.")

    key = _get_signing_key(token)

    try:
        claims = jwt.decode(
            token,
            key,
            algorithms=ALLOWED_ALGORITHMS,
            audience=COGNITO_CLIENT_ID,
            issuer=COGNITO_ISSUER,
            options={
                "verify_signature": True,
                "verify_exp": True,
                "verify_aud": True,
                "verify_iss": True,
                "require_exp": True,
                "require_aud": True,
                "require_iss": True,
                # El ID Token de Cognito incluye `at_hash`; validarlo exigiría
                # enviar también el access token. La firma ya garantiza integridad.
                "verify_at_hash": False,
            },
        )
    except ExpiredSignatureError as exc:
        raise CognitoTokenError("El token ha expirado.") from exc
    except JWTClaimsError as exc:
        raise CognitoTokenError(f"Claims inválidos: {exc}") from exc
    except JWTError as exc:
        raise CognitoTokenError("Firma del token inválida.") from exc

    if claims.get("token_use") != "id":
        raise CognitoTokenError("Se requiere un ID Token de Cognito.")

    return claims
