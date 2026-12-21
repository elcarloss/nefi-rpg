import json
import urllib.parse

d = json.load(open("/home/calarcon/Proyectos/nefi-rpg/nube_local.json"))

u = d["usuarios"]["calarcon"]
print("=== ficha de calarcon (lo que va a u:calarcon) ===")
for k, v in u.items():
    s = str(v)
    print(f"  {k} = {s[:60]}{'...' if len(s) > 60 else ''}")

print()
print("=== progreso (lo que va a p:calarcon) ===")
p = d["progresos"]["calarcon"]
print("  tipo:", type(p).__name__)
if isinstance(p, dict):
    for k, v in p.items():
        s = json.dumps(v, ensure_ascii=False) if not isinstance(v, str) else v
        print(f"  {k}: {len(s)} chars -> {s[:120]}...")
elif isinstance(p, str):
    print(f"  string de {len(p)} chars -> {p[:120]}...")

# El Worker espera estos formatos exactos:
#   u:<usuario>  -> JSON {nombre, salt, iteraciones, huella, creado}
#   p:<usuario>  -> texto cifrado (el JSON que el cliente guarda)
print()
print("=== como serializa el Worker el progreso (linea 296-320) ===")
