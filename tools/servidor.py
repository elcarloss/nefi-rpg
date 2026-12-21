#!/usr/bin/env python3
"""Servidor del juego, sin caché, con registro de visitas.

Uso: python3 tools/servidor.py [puerto] [ip]

Escucha siempre en 127.0.0.1 (esta computadora) y, además, en la IP privada
de la red local, para que otros equipos puedan jugar. Si se pasa una IP, se
escucha en ella en lugar de la privada; con 0.0.0.0, en todas las interfaces.

La IP del visitante se toma de la cabecera CF-Connecting-IP que pone Cloudflare
cuando la petición llega desde un proxy de confianza: por el túnel, la IP del
socket es la de cloudflared y no la del jugador. Ver REDES_PROXY.

En las visitas solo se reporta una IPv4: si el visitante llega con IPv6 se
guarda la etiqueta "IPv6", y su dirección real queda aparte, en "origen", solo
para contar visitantes y aplicar los topes por equipo.

Rutas propias:
  POST /api/visita    registra el inicio, los latidos y el fin de una visita
  GET  /estadisticas  panel de visitas (solo desde esta computadora)
  POST /api/borrar    vacía las estadísticas (solo desde esta computadora)
  POST /api/ubicacion      guarda la posición que el jugador comparte a mano
  GET  /api/ubicaciones    los puntos del mapa (solo la sesión de calarcon)

Y la API de las cuentas, que es el espejo local de la del Worker de
Cloudflare (nube/src/index.js):
  POST   /api/registro          crea la cuenta y abre la sesión
  GET    /api/usuario/<nombre>  la sal pública del usuario
  POST   /api/sesion             entra con la huella de la clave
  GET    /api/progreso           la partida cifrada del usuario
  POST   /api/progreso           guarda la partida cifrada
  DELETE /api/progreso           borra la partida del usuario
  GET    /api/estadisticas       las estadísticas del juego (solo la sesión de calarcon)

Las visitas se guardan en visitas.json y las cuentas en nube_local.json, en la
raíz del proyecto. Esos archivos contienen datos de este equipo: no se sirven
por HTTP ni se versionan. Las pruebas usan otras rutas, con las variables
NEFI_VISITAS y NEFI_NUBE.
"""
import html
import hashlib
import http.server
import ipaddress
import json
import math
import os
import re
import secrets
import signal
import socket
import sys
import threading
import time
from functools import partial
from urllib.parse import unquote, urlsplit

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geolocalizador

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCHIVO_VISITAS = os.environ.get("NEFI_VISITAS", os.path.join(RAIZ, "visitas.json"))
ARCHIVO_NUBE = os.environ.get("NEFI_NUBE", os.path.join(RAIZ, "nube_local.json"))

LATIDO_MAX = 60      # segundos que se suman como máximo entre dos avisos
CUERPO_MAX = 4096    # bytes máximos que se aceptan en un POST
CUERPO_PARTIDA = 300000  # la partida cifrada es mas grande que una visita
SESIONES_RECIENTES = 100
ID_SESION = re.compile(r"^[A-Za-z0-9_-]{8,64}$")
# El identificador del visitante en el geolocalizador: un código al azar, sin
# datos personales, que el navegador conserva en una cookie.
ID_VISITANTE = re.compile(r"^[A-Za-z0-9._:-]{8,128}$")
COOKIE_VISITANTE = "nefi_visitante"
EVENTOS = ("inicio", "latido", "pausa", "vuelve", "fin")
LOCALES = ("127.0.0.1", "::1")
ADMIN = "calarcon"   # el único usuario que puede ver las estadísticas
AGENTE_MAX = 120
# Lo que se guarda y se muestra en lugar de una dirección IPv6.
ETIQUETA_IPV6 = "IPv6"

# Cuando el juego se publica por el túnel de Cloudflare, la conexión no llega
# desde el visitante sino desde cloudflared: la IP del socket es siempre la
# misma. Cloudflare manda la IP real del visitante en la cabecera
# CF-Connecting-IP, y solo se cree si la petición viene de un proxy de
# confianza: loopback y la red de Docker donde suele correr cloudflared. Si se
# creyera siempre, cualquier equipo de la red podría inventarse una IP para
# ensuciar las estadísticas o saltarse los topes por equipo.
# La lista se cambia con la variable NEFI_PROXY_IPS (redes separadas por comas).
def _redes_proxy():
    redes = []
    for texto in os.environ.get("NEFI_PROXY_IPS", "127.0.0.0/8,::1/128,172.17.0.0/16").split(","):
        texto = texto.strip()
        if not texto:
            continue
        try:
            redes.append(ipaddress.ip_network(texto, strict=False))
        except ValueError:
            print("NEFI_PROXY_IPS: se ignora %r, no es una red válida" % texto,
                  file=sys.stderr, flush=True)
    return tuple(redes)


REDES_PROXY = _redes_proxy()


def _direccion(ip):
    """La IP como objeto de ipaddress, o None si no es una IP válida.

    Una IPv4 mapeada en IPv6 (::ffff:127.0.0.1) se devuelve como IPv4.
    """
    try:
        direccion = ipaddress.ip_address(str(ip).strip())
    except ValueError:
        return None
    if direccion.version == 6 and direccion.ipv4_mapped:
        return direccion.ipv4_mapped
    return direccion


def ip_de_proxy(ip):
    """True si la conexión viene de un proxy de confianza (ver REDES_PROXY)."""
    direccion = _direccion(ip)
    return direccion is not None and any(direccion in red for red in REDES_PROXY)


def ip_valida(texto):
    """La IP en forma normalizada, o None si el texto no es una IP."""
    direccion = _direccion(texto)
    return None if direccion is None else str(direccion)


def ip_para_reporte(ip):
    """La IP que se guarda y se muestra en las visitas: solo IPv4.

    Las direcciones IPv6 no sirven para geolocalizar, así que en su lugar se
guarda la etiqueta ETIQUETA_IPV6. La dirección real se guarda aparte, en
"origen", solo para contar visitantes y aplicar los topes por equipo.
    """
    direccion = _direccion(ip)
    if direccion is None:
        return ""
    return str(direccion) if direccion.version == 4 else ETIQUETA_IPV6


def ip_es_privada(ip):
    """True si la IP es de la red local (privada o loopback)."""
    direccion = _direccion(ip)
    return direccion is not None and (direccion.is_private or direccion.is_loopback)


def ip_global(ip):
    """True si la IP es pública: la única que se puede geolocalizar."""
    direccion = _direccion(ip)
    if direccion is None:
        return False
    if direccion.is_private or direccion.is_loopback or direccion.is_link_local:
        return False
    if direccion.is_multicast or direccion.is_reserved or direccion.is_unspecified:
        return False
    return bool(direccion.is_global)


def avisar_geo(geo, visitante, ip):
    """Manda una visita nueva al geolocalizador, sin esperar a respuesta.

    Las IPs locales y privadas no se mandan: no se pueden geolocalizar. La
    petición va en un hilo aparte para que el juego no espere.
    """
    if geo is None or not ip_global(ip):
        return False
    threading.Thread(target=geo.registrar_ip, args=(visitante, ip), daemon=True).start()
    return True


# Los mismos topes y las mismas formas que el Worker (nube/src/index.js), para
# que lo que se prueba en local sea lo que pasa en la nube.
CUENTAS_POR_DIA = 200
CUENTAS_POR_EQUIPO = 5
FALLIDOS_POR_EQUIPO = 30
VISITAS_POR_EQUIPO = 2000
UBICACIONES_POR_EQUIPO = 50
SAL_RE = re.compile(r"^[A-Za-z0-9+/=]{20,40}$")
HUELLA_RE = re.compile(r"^[A-Za-z0-9+/=]{40,60}$")


def ip_privada():
    """IP de la red local: la que se usaría para salir a internet.

    Conectar un socket UDP no envía nada; solo hace que el sistema elija la
    ruta y devuelva la IP de origen.
    """
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("1.1.1.1", 80))
        ip = s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()
    return None if ip.startswith("127.") else ip


class Nube:
    """Cuentas y partidas: el espejo local de la API del Worker de Cloudflare.

    Guarda lo mismo que el KV: la ficha del usuario con su huella y la
    partida ya cifrada. Sirve para probar el juego en este equipo sin
    desplegar nada en internet.
    """

    def __init__(self, archivo):
        self.archivo = archivo
        self.bloqueo = threading.Lock()
        self.datos = {"usuarios": {}, "sesiones": {}, "progresos": {}, "contadores": {}}
        self._cargar()

    def _cargar(self):
        try:
            with open(self.archivo, "r", encoding="utf-8") as f:
                datos = json.load(f)
        except (OSError, ValueError):
            return
        if not isinstance(datos, dict):
            return
        for seccion in ("usuarios", "sesiones", "progresos", "contadores"):
            if isinstance(datos.get(seccion), dict):
                self.datos[seccion] = datos[seccion]

    def _guardar(self):
        try:
            with open(self.archivo, "w", encoding="utf-8") as f:
                json.dump(self.datos, f, ensure_ascii=False, indent=1)
        except OSError:
            pass

    # Los contadores van en el mismo archivo: mimic los que lleva el KV.

    def contador(self, clave):
        with self.bloqueo:
            try:
                return int(self.datos["contadores"].get(clave, 0) or 0)
            except (TypeError, ValueError):
                return 0

    def sumar_contador(self, clave):
        with self.bloqueo:
            # El valor se lee aqui dentro y no con contador(): el candado no
            # se puede tomar dos veces en el mismo hilo.
            try:
                total = int(self.datos["contadores"].get(clave, 0) or 0) + 1
            except (TypeError, ValueError):
                total = 1
            self.datos["contadores"][clave] = total
            self._guardar()
            return total

    def intento_fallido(self, ip, dia):
        """Un intento que no sale bien: un nombre repetido, una clave mala."""
        return self.sumar_contador("fi:%s:%s" % (ip, dia)) > FALLIDOS_POR_EQUIPO

    def registrar(self, usuario, salt, iteraciones, huella):
        with self.bloqueo:
            if usuario in self.datos["usuarios"]:
                return None, "Ese usuario ya existe"
            self.datos["usuarios"][usuario] = {
                "nombre": usuario,
                "salt": salt,
                "iteraciones": iteraciones,
                "huella": huella,
                "creado": time.time(),
            }
            self._guardar()
        return self.crear_sesion(usuario), None

    def usuario(self, nombre):
        with self.bloqueo:
            ficha = self.datos["usuarios"].get(nombre)
        return dict(ficha) if ficha else None

    def usuarios(self):
        # La lista de cuentas: nombre y fecha de alta (en segundos).
        with self.bloqueo:
            return [
                {"nombre": nombre, "creado": ficha.get("creado") or 0}
                for nombre, ficha in self.datos["usuarios"].items()
            ]

    def crear_sesion(self, usuario):
        token = secrets.token_hex(24)
        expira = time.time() + 30 * 86400
        with self.bloqueo:
            self.datos["sesiones"][token] = {"usuario": usuario, "expira": expira}
            self._guardar()
        return {"token": token, "expira": expira * 1000}

    def sesion(self, token):
        with self.bloqueo:
            sesion = self.datos["sesiones"].get(token)
            if not sesion:
                return None
            if sesion["expira"] < time.time():
                del self.datos["sesiones"][token]
                return None
            return sesion["usuario"]

    def progreso(self, usuario):
        with self.bloqueo:
            dato = self.datos["progresos"].get(usuario)
        return dict(dato) if dato else None

    def guardar_progreso(self, usuario, iv, datos, actualizado):
        with self.bloqueo:
            self.datos["progresos"][usuario] = {
                "iv": iv,
                "datos": datos,
                "actualizado": actualizado,
            }
            self._guardar()

    def borrar_progreso(self, usuario):
        with self.bloqueo:
            self.datos["progresos"].pop(usuario, None)
            self._guardar()


class Visitas:
    """Sesiones de visita: en memoria y guardadas en visitas.json."""

    def __init__(self, archivo):
        self.archivo = archivo
        self.temporal = os.path.join(os.path.dirname(archivo), "." + os.path.basename(archivo) + ".tmp")
        self.bloqueo = threading.Lock()
        self.sucio = False
        self.sesiones = {}
        self.pendientes = set()
        self._cargar()

    def _cargar(self):
        try:
            with open(self.archivo, "r", encoding="utf-8") as f:
                datos = json.load(f)
        except (OSError, ValueError):
            return
        if not isinstance(datos, dict) or not isinstance(datos.get("sesiones"), dict):
            return
        # Las visitas guardadas antes de reportar solo IPv4 se convierten al
        # cargarlas: la dirección real pasa a "origen" y "ip" queda como la
        # IPv4 o como la etiqueta. Si algo cambió, el archivo se vuelve a
        # escribir en el siguiente guardado.
        cambio = False
        for sesion, s in datos["sesiones"].items():
            if not isinstance(sesion, str) or not ID_SESION.match(sesion) or not isinstance(s, dict):
                continue
            try:
                limpia = self._limpia(s)
            except (TypeError, ValueError, OverflowError):
                continue
            if "origen" not in s or limpia["ip"] != s.get("ip"):
                cambio = True
            self.sesiones[sesion] = limpia
        self.sucio = cambio

    @staticmethod
    def _limpia(s):
        """Devuelve la sesión con solo los campos que usa el panel."""
        def numero(valor):
            if isinstance(valor, bool) or not isinstance(valor, (int, float)):
                return 0
            return valor
        # "origen" es la dirección real (IPv4 o IPv6) y "ip" lo que se reporta.
        # Las visitas viejas no tienen "origen": su "ip" era la dirección real.
        origen = str(s.get("origen") or s.get("ip", ""))[:45]
        origen = ip_valida(origen) or origen
        return {
            "ip": ip_para_reporte(origen),
            "origen": origen,
            "equipo": str(s.get("equipo", ""))[:120],
            "agente": str(s.get("agente", ""))[:300],
            "inicio": numero(s.get("inicio")),
            "ultimo": numero(s.get("ultimo")),
            "activo": numero(s.get("activo")),
            "capitulo": int(numero(s.get("capitulo"))),
            "usuario": str(s.get("usuario", ""))[:32],
            "pais": str(s.get("pais", ""))[:2],
        }

    def registrar(self, sesion, ip, agente, evento, capitulo, visible, usuario="", pais=""):
        """Crea la sesión o la actualiza. Devuelve True si es nueva.

        ip es la dirección real del visitante: se guarda en "origen" y lo que
        se reporta es su IPv4, o la etiqueta si es IPv6.
        """
        ahora = time.time()
        with self.bloqueo:
            s = self.sesiones.get(sesion)
            nueva = s is None
            if nueva:
                s = {
                    "ip": ip_para_reporte(ip),
                    "origen": ip,
                    "equipo": "",
                    "agente": agente[:300],
                    "inicio": ahora,
                    "ultimo": ahora,
                    "activo": 0,
                    "capitulo": 0,
                    "usuario": usuario,
                    "pais": pais,
                }
                self.sesiones[sesion] = s
            else:
                # El tiempo se cuenta entre avisos, con un tope: si el jugador
                # se ausentó, no se le suma toda la ausencia.
                hueco = max(ahora - s["ultimo"], 0)
                if evento in ("latido", "fin") and visible:
                    s["activo"] += min(hueco, LATIDO_MAX)
                s["ultimo"] = ahora
                # La IP y el país se actualizan en cada aviso: un móvil puede
                # cambiar de red a mitad de la partida.
                s["ip"] = ip_para_reporte(ip)
                s["origen"] = ip
                if pais:
                    s["pais"] = pais
                # Sin sesión no se borra el usuario que ya había: el jugador
                # puede haber salido de su cuenta a mitad de la partida.
                if usuario:
                    s["usuario"] = usuario
            if capitulo > s["capitulo"]:
                s["capitulo"] = capitulo
            self.sucio = True
            # Solo se busca el nombre de los equipos de la red local: una IP
            # pública no tiene nombre que mostrar, y la consulta se la haría al
            # DNS del proveedor con la IP del visitante.
            if not s["equipo"] and ip not in self.pendientes and ip_es_privada(ip):
                self.pendientes.add(ip)
                threading.Thread(target=self._resolver, args=(ip,), daemon=True).start()
        return nueva

    def _resolver(self, ip):
        """Busca el nombre del equipo en la red (DNS inverso), sin bloquear."""
        try:
            nombre = socket.gethostbyaddr(ip)[0]
        except OSError:
            return
        with self.bloqueo:
            for s in self.sesiones.values():
                if s["origen"] == ip and not s["equipo"]:
                    s["equipo"] = nombre[:120]
            self.sucio = True

    def guardar(self):
        """Escribe el archivo de forma atómica, y solo si algo cambió."""
        with self.bloqueo:
            if not self.sucio:
                return
            datos = {"version": 1, "sesiones": self.sesiones}
            self.sucio = False
        try:
            with open(self.temporal, "w", encoding="utf-8") as f:
                json.dump(datos, f, ensure_ascii=False)
            os.chmod(self.temporal, 0o600)
            os.replace(self.temporal, self.archivo)
        except OSError as e:
            print("No se pudieron guardar las visitas: %s" % e, file=sys.stderr, flush=True)
            with self.bloqueo:
                self.sucio = True

    def listar(self):
        with self.bloqueo:
            return [dict(s) for s in self.sesiones.values()]

    def borrar(self):
        with self.bloqueo:
            self.sesiones.clear()
            self.sucio = True
        self.guardar()

    def hilo_guardado(self):
        while True:
            time.sleep(5)
            self.guardar()


# ---------- Panel de estadísticas ----------

def duracion(segundos):
    s = int(max(segundos, 0))
    h, resto = divmod(s, 3600)
    m, s = divmod(resto, 60)
    if h:
        return "%d h %02d min" % (h, m)
    if m:
        return "%d min %02d s" % (m, s)
    return "%d s" % s


def fecha(marca):
    if not marca:
        return "—"
    return time.strftime("%d/%m/%Y %H:%M", time.localtime(marca))


# Un número de los datos guardados: lo que no sea número finito vale 0.
def numero(valor):
    if isinstance(valor, bool) or not isinstance(valor, (int, float)) or not math.isfinite(valor):
        return 0
    return valor if valor > 0 else 0


def decimal(valor):
    """Un número de los que llegan: None si no es un número de verdad."""
    if isinstance(valor, bool) or not isinstance(valor, (int, float)):
        return None
    if not math.isfinite(valor):
        return None
    return float(valor)


# Una visita con las mismas unidades que manda el Worker: milisegundos y segundos.
def visita_de(s):
    return {
        "inicio": int(round(numero(s.get("inicio")) * 1000)),
        "ultimo": int(round(numero(s.get("ultimo")) * 1000)),
        "tiempo": int(round(numero(s.get("activo")))),
        "capitulo": int(numero(s.get("capitulo"))),
        "ip": str(s.get("ip", ""))[:45],
        "pais": str(s.get("pais", ""))[:2],
        "usuario": str(s.get("usuario", ""))[:32],
        "agente": str(s.get("agente", ""))[:AGENTE_MAX],
    }


# El resumen, las filas por usuario, las filas por IP y las sesiones recientes.
# Es el mismo cálculo que hace el Worker (nube/src/index.js), para que el panel
# del juego vea los mismos datos con un servidor o con el otro.
def resumir_visitas(sesiones, registrados):
    visitas = [visita_de(s) for s in sesiones]
    ips = {}
    por_usuario = {}
    tiempo = 0
    for v in visitas:
        tiempo += v["tiempo"]
        ip = v["ip"] or "desconocida"
        fila = ips.get(ip)
        if fila is None:
            fila = ips[ip] = {
                "ip": ip,
                "pais": "",
                "agente": "",
                "visitas": 0,
                "tiempo": 0,
                "ultimo": 0,
                "usuarios": [],
            }
        fila["visitas"] += 1
        fila["tiempo"] += v["tiempo"]
        if v["ultimo"] >= fila["ultimo"]:
            fila["ultimo"] = v["ultimo"]
            if v["agente"]:
                fila["agente"] = v["agente"]
        if v["pais"] and not fila["pais"]:
            fila["pais"] = v["pais"]
        usuario = v["usuario"]
        if not usuario:
            continue
        if usuario not in fila["usuarios"]:
            fila["usuarios"].append(usuario)
        u = por_usuario.get(usuario)
        if u is None:
            u = por_usuario[usuario] = {
                "nombre": usuario,
                "creado": 0,
                "visitas": 0,
                "tiempo": 0,
                "ultimo": 0,
                "ips": [],
            }
        u["visitas"] += 1
        u["tiempo"] += v["tiempo"]
        u["ultimo"] = max(u["ultimo"], v["ultimo"])
        if ip not in u["ips"]:
            u["ips"].append(ip)

    usuarios = []
    vistos = set()
    for r in registrados:
        vistos.add(r["nombre"])
        u = dict(por_usuario.get(r["nombre"]) or {"visitas": 0, "tiempo": 0, "ultimo": 0, "ips": []})
        u["nombre"] = r["nombre"]
        u["creado"] = int(round(numero(r.get("creado")) * 1000))
        usuarios.append(u)
    # Un usuario que aparece en las visitas y no en la lista también se cuenta.
    for nombre, u in por_usuario.items():
        if nombre not in vistos:
            usuarios.append(u)

    usuarios.sort(key=lambda u: (-u["ultimo"], u["nombre"]))
    # Un geolocalizador por IP se engancharía aquí: cada fila ya trae la
    # dirección y el país; bastaría con añadirle ciudad, latitud y longitud.
    lista_ips = sorted(ips.values(), key=lambda f: -f["ultimo"])
    recientes = sorted(visitas, key=lambda v: -v["inicio"])[:SESIONES_RECIENTES]
    return {
        "resumen": {
            "visitas": len(visitas),
            "visitantes": len(ips),
            "usuarios": len(usuarios),
            "tiempo": tiempo,
            "media": int(round(tiempo / len(visitas))) if visitas else 0,
        },
        "usuarios": usuarios,
        "ips": lista_ips,
        "sesiones": recientes,
    }


def navegador(agente):
    """Nombre corto del navegador y del sistema, a partir del User-Agent."""
    a = agente or ""

    def version(patron):
        m = re.search(patron, a)
        return m.group(1) if m else ""

    if "Edg/" in a:
        nombre = "Edge " + version(r"Edg/(\d+)")
    elif "OPR/" in a:
        nombre = "Opera " + version(r"OPR/(\d+)")
    elif "Firefox/" in a or "FxiOS/" in a:
        nombre = "Firefox " + (version(r"Firefox/(\d+)") or version(r"FxiOS/(\d+)"))
    elif "Chrome/" in a or "CriOS/" in a:
        nombre = "Chrome " + (version(r"Chrome/(\d+)") or version(r"CriOS/(\d+)"))
    elif "Safari/" in a and "Version/" in a:
        nombre = "Safari " + version(r"Version/(\d+)")
    else:
        nombre = "Otro" if a else "—"

    if "Windows" in a:
        sistema = "Windows"
    elif "Android" in a:
        sistema = "Android"
    elif "iPhone" in a or "iPad" in a:
        sistema = "iOS"
    elif "Mac OS X" in a:
        sistema = "macOS"
    elif "CrOS" in a:
        sistema = "Chrome OS"
    elif "Linux" in a:
        sistema = "Linux"
    else:
        sistema = ""
    return (nombre + " · " + sistema).strip(" ·")


def pagina_estadisticas(sesiones, borradas=False):
    """HTML del panel: resumen, visitantes y sesiones recientes."""
    e = html.escape
    visitantes = {}
    for s in sesiones:
        # Se agrupa por la dirección real ("origen") y no por la IP reportada:
        # así los visitantes que llegan con IPv6 no cuentan todos como uno.
        origen = s.get("origen") or s["ip"]
        v = visitantes.get(origen)
        if v is None:
            v = visitantes[origen] = {
                "ip": s["ip"],
                "origen": origen,
                "equipo": s["equipo"],
                "agente": s["agente"],
                "visitas": 0,
                "activo": 0,
                "ultimo": s["ultimo"],
                "capitulo": s["capitulo"],
            }
        v["visitas"] += 1
        v["activo"] += s["activo"]
        v["capitulo"] = max(v["capitulo"], s["capitulo"])
        if not v["equipo"] and s["equipo"]:
            v["equipo"] = s["equipo"]
        if s["ultimo"] >= v["ultimo"]:
            v["ultimo"] = s["ultimo"]
            v["agente"] = s["agente"]

    total = sum(v["activo"] for v in visitantes.values())
    media = total / len(sesiones) if sesiones else 0
    ordenados = sorted(visitantes.values(), key=lambda v: v["ultimo"], reverse=True)
    recientes = sorted(sesiones, key=lambda s: s["inicio"], reverse=True)[:SESIONES_RECIENTES]

    def equipo_de(v):
        if v["equipo"]:
            return v["equipo"]
        return "esta computadora" if v["origen"] in LOCALES else "—"

    def capitulo_de(n):
        return str(n) if n else "—"

    filas_visitantes = "".join(
        f"<tr><td>{e(equipo_de(v))}</td><td>{e(v['ip'])}</td>"
        f"<td title=\"{e(v['agente'])}\">{e(navegador(v['agente']))}</td>"
        f"<td class=\"num\">{v['visitas']}</td>"
        f"<td class=\"num\">{e(duracion(v['activo']))}</td>"
        f"<td class=\"num\">{capitulo_de(v['capitulo'])}</td>"
        f"<td class=\"num\">{e(fecha(v['ultimo']))}</td></tr>"
        for v in ordenados
    ) or '<tr><td class="vacio" colspan="7">Todavía no hay visitas registradas.</td></tr>'

    filas_sesiones = "".join(
        f"<tr><td>{e(fecha(s['inicio']))}</td>"
        f"<td class=\"num\">{e(duracion(s['activo']))}</td>"
        f"<td class=\"num\">{capitulo_de(s['capitulo'])}</td>"
        f"<td>{e(s['equipo'] or s['ip'])}</td>"
        f"<td>{e(navegador(s['agente']))}</td></tr>"
        for s in recientes
    ) or '<tr><td class="vacio" colspan="5">Todavía no hay visitas registradas.</td></tr>'

    aviso = '<p class="aviso">Estadísticas borradas.</p>' if borradas else ""

    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Estadísticas de visitas — El viaje de Nefi</title>
<style>
:root {{ --oro: #e6b85c; --texto: #f6eedc; --tenue: #cbbd9f; --fondo: rgba(22, 16, 10, 0.84); }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: #0d0a07; color: var(--texto);
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif; }}
main {{ max-width: 1100px; margin: 0 auto; padding: 28px 20px 60px; }}
h1 {{ font-family: Georgia, serif; font-size: 2rem; margin: 0 0 4px; }}
h2 {{ font-size: 0.95rem; color: var(--oro); letter-spacing: 0.12em; text-transform: uppercase; margin: 30px 0 10px; }}
.sub {{ color: var(--tenue); margin: 0 0 22px; }}
.tarjetas {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }}
.tarjeta {{ background: var(--fondo); border: 1px solid rgba(230, 184, 92, 0.35); border-radius: 10px; padding: 14px 16px; }}
.tarjeta .etq {{ color: var(--tenue); font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; }}
.tarjeta .valor {{ font-size: 1.6rem; color: var(--oro); margin-top: 4px; }}
.tabla {{ overflow-x: auto; }}
table {{ width: 100%; border-collapse: collapse; background: var(--fondo);
  border: 1px solid rgba(230, 184, 92, 0.25); border-radius: 10px; }}
th, td {{ text-align: left; padding: 9px 12px; border-bottom: 1px solid rgba(230, 184, 92, 0.14);
  font-size: 0.92rem; vertical-align: top; }}
th {{ color: var(--oro); font-size: 0.78rem; letter-spacing: 0.1em; text-transform: uppercase; }}
tr:last-child td {{ border-bottom: none; }}
.num {{ text-align: right; white-space: nowrap; }}
.vacio {{ color: var(--tenue); }}
.aviso {{ background: rgba(143, 209, 158, 0.14); border: 1px solid rgba(143, 209, 158, 0.5);
  border-radius: 10px; padding: 10px 14px; margin: 0 0 18px; }}
button {{ background: var(--fondo); color: var(--texto); border: 1px solid rgba(230, 184, 92, 0.45);
  border-radius: 10px; padding: 10px 16px; font-size: 0.95rem; cursor: pointer; }}
button:hover {{ border-color: var(--oro); }}
a {{ color: var(--oro); }}
.pie {{ margin-top: 28px; display: flex; gap: 18px; align-items: center; flex-wrap: wrap; }}
.nota {{ color: var(--tenue); font-size: 0.82rem; margin-top: 14px; }}
</style>
</head>
<body>
<main>
<h1>Estadísticas de visitas</h1>
<p class="sub">El viaje de Nefi · este panel solo se ve desde la computadora donde corre el servidor</p>
{aviso}
<section class="tarjetas">
  <div class="tarjeta"><div class="etq">Visitas</div><div class="valor">{len(sesiones)}</div></div>
  <div class="tarjeta"><div class="etq">Visitantes</div><div class="valor">{len(visitantes)}</div></div>
  <div class="tarjeta"><div class="etq">Tiempo total</div><div class="valor">{e(duracion(total))}</div></div>
  <div class="tarjeta"><div class="etq">Duración media</div><div class="valor">{e(duracion(media))}</div></div>
</section>

<h2>Visitantes</h2>
<div class="tabla"><table>
<thead><tr><th>Equipo</th><th>IP</th><th>Navegador</th><th class="num">Visitas</th><th class="num">Tiempo</th><th class="num">Capítulo</th><th class="num">Última vez</th></tr></thead>
<tbody>{filas_visitantes}</tbody>
</table></div>

<h2>Sesiones recientes</h2>
<div class="tabla"><table>
<thead><tr><th>Inicio</th><th class="num">Duración</th><th class="num">Capítulo</th><th>Equipo o IP</th><th>Navegador</th></tr></thead>
<tbody>{filas_sesiones}</tbody>
</table></div>
<p class="nota">Se muestran las {SESIONES_RECIENTES} sesiones más recientes. El tiempo cuenta solo mientras la pestaña está a la vista.</p>

<div class="pie">
  <a href="/">Volver al juego</a>
  <form method="post" action="/api/borrar" onsubmit="return confirm('¿Borrar todas las estadísticas? No se puede deshacer.')">
    <button type="submit">Borrar estadísticas</button>
  </form>
</div>
</main>
</body>
</html>
"""


# ---------- Servidor HTTP ----------

class Manejador(http.server.SimpleHTTPRequestHandler):
    """Sirve el juego y sus rutas propias. No sirve archivos ocultos ni datos."""

    visitas = None
    hosts_validos = frozenset()
    geo = None
    _cookie = None

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("X-Content-Type-Options", "nosniff")
        if self._cookie:
            self.send_header("Set-Cookie", self._cookie)
        super().end_headers()

    def log_message(self, formato, *args):
        pass

    # --- utilidades ---

    def responder(self, codigo, tipo, cuerpo="", cabeceras=()):
        datos = cuerpo.encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", tipo)
        if codigo != 204:
            self.send_header("Content-Length", str(len(datos)))
        for nombre, valor in cabeceras:
            self.send_header(nombre, valor)
        self.end_headers()
        if codigo != 204 and self.command != "HEAD":
            self.wfile.write(datos)

    def texto(self, codigo, mensaje):
        self.responder(codigo, "text/plain; charset=utf-8", mensaje)

    def host_valido(self):
        """Solo se aceptan peticiones dirigidas a esta máquina.

        Así una página de internet no puede llegar al panel ni al juego
        colgando un nombre de dominio que apunte a esta IP.
        """
        host = (self.headers.get("Host") or "").strip().lower()
        if not host:
            return True
        if host.startswith("["):
            host = host.split("]")[0] + "]"
        else:
            host = host.split(":")[0]
        return host in self.hosts_validos

    def ip_cliente(self):
        """La IP de quien hizo la petición.

        Detrás del túnel de Cloudflare la conexión llega desde cloudflared, así
        que la IP del socket no dice quién es el visitante: se usa la cabecera
        CF-Connecting-IP que pone Cloudflare, y solo si la petición viene de un
        proxy de confianza (ver REDES_PROXY).

        Devuelve la dirección real, sea IPv4 o IPv6. Lo que se guarda y se
        muestra en las visitas sale de ip_para_reporte().
        """
        par = ip_valida(self.client_address[0]) or self.client_address[0]
        if not ip_de_proxy(par):
            return par
        valor = self.headers.get("CF-Connecting-IP")
        if not valor:
            # Otros proxies dejan la IP al final de X-Forwarded-For; lo que
            # venga antes lo puso el cliente y no es de fiar.
            reenviadas = self.headers.get("X-Forwarded-For") or ""
            valor = reenviadas.split(",")[-1]
        return ip_valida(valor) or par

    def es_local(self):
        return self.client_address[0] in LOCALES

    def es_local_sin_tunel(self):
        """True si la petición viene de este equipo y no del túnel de Cloudflare.

        El túnel entra desde esta misma máquina, así que por la dirección no
        se puede saber de dónde viene: se mira si trae las cabeceras que pone
        Cloudflare. Un navegador de aquí puede fingirlas, pero con eso solo se
        quita el acceso, nunca se lo da.
        """
        if self.headers.get("CF-Ray") or self.headers.get("CF-Connecting-IP"):
            return False
        return self.client_address[0] in LOCALES

    def pais_de(self):
        # El país que da Cloudflare con cada petición, si llega por el túnel.
        if self.client_address[0] not in LOCALES:
            return ""
        codigo = (self.headers.get("CF-IPCountry") or "").strip().upper()
        return codigo if re.match(r"^[A-Z]{2}$", codigo) and codigo != "XX" else ""

    def mismo_origen(self):
        """Evita que una página ajena borre las estadísticas desde el navegador."""
        sitio = self.headers.get("Sec-Fetch-Site")
        if sitio is not None and sitio != "same-origin":
            return False
        origen = self.headers.get("Origin")
        if origen is not None:
            host = urlsplit(origen).hostname
            if host is None or host.lower() not in self.hosts_validos:
                return False
        return True

    def ruta_oculta(self, ruta):
        """Rutas que no se sirven: archivos ocultos, tools/ y visitas.json."""
        partes = [p for p in unquote(ruta).split("/") if p not in ("", ".")]
        if any(p.startswith(".") for p in partes):
            return True
        if partes and partes[0] in ("tools", "visitas.json", "nube_local.json"):
            return True
        return False

    def leer_json(self, maximo=CUERPO_MAX):
        try:
            largo = int(self.headers.get("Content-Length"))
        except (TypeError, ValueError):
            return None
        if largo < 0 or largo > maximo:
            return None
        try:
            return json.loads(self.rfile.read(largo).decode("utf-8"))
        except (OSError, ValueError, UnicodeDecodeError):
            return None

    # --- peticiones ---

    def do_GET(self):
        self._atender(True)

    def do_HEAD(self):
        self._atender(False)

    def _atender(self, escritura):
        if not self.host_valido():
            return self.texto(403, "Host no permitido\n")
        ruta = urlsplit(self.path).path
        if ruta == "/estadisticas":
            return self._panel()
        if ruta.startswith("/api/usuario/"):
            return self._ver_usuario(ruta)
        if ruta == "/api/progreso":
            return self._leer_progreso()
        if ruta == "/api/estadisticas":
            return self._estadisticas()
        if ruta == "/api/ubicaciones":
            return self._ubicaciones()
        if ruta.startswith("/api/") or self.ruta_oculta(ruta):
            return self.texto(404, "No encontrado\n")
        if escritura:
            return super().do_GET()
        return super().do_HEAD()

    def _obtener_usuario_remoto(self):
        """Intenta obtener el nombre de usuario desde el token Bearer de la sesión."""
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return None
        token = auth[len("Bearer "):].strip()
        try:
            return self.nube.sesion(token)
        except Exception:
            return None

    def _es_admin_calarcon_remoto(self):
        """Devuelve True si la sesión actual corresponde al usuario calarcon."""
        usuario = self._obtener_usuario_remoto()
        return usuario is not None and usuario.lower() == "calarcon"

    def _panel(self):
        if not self.es_local() and not self._es_admin_calarcon_remoto():
            return self.texto(
                403,
                "Las estadísticas solo se ven desde esta computadora.\n"
                "Abre http://127.0.0.1:%d/estadisticas en el equipo donde corre el servidor.\n"
                % self.server.server_address[1],
            )
        borradas = "borradas=1" in urlsplit(self.path).query
        pagina = pagina_estadisticas(self.visitas.listar(), borradas)
        self.responder(
            200,
            "text/html; charset=utf-8",
            pagina,
            [("X-Frame-Options", "DENY"), ("Content-Security-Policy", "frame-ancestors 'none'")],
        )

    def do_POST(self):
        if not self.host_valido():
            return self.texto(403, "Host no permitido\n")
        ruta = urlsplit(self.path).path
        if ruta == "/api/visita":
            return self._registrar_visita()
        if ruta == "/api/borrar":
            return self._borrar_visitas()
        if ruta == "/api/registro":
            return self._registrar_cuenta()
        if ruta == "/api/sesion":
            return self._entrar()
        if ruta == "/api/progreso":
            return self._guardar_progreso()
        if ruta == "/api/ubicacion":
            return self._ubicacion()
        self.texto(404, "No encontrado\n")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Max-Age", "86400")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_DELETE(self):
        if not self.host_valido():
            return self.texto(403, "Host no permitido\n")
        ruta = urlsplit(self.path).path
        if ruta == "/api/progreso":
            return self._borrar_progreso()
        self.texto(404, "No encontrado\n")

    # --- API de cuentas ---

    def _json(self, codigo, datos):
        cuerpo = json.dumps(datos, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        # La app de Android carga el juego desde su propio origen.
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(cuerpo)

    def _error_json(self, mensaje, codigo=400):
        self._json(codigo, {"error": mensaje})

    def _registrar_cuenta(self):
        datos = self.leer_json(CUERPO_PARTIDA)
        if not isinstance(datos, dict):
            return self._error_json("Datos inválidos")
        usuario = str(datos.get("usuario") or "").lower()
        sal = datos.get("salt")
        huella = datos.get("huella")
        iteraciones = datos.get("iteraciones")
        if not re.match(r"^[a-z0-9._-]{3,32}$", usuario):
            return self._error_json("Ese usuario no es válido")
        if not isinstance(sal, str) or not SAL_RE.match(sal):
            return self._error_json("Sal inválida")
        if not isinstance(huella, str) or not HUELLA_RE.match(huella):
            return self._error_json("Huella inválida")
        if not isinstance(iteraciones, int) or not 10000 <= iteraciones <= 2000000:
            return self._error_json("Iteraciones inválidas")

        ip = self.ip_cliente()
        dia = time.strftime("%Y-%m-%d")

        # Un nombre que ya existe no es una cuenta nueva: no gasta la cuota
        # de cuentas, solo cuenta como intento fallido.
        if self.nube.usuario(usuario):
            if self.nube.intento_fallido(ip, dia):
                return self._error_json(
                    "Demasiados intentos fallidos desde este equipo. Inténtalo más tarde.", 429
                )
            return self._error_json("Ese usuario ya existe", 409)

        # Los topes se miran antes de crear, y los contadores suben solo
        # cuando la cuenta existe de verdad.
        if self.nube.contador("n:" + dia) >= CUENTAS_POR_DIA:
            return self._error_json(
                "Se han creado demasiadas cuentas hoy. Inténtalo mañana.", 429
            )
        if self.nube.contador("rl:%s:%s" % (ip, dia)) >= CUENTAS_POR_EQUIPO:
            return self._error_json(
                "Demasiadas cuentas desde este equipo. Inténtalo más tarde.", 429
            )

        sesion, problema = self.nube.registrar(usuario, sal, iteraciones, huella)
        if problema:
            return self._error_json(problema, 409)
        self.nube.sumar_contador("n:" + dia)
        self.nube.sumar_contador("rl:%s:%s" % (ip, dia))
        self._json(200, sesion)

    def _ver_usuario(self, ruta):
        nombre = unquote(ruta[len("/api/usuario/"):]).lower()
        if not re.match(r"^[a-z0-9._-]{3,32}$", nombre):
            return self._error_json("Ese usuario no existe", 404)
        ficha = self.nube.usuario(nombre)
        if not ficha:
            return self._error_json("Ese usuario no existe", 404)
        self._json(200, {
            "usuario": nombre,
            "salt": ficha["salt"],
            "iteraciones": ficha["iteraciones"],
        })

    def _entrar(self):
        datos = self.leer_json()
        if not isinstance(datos, dict):
            return self._error_json("Datos inválidos")
        usuario = str(datos.get("usuario") or "").lower()
        huella = datos.get("huella")
        if not re.match(r"^[a-z0-9._-]{3,32}$", usuario) or not isinstance(huella, str):
            return self._error_json("Datos inválidos")
        ip = self.ip_cliente()
        dia = time.strftime("%Y-%m-%d")
        ficha = self.nube.usuario(usuario)
        # Un nombre que no existe y una clave incorrecta cuentan igual: asi no
        # se pueden probar nombres a voluntad ni buscar claves por fuerza.
        if not ficha or not secrets.compare_digest(ficha["huella"], huella):
            if self.nube.intento_fallido(ip, dia):
                return self._error_json(
                    "Demasiados intentos fallidos desde este equipo. Inténtalo más tarde.", 429
                )
            if not ficha:
                return self._error_json("Ese usuario no existe", 404)
            return self._error_json("La clave no es correcta", 401)
        self._json(200, self.nube.crear_sesion(usuario))

    def _usuario_de_sesion(self):
        cabecera = self.headers.get("Authorization") or ""
        if not cabecera.startswith("Bearer "):
            return None
        return self.nube.sesion(cabecera[len("Bearer "):].strip())

    def _leer_progreso(self):
        usuario = self._usuario_de_sesion()
        if not usuario:
            return self._error_json("Sesión no válida", 401)
        self._json(200, self.nube.progreso(usuario) or {})

    def _guardar_progreso(self):
        usuario = self._usuario_de_sesion()
        if not usuario:
            return self._error_json("Sesión no válida", 401)
        datos = self.leer_json(CUERPO_PARTIDA)
        if not isinstance(datos, dict):
            return self._error_json("Datos inválidos")
        iv = datos.get("iv")
        texto = datos.get("datos")
        if not isinstance(iv, str) or not isinstance(texto, str):
            return self._error_json("Datos inválidos")
        if len(texto) > 250000:
            return self._error_json("La partida es demasiado grande")
        actualizado = datos.get("actualizado")
        if not isinstance(actualizado, (int, float)):
            actualizado = time.time() * 1000
        self.nube.guardar_progreso(usuario, iv, texto, actualizado)
        self._json(200, {"ok": True, "actualizado": actualizado})

    def _borrar_progreso(self):
        usuario = self._usuario_de_sesion()
        if not usuario:
            return self._error_json("Sesión no válida", 401)
        self.nube.borrar_progreso(usuario)
        self._json(200, {"ok": True})

    def _estadisticas(self):
        # Las estadísticas del juego: solo la sesión de calarcon las ve.
        usuario = self._usuario_de_sesion()
        if not usuario:
            return self._error_json("Sesión no válida", 401)
        if usuario != ADMIN:
            return self._error_json("Solo calarcon puede ver las estadísticas", 403)
        datos = resumir_visitas(self.visitas.listar(), self.nube.usuarios())
        self._json(200, {"generado": int(time.time() * 1000), **datos, "truncado": False})

    def _registrar_visita(self):
        datos = self.leer_json()
        if not isinstance(datos, dict):
            return self.texto(400, "Datos inválidos\n")
        sesion = datos.get("sesion")
        evento = datos.get("evento")
        if not isinstance(sesion, str) or not ID_SESION.match(sesion):
            return self.texto(400, "Sesión inválida\n")
        if evento not in EVENTOS:
            return self.texto(400, "Evento inválido\n")
        capitulo = datos.get("capitulo")
        if isinstance(capitulo, bool) or not isinstance(capitulo, int) or not 1 <= capitulo <= 99:
            capitulo = 0
        visible = datos.get("visible", True) is not False
        # Las visitas se cuentan por equipo: sin tope, cualquiera podria llenar
        # el almacen de claves nuevas mandando avisos. El tope cuenta por la
        # dirección real, sea IPv4 o IPv6; lo que se reporta es otra cosa.
        ip = self.ip_cliente()
        dia = time.strftime("%Y-%m-%d")
        if self.nube.contador("vi:%s:%s" % (ip, dia)) >= VISITAS_POR_EQUIPO:
            return self.texto(429, "Demasiados avisos de visita desde este equipo\n")
        self.nube.sumar_contador("vi:%s:%s" % (ip, dia))
        # El usuario no se cree a ciegas: sale de la sesión abierta, si la hay.
        token = datos.get("token")
        usuario = self.nube.sesion(token) if isinstance(token, str) and token else ""
        nueva = self.visitas.registrar(
            sesion,
            ip,
            self.headers.get("User-Agent", ""),
            evento,
            capitulo,
            visible,
            usuario or "",
            self.pais_de(),
        )
        # Una visita nueva se geolocaliza por IP, en segundo plano: el juego
        # no espera a que el servicio conteste.
        if nueva:
            avisar_geo(self.geo, self._visitante(), ip)
        self.responder(204, "text/plain; charset=utf-8")

    # --- Ubicación ---

    def _visitante(self):
        """Un identificador opaco y estable de este navegador.

        Va en una cookie: el mismo navegador conserva el mismo identificador
        aunque cierre el juego y lo vuelva a abrir, para que en el mapa no
        aparezca un punto nuevo cada vez. Si el navegador no guarda cookies,
        se usa un resumen de la dirección y del navegador, que da el mismo
        resultado en la práctica.
        """
        valor = ""
        for parte in (self.headers.get("Cookie") or "").split(";"):
            nombre, _, contenido = parte.strip().partition("=")
            if nombre == COOKIE_VISITANTE:
                valor = unquote(contenido).strip()
        if not ID_VISITANTE.match(valor):
            valor = "v" + hashlib.sha256(
                ("%s|%s" % (self.ip_cliente(), self.headers.get("User-Agent", ""))).encode("utf-8")
            ).hexdigest()[:24]
            self._cookie = "%s=%s; Path=/; Max-Age=31536000; SameSite=Lax" % (
                COOKIE_VISITANTE,
                valor,
            )
        return valor

    def _ubicacion(self):
        """Guarda la posición que el jugador compartió a mano."""
        datos = self.leer_json()
        if not isinstance(datos, dict):
            return self._error_json("Datos inválidos")
        # Sin consentimiento explícito no se guarda nada.
        if datos.get("consent") is not True:
            return self._error_json("Se requiere consentimiento explícito")
        latitud = decimal(datos.get("latitude"))
        longitud = decimal(datos.get("longitude"))
        precision = decimal(datos.get("accuracy_m"))
        if latitud is None or latitud < -90 or latitud > 90:
            return self._error_json("Latitud no válida")
        if longitud is None or longitud < -180 or longitud > 180:
            return self._error_json("Longitud no válida")
        if precision is None or precision < 0:
            precision = 0
        if precision > 100000:
            precision = 100000
        if not self.geo or not self.geo.configurado():
            return self._error_json(
                "El geolocalizador no está configurado en este servidor", 503
            )
        # Un tope por equipo y día: sin él, cualquiera podría llenar el mapa
        # mandando posiciones sin parar.
        ip = self.ip_cliente()
        dia = time.strftime("%Y-%m-%d")
        if self.nube.contador("ug:%s:%s" % (ip, dia)) >= UBICACIONES_POR_EQUIPO:
            return self._error_json(
                "Demasiadas ubicaciones desde este equipo. Inténtalo más tarde.", 429
            )
        self.nube.sumar_contador("ug:%s:%s" % (ip, dia))
        visitante = self._visitante()
        if not self.geo.registrar_gps(visitante, latitud, longitud, precision):
            return self._error_json(
                self.geo.ultimo_error or "No se pudo guardar la ubicación.", 502
            )
        self._json(200, {"ok": True, "mensaje": "Ubicación compartida."})

    def _ubicaciones(self):
        """Los puntos del mapa.

        Igual que el panel de estadísticas: desde este equipo se ven sin más.
        Desde otra máquina, o a través del túnel de Cloudflare, hace falta la
        sesión de calarcon.
        """
        if not self.es_local_sin_tunel():
            usuario = self._usuario_de_sesion()
            if not usuario:
                return self._error_json("Sesión no válida", 401)
            if usuario != ADMIN:
                return self._error_json("Solo calarcon puede ver las ubicaciones", 403)
        if not self.geo or not self.geo.configurado():
            return self._error_json(
                "El geolocalizador no está configurado en este servidor", 503
            )
        visitantes = self.geo.visitantes()
        self._json(200, {
            "generado": int(time.time() * 1000),
            "count": len(visitantes),
            "visitantes": visitantes,
        })

    def _borrar_visitas(self):
        if not self.es_local() or not self.mismo_origen():
            return self.texto(403, "Solo se puede borrar desde esta computadora\n")
        self.visitas.borrar()
        self.responder(303, "text/plain; charset=utf-8", "", [("Location", "/estadisticas?borradas=1")])


def main():
    puerto = 8766
    if len(sys.argv) > 1:
        try:
            puerto = int(sys.argv[1])
        except ValueError:
            print("El puerto debe ser un número: python3 tools/servidor.py 8766", file=sys.stderr)
            sys.exit(2)
    ip = sys.argv[2] if len(sys.argv) > 2 else ip_privada()

    if ip == "0.0.0.0":
        hosts = ["0.0.0.0"]          # ya incluye el loopback
    else:
        hosts = ["127.0.0.1"]
        if ip and ip not in hosts:
            hosts.append(ip)

    Manejador.visitas = Visitas(ARCHIVO_VISITAS)
    Manejador.nube = Nube(ARCHIVO_NUBE)
    Manejador.geo = geolocalizador.Geo()
    Manejador.hosts_validos = frozenset(
        ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"]
        + [h.lower() for h in hosts]
        + [socket.gethostname().lower(), socket.getfqdn().lower()]
    )

    servidores = []
    for h in hosts:
        try:
            servidores.append(
                http.server.ThreadingHTTPServer((h, puerto), partial(Manejador, directory=RAIZ))
            )
        except OSError as e:
            print("No se pudo escuchar en %s:%d (%s)" % (h, puerto, e), file=sys.stderr, flush=True)
    if not servidores:
        sys.exit(1)

    def detener(signum, marco):
        raise SystemExit(0)

    signal.signal(signal.SIGINT, detener)
    signal.signal(signal.SIGTERM, detener)

    for servidor in servidores:
        threading.Thread(target=servidor.serve_forever, daemon=True).start()
    threading.Thread(target=Manejador.visitas.hilo_guardado, daemon=True).start()

    for h in hosts:
        etiqueta = "En la red local:" if h == ip and h != "127.0.0.1" else "Juego en"
        print("%s http://%s:%d/" % (etiqueta, h, puerto), flush=True)
    print("Estadísticas: http://127.0.0.1:%d/estadisticas" % puerto, flush=True)
    if Manejador.geo and Manejador.geo.configurado():
        print("Geolocalizador: %s" % Manejador.geo.url, flush=True)
    else:
        print(
            "Geolocalizador: sin clave de proyecto (GEO_KEY o "
            "../geolocalizador/data/nefi-rpg.key)",
            flush=True,
        )

    try:
        while True:
            time.sleep(3600)
    except SystemExit:
        pass
    finally:
        for servidor in servidores:
            servidor.shutdown()
        Manejador.visitas.guardar()


if __name__ == "__main__":
    main()
