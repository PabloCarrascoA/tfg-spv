# routers/carrito.py

from app.services.sesiones import exigir_sesion
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Any, Dict

from app.services import carrito_service
from app.db.database import get_db

router = APIRouter(
    prefix="/carrito",
    tags=["Carrito"]
)


class AñadirLineaRequest(BaseModel):
    resultado: Dict[str, Any]
    state_frontend: Dict[str, Any]


@router.post("/lineas")
def añadir_linea(payload: AñadirLineaRequest, sesion=Depends(exigir_sesion), db=Depends(get_db)):

    linea = sesion.isbue.construir_linea_isbue(payload.resultado, payload.state_frontend)
    datos_extra = sesion.isbue.construir_datos_extra(payload.resultado, payload.state_frontend)
    id_linea = carrito_service.añadir_linea(db, sesion.usuario_id, linea, datos_extra)
    return {"id": id_linea, "linea": linea, "datos_extra": datos_extra}


@router.get("/lineas")
def listar_lineas(sesion=Depends(exigir_sesion), db=Depends(get_db)):
    return carrito_service.listar_lineas(db, sesion.usuario_id)


@router.delete("/lineas/{id_linea}")
def borrar_linea(id_linea: int, sesion=Depends(exigir_sesion), db=Depends(get_db)):
    borrado = carrito_service.borrar_linea(db, sesion.usuario_id, id_linea)
    if not borrado:
        raise HTTPException(status_code=404, detail="Línea no encontrada")
    return {"ok": True}


@router.delete("/lineas")
def vaciar_carrito(sesion=Depends(exigir_sesion), db=Depends(get_db)):
    carrito_service.vaciar_carrito(db, sesion.usuario_id)
    return {"ok": True}

# CARRITO - CLIENTE

class GuardarClienteRequest(BaseModel):
    cliente: Dict[str, Any]


@router.post("/cliente")
def guardar_cliente(payload: GuardarClienteRequest, sesion=Depends(exigir_sesion), db=Depends(get_db)):
    guardado = carrito_service.guardar_cliente(db, sesion.usuario_id, payload.cliente)
    return {"guardado": guardado}


@router.get("/cliente")
def obtener_cliente(sesion=Depends(exigir_sesion), db=Depends(get_db)):
    return {"cliente": carrito_service.obtener_cliente(db, sesion.usuario_id)}


@router.delete("/cliente")
def vaciar_cliente(sesion=Depends(exigir_sesion), db=Depends(get_db)):
    carrito_service.vaciar_cliente(db, sesion.usuario_id)
    return {"ok": True}
