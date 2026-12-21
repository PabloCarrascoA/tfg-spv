# app/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import configuracion
from app.db.database import get_db_connection
from app.api.routes import importer
from app.api.routes import exporter
from app.api.routes import pedidos
from app.api.routes import clientes
from app.api.routes import carrito, descuentos, registro
from app.services import registro_service

# Crear tablas de bandas si no existe
with get_db_connection() as conn:
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS bandas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            codigo TEXT UNIQUE NOT NULL,
            proveedor TEXT,
            material TEXT,
            color TEXT,
            precio REAL NOT NULL,
            id_import INTEGER
        )
    """)
    conn.commit()

with get_db_connection() as conn:
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS perfiles_transversales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            codigo TEXT UNIQUE NOT NULL,
            tipo TEXT,
            color TEXT,
            proveedor TEXT,
            material TEXT,
            precio_material REAL,
            precioSoldar_AnchoHasta1300 REAL,
            precioSoldar_AnchoMayor1300 REAL
        )
    """)
    conn.commit()

with get_db_connection() as conn:
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS perfiles_longitudinales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            codigo TEXT UNIQUE NOT NULL,
            tipo TEXT,
            color TEXT,
            proveedor TEXT,
            material TEXT,
            precio_material REAL,
            precioSoldar_Linf1500 REAL,
            precioSoldar_Lsup1500_Ainf2100 REAL,
            precioSoldar_LSup1500_Asup2100 REAL
        )
    """)
    conn.commit()

with get_db_connection() as conn:
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS runners (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tipo TEXT,
            codigo TEXT UNIQUE NOT NULL,
            color TEXT,
            material TEXT,
            precio_material REAL,
            precio_soldar REAL,
            preparacion REAL
                   
        )
    """)
    conn.commit()

with get_db_connection() as conn:
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS carrito_lineas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            datos TEXT NOT NULL,
            datos_extra TEXT NOT NULL,
            fecha_creacion TEXT NOT NULL
        )
    """)
    conn.commit()

with get_db_connection() as conn:
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS cliente_carrito (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cliente TEXT NOT NULL
        )
    """)
    conn.commit()
    

with get_db_connection() as conn:
    conn.execute("BEGIN IMMEDIATE")
    conn.execute("""CREATE TABLE IF NOT EXISTS descuentos_material (
        id INTEGER PRIMARY KEY, cliente_id INTEGER, tabla TEXT, nivel TEXT,
        codigo_producto TEXT, descuento NUMERIC
    )""")
    # Los registros anteriores se consultaban por código comercial de Isbue.
    if "clave_cliente" not in {row["name"] for row in conn.execute("PRAGMA table_info(descuentos_material)")}:
        conn.execute("ALTER TABLE descuentos_material ADD COLUMN clave_cliente TEXT NOT NULL DEFAULT 'cod'")
    conn.commit()

with get_db_connection() as conn:
    registro_service.crear_tablas(conn)

app = FastAPI(
    title="Configurador Industrial API",
    description="API para configurar y gestionar productos",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://127.0.0.1:5173", "http://localhost:5173"], # frontend (5550 -> old), (5173 -> new)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrar las rutas

app.include_router(configuracion.router)

app.include_router(importer.router)

app.include_router(exporter.router)

app.include_router(pedidos.router)

app.include_router(clientes.router)

app.include_router(carrito.router)
app.include_router(descuentos.router)
app.include_router(registro.router)

@app.get("/")
def read_root():
    return {"message": "Bienvenido al Configurador Industrial API"}
