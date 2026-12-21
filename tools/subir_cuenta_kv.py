#!/usr/bin/env python3.14
"""Sube la cuenta y la partida de un usuario del backend local al KV del Worker.

Escribe dos claves en el namespace NEFI:
  u:<usuario>  -> {nombre, salt, iteraciones, huella, creado}
  p:<usuario>  -> {iv, datos, actualizado}

La partida va cifrada con AES-GCM en el navegador: el servidor solo guarda
el texto cifrado, no puede leerlo. Subirla tal cual es seguro.
"""
import json
import subprocess
import sys
import tempfile
import os

W = "/home/calarcon/Proyectos/nefi-rpg/nube"
USUARIO = sys.argv[1] if len(sys.argv) > 1 else "calarcon"

local = json.load(open("/home/calarcon/Proyectos/nefi-rpg/nube_local.json"))
ficha = local["usuarios"].get(USUARIO)
prog = local["progresos"].get(USUARIO)

if not ficha:
    print(f"  ERROR: '{USUARIO}' no esta en nube_local.json")
    sys.exit(1)

# u:<usuario>  -> JSON con la ficha
u_json = json.dumps({
    "nombre": ficha["nombre"],
    "salt": ficha["salt"],
    "iteraciones": int(ficha["iteraciones"]),
    "huella": ficha["huella"],
    "creado": ficha["creado"],
}, ensure_ascii=False)

# p:<usuario>  -> JSON con la partida cifrada (el Worker lo parsea con JSON.parse)
p_json = json.dumps({
    "iv": prog["iv"],
    "datos": prog["datos"],
    "actualizado": int(prog["actualizado"]),
}, ensure_ascii=False)

print(f"  u:{USUARIO}  {len(u_json)} chars")
print(f"  p:{USUARIO}  {len(p_json)} chars")
print()


def put(clave, valor):
    # wrangler kv key put --remote; se pasa el valor por stdin para no
    # exposinglo en la lista de procesos.
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        f.write(valor)
        tmp = f.name
    try:
        cmd = ["env", "-u", "CLOUDFLARE_API_TOKEN", "wrangler", "kv", "key",
               "put", clave, "--binding", "NEFI", "--remote",
               "--path", tmp]
        r = subprocess.run(cmd, cwd=W, capture_output=True, text=True, timeout=180)
        ok = r.returncode == 0
        print(f"  [{'OK' if ok else 'FALLO'}] {clave}")
        if not ok:
            print("   ", (r.stderr or r.stdout)[:400])
        return ok
    finally:
        os.unlink(tmp)


ok_u = put(f"u:{USUARIO}", u_json)
ok_p = put(f"p:{USUARIO}", p_json)
print()
print("  RESULTADO:", "AMBAS SUBIDAS" if (ok_u and ok_p) else "REVISAR")
