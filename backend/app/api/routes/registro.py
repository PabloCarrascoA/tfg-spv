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
        for linea in db.execute("SELECT * FROM registro_lineas ORDER BY id"):
            registros[linea["registro_id"]]["lineas"].append(dict(linea))
    return list(registros.values())


@router.get("/{linea_id}/observaciones")
def observaciones(linea_id: int, db=Depends(get_db)):
    fila = db.execute(
        "SELECT registro_id, linea_id, observaciones FROM registro_observaciones WHERE linea_id = ?",
        (linea_id,)
    ).fetchone()
    if not fila:
        raise HTTPException(404, "La línea ya no está disponible.")
    return dict(fila)


@router.delete("/{linea_id}")
def eliminar(linea_id: int, db=Depends(get_db)):
    db.execute("PRAGMA foreign_keys = ON")
    with db:
        db.execute("BEGIN IMMEDIATE")
        linea = db.execute("SELECT registro_id FROM registro_lineas WHERE id = ?", (linea_id,)).fetchone()
        if not linea:
            raise HTTPException(404, "La línea ya no está disponible.")
        db.execute("DELETE FROM registro_lineas WHERE id = ?", (linea_id,))
        db.execute("""
            DELETE FROM registro_logs WHERE id = ?
            AND NOT EXISTS (SELECT 1 FROM registro_lineas WHERE registro_id = registro_logs.id)
        """, (linea["registro_id"],))
    return {"ok": True}
