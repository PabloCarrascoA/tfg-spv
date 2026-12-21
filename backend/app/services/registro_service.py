from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4


def crear_tablas(db):
    db.executescript("""
        CREATE TABLE IF NOT EXISTS registro_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            envio_id TEXT NOT NULL,
            cliente_id TEXT,
            nombre_cliente TEXT NOT NULL,
            cod_pedido TEXT,
            banda TEXT NOT NULL,
            cantidad INTEGER NOT NULL,
            ancho REAL,
            largo REAL,
            precio_total REAL NOT NULL,
            fecha TEXT NOT NULL,
            tipo TEXT NOT NULL,
            estado TEXT NOT NULL,
            mensaje TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS registro_por_envio ON registro_logs(envio_id);
        CREATE TABLE IF NOT EXISTS registro_observaciones (
            registro_id INTEGER PRIMARY KEY REFERENCES registro_logs(id) ON DELETE CASCADE,
            observaciones TEXT NOT NULL
        );
    """)


def iniciar_envio(db, cliente, lineas, es_presupuesto):
    envio_id = uuid4().hex
    fecha = datetime.now(timezone.utc).isoformat()
    tipo = "presupuesto" if es_presupuesto else "pedido"
    total = sum(
        Decimal(str(fila["datos"]["price"])) * fila["datos"]["qty"]
        for fila in lineas
    )
    with db:
        for fila in lineas:
            datos = fila["datos"]
            extra = fila["datos_extra"]
            banda = extra.get("banda") or f"Artículo {datos.get('product_id') or 'sin identificar'}"
            cursor = db.execute("""
                INSERT INTO registro_logs
                    (envio_id, cliente_id, nombre_cliente, banda, cantidad, ancho, largo,
                     precio_total, fecha, tipo, estado, mensaje)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sin_confirmar', ?)
            """, (envio_id, cliente.get("id"), cliente.get("nombre") or "Sin cliente",
                  banda, datos["qty"], extra.get("ancho"), extra.get("largo"),
                  float(total), fecha, tipo, "Pendiente de confirmación de Isbue."))
            db.execute("""
                INSERT INTO registro_observaciones (registro_id, observaciones) VALUES (?, ?)
            """, (cursor.lastrowid, datos.get("observation") or ""))
    return envio_id


def finalizar_envio(db, envio_id, respuesta):
    with db:
        db.execute("""
            UPDATE registro_logs SET cod_pedido = ?, estado = ?, mensaje = ? WHERE envio_id = ?
        """, (respuesta.get("codigo_documento"), respuesta["estado"], respuesta["mensaje"], envio_id))
