from app.services.sesiones import exigir_sesion
from fastapi import APIRouter, Depends, HTTPException
import requests
from app.services.isbue_service import IsbueUnavailableError


router = APIRouter(prefix="/clientes", tags=["Clientes"])

@router.get("")
def listar_clientes(sesion=Depends(exigir_sesion)):
    try:
        return sesion.isbue.obtener_clientes()
    except IsbueUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except requests.exceptions.HTTPError as exc:
        raise HTTPException(status_code=502, detail="ISBUE ha devuelto un error al consultar los clientes.") from exc
    except (requests.exceptions.ConnectionError, requests.exceptions.Timeout) as exc:
        raise HTTPException(status_code=503, detail="No se ha podido conectar con ISBUE. Inténtalo de nuevo.") from exc
