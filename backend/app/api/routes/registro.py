from fastapi import APIRouter, Depends, HTTPException

from app.db.database import get_db

router = APIRouter(prefix="/registro", tags=["Registro"])


@router.get("")
def listar(db=Depends(get_db)):
    with db:
        db.execute("BEGIN")
        registros = {
            fila["id"]: {**fila, "lineas": []}
            for fila in db.execute("SELECT * FROM registro_logs ORDER BY fecha DESC, id DESC")
        }
        for linea in db.execute("SELECT * FROM registro_lineas WHERE eliminado = 0 ORDER BY id"):
            registros[linea["registro_id"]]["lineas"].append(dict(linea))
    return [registro for registro in registros.values() if registro["lineas"]]


@router.get("/{linea_id}/observaciones")
def observaciones(linea_id: int, db=Depends(get_db)):
    fila = db.execute(
        """SELECT o.registro_id, o.linea_id, o.observaciones FROM registro_observaciones o
           JOIN registro_lineas l ON l.id = o.linea_id WHERE o.linea_id = ? AND l.eliminado = 0""",
        (linea_id,)
    ).fetchone()
    if not fila:
        raise HTTPException(404, "La línea ya no está disponible.")
    return dict(fila)


@router.delete("/{linea_id}")
def eliminar(linea_id: int, db=Depends(get_db)):
    with db:
        cambio = db.execute(
            "UPDATE registro_lineas SET eliminado = 1 WHERE id = ? AND eliminado = 0", (linea_id,)
        )
        if not cambio.rowcount:
            raise HTTPException(404, "La línea ya no está disponible.")
    return {"ok": True}
