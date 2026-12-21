import json
import urllib.request
import urllib.error

BASE = "https://nefi-rpg.davburgos7.workers.dev"


def get(path, timeout=30):
    req = urllib.request.Request(BASE + path, method="GET",
                                 headers={"User-Agent": "curl/8"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:
        return None, repr(e)


for path in ["/api/salud", "/api/cuentas", "/api/usuarios", "/api/cuenta/calarcon",
             "/api/estadisticas", "/api/admin/usuarios", "/api/registros"]:
    st, body = get(path)
    print(f"  {path:32} -> {st}  {body[:220]}")
    print()
