"""API real para Playwright con SQLite efímera y catálogo de Isbue simulado."""
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import uvicorn


def iniciar():
    sys.path.insert(0, str(Path.cwd()))
    # La aplicación inicializa el esquema al importarse.
    os.environ["ISBUE_API_URL"] = "http://127.0.0.1:0"
    from app.main import app
    from app.db.database import get_db_connection
    from app.services.isbue_service import IsbueService

    with get_db_connection() as db:
        db.executescript("""
            ALTER TABLE perfiles_longitudinales ADD COLUMN ancho REAL;
            INSERT INTO perfiles_longitudinales
                (codigo, tipo, color, material, ancho, precio_material, precioSoldar_Lsup1500_Ainf2100)
                VALUES ('PL10', 'K-10 LISO', 'BLANCO', 'PVC', 10, 4, 1);
            CREATE TABLE descuentos_soldadura (cliente_id INTEGER, tabla TEXT, descuento REAL);
            CREATE TABLE tarifas_preparacion (cliente_id INTEGER, tabla TEXT, precio REAL);
            INSERT INTO tarifas_preparacion VALUES (73, 'perfiles_longitudinales', 25);
        """)

    # Solo se registra en este servidor, que usa la base de datos temporal.
    @app.post("/e2e/reiniciar", status_code=204)
    def reiniciar():
        with get_db_connection() as db:
            db.execute("DELETE FROM carrito_lineas")
            db.execute("DELETE FROM cliente_carrito")
            db.execute("DELETE FROM descuentos_material")
            db.commit()

    cliente = {"id": "910", "cod": "73", "nombre": "Cliente E2E"}
    banda = {
        "id": "81", "cod": "41", "codigo_barras": "40009",
        "descripcion": "Banda PVC E2E", "pvp1": 10, "tipo": "1",
    }
    with (
        patch.object(IsbueService, "obtener_clientes", return_value=[cliente]),
        patch.object(IsbueService, "obtener_bandas", return_value=[banda]),
    ):
        uvicorn.run(app, host="127.0.0.1", port=18080, log_level="warning")


if __name__ == "__main__":
    with TemporaryDirectory(prefix="spv-e2e-") as carpeta:
        os.environ["DATABASE_URL"] = str(Path(carpeta) / "prueba.db")
        iniciar()
