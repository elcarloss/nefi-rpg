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


def post(path, data, timeout=30):
    body = json.dumps(data).encode()
    req = urllib.request.Request(BASE + path, data=body, method="POST",
                                 headers={"Content-Type": "application/json",
                                          "User-Agent": "curl/8"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:
        return None, repr(e)


print("=== GET /api/usuario/<nombre> ===")
for u in ["calarcon", "Calarcon", "CALARCON", "davburgos7"]:
    st, body = get(f"/api/usuario/{u}")
    print(f"  {u:12} -> {st}  {body[:300]}")
    print()

print("=== POST /api/sesion (login) ===")
for u in ["calarcon", "Calarcon"]:
    st, body = post("/api/sesion", {"usuario": u, "clave": "x"})
    print(f"  {u:12} -> {st}  {body[:200]}")
