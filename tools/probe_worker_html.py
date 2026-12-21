import urllib.request
import urllib.error
import re

BASE = "https://nefi-rpg.davburgos7.workers.dev"

req = urllib.request.Request(BASE + "/", method="GET",
                             headers={"User-Agent": "curl/8"})
with urllib.request.urlopen(req, timeout=40) as r:
    html = r.read().decode("utf-8", "replace")

print(f"  longitud html: {len(html)}")
m = re.search(r'<meta\s+name="nube"\s+content="([^"]*)"', html)
print(f"  meta nube en el Worker: {m.group(1)!r}" if m else "  meta nube: NO ENCONTRADA")
for pat in ["capítulos 1 a 22", "script src", "main.js"]:
    print(f"  '{pat}': {html.count(pat)}")
