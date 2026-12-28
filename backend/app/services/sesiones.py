"""Sesiones locales. La contraseña solo se utiliza en la petición de login."""
import base64
import hashlib
import json
import os
import secrets
import time
from dataclasses import dataclass

from cryptography.fernet import Fernet, InvalidToken
from fastapi import Depends, HTTPException, Request

from app.db.database import get_db
from app.services.isbue_service import IsbueService

COOKIE = "spv_sesion"


def migrar(db):
    with db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("""CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY, correo TEXT UNIQUE NOT NULL,
            rol TEXT NOT NULL DEFAULT 'usuario', activo INTEGER NOT NULL DEFAULT 1
        )""")
        db.execute("""CREATE TABLE IF NOT EXISTS sesiones (
            id TEXT PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
            token BLOB NOT NULL, csrf TEXT NOT NULL, expira INTEGER NOT NULL
        )""")
        db.execute("CREATE INDEX IF NOT EXISTS sesiones_fecha ON sesiones(expira)")
        db.execute("CREATE TABLE IF NOT EXISTS intentos_login (correo TEXT, fecha INTEGER)")
        for tabla in ('carrito_lineas', 'cliente_carrito', 'registro_logs'):
            columnas = {c['name'] for c in db.execute(f"PRAGMA table_info({tabla})")}
            if 'usuario_id' not in columnas:
                db.execute(f"ALTER TABLE {tabla} ADD COLUMN usuario_id INTEGER REFERENCES usuarios(id)")
        if not any(c['name'] == 'correo_usuario' for c in db.execute("PRAGMA table_info(registro_logs)")):
            db.execute("ALTER TABLE registro_logs ADD COLUMN correo_usuario TEXT")
        db.execute("CREATE UNIQUE INDEX IF NOT EXISTS cliente_usuario ON cliente_carrito(usuario_id)")
        db.execute("CREATE INDEX IF NOT EXISTS lineas_usuario ON carrito_lineas(usuario_id)")


def limitar_intentos(db, correo):
    ahora = int(time.time())
    with db:
        db.execute("DELETE FROM intentos_login WHERE fecha <= ?", (ahora - 300,))
        if db.execute("SELECT COUNT(*) FROM intentos_login WHERE correo=?", (correo,)).fetchone()[0] >= 5:
            raise HTTPException(429, "Demasiados intentos. Espera cinco minutos.")
        db.execute("INSERT INTO intentos_login VALUES (?, ?)", (correo, ahora))


def caducidad(token):
    # Solo se utiliza exp para acortar la sesión. El token viene directamente de Isbue.
    ahora = int(time.time())
    limite = ahora + 35400
    try:
        parte = token.split('.')[1]
        datos = json.loads(base64.urlsafe_b64decode(parte + '=' * (-len(parte) % 4)))
        limite = min(limite, int(datos['exp']))
    except (ValueError, KeyError, TypeError, IndexError, OverflowError):
        pass  # Si el token es opaco, también se controla el 401 de Isbue.
    if limite <= ahora:
        raise HTTPException(401, "Isbue devolvió una sesión caducada.")
    return limite


def identificador(request):
    return hashlib.sha256(request.cookies.get(COOKIE, '').encode()).hexdigest()


def crear(db, request, response, correo, token):
    expira = caducidad(token)
    # Solo el navegador conserva la clave aleatoria. SQLite guarda su hash y el token cifrado.
    clave = Fernet.generate_key()
    csrf = secrets.token_urlsafe(32)
    with db:
        db.execute("INSERT OR IGNORE INTO usuarios (correo) VALUES (?)", (correo,))
        usuario = db.execute("SELECT * FROM usuarios WHERE correo=?", (correo,)).fetchone()
        if not usuario["activo"]:
            raise HTTPException(403, "Acceso desactivado.")
        db.execute("DELETE FROM intentos_login WHERE correo=?", (correo,))
        db.execute("DELETE FROM sesiones WHERE expira <= ? OR id=?", (time.time(), identificador(request)))
        db.execute("INSERT INTO sesiones (id,usuario_id,token,csrf,expira) VALUES (?,?,?,?,?)",
                   (hashlib.sha256(clave).hexdigest(), usuario["id"],
                    Fernet(clave).encrypt(token.encode()), csrf, expira))
    response.set_cookie(COOKIE, clave.decode(), httponly=True, samesite="strict",
                        secure=os.getenv("SPV_COOKIE_SECURE", "true").lower() != "false")
    return {"correo": correo, "rol": usuario["rol"], "csrf": csrf, "expira": expira}


@dataclass
class Sesion:
    usuario_id: int
    correo: str
    rol: str
    csrf: str
    expira: int
    isbue: IsbueService


def exigir_sesion(request: Request, db=Depends(get_db)):
    fila = db.execute("""SELECT s.*, u.correo, u.rol FROM sesiones s
        JOIN usuarios u ON u.id=s.usuario_id WHERE s.id=? AND s.expira>? AND u.activo=1""",
        (identificador(request), time.time())).fetchone()
    if not fila:
        raise HTTPException(401, "Inicia sesión para continuar.")
    if request.method not in ("GET", "HEAD") or "x-csrf" in request.headers:
        if not secrets.compare_digest(request.headers.get("x-csrf", "").encode(), fila["csrf"].encode()):
            raise HTTPException(403, "Sesión incorrecta. Recarga la página.")
    try:
        token = Fernet(request.cookies[COOKIE].encode()).decrypt(fila["token"]).decode()
    except (InvalidToken, ValueError):
        raise HTTPException(401, "Vuelve a iniciar sesión.")
    return Sesion(fila["usuario_id"], fila["correo"], fila["rol"], fila["csrf"],
                  fila["expira"], IsbueService(token))


def revocar(db, request):
    with db:
        db.execute("DELETE FROM sesiones WHERE id=?", (identificador(request),))
