import requests
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, SecretStr

from app.db.database import get_db
from app.services import sesiones
from app.services.isbue_service import IsbueService

router = APIRouter(prefix="/auth", tags=["Identificación"])


class Credenciales(BaseModel):
    correo: str
    password: SecretStr


@router.post("/login")
def login(datos: Credenciales, request: Request, response: Response, db=Depends(get_db)):
    # Cabecera no simple y API del mismo origen para impedir login por formularios externos.
    if request.headers.get("x-spv") != "1":
        raise HTTPException(403, "Origen no autorizado.")
    correo = datos.correo.strip().lower()
    error = HTTPException(401, "Comprueba el correo, la contraseña y tu acceso a SPV.")
    if not 3 <= len(correo) <= 254 or "@" not in correo or not datos.password.get_secret_value():
        raise error
    sesiones.limitar_intentos(db, correo)
    try:
        token = IsbueService.login(correo, datos.password.get_secret_value())
    except requests.HTTPError as exc:
        if exc.response.status_code in (400, 401, 403):
            raise error from None
        raise HTTPException(503, "Isbue no está disponible.") from None
    except (requests.RequestException, ValueError, KeyError, TypeError):
        raise HTTPException(503, "No se pudo verificar el acceso con Isbue.") from None
    return sesiones.crear(db, request, response, correo, token)


@router.get("/sesion")
def consultar(sesion=Depends(sesiones.exigir_sesion)):
    return {"correo": sesion.correo, "rol": sesion.rol, "expira": sesion.expira, "csrf": sesion.csrf}


@router.post("/logout")
def cerrar(request: Request, response: Response, sesion=Depends(sesiones.exigir_sesion), db=Depends(get_db)):
    sesiones.revocar(db, request)
    response.delete_cookie(sesiones.COOKIE)
    return {"ok": True}
