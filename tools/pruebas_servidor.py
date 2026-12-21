"""Pruebas del servidor local con el geolocalizador.

Se ejecutan con: /home/calarcon/Proyectos/bin/python3 tools/pruebas_servidor.py

Levantan un geolocalizador de mentira (un servidor HTTP pequeño que anota lo
que le llega) y el servidor del juego de verdad, y comprueban que:
  - la posición del jugador solo se guarda con consentimiento explícito,
  - las coordenadas se validan,
  - el identificador del visitante es el mismo entre llamadas,
  - los puntos del mapa solo los ve la cuenta administradora,
  - una visita nueva se geolocaliza por IP, y las IPs locales no.
"""
import http.server
import json
import os
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERVIDOR = os.path.join(RAIZ, "tools", "servidor.py")
CLAVE = "gpk_clave_de_prueba"
CUERPO_MAX = 4096


def puerto_libre():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def ip_local():
    """La dirección de red de este equipo, o None si no tiene."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("1.1.1.1", 80))
        direccion = s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()
    return None if direccion.startswith("127.") else direccion


class GeoFalso(http.server.BaseHTTPRequestHandler):
    """Un geolocalizador de mentira: anota lo que le llega y contesta bien."""

    llamadas = []
    visitantes = [
        {
            "visitor_id": "visitante-0001",
            "source": "gps",
            "latitude": 20.12,
            "longitude": -87.45,
            "country": "México",
            "region": "Quintana Roo",
            "city": "Cancún",
            "updated_at": 1800000000,
            "location_count": 3,
        }
    ]

    def log_message(self, formato, *args):
        pass

    def _contestar(self, codigo, datos):
        cuerpo = json.dumps(datos).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        self.llamadas.append({
            "ruta": self.path,
            "metodo": "GET",
            "clave": self.headers.get("X-API-Key", ""),
        })
        if self.path.startswith("/api/v1/visitors"):
            return self._contestar(200, {"generated": 1800000000, "count": len(self.visitantes), "visitors": self.visitantes})
        return self._contestar(404, {"error": "No encontrado"})

    def do_POST(self):
        largo = int(self.headers.get("Content-Length") or 0)
        try:
            datos = json.loads(self.rfile.read(largo).decode("utf-8"))
        except ValueError:
            datos = None
        self.llamadas.append({
            "ruta": self.path,
            "metodo": "POST",
            "clave": self.headers.get("X-API-Key", ""),
            "datos": datos,
        })
        if self.path == "/api/v1/visitors/location":
            return self._contestar(201, {"ok": True, "visitor_id": datos.get("visitor_id"), "source": "gps"})
        if self.path == "/api/v1/visitors/ip":
            return self._contestar(201, {"ok": True, "visitor_id": datos.get("visitor_id"), "ip": datos.get("ip"), "resolved": True})
        return self._contestar(404, {"error": "No encontrado"})


def pedir(url, datos=None, token=None, cookie=None, cabeceras=None):
    """Una petición al servidor. Devuelve (código, cuerpo)."""
    cabeceras = dict(cabeceras or {})
    cuerpo = None
    if datos is not None:
        cuerpo = json.dumps(datos).encode("utf-8")
        cabeceras["Content-Type"] = "application/json"
    if token:
        cabeceras["Authorization"] = "Bearer " + token
    if cookie:
        cabeceras["Cookie"] = cookie
    peticion = urllib.request.Request(url, data=cuerpo, headers=cabeceras,
                                     method="POST" if cuerpo is not None else "GET")
    try:
        with urllib.request.urlopen(peticion, timeout=10) as respuesta:
            texto = respuesta.read().decode("utf-8")
            codigo = respuesta.status
            cookies = respuesta.headers.get_all("Set-Cookie") or []
    except urllib.error.HTTPError as error:
        texto = error.read().decode("utf-8")
        codigo = error.code
        cookies = error.headers.get_all("Set-Cookie") or []
        error.close()
    try:
        return codigo, (json.loads(texto) if texto else None), cookies
    except ValueError:
        return codigo, texto, cookies


class Base(unittest.TestCase):
    geo = None
    servidor = None
    base = None

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.puerto_geo = puerto_libre()
        cls.geo = http.server.ThreadingHTTPServer(("127.0.0.1", cls.puerto_geo), GeoFalso)
        cls.hilo_geo = threading.Thread(target=cls.geo.serve_forever, daemon=True)
        cls.hilo_geo.start()

        cls.puerto = puerto_libre()
        entorno = dict(os.environ)
        entorno.update({
            "GEO_URL": "http://127.0.0.1:%d" % cls.puerto_geo,
            "GEO_KEY": CLAVE,
            "NEFI_VISITAS": os.path.join(cls.tmp.name, "visitas.json"),
            "NEFI_NUBE": os.path.join(cls.tmp.name, "nube_local.json"),
        })
        cls.servidor = subprocess.Popen(
            [sys.executable, SERVIDOR, str(cls.puerto), "127.0.0.1"],
            env=entorno, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        cls.base = "http://127.0.0.1:%d" % cls.puerto
        for _ in range(100):
            try:
                with socket.create_connection(("127.0.0.1", cls.puerto), timeout=0.5):
                    break
            except OSError:
                time.sleep(0.1)
        else:
            raise RuntimeError("El servidor no arrancó")

    @classmethod
    def tearDownClass(cls):
        cls.servidor.terminate()
        try:
            cls.servidor.wait(timeout=10)
        except subprocess.TimeoutExpired:
            cls.servidor.kill()
        cls.geo.shutdown()
        cls.tmp.cleanup()

    def setUp(self):
        GeoFalso.llamadas = []

    def llamadas_de(self, ruta):
        return [c for c in GeoFalso.llamadas if c["ruta"].startswith(ruta)]

    def esperar(self, ruta, segundos=5):
        for _ in range(int(segundos * 20)):
            encontradas = self.llamadas_de(ruta)
            if encontradas:
                return encontradas
            time.sleep(0.05)
        return []

    def servidor_otro(self, direccion):
        """Un servidor igual, pero escuchando en la dirección de red."""
        puerto = puerto_libre()
        entorno = dict(os.environ)
        entorno.update({
            "GEO_URL": "http://127.0.0.1:%d" % self.puerto_geo,
            "GEO_KEY": CLAVE,
            "NEFI_VISITAS": os.path.join(self.tmp.name, "visitas-lejos.json"),
            "NEFI_NUBE": os.path.join(self.tmp.name, "nube-lejos.json"),
        })
        self.servidor_lejos = subprocess.Popen(
            [sys.executable, SERVIDOR, str(puerto), direccion],
            env=entorno, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        for _ in range(100):
            try:
                with socket.create_connection((direccion, puerto), timeout=0.5):
                    return puerto
            except OSError:
                time.sleep(0.1)
        raise RuntimeError("El servidor de la red no arrancó")


class PruebasUbicacion(Base):
    def test_sin_consentimiento_no_se_guarda_nada(self):
        codigo, cuerpo, _ = pedir(self.base + "/api/ubicacion", {
            "latitude": 20.1, "longitude": -87.4, "accuracy_m": 20,
        })
        self.assertEqual(codigo, 400)
        self.assertIn("consentimiento", cuerpo["error"])
        self.assertEqual(self.llamadas_de("/api/v1/visitors/location"), [])

    def test_coordenadas_invalidas(self):
        for datos in (
            {"consent": True, "latitude": 95, "longitude": -87.4},
            {"consent": True, "latitude": 20.1, "longitude": -200},
            {"consent": True, "latitude": "mucho", "longitude": -87.4},
            {"consent": True, "latitude": True, "longitude": -87.4},
        ):
            codigo, cuerpo, _ = pedir(self.base + "/api/ubicacion", datos)
            self.assertEqual(codigo, 400, repr(datos))
        self.assertEqual(self.llamadas_de("/api/v1/visitors/location"), [])

    def test_la_posicion_se_guarda_con_consentimiento(self):
        codigo, cuerpo, cookies = pedir(self.base + "/api/ubicacion", {
            "consent": True, "latitude": 20.12, "longitude": -87.45, "accuracy_m": 25,
        })
        self.assertEqual(codigo, 200, cuerpo)
        self.assertTrue(cuerpo["ok"])
        llamadas = self.llamadas_de("/api/v1/visitors/location")
        self.assertEqual(len(llamadas), 1)
        llamada = llamadas[0]
        self.assertEqual(llamada["clave"], CLAVE)
        self.assertTrue(llamada["datos"]["consent"])
        self.assertAlmostEqual(llamada["datos"]["latitude"], 20.12)
        self.assertAlmostEqual(llamada["datos"]["longitude"], -87.45)
        self.assertAlmostEqual(llamada["datos"]["accuracy_m"], 25)
        # El visitante es un código, no un dato de la persona.
        self.assertRegex(llamada["datos"]["visitor_id"], r"^[A-Za-z0-9._:-]{8,128}$")
        # Y el navegador recibe la cookie que lo mantiene en el mapa.
        self.assertTrue(any(c.startswith("nefi_visitante=") for c in cookies), cookies)

    def test_el_tunel_no_cuenta_como_este_equipo(self):
        # Las peticiones del túnel de Cloudflare entran desde 127.0.0.1, pero
        # no son de este equipo: sin sesión de calarcon no se ven los puntos.
        codigo, cuerpo, _ = pedir(self.base + "/api/ubicaciones",
                                  cabeceras={"CF-Ray": "8a1b2c3d4e5f6789-NUEVA"})
        self.assertEqual(codigo, 401)
        self.assertIn("error", cuerpo)

    def test_el_visitante_es_el_mismo_entre_llamadas(self):
        primera = pedir(self.base + "/api/ubicacion", {
            "consent": True, "latitude": 20.12, "longitude": -87.45, "accuracy_m": 25,
        })
        cookie = next(c.split(";")[0] for c in primera[2] if c.startswith("nefi_visitante="))
        pedir(self.base + "/api/ubicacion", {
            "consent": True, "latitude": 21.0, "longitude": -88.0, "accuracy_m": 25,
        }, cookie=cookie)
        llamadas = self.llamadas_de("/api/v1/visitors/location")
        self.assertEqual(len(llamadas), 2)
        self.assertEqual(llamadas[0]["datos"]["visitor_id"], llamadas[1]["datos"]["visitor_id"])

    def test_los_puntos_solo_los_ve_la_cuenta_administradora(self):
        # Desde este equipo los puntos se ven sin token, como las estadísticas.
        codigo, cuerpo, _ = pedir(self.base + "/api/ubicaciones")
        self.assertEqual(codigo, 200, cuerpo)
        self.assertEqual(cuerpo["count"], 1)
        self.assertEqual(cuerpo["visitantes"][0]["source"], "gps")
        self.assertEqual(self.llamadas_de("/api/v1/visitors")[0]["clave"], CLAVE)

    def test_desde_otra_maquina_hace_falta_la_sesion_administradora(self):
        otra = ip_local()
        if not otra:
            self.skipTest("Este equipo no tiene una dirección de red")
        puerto = self.servidor_otro(otra)
        base = "http://%s:%d" % (otra, puerto)
        try:
            codigo, cuerpo, _ = pedir(base + "/api/ubicaciones")
            self.assertEqual(codigo, 401)
            self.assertIn("error", cuerpo)

            codigo, cuerpo, _ = pedir(base + "/api/registro", {
                "usuario": "nefi", "salt": "s" * 24, "iteraciones": 600000, "huella": "a" * 44,
            })
            self.assertEqual(codigo, 200, cuerpo)
            codigo, cuerpo, _ = pedir(base + "/api/ubicaciones", token=cuerpo["token"])
            self.assertEqual(codigo, 403)
            self.assertIn("calarcon", cuerpo["error"])

            codigo, cuerpo, _ = pedir(base + "/api/registro", {
                "usuario": "calarcon", "salt": "s" * 24, "iteraciones": 600000, "huella": "b" * 44,
            })
            self.assertEqual(codigo, 200, cuerpo)
            codigo, cuerpo, _ = pedir(base + "/api/ubicaciones", token=cuerpo["token"])
            self.assertEqual(codigo, 200, cuerpo)
            self.assertEqual(cuerpo["count"], 1)
        finally:
            self.servidor_lejos.terminate()
            self.servidor_lejos.wait(timeout=10)


    def test_una_visita_nueva_se_geolocaliza_por_ip(self):
        codigo, _, _ = pedir(self.base + "/api/visita", {
            "sesion": "sesion-de-prueba-0001", "evento": "inicio", "capitulo": 1,
        }, cabeceras={"CF-Connecting-IP": "8.8.8.8"})
        self.assertEqual(codigo, 204)
        llamadas = self.esperar("/api/v1/visitors/ip")
        self.assertEqual(len(llamadas), 1)
        self.assertEqual(llamadas[0]["datos"]["ip"], "8.8.8.8")
        self.assertEqual(llamadas[0]["clave"], CLAVE)

    def test_las_ips_locales_no_se_geolocalizan(self):
        codigo, _, _ = pedir(self.base + "/api/visita", {
            "sesion": "sesion-de-prueba-0002", "evento": "inicio", "capitulo": 1,
        }, cabeceras={"CF-Connecting-IP": "192.168.1.5"})
        self.assertEqual(codigo, 204)
        time.sleep(0.5)
        self.assertEqual(self.llamadas_de("/api/v1/visitors/ip"), [])

    def test_una_visita_repetida_no_geolocaliza_dos_veces(self):
        cuerpo = {"sesion": "sesion-de-prueba-0003", "evento": "inicio", "capitulo": 1}
        pedir(self.base + "/api/visita", cuerpo, cabeceras={"CF-Connecting-IP": "1.1.1.1"})
        self.assertEqual(len(self.esperar("/api/v1/visitors/ip")), 1)
        GeoFalso.llamadas = []
        pedir(self.base + "/api/visita", {"sesion": "sesion-de-prueba-0003", "evento": "latido", "capitulo": 1},
              cabeceras={"CF-Connecting-IP": "1.1.1.1"})
        time.sleep(0.5)
        self.assertEqual(self.llamadas_de("/api/v1/visitors/ip"), [])


class PruebasSinGeolocalizador(unittest.TestCase):
    """Sin clave de proyecto el servidor lo dice, en vez de fallar callado."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.puerto = puerto_libre()
        entorno = dict(os.environ)
        entorno.update({
            "GEO_URL": "http://127.0.0.1:%d" % puerto_libre(),
            "GEO_KEY": "",
            "NEFI_VISITAS": os.path.join(self.tmp.name, "visitas.json"),
            "NEFI_NUBE": os.path.join(self.tmp.name, "nube_local.json"),
        })
        self.servidor = subprocess.Popen(
            [sys.executable, SERVIDOR, str(self.puerto), "127.0.0.1"],
            env=entorno, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        self.base = "http://127.0.0.1:%d" % self.puerto
        for _ in range(100):
            try:
                with socket.create_connection(("127.0.0.1", self.puerto), timeout=0.5):
                    break
            except OSError:
                time.sleep(0.1)
        else:
            raise RuntimeError("El servidor no arrancó")

    def tearDown(self):
        self.servidor.terminate()
        try:
            self.servidor.wait(timeout=10)
        except subprocess.TimeoutExpired:
            self.servidor.kill()
        self.tmp.cleanup()

    def test_avisa_que_no_hay_geolocalizador(self):
        codigo, cuerpo, _ = pedir(self.base + "/api/ubicacion", {
            "consent": True, "latitude": 20.12, "longitude": -87.45, "accuracy_m": 25,
        })
        self.assertEqual(codigo, 503)
        self.assertIn("geolocalizador", cuerpo["error"].lower())


if __name__ == "__main__":
    unittest.main(verbosity=2)
