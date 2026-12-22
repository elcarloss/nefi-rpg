#!/usr/bin/env python3.14
"""Captura el manantial del capítulo 10 para revisarlo de un vistazo.

Sirve la carpeta del proyecto con un servidor estático y abre
tools/visor_manantial.html en un navegador sin cabeza.

Uso:
    python3.14 tools/capturar_manantial.py --salida /tmp/tomas
"""

import argparse
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VISOR = "tools/visor_manantial.html"


class Servidor(socketserver.TCPServer):
    allow_reuse_address = True


def servir(puerto: int):
    manejador = http.server.SimpleHTTPRequestHandler

    class ConRaiz(manejador):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=RAIZ, **kwargs)

    servidor = Servidor(("127.0.0.1", puerto), ConRaiz)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return servidor


def main() -> None:
    parser = argparse.ArgumentParser(description="Captura el manantial")
    parser.add_argument("--salida", default="/tmp/manantial", help="carpeta donde escribir")
    parser.add_argument("--puerto", type=int, default=8798)
    parser.add_argument("--angulo", type=float, default=0.6)
    parser.add_argument("--distancia", type=float, default=4.2)
    args = parser.parse_args()

    os.makedirs(args.salida, exist_ok=True)
    servidor = servir(args.puerto)
    try:
        with sync_playwright() as p:
            navegador = p.chromium.launch(args=["--no-sandbox"])
            pagina = navegador.new_page(viewport={"width": 900, "height": 620},
                                        device_scale_factor=2)
            url = (f"http://127.0.0.1:{args.puerto}/{VISOR}"
                   f"?a={args.angulo}&z={args.distancia}")
            pagina.goto(url, wait_until="load")
            pagina.wait_for_function("window.__listo === true", timeout=30000)
            pagina.wait_for_timeout(1200)
            destino = os.path.join(args.salida, f"manantial_{args.angulo}.png")
            pagina.screenshot(path=destino)
            print("capturado:", destino)
            navegador.close()
    finally:
        servidor.shutdown()


if __name__ == "__main__":
    main()
