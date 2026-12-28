from typing import Literal

from app.services.sesiones import exigir_sesion
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.db.database import get_db
from app.api.routes.clientes import listar_clientes
from app.utils.descuentos import FILTRO_CLIENTE, normalizar_familia

router = APIRouter(prefix="/descuentos", tags=["Descuentos de material"])


CATALOGOS = {
    "perfiles_longitudinales": "perfiles_longitudinales",
    "perfiles_transversales": "perfiles_transversales",
    "perfiles_transversales_tresbolillo": "perfiles_transversales_tresbolillo",
    "runers": "runners",
    "ondas": "ondas",
}


class Descuento(BaseModel):
    tabla: str
    nivel: Literal["global", "familia", "individual"]
    codigo_producto: str | None = None
    descuento: float = Field(ge=0, le=1)


@router.get("/catalogo/{tabla}")
def catalogo(tabla: str, sesion=Depends(exigir_sesion), db=Depends(get_db)):
    if tabla == "bandas":
        return [
            {"codigo": str(b["codigo_barras"]), "descripcion": b.get("descripcion")}
            for b in sesion.isbue.obtener_bandas() if b.get("codigo_barras")
        ]
    if tabla == "perforaciones":
        return []
    if tabla not in CATALOGOS:
        raise HTTPException(422, "Sección desconocida.")
    return [dict(row) for row in db.execute(
        f"SELECT codigo, tipo, color FROM {CATALOGOS[tabla]} ORDER BY codigo"
    )]


@router.get("/")
def listar_todos(db=Depends(get_db)):
    return [dict(row) for row in db.execute("""
        SELECT id, cliente_id, clave_cliente, tabla, nivel, codigo_producto, descuento
        FROM descuentos_material ORDER BY tabla, nivel, codigo_producto
    """)]


@router.delete("/{fila_id}")
def eliminar(fila_id: int, cliente_id: int, clave_cliente: Literal["cod", "id"], db=Depends(get_db)):
    with db:
        borrado = db.execute(
            "DELETE FROM descuentos_material WHERE id = ? AND cliente_id = ? AND clave_cliente = ?",
            (fila_id, cliente_id, clave_cliente),
        )
        if not borrado.rowcount:
            raise HTTPException(404, "El descuento ya no está disponible. Actualiza la lista.")
    return []


@router.get("/{cliente_id}")
def listar(cliente_id: int, cod: str, db=Depends(get_db)):
    return [dict(row) for row in db.execute(
        f"""SELECT id, cliente_id, clave_cliente, tabla, nivel, codigo_producto, descuento
            FROM descuentos_material WHERE {FILTRO_CLIENTE}
            ORDER BY tabla, nivel, codigo_producto""", (cliente_id, cod)
    )]


@router.post("/{cliente_id}", status_code=201)
def crear(cliente_id: int, cod: str, datos: Descuento, sesion=Depends(exigir_sesion), db=Depends(get_db)):
    return guardar(db, sesion, cliente_id, cod, datos)


@router.put("/{cliente_id}/{fila_id}")
def editar(cliente_id: int, fila_id: int, cod: str, datos: Descuento, sesion=Depends(exigir_sesion), db=Depends(get_db)):
    return guardar(db, sesion, cliente_id, cod, datos, fila_id)


def guardar(db, sesion, cliente_id, cod, datos, fila_id=None):
    tabla, nivel, codigo = datos.tabla, datos.nivel, datos.codigo_producto
    if tabla not in CATALOGOS and tabla not in ("bandas", "perforaciones"):
        raise HTTPException(422, "Sección desconocida.")
    if nivel == "individual" and tabla != "bandas":
        raise HTTPException(422, "Solo las bandas permiten elegir un modelo específico.")
    if nivel == "familia" and tabla not in CATALOGOS:
        raise HTTPException(422, "Esta sección no admite descuentos por familia.")
    if nivel == "global":
        codigo = None
    elif nivel == "familia":
        familia = normalizar_familia(codigo)
        if not familia or not any(normalizar_familia(item["tipo"]) == familia for item in catalogo(tabla, sesion, db)):
            raise HTTPException(422, "Elige una familia de la sección seleccionada.")
    elif not codigo or not any(item["codigo"] == codigo for item in catalogo(tabla, sesion, db)):
        raise HTTPException(422, "Elige un código de la sección seleccionada.")

    if not any(str(c["id"]) == str(cliente_id) and str(c["cod"]) == cod for c in listar_clientes(sesion)):
        raise HTTPException(422, "Vuelve a seleccionar un cliente de Isbue.")

    with db:
        db.execute("BEGIN IMMEDIATE")
        if fila_id is not None and not db.execute(
            f"SELECT 1 FROM descuentos_material WHERE {FILTRO_CLIENTE} AND id = ?",
            (cliente_id, cod, fila_id)
        ).fetchone():
            raise HTTPException(404, "El descuento ya no está disponible.")
        existentes = db.execute(
            f"""SELECT codigo_producto FROM descuentos_material WHERE {FILTRO_CLIENTE}
                AND tabla = ? AND nivel = ? AND id IS NOT ?""",
            (cliente_id, cod, tabla, nivel, fila_id)
        )
        if nivel == "familia":
            repetido = any(normalizar_familia(row["codigo_producto"]) == familia for row in existentes)
        else:
            repetido = any(nivel == "global" or row["codigo_producto"] == codigo for row in existentes)
        if repetido:
            raise HTTPException(409, "Ya existe ese descuento. Edita la fila correspondiente.")
        valores = (cliente_id, tabla, nivel, codigo, datos.descuento)
        if fila_id is None:
            db.execute("""INSERT INTO descuentos_material
                (clave_cliente, cliente_id, tabla, nivel, codigo_producto, descuento)
                VALUES ('id', ?, ?, ?, ?, ?)""", valores)
        else:
            db.execute("""UPDATE descuentos_material SET clave_cliente = 'id', cliente_id = ?,
                tabla = ?, nivel = ?, codigo_producto = ?, descuento = ? WHERE id = ?""",
                (*valores, fila_id))
        return listar(cliente_id, cod, db)
