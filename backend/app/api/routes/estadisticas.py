from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException

from app.db.database import get_db

router = APIRouter(prefix="/estadisticas", tags=["Estadísticas"])
MADRID = ZoneInfo("Europe/Madrid")


def inicio_utc(dia):
    return datetime.combine(dia, time.min, MADRID).astimezone(timezone.utc).isoformat()


def fecha_local(fecha):
    return datetime.fromisoformat(fecha).astimezone(MADRID)


@router.get("")
def estadisticas(desde: date, hasta: date, cliente: str | None = None, db=Depends(get_db)):
    if desde > hasta or desde.year != hasta.year or hasta.year == 9999:
        raise HTTPException(422, "Selecciona un intervalo válido dentro del mismo año.")

    filtros = "r.fecha >= ? AND r.fecha < ?"
    params = [inicio_utc(desde), inicio_utc(hasta + timedelta(days=1))]
    if cliente:
        filtros += " AND r.cliente_id = ?"
        params.append(cliente)

    # La cantidad se agrega por documento antes de sumar importes para evitar duplicarlos.
    with db:
        db.execute("BEGIN")
        clientes = [dict(row) for row in db.execute("""
            SELECT cliente_id AS id, nombre_cliente AS nombre, MAX(fecha) AS ultima_fecha
            FROM registro_logs WHERE cliente_id IS NOT NULL GROUP BY cliente_id
            ORDER BY nombre_cliente COLLATE NOCASE
        """)]
        limites = db.execute("SELECT MIN(fecha), MAX(fecha) FROM registro_logs").fetchone()
        documentos = db.execute(f"""
            SELECT r.cliente_id, r.nombre_cliente, r.tipo, r.fecha, r.estado,
                   ROUND(r.precio_total * 100) AS centimos, SUM(l.cantidad) AS unidades
            FROM registro_logs r JOIN registro_lineas l ON l.registro_id = r.id
            WHERE {filtros} GROUP BY r.id ORDER BY r.fecha DESC
        """, params).fetchall()
        bandas = [dict(row) for row in db.execute(f"""
            SELECT l.banda, SUM(l.cantidad) AS unidades
            FROM registro_logs r JOIN registro_lineas l ON l.registro_id = r.id
            WHERE {filtros} AND r.tipo = 'pedido' AND r.estado = 'completado'
            GROUP BY l.banda ORDER BY unidades DESC, l.banda LIMIT 5
        """, params)]

    meses = [{"pedidos": 0, "importe": 0} for _ in range(12)]
    estados = {"completado": 0, "parcial": 0, "fallido": 0, "sin_confirmar": 0}
    ranking = {}
    presupuestos = 0
    for doc in documentos:
        estados[doc["estado"]] += 1
        if doc["estado"] != "completado":
            continue
        if doc["tipo"] == "presupuesto":
            presupuestos += 1
            continue
        mes = meses[fecha_local(doc["fecha"]).month - 1]
        mes["pedidos"] += 1
        mes["importe"] += int(doc["centimos"])
        ficha = ranking.setdefault(doc["cliente_id"], {
            "id": doc["cliente_id"], "nombre": doc["nombre_cliente"],
            "pedidos": 0, "unidades": 0, "importe": 0,
        })
        ficha["pedidos"] += 1
        ficha["unidades"] += doc["unidades"]
        ficha["importe"] += int(doc["centimos"])

    actual = datetime.now(MADRID).year
    anios = [actual, desde.year] + [fecha_local(f).year for f in limites if f]
    return {
        "clientes": clientes, "anios": list(range(max(anios), min(anios) - 1, -1)),
        "meses": meses, "estados": estados, "bandas": bandas,
        "ranking": sorted(ranking.values(), key=lambda c: (-c["importe"], c["nombre"])),
        "pedidos": sum(m["pedidos"] for m in meses), "presupuestos": presupuestos,
        "importe": sum(m["importe"] for m in meses),
    }
