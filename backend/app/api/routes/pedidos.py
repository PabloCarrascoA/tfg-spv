from app.services.sesiones import exigir_sesion
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.db.database import get_db
from app.services.pedidos_service import guardar_pedido

router = APIRouter(prefix="/pedidos", tags=["Pedidos"])


class GuardarPedidoRequest(BaseModel):
    state_frontend: dict


@router.post("")
def crear_pedido(body: GuardarPedidoRequest, sesion=Depends(exigir_sesion), db=Depends(get_db)):
    return guardar_pedido(db, sesion, body.state_frontend)
