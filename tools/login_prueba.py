#!/usr/bin/env python3.14
"""Login real contra el Worker con una contrasena, y lectura de la partida.

Si la huella coincide, el Worker devuelve una sesion; con esa sesion se
descarga la partida (p:calarcon) y se comprueba que el IV y los datos
cifrados son los mismos que estan en el backup local.

La ficha (salt, iteraciones y huella) se lee del archivo local del juego,
nube_local.json, que no se versiona: aqui no queda ninguna credencial.
"""
import base64
import hashlib
import json
import os
import sys
import urllib.error
import urllib.request

BASE = "https://nefi-rpg.davburgos7.workers.dev"
USUARIO = os.environ.get("NEFI_USUARIO", "calarcon")
LOCAL = os.environ.get("NEFI_LOCAL", "/home/calarcon/Proyectos/nefi-rpg/nube_local.json")


def ficha() -> dict:
    """La ficha del usuario: sale del archivo local, no de este codigo."""
    with open(LOCAL, "r", encoding="utf-8") as archivo:
        return json.load(archivo)["usuarios"][USUARIO]


def huella(clave: str, salt: bytes, iteraciones: int) -> str:
    dk = hashlib.pbkdf2_hmac("sha256", clave.encode(), salt, iteraciones, dklen=64)
    return base64.b64encode(dk[32:64]).decode()


def post(path, data, headers=None):
    h = {"Content-Type": "application/json", "User-Agent": "curl/8"}
    if headers:
        h.update(headers)
    req = urllib.request.Request(BASE + path, data=json.dumps(data).encode(),
                                 method="POST", headers=h)
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")
    except Exception as e:
        return None, {"excepcion": repr(e)}


def get(path, headers):
    req = urllib.request.Request(BASE + path, method="GET",
                                 headers={**headers, "User-Agent": "curl/8"})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


if len(sys.argv) < 2:
    print("  uso: login_prueba.py <contrasena>")
    sys.exit(1)

clave = sys.argv[1]
datos = ficha()
salt = base64.b64decode(datos["salt"])
iteraciones = int(datos["iteraciones"])
guardada = datos["huella"]
h = huella(clave, salt, iteraciones)
print(f"  huella calculada == guardada ? {h == guardada}")
if h != guardada:
    print(f"  -> la contrasena no es la de {USUARIO}")
    sys.exit(2)

st, cuerpo = post("/api/sesion", {"usuario": USUARIO, "huella": h})
print(f"  POST /api/sesion -> {st}  {json.dumps(cuerpo, ensure_ascii=False)[:200]}")

sesion = cuerpo.get("sesion") or cuerpo.get("token")
if not sesion:
    print("  -> no se obtuvo sesion")
    sys.exit(3)

auth = {"Authorization": "Bearer " + sesion}
st, prog = get("/api/progreso", auth)
print(f"  GET /api/progreso -> {st}  {prog[:180]}")

local = json.load(open("/home/calarcon/Proyectos/nefi-rpg/nube_local.json"))
lp = local["progresos"]["calarcon"]
try:
    remoto = json.loads(prog)
    print()
    print("  iv  local == remoto:", lp["iv"] == remoto.get("iv"))
    print("  datos local == remoto:", lp["datos"] == remoto.get("datos"))
    print("  actualizado remoto:", remoto.get("actualizado"), " local:", lp["actualizado"])
except Exception as e:
    print("  (no se pudo comparar)", e)
