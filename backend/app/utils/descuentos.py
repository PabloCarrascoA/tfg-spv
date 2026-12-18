# Resolver nombre a ID de cliente

def get_cliente_id_por_nombre(db, nombre_cliente):
    if nombre_cliente is None:
        return None
    
    row = db.execute(
        "SELECT id FROM clientes WHERE nombre = ?",
        (nombre_cliente,)
    ).fetchone()
    
    return row["id"] if row else None

FILTRO_CLIENTE = """((clave_cliente = 'id' AND cliente_id = ?)
                     OR (clave_cliente = 'cod' AND cliente_id = ?))"""

def normalizar_familia(tipo):
    return " ".join((tipo or "").split()).casefold()


def get_descuento_producto(db, cliente_id, tabla, codigo, tipo_familia=None):
    familia = normalizar_familia(tipo_familia)
    params = [getattr(cliente_id, "id", None), getattr(cliente_id, "cod", cliente_id), tabla, codigo]
    filas = db.execute(f"""
        SELECT nivel, codigo_producto, descuento FROM descuentos_material
        WHERE {FILTRO_CLIENTE} AND tabla = ?
        AND (
            (nivel = 'individual' AND codigo_producto = ?)
            OR nivel IN ('familia', 'global')
        )
        ORDER BY CASE nivel
            WHEN 'individual' THEN 1
            WHEN 'familia' THEN 2
            WHEN 'global' THEN 3
        END, id
    """, params)

    for fila in filas:
        if fila["nivel"] != "familia":
            return fila["descuento"]
        if familia and normalizar_familia(fila["codigo_producto"]) == familia:
            return fila["descuento"]
    return 0.0


def get_descuento_soldadura(db, cliente_id, tabla):
    row = db.execute(
        "SELECT descuento FROM descuentos_soldadura WHERE cliente_id=? AND tabla=?",
        (getattr(cliente_id, "cod", cliente_id), tabla)
    ).fetchone()
    return row["descuento"] if row else 0.0


def get_tarifa_preparacion(db, cliente_id, tabla, ancho_perfilT=None, columnas=None, tresbolillo=None, *, codigo_material=None):
    row = db.execute(
        "SELECT precio FROM tarifas_preparacion WHERE cliente_id=? AND tabla=?",
        (getattr(cliente_id, "cod", cliente_id), tabla)
    ).fetchone()

    if not row and tabla in ('runers', 'runners') and codigo_material is not None:
        runer = db.execute(
            "SELECT preparacion FROM runners WHERE codigo=?",
            (codigo_material,)
        ).fetchone()

        if runer and runer["preparacion"] is not None:
            return runer["preparacion"]

    if not row and (tabla == 'perfiles_transversales' or tabla == 'perfiles_transversales_tresbolillo'):
        if columnas == 1 and not tresbolillo:
            if ancho_perfilT:
                return 40
        if columnas > 1 and not tresbolillo:
            if ancho_perfilT:
                return 60
            
    if not row and tresbolillo == True:
        if ancho_perfilT <= 1300:
            return 65
        if ancho_perfilT > 1300:
            return 75

    if not row and tabla == 'ondas':

        if columnas == 1:
            return 40
        if columnas > 1:
            return 60
            
    return row["precio"] if row else 25.0  # Valor por defecto si no se encuentra tarifa
