from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4


def crear_tablas(db):
    db.execute("PRAGMA foreign_keys = ON")
    with db:
        db.execute("BEGIN IMMEDIATE")
        anterior = any(col[1] == "banda" for col in db.execute("PRAGMA table_info(registro_logs)"))
        if anterior:
            db.execute("ALTER TABLE registro_logs RENAME TO logs_anteriores")
            db.execute("ALTER TABLE registro_observaciones RENAME TO observaciones_anteriores")

        db.execute("""
            CREATE TABLE IF NOT EXISTS registro_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                envio_id TEXT NOT NULL UNIQUE,
                cliente_id TEXT,
                nombre_cliente TEXT NOT NULL,
                cod_pedido TEXT,
                precio_total REAL NOT NULL,
                fecha TEXT NOT NULL,
                tipo TEXT NOT NULL,
                estado TEXT NOT NULL,
                mensaje TEXT NOT NULL
            )
        """)
        db.execute("""
            CREATE TABLE IF NOT EXISTS registro_lineas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                registro_id INTEGER NOT NULL REFERENCES registro_logs(id) ON DELETE CASCADE,
                banda TEXT NOT NULL,
                cantidad INTEGER NOT NULL,
                ancho REAL,
                largo REAL,
                precio_unitario REAL,
                importe_linea REAL,
                UNIQUE (registro_id, id)
            )
        """)
        db.execute("""
            CREATE TABLE IF NOT EXISTS registro_observaciones (
                linea_id INTEGER PRIMARY KEY,
                registro_id INTEGER NOT NULL REFERENCES registro_logs(id) ON DELETE CASCADE,
                observaciones TEXT NOT NULL,
                FOREIGN KEY (registro_id, linea_id)
                    REFERENCES registro_lineas(registro_id, id) ON DELETE CASCADE
            )
        """)
        if not any(col[1] == "eliminado" for col in db.execute("PRAGMA table_info(registro_lineas)")):
            db.execute("ALTER TABLE registro_lineas ADD COLUMN eliminado INTEGER NOT NULL DEFAULT 0")
        db.execute("CREATE INDEX IF NOT EXISTS registro_fecha ON registro_logs(fecha)")
        if anterior:
            _migrar_registros(db)


def _migrar_registros(db):
    db.execute("""
        INSERT INTO registro_logs
            (id, envio_id, cliente_id, nombre_cliente, cod_pedido, precio_total, fecha, tipo, estado, mensaje)
        SELECT id, envio_id, cliente_id, nombre_cliente, cod_pedido, precio_total, fecha, tipo, estado, mensaje
        FROM logs_anteriores WHERE id IN (SELECT MIN(id) FROM logs_anteriores GROUP BY envio_id)
    """)
    # El esquema anterior solo guardaba el total del documento.
    db.execute("""
        INSERT INTO registro_lineas
            (id, registro_id, banda, cantidad, ancho, largo, precio_unitario, importe_linea)
        SELECT a.id, r.id, a.banda, a.cantidad, a.ancho, a.largo,
               CASE WHEN a.num_lineas = 1 THEN a.precio_total / a.cantidad END,
               CASE WHEN a.num_lineas = 1 THEN a.precio_total END
        FROM (SELECT *, COUNT(*) OVER (PARTITION BY envio_id) AS num_lineas FROM logs_anteriores) a
        JOIN registro_logs r ON r.envio_id = a.envio_id
    """)
    db.execute("""
        INSERT INTO registro_observaciones (linea_id, registro_id, observaciones)
        SELECT o.registro_id, l.registro_id, o.observaciones
        FROM observaciones_anteriores o JOIN registro_lineas l ON l.id = o.registro_id
    """)
    db.execute("DROP TABLE observaciones_anteriores")
    db.execute("DROP TABLE logs_anteriores")


def iniciar_envio(db, sesion, cliente, lineas, es_presupuesto):
    envio_id = uuid4().hex
    fecha = datetime.now(timezone.utc).isoformat()
    tipo = "presupuesto" if es_presupuesto else "pedido"
    importes = [
        Decimal(str(fila["datos"]["price"])) * fila["datos"]["qty"]
        for fila in lineas
    ]
    with db:
        registro_id = db.execute("""
            INSERT INTO registro_logs
                (usuario_id, correo_usuario, envio_id, cliente_id, nombre_cliente, precio_total, fecha, tipo, estado, mensaje)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'sin_confirmar', ?)
        """, (sesion.usuario_id, sesion.correo, envio_id, cliente.get("id"), cliente.get("nombre") or "Sin cliente",
              float(sum(importes)), fecha, tipo, "Pendiente de confirmación de Isbue.")).lastrowid

        for fila, importe in zip(lineas, importes):
            datos = fila["datos"]
            extra = fila["datos_extra"]
            banda = extra.get("banda") or f"Artículo {datos.get('product_id') or 'sin identificar'}"
            linea_id = db.execute("""
                INSERT INTO registro_lineas
                    (registro_id, banda, cantidad, ancho, largo, precio_unitario, importe_linea)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (registro_id, banda, datos["qty"], extra.get("ancho"), extra.get("largo"),
                  datos["price"], float(importe))).lastrowid
            db.execute("""
                INSERT INTO registro_observaciones (registro_id, linea_id, observaciones) VALUES (?, ?, ?)
            """, (registro_id, linea_id, datos.get("observation") or ""))
    return envio_id


def finalizar_envio(db, envio_id, respuesta):
    with db:
        db.execute("""
            UPDATE registro_logs SET cod_pedido = ?, estado = ?, mensaje = ? WHERE envio_id = ?
        """, (respuesta.get("codigo_documento"), respuesta["estado"], respuesta["mensaje"], envio_id))
