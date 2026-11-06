"""
routers/auth.py — Endpoints de identidad del usuario autenticado (AWS Cognito).
"""
from fastapi import APIRouter, Depends

from dependencies import get_current_user
from models.usuario import UsuarioSistema
from schemas.usuario import UsuarioMeResponse

router = APIRouter(
    prefix="/api/v1",
    tags=["Autenticación"],
)


@router.get(
    "/me",
    response_model=UsuarioMeResponse,
    summary="Datos del usuario autenticado",
)
def read_me(current_user: UsuarioSistema = Depends(get_current_user)) -> UsuarioSistema:
    """
    Endpoint privado de prueba: requiere `Authorization: Bearer <ID Token de Cognito>`.
    Retorna la cuenta local, su rol y la ficha clínica vinculada (si existe).
    """
    return current_user
