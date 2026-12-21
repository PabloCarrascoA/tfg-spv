from fastapi import APIRouter, Depends, HTTPException

from app.db.database import get_db

router = APIRouter(prefix="/registro", tags=["Registro"])


@router.get("")
def listar(db=Depends(get_db)):
    filas = db.execute("SELECT * FROM registro_logs ORDER BY fecha DESC, id ASC")
    return [dict(fila) for fila in filas]


@router.get("/{registro_id}/observaciones")
def observaciones(registro_id: int, db=Depends(get_db)):
    fila = db.execute(
        "SELECT observaciones FROM registro_observaciones WHERE registro_id = ?", (registro_id,)
    ).fetchone()
    if not fila:
        raise HTTPException(404, "El registro ya no está disponible.")
    return dict(fila)


@router.delete("/{registro_id}")
def eliminar(registro_id: int, db=Depends(get_db)):
    db.execute("PRAGMA foreign_keys = ON")
    with db:
        borrado = db.execute("DELETE FROM registro_logs WHERE id = ?", (registro_id,))
        if not borrado.rowcount:
            raise HTTPException(404, "El registro ya no está disponible.")
    return {"ok": True}
