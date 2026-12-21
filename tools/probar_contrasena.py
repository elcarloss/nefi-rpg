#!/usr/bin/env python3.14
"""Comprueba si una contrasena corresponde a la huella guardada en la ficha.

derivarClaves: PBKDF2-HMAC-SHA256, salt de la ficha, 600000 iteraciones,
512 bits -> cifrado = 0..32, autenticacion (huella) = 32..64.

La ficha (salt, iteraciones y huella) se lee del archivo local del juego,
nube_local.json, que no se versiona: aqui no queda ninguna credencial.
"""
import base64
import hashlib
import hmac
import json
import os
import sys

LOCAL = os.environ.get("NEFI_LOCAL", "/home/calarcon/Proyectos/nefi-rpg/nube_local.json")
USUARIO = os.environ.get("NEFI_USUARIO", "calarcon")


def ficha() -> dict:
    """La ficha del usuario: sale del archivo local, no de este codigo."""
    with open(LOCAL, "r", encoding="utf-8") as archivo:
        return json.load(archivo)["usuarios"][USUARIO]


def huella(clave: str, salt: bytes, iteraciones: int) -> str:
    dk = hashlib.pbkdf2_hmac("sha256", clave.encode(), salt, iteraciones, dklen=64)
    return base64.b64encode(dk[32:64]).decode()


if __name__ == "__main__":
    datos = ficha()
    salt = base64.b64decode(datos["salt"])
    iteraciones = int(datos["iteraciones"])
    guardada = datos["huella"]
    if len(sys.argv) > 1:
        h = huella(sys.argv[1], salt, iteraciones)
        print(f"  huella calculada: {h}")
        print(f"  huella guardada:   {guardada}")
        print("  MATCH" if h == guardada else "  NO coincide")
    else:
        print("  uso: probar_contrasena.py <contrasena>")
