#!/usr/bin/env python3
"""Servidor local del juego, sin caché, para desarrollo.

Uso: python3 tools/servidor.py [puerto]
"""
import http.server
import os
import sys
from functools import partial


class Manejador(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, formato, *args):
        pass


def main():
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
    carpeta = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    servidor = http.server.ThreadingHTTPServer(
        ("127.0.0.1", puerto), partial(Manejador, directory=carpeta)
    )
    print("Juego en http://127.0.0.1:%d/" % puerto, flush=True)
    servidor.serve_forever()


if __name__ == "__main__":
    main()
