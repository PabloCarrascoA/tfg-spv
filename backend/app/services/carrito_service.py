import json
from datetime import datetime


def añadir_linea(db, usuario_id, linea_dict, datos_extra_dict):
    with db:
        return db.execute(
            "INSERT INTO carrito_lineas (usuario_id, datos, datos_extra, fecha_creacion) VALUES (?, ?, ?, ?)",
            (usuario_id, json.dumps(linea_dict), json.dumps(datos_extra_dict), datetime.now().isoformat())
        ).lastrowid


def listar_lineas(db, usuario_id):
    filas = db.execute(
        "SELECT id, datos, datos_extra, fecha_creacion FROM carrito_lineas WHERE usuario_id=? ORDER BY id",
        (usuario_id,)
    )
    return [{**fila, "datos": json.loads(fila["datos"]), "datos_extra": json.loads(fila["datos_extra"])}
            for fila in filas]


def borrar_linea(db, usuario_id, id_linea):
    with db:
        return db.execute("DELETE FROM carrito_lineas WHERE usuario_id=? AND id=?",
                          (usuario_id, id_linea)).rowcount > 0


def retirar_lineas_enviadas(db, usuario_id, ids):
    with db:
        db.executemany("DELETE FROM carrito_lineas WHERE usuario_id=? AND id=?",
                       [(usuario_id, id_linea) for id_linea in ids])
        db.execute("""DELETE FROM cliente_carrito WHERE usuario_id=? AND NOT EXISTS
                      (SELECT 1 FROM carrito_lineas WHERE usuario_id=?)""", (usuario_id, usuario_id))


def vaciar_carrito(db, usuario_id):
    with db:
        db.execute("DELETE FROM carrito_lineas WHERE usuario_id=?", (usuario_id,))


def guardar_cliente(db, usuario_id, cliente):
    with db:
        return db.execute("""INSERT INTO cliente_carrito (usuario_id, cliente)
            VALUES (?, ?) ON CONFLICT(usuario_id) DO NOTHING""", (usuario_id, json.dumps(cliente))).rowcount > 0


def obtener_cliente(db, usuario_id):
    fila = db.execute("SELECT cliente FROM cliente_carrito WHERE usuario_id=?", (usuario_id,)).fetchone()
    return json.loads(fila[0]) if fila else None


def vaciar_cliente(db, usuario_id):
    with db:
        db.execute("DELETE FROM cliente_carrito WHERE usuario_id=?", (usuario_id,))
