"""Cliente del servicio de geolocalización.

Habla con la aplicación que vive en ../geolocalizador (FastAPI) para guardar
las visitas por IP y las posiciones que los jugadores comparten a mano. El
servicio guarda los puntos y los sirve en su propio panel; este cliente solo
manda y consulta.

De dónde sale la dirección y la clave:
  GEO_URL   la dirección del servicio (por defecto http://127.0.0.1:8098)
  GEO_KEY   la clave del proyecto. Si no está en el entorno, se lee la que se
            guardó al registrar el proyecto (../geolocalizador/data/<proyecto>.key)

Si el servicio no está en marcha o la clave no vale, no se rompe el juego: la
petición se avisa en el último_error y se sigue como si nada.
"""
import json
import os
import urllib.error
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUTA_CLAVE = os.path.join(os.path.dirname(RAIZ), "geolocalizador", "data", "nefi-rpg.key")
URL_POR_DEFECTO = "http://127.0.0.1:8098"
TIMEOUT = 6


def leer_clave():
    """La clave del proyecto: la del entorno o la del archivo.

    Si GEO_KEY está puesta en el entorno, manda ella (aunque esté vacía: así
    se puede apagar el geolocalizador sin borrar el archivo).
    """
    if "GEO_KEY" in os.environ:
        return os.environ["GEO_KEY"].strip()
    try:
        with open(RUTA_CLAVE, "r", encoding="utf-8") as archivo:
            return archivo.read().strip()
    except OSError:
        return ""


class Geo:
    """Cliente del servicio de geolocalización."""

    def __init__(self, url=None, clave=None):
        self.url = (url or os.environ.get("GEO_URL") or URL_POR_DEFECTO).rstrip("/")
        self.clave = (leer_clave() if clave is None else clave).strip()
        self.ultimo_error = ""

    def configurado(self):
        """True si hay clave de proyecto para hablar con el servicio."""
        return bool(self.clave)

    def _pedir(self, ruta, datos=None):
        """Pide al servicio. Devuelve los datos, o None si algo falla."""
        self.ultimo_error = ""
        if not self.clave:
            self.ultimo_error = "El geolocalizador no tiene clave de proyecto."
            return None
        cabeceras = {"X-API-Key": self.clave, "Accept": "application/json"}
        cuerpo = None
        metodo = "GET"
        if datos is not None:
            cuerpo = json.dumps(datos).encode("utf-8")
            cabeceras["Content-Type"] = "application/json"
            metodo = "POST"
        peticion = urllib.request.Request(
            self.url + ruta, data=cuerpo, headers=cabeceras, method=metodo
        )
        try:
            with urllib.request.urlopen(peticion, timeout=TIMEOUT) as respuesta:
                return json.loads(respuesta.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            detalle = ""
            try:
                leido = json.loads(error.read().decode("utf-8"))
                detalle = str(leido.get("error", ""))
            except Exception:
                detalle = ""
            self.ultimo_error = detalle or (
                "El geolocalizador respondió con un error (%d)." % error.code
            )
            return None
        except (urllib.error.URLError, OSError, ValueError):
            self.ultimo_error = "No se pudo contactar con el geolocalizador."
            return None

    def registrar_ip(self, visitante, ip):
        """Guarda la visita de una IP. True si el servicio la aceptó."""
        datos = self._pedir("/api/v1/visitors/ip", {
            "visitor_id": visitante,
            "ip": ip,
        })
        return bool(datos and datos.get("ok"))

    def registrar_gps(self, visitante, latitud, longitud, precision):
        """Guarda la posición que el jugador compartió. True si se aceptó."""
        datos = self._pedir("/api/v1/visitors/location", {
            "visitor_id": visitante,
            "consent": True,
            "latitude": latitud,
            "longitude": longitud,
            "accuracy_m": precision,
        })
        return bool(datos and datos.get("ok"))

    def visitantes(self, limite=500):
        """Los puntos guardados: cada uno con su lugar y su origen."""
        datos = self._pedir("/api/v1/visitors?limit=%d" % max(1, min(1000, int(limite))))
        if not datos or not isinstance(datos.get("visitors"), list):
            return []
        return datos["visitors"]
