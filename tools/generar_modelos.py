#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rehace la geometría de los modelos 3D de los personajes (.glb).

Los modelos del juego son figuras humanas con un esqueleto sencillo (cadera,
torso, cabeza, brazos, piernas) y animaciones que rotan esas articulaciones.
Este script reconstruye las *formas*: la cabeza deja de ser una bola y gana
cráneo, mandíbula, mentón, ojos, nariz, boca, orejas y pelo; el torso gana
hombros, cuello y cintura; los brazos y las piernas se afinan como los de una
persona, y las manos tienen palma, dedos y pulgar.

Lo que NO se toca:
  - el esqueleto (nombres, jerarquía y pose de reposo), para que las
    animaciones que ya trae el archivo sigan encajando;
  - la paleta de materiales, para que el motor siga repintando la túnica y el
    manto por color;
  - los accesorios (flechas, cestas, alas, corona...) se copian tal cual.

Uso:
    python3 tools/generar_modelos.py [--salida modelos] [--solo nefi,angel]
"""

from __future__ import annotations

import argparse
import json
import math
import os
import struct

TAU = math.pi * 2
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# --------------------------------------------------------------------------- #
# Malla: vértices, normales e índices                                             #
# --------------------------------------------------------------------------- #

class Malla:
    def __init__(self) -> None:
        self.posiciones: list[tuple[float, float, float]] = []
        self.normales: list[tuple[float, float, float]] = []
        self.indices: list[int] = []

    def anade(self, puntos) -> list[int]:
        base = len(self.posiciones)
        for p in puntos:
            self.posiciones.append((float(p[0]), float(p[1]), float(p[2])))
        return list(range(base, len(self.posiciones)))

    def caras(self, indices) -> None:
        self.indices.extend(int(i) for i in indices)

    def quad(self, a, b, c, d) -> None:
        """Un cuadrilátero se guarda como dos triángulos."""
        self.caras((a, b, c))
        self.caras((a, c, d))

    def poligono(self, indices) -> None:
        """Un polígono se guarda como un abanico de triángulos."""
        if len(indices) < 3:
            return
        for i in range(1, len(indices) - 1):
            self.caras((indices[0], indices[i], indices[i + 1]))

    def normales_suaves(self) -> None:
        normales = [[0.0, 0.0, 0.0] for _ in self.posiciones]
        for t in range(0, len(self.indices) - 2, 3):
            i0, i1, i2 = self.indices[t], self.indices[t + 1], self.indices[t + 2]
            p0, p1, p2 = self.posiciones[i0], self.posiciones[i1], self.posiciones[i2]
            u = (p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
            v = (p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2])
            n = normalizar((u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]))
            for idx in (i0, i1, i2):
                normales[idx][0] += n[0]
                normales[idx][1] += n[1]
                normales[idx][2] += n[2]
        self.normales = [normalizar(n) for n in normales]


def normalizar(v):
    x, y, z = v
    largo = math.sqrt(x * x + y * y + z * z)
    if largo < 1e-9:
        return (0.0, 1.0, 0.0)
    return (x / largo, y / largo, z / largo)


def punto_anillo(angulo, rx, rz, cz=0.0, cx=0.0, cy=0.0, dureza=2.0):
    """Punto de una sección elíptica (casi rectangular si dureza > 2)."""
    c = math.cos(angulo)
    s = math.sin(angulo)
    if dureza == 2.0:
        x = rx * c
        z = rz * s
    else:
        e = 2.0 / dureza
        x = rx * math.copysign(abs(c) ** e, c)
        z = rz * math.copysign(abs(s) ** e, s)
    return (cx + x, cy, cz + z)


def seccion(cy, rx, rz, cz=0.0, cx=0.0, n=16, dureza=2.0, giro=0.0):
    return [punto_anillo(giro + TAU * i / n, rx, rz, cz, cx, cy, dureza) for i in range(n)]


def centro_de(anillo):
    n = len(anillo)
    return (
        sum(p[0] for p in anillo) / n,
        sum(p[1] for p in anillo) / n,
        sum(p[2] for p in anillo) / n,
    )


def cruz(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def normal_tri(p0, p1, p2):
    u = (p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
    v = (p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2])
    return cruz(u, v)


def costuras(malla, anillos, cerrar=True, invertir=None):
    """Une secciones consecutivas (listas de puntos) con quads.

    El sentido de las caras se decide solo: se compara la normal del primer
    cuadrilátero con la dirección hacia fuera, de modo que da igual que el
    camino suba o baje.
    """
    filas = [malla.anade(anillo) for anillo in anillos]
    n = len(filas[0])
    for a in range(len(filas) - 1):
        f0, f1 = filas[a], filas[a + 1]
        centro = ((centro_de(anillos[a])[0] + centro_de(anillos[a + 1])[0]) / 2,
                  (centro_de(anillos[a])[1] + centro_de(anillos[a + 1])[1]) / 2,
                  (centro_de(anillos[a])[2] + centro_de(anillos[a + 1])[2]) / 2)
        p0 = anillos[a][0]
        fuera = (p0[0] - centro[0], p0[1] - centro[1], p0[2] - centro[2])
        nrm = normal_tri(anillos[a][0], anillos[a][1], anillos[a + 1][1])
        hacia_dentro = (nrm[0] * fuera[0] + nrm[1] * fuera[1] + nrm[2] * fuera[2]) < 0
        if invertir is not None:
            hacia_dentro = not hacia_dentro
        for i in range(n):
            j = (i + 1) % n
            if hacia_dentro:
                malla.quad(f0[i], f0[j], f1[j], f1[i])
            else:
                malla.quad(f0[i], f1[i], f1[j], f0[j])
    if cerrar:
        # El fondo y la tapa se orientan hacia fuera del sólido.
        for indice, vecino, es_ultimo in (
            (0, anillos[1] if len(anillos) > 1 else None, False),
            (len(anillos) - 1, anillos[-2] if len(anillos) > 1 else None, True),
        ):
            if vecino is None:
                continue
            anillo = anillos[indice]
            centro = centro_de(anillo)
            fuera = (centro[0] - centro_de(vecino)[0],
                     centro[1] - centro_de(vecino)[1],
                     centro[2] - centro_de(vecino)[2])
            nrm = normal_tri(anillo[0], anillo[1], anillo[2])
            if (nrm[0] * fuera[0] + nrm[1] * fuera[1] + nrm[2] * fuera[2]) < 0:
                malla.poligono(tuple(reversed(filas[indice])))
            else:
                malla.poligono(tuple(filas[indice]))


def solid(malla, camino, n=16, dureza=2.0, cerrar=True):
    """Sólido a lo largo de un camino de (x, y, z, rx, rz)."""
    filas = [seccion(y, rx, rz, z, x, n, dureza) for (x, y, z, rx, rz) in camino]
    costuras(malla, filas, cerrar)
    return filas


def concha(malla, camino, abertura, grosor, n=24, holgura=0.0):
    """Prenda abierta por delante: cara exterior, interior y ribete del borde.

    La holgura aparta la prenda del cuerpo para que no se mezclen las
    superficies.
    """
    frente = math.pi / 2
    for i in range(len(camino) - 1):
        y0, rx0, rz0 = camino[i][1], camino[i][3], camino[i][4]
        y1, rx1, rz1 = camino[i + 1][1], camino[i + 1][3], camino[i + 1][4]
        ext0, ext1, int0, int1 = [], [], [], []
        for k in range(n + 1):
            ang = frente + abertura + (TAU - 2 * abertura) * k / n
            ext0.append(punto_anillo(ang, rx0 + holgura, rz0 + holgura, 0.0, 0.0, y0))
            ext1.append(punto_anillo(ang, rx1 + holgura, rz1 + holgura, 0.0, 0.0, y1))
            int0.append(punto_anillo(ang, rx0 - grosor + holgura, rz0 - grosor + holgura, 0.0, 0.0, y0))
            int1.append(punto_anillo(ang, rx1 - grosor + holgura, rz1 - grosor + holgura, 0.0, 0.0, y1))
        a = malla.anade(ext0)
        b = malla.anade(ext1)
        c = malla.anade(int0)
        d = malla.anade(int1)
        for j in range(n):
            malla.quad(a[j], a[j + 1], b[j + 1], b[j])           # exterior
            malla.quad(c[j], d[j], d[j + 1], c[j + 1])           # interior
            malla.quad(a[j], c[j], c[j + 1], a[j + 1])           # borde
            malla.quad(b[j], d[j], d[j + 1], b[j + 1])           # borde
    # Ribete inferior.
    y, rx, rz = camino[-1][1], camino[-1][3], camino[-1][4]
    ext, inte = [], []
    for k in range(n + 1):
        ang = frente + abertura + (TAU - 2 * abertura) * k / n
        ext.append(punto_anillo(ang, rx + holgura, rz + holgura, 0.0, 0.0, y))
        inte.append(punto_anillo(ang, rx - grosor + holgura, rz - grosor + holgura, 0.0, 0.0, y))
    a = malla.anade(ext)
    b = malla.anade(inte)
    for j in range(n):
        malla.quad(a[j], b[j], b[j + 1], a[j + 1])


# --------------------------------------------------------------------------- #
# Lectura y escritura de .glb                                                    #
# --------------------------------------------------------------------------- #

TIPOS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
TAMANOS = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}


class Glb:
    def __init__(self, ruta: str) -> None:
        with open(ruta, "rb") as f:
            datos = f.read()
        longitud = struct.unpack("<I", datos[8:12])[0]
        offset = 12
        self.json = None
        self.bin = b""
        while offset < longitud:
            tam, tipo = struct.unpack("<II", datos[offset:offset + 8])
            trozo = datos[offset + 8:offset + 8 + tam]
            if tipo == 0x4E4F534A:
                self.json = json.loads(trozo.decode("utf-8"))
            elif tipo == 0x004E4942:
                self.bin = trozo
            offset += 8 + tam

    def datos_accesor(self, indice: int) -> bytes:
        acc = self.json["accessors"][indice]
        vista = self.json["bufferViews"][acc["bufferView"]]
        base = vista.get("byteOffset", 0) + acc.get("byteOffset", 0)
        n = acc["count"]
        tam = TIPOS[acc["type"]] * TAMANOS[acc["componentType"]]
        paso = vista.get("byteStride") or tam
        if paso == tam:
            return self.bin[base:base + n * tam]
        salida = bytearray()
        for i in range(n):
            inicio = base + i * paso
            salida += self.bin[inicio:inicio + tam]
        return bytes(salida)

    def posiciones(self, indice: int) -> list[tuple[float, float, float]]:
        acc = self.json["accessors"][indice]
        datos = self.datos_accesor(indice)
        comps = TIPOS[acc["type"]]
        paso = comps * TAMANOS[acc["componentType"]]
        valores = struct.unpack("<%df" % (len(datos) // 4), datos)
        return [tuple(valores[i * comps:i * comps + 3]) for i in range(acc["count"])]

    def indices(self, indice: int) -> list[int]:
        acc = self.json["accessors"][indice]
        datos = self.datos_accesor(indice)
        if acc["componentType"] == 5123:
            return list(struct.unpack("<%dH" % (len(datos) // 2), datos))
        if acc["componentType"] == 5125:
            return list(struct.unpack("<%dI" % (len(datos) // 4), datos))
        return list(struct.unpack("<%dB" % len(datos), datos))


class ConstructorGlb:
    """Reescribe un .glb: copia lo necesario y cambia la geometría."""

    def __init__(self, original: Glb) -> None:
        self.original = original
        self.doc = json.loads(json.dumps(original.json))
        self.binario = bytearray()
        self.accesores: list[dict] = []
        self.vistas: list[dict] = []
        self.mapa: dict[int, int] = {}

    def _agrega(self, datos: bytes) -> int:
        while len(self.binario) % 4:
            self.binario.append(0)
        inicio = len(self.binario)
        self.binario += datos
        self.vistas.append({"buffer": 0, "byteOffset": inicio, "byteLength": len(datos)})
        return len(self.vistas) - 1

    def agrega_accesor(self, valores, tipo, componente=5126) -> int:
        if componente == 5126:
            datos = struct.pack("<%df" % len(valores), *valores)
        elif componente == 5125:
            datos = struct.pack("<%dI" % len(valores), *valores)
        else:
            datos = struct.pack("<%dH" % len(valores), *valores)
        vista = self._agrega(datos)
        acceso = {
            "bufferView": vista,
            "componentType": componente,
            "count": len(valores) // TIPOS[tipo],
            "type": tipo,
        }
        if tipo == "VEC3":
            n = acceso["count"]
            acceso["min"] = [min(valores[i * 3 + c] for i in range(n)) for c in range(3)]
            acceso["max"] = [max(valores[i * 3 + c] for i in range(n)) for c in range(3)]
        self.accesores.append(acceso)
        return len(self.accesores) - 1

    def copia_accesor(self, indice: int) -> int:
        if indice in self.mapa:
            return self.mapa[indice]
        acc = self.original.json["accessors"][indice]
        vista = self._agrega(self.original.datos_accesor(indice))
        nuevo = dict(acc)
        nuevo["bufferView"] = vista
        nuevo.pop("name", None)
        self.accesores.append(nuevo)
        self.mapa[indice] = len(self.accesores) - 1
        return self.mapa[indice]

    def escribe_malla(self, indice_malla: int, piezas) -> None:
        malla = self.doc["meshes"][indice_malla]
        primitivas = []
        for pieza in piezas:
            m = pieza["malla"]
            m.normales_suaves()
            posiciones = []
            for p in m.posiciones:
                posiciones.extend(p)
            normales = []
            for n in m.normales:
                normales.extend(n)
            indices = m.indices
            primitivas.append({
                "attributes": {
                    "POSITION": self.agrega_accesor(posiciones, "VEC3"),
                    "NORMAL": self.agrega_accesor(normales, "VEC3"),
                },
                "indices": self.agrega_accesor(
                    indices, "SCALAR", 5125 if len(indices) > 65535 else 5123),
                "material": pieza["material"],
            })
        malla["primitives"] = primitivas

    def copia_primitiva(self, primitiva) -> dict:
        """Copia una primitiva del original (accesorios)."""
        puntos = self.original.posiciones(primitiva["attributes"]["POSITION"])
        indices = self.original.indices(primitiva["indices"])
        m = Malla()
        m.anade(puntos)
        m.indices = list(indices)
        return {"malla": m, "material": primitiva["material"]}

    def ajusta_esqueleto(self, mujer: bool = False) -> None:
        """Acerca los hombros al cuerpo: los modelos viejos tenian los brazos
        demasiado abiertos y el personaje se veía anchote. En las mujeres el
        hombro es más estrecho todavía."""
        hombro = 0.166 if mujer else 0.198
        for nodo in self.doc.get("nodes", []):
            nombre = nodo.get("name", "")
            if nombre.startswith("brazo_"):
                t = nodo.get("translation")
                if t:
                    t[0] = hombro if t[0] > 0 else -hombro

    def finaliza(self, ruta: str) -> None:
        doc = self.doc
        for anim in doc.get("animations", []):
            for muestra in anim.get("samplers", []):
                # Los accesores de las animaciones se copian tal cual: sólo
                # cambian los índices dentro del archivo nuevo.
                muestra["input"] = self.copia_accesor(muestra["input"])
                muestra["output"] = self.copia_accesor(muestra["output"])
        doc["accessors"] = self.accesores
        doc["bufferViews"] = self.vistas
        doc["buffers"] = [{"byteLength": len(self.binario)}]
        # Los materiales se dibujan por los dos lados: las prendas son telas
        # abiertas por delante y se ven desde dentro.
        for mat in doc.get("materials", []):
            mat["doubleSided"] = True
        escribir_glb(ruta, doc, bytes(self.binario))


def lineal(valor: int) -> float:
    """Un canal sRGB (0-255) en lineal, como lo guarda glTF."""
    c = valor / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def pinta_modelo(ruta: str, paleta: dict, raiz: str | None = None) -> None:
    """Cambia el color de los materiales de un .glb ya escrito.

    Los materiales se llaman "c_<color>" (el color en sRGB), así que la paleta
    se aplica por el color de origen. También se puede cambiar el nombre del
    nodo raíz, que es el que se ve en el visor.
    """
    glb = Glb(ruta)
    doc = json.loads(json.dumps(glb.json))
    for mat in doc.get("materials", []):
        nombre = mat.get("name", "")
        if not nombre.startswith("c_"):
            continue
        nuevo = paleta.get(nombre[2:])
        if not nuevo:
            continue
        mat["name"] = "c_" + nuevo
        pbr = mat.setdefault("pbrMetallicRoughness", {})
        pbr["baseColorFactor"] = [lineal(int(nuevo[i:i + 2], 16))
                                  for i in (0, 2, 4)] + [1.0]
    if raiz:
        for escena in doc.get("scenes", []):
            for indice in escena.get("nodes", [])[:1]:
                doc["nodes"][indice]["name"] = raiz
    escribir_glb(ruta, doc, glb.bin)


def escribir_glb(ruta: str, doc, binario: bytes) -> None:
    """Guarda un .glb: el JSON en su trozo y el binario en el suyo."""
    texto = json.dumps(doc, separators=(",", ":")).encode("utf-8")
    texto += b" " * ((4 - len(texto) % 4) % 4)
    binario = binario + b"\x00" * ((4 - len(binario) % 4) % 4)
    total = 12 + 8 + len(texto) + 8 + len(binario)
    salida = bytearray()
    salida += struct.pack("<III", 0x46546C67, 2, total)
    salida += struct.pack("<II", len(texto), 0x4E4F534A) + texto
    salida += struct.pack("<II", len(binario), 0x004E4942) + binario
    with open(ruta, "wb") as f:
        f.write(salida)


# --------------------------------------------------------------------------- #
# Perfil de la cabeza                                                             #
# --------------------------------------------------------------------------- #

# (y, rx, rz, cz) de la frente a la nuca. La cara mira hacia +z.
PERFIL = [
    (-0.048, 0.022, 0.030, 0.022),
    (-0.030, 0.043, 0.050, 0.014),
    (-0.008, 0.060, 0.066, 0.006),
    (0.018, 0.074, 0.080, 0.002),
    (0.044, 0.081, 0.086, 0.000),
    (0.070, 0.083, 0.088, -0.001),
    (0.100, 0.080, 0.086, -0.003),
    (0.130, 0.073, 0.079, -0.006),
    (0.160, 0.060, 0.065, -0.009),
    (0.185, 0.038, 0.043, -0.011),
    (0.200, 0.015, 0.018, -0.011),
]

Y_CARA = 0.060          # altura de los ojos
Y_BOCA = -0.008         # altura de la boca
Y_NARIZ = 0.026         # punta de la nariz
Y_CIMA = 0.200          # coronilla

# Un cráneo de mujer: la mandíbula es más estrecha y el occipital más lleno.
# Las proporciones se ajustan sobre el perfil base.
PERFIL_MUJER = [
    (-0.048, 0.021, 0.029, 0.022),
    (-0.030, 0.038, 0.045, 0.014),
    (-0.008, 0.050, 0.057, 0.006),
    (0.018, 0.063, 0.070, 0.002),
    (0.044, 0.069, 0.075, 0.000),
    (0.070, 0.071, 0.077, -0.001),
    (0.100, 0.069, 0.075, -0.003),
    (0.130, 0.064, 0.070, -0.006),
    (0.160, 0.055, 0.060, -0.009),
    (0.185, 0.036, 0.041, -0.011),
    (0.200, 0.014, 0.017, -0.011),
]

# Un cráneo de persona mayor: la frente se hunde un poco sobre las cejas, los
# pómulos se marcan y la mandíbula se estrecha con la edad.
PERFIL_MAYOR = [
    (-0.048, 0.021, 0.029, 0.022),
    (-0.030, 0.041, 0.048, 0.014),
    (-0.008, 0.057, 0.063, 0.006),
    (0.018, 0.071, 0.077, 0.002),
    (0.044, 0.079, 0.084, 0.000),
    (0.070, 0.081, 0.086, -0.001),
    (0.100, 0.077, 0.083, -0.003),
    (0.130, 0.070, 0.076, -0.006),
    (0.160, 0.057, 0.062, -0.009),
    (0.185, 0.036, 0.041, -0.011),
    (0.200, 0.014, 0.017, -0.011),
]


def perfil_en(y, perfil=None):
    """Radio del cráneo a la altura y, interpolando el perfil."""
    if perfil is None:
        perfil = PERFIL
    if y <= perfil[0][0]:
        p = perfil[0]
        return p[1], p[2], p[3]
    if y >= perfil[-1][0]:
        p = perfil[-1]
        return p[1], p[2], p[3]
    for i in range(len(perfil) - 1):
        a, b = perfil[i], perfil[i + 1]
        if a[0] <= y <= b[0]:
            t = (y - a[0]) / (b[0] - a[0])
            return (a[1] + (b[1] - a[1]) * t,
                    a[2] + (b[2] - a[2]) * t,
                    a[3] + (b[3] - a[3]) * t)
    return perfil[-1][1:]


# --------------------------------------------------------------------------- #
# Las piezas del cuerpo                                                            #
# --------------------------------------------------------------------------- #

def pieza_cadera(mujer: bool):
    tunica, manto = Malla(), Malla()
    camino = [
        (0.0, 0.05, 0.0, 0.148, 0.106),
        (0.0, -0.05, 0.0, 0.158, 0.114),
        (0.0, -0.18, 0.0, 0.170, 0.124),
        (0.0, -0.32, 0.0, 0.182, 0.134),
        (0.0, -0.44, 0.0, 0.192, 0.143),
        (0.0, -0.50, 0.0, 0.195, 0.146),
    ]
    if mujer:
        # Una mujer mayor: cintura estrecha, cadera y falda más llenas.
        camino = [
            (0.0, 0.05, 0.0, 0.128, 0.094),
            (0.0, -0.05, 0.0, 0.144, 0.104),
            (0.0, -0.18, 0.0, 0.164, 0.119),
            (0.0, -0.32, 0.0, 0.184, 0.133),
            (0.0, -0.44, 0.0, 0.200, 0.144),
            (0.0, -0.50, 0.0, 0.204, 0.148),
        ]
    solid(tunica, camino, 20)
    # El manto es la prenda de fuera: dos faldones abiertos por delante.
    concha(manto, camino, math.radians(32), 0.012, 22, holgura=0.016)
    return tunica, manto


def pieza_torso(mujer: bool):
    tunica, manto, piel, cinto = Malla(), Malla(), Malla(), Malla()
    pecho = [
        (0.0, -0.06, 0.0, 0.146, 0.102),
        (0.0, 0.02, 0.0, 0.148, 0.104),
        (0.0, 0.12, 0.0, 0.158, 0.109),
        (0.0, 0.24, 0.0, 0.170, 0.112),
        (0.0, 0.34, 0.0, 0.178, 0.110),
        (0.0, 0.41, 0.0, 0.180, 0.104),
        (0.0, 0.45, 0.0, 0.130, 0.090),
        (0.0, 0.475, 0.0, 0.063, 0.058),
    ]
    cinturon = [
        (0.0, -0.038, 0.0, 0.153, 0.109),
        (0.0, -0.010, 0.0, 0.158, 0.112),
        (0.0, 0.022, 0.0, 0.155, 0.110),
    ]
    cuello = [
        (0.0, 0.40, 0.004, 0.046, 0.043),
        (0.0, 0.46, 0.002, 0.038, 0.036),
        (0.0, 0.52, 0.000, 0.037, 0.035),
        (0.0, 0.56, -0.002, 0.040, 0.038),
    ]
    capa = [
        (0.0, 0.475, 0.0, 0.080, 0.076),
        (0.0, 0.450, 0.0, 0.150, 0.118),
        (0.0, 0.400, 0.0, 0.196, 0.136),
        (0.0, 0.300, 0.0, 0.202, 0.140),
        (0.0, 0.180, 0.0, 0.198, 0.138),
        (0.0, 0.080, 0.0, 0.194, 0.135),
    ]
    if mujer:
        # Hombros estrechos y caídos, cintura ceñida, pecho con volumen y
        # manto más leve: así la silueta se lee como femenina y no como una
        # caja con hombreras.
        pecho = [
            (0.0, -0.06, 0.0, 0.122, 0.090),
            (0.0, 0.02, 0.0, 0.118, 0.088),
            (0.0, 0.12, 0.0, 0.130, 0.094),
            (0.0, 0.24, 0.0, 0.150, 0.102),
            (0.0, 0.34, 0.0, 0.148, 0.096),
            (0.0, 0.41, 0.0, 0.142, 0.090),
            (0.0, 0.45, 0.0, 0.104, 0.078),
            (0.0, 0.475, 0.0, 0.052, 0.048),
        ]
        cinturon = [
            (0.0, -0.038, 0.0, 0.162, 0.099),
            (0.0, -0.010, 0.0, 0.168, 0.102),
            (0.0, 0.022, 0.0, 0.164, 0.100),
        ]
        cuello = [
            (0.0, 0.40, 0.004, 0.040, 0.038),
            (0.0, 0.46, 0.002, 0.033, 0.032),
            (0.0, 0.52, 0.000, 0.032, 0.031),
            (0.0, 0.56, -0.002, 0.035, 0.033),
        ]
        capa = [
            (0.0, 0.475, 0.0, 0.070, 0.068),
            (0.0, 0.450, 0.0, 0.118, 0.098),
            (0.0, 0.405, 0.0, 0.152, 0.114),
            (0.0, 0.300, 0.0, 0.166, 0.124),
            (0.0, 0.180, 0.0, 0.166, 0.124),
            (0.0, 0.080, 0.0, 0.162, 0.122),
        ]
    solid(tunica, pecho, 20)

    # El pecho, bajo la túnica: dos volúmenes suaves que se ven de perfil y
    # asoman por la abertura del manto.
    if mujer:
        for lado in (-1, 1):
            solid(tunica, [
                (lado * 0.052, 0.312, 0.058, 0.024, 0.016),
                (lado * 0.058, 0.280, 0.074, 0.040, 0.028),
                (lado * 0.061, 0.246, 0.084, 0.050, 0.040),
                (lado * 0.060, 0.212, 0.080, 0.046, 0.034),
                (lado * 0.058, 0.186, 0.062, 0.030, 0.020),
            ], 14)

    # Cuello: sale del pecho y entra en la cabeza.
    solid(piel, cuello, 14)

    # Cinturón.
    solid(cinto, cinturon, 20)

    # Manto: cae de los hombros y se abre por delante.
    concha(manto, capa, math.radians(34), 0.012, 24,
           holgura=0.014 if mujer else 0.012)
    return tunica, manto, piel, cinto



def pieza_brazo(mujer: bool = False):
    manga = Malla()
    if mujer:
        solid(manga, [
            (0.0, 0.045, 0.0, 0.038, 0.038),
            (0.0, 0.005, 0.0, 0.049, 0.049),
            (0.0, -0.030, 0.0, 0.047, 0.047),
            (0.0, -0.100, 0.0, 0.044, 0.044),
            (0.0, -0.200, 0.0, 0.041, 0.041),
            (0.0, -0.300, 0.0, 0.039, 0.039),
        ], 14)
    else:
        solid(manga, [
            (0.0, 0.075, 0.0, 0.062, 0.062),
            (0.0, 0.040, 0.0, 0.078, 0.076),
            (0.0, -0.010, 0.0, 0.068, 0.067),
            (0.0, -0.090, 0.0, 0.058, 0.058),
            (0.0, -0.190, 0.0, 0.051, 0.051),
            (0.0, -0.300, 0.0, 0.046, 0.046),
        ], 14)
    return manga


def pieza_antebrazo(mujer: bool = False):
    manga, piel = Malla(), Malla()
    if mujer:
        solid(manga, [
            (0.0, 0.060, 0.0, 0.045, 0.045),
            (0.0, 0.005, 0.0, 0.048, 0.048),
            (0.0, -0.075, 0.0, 0.045, 0.045),
            (0.0, -0.125, 0.0, 0.041, 0.041),
        ], 14)
        solid(piel, [
            (0.0, -0.095, 0.0, 0.041, 0.041),
            (0.0, -0.160, 0.0, 0.038, 0.038),
            (0.0, -0.225, 0.0, 0.033, 0.033),
            (0.0, -0.265, 0.0, 0.029, 0.029),
        ], 14)
        return manga, piel
    solid(manga, [
        (0.0, 0.060, 0.0, 0.050, 0.050),
        (0.0, 0.005, 0.0, 0.053, 0.053),
        (0.0, -0.075, 0.0, 0.050, 0.050),
        (0.0, -0.125, 0.0, 0.046, 0.046),
    ], 14)
    solid(piel, [
        (0.0, -0.095, 0.0, 0.046, 0.046),
        (0.0, -0.160, 0.0, 0.042, 0.042),
        (0.0, -0.225, 0.0, 0.036, 0.036),
        (0.0, -0.265, 0.0, 0.031, 0.031),
    ], 14)
    return manga, piel


def pieza_mano():
    piel = Malla()
    # Palma.
    solid(piel, [
        (0.0, 0.012, 0.004, 0.029, 0.020),
        (0.0, -0.018, 0.006, 0.033, 0.023),
        (0.0, -0.052, 0.004, 0.032, 0.022),
        (0.0, -0.070, 0.002, 0.027, 0.018),
    ], 12, dureza=3.0)
    # Dedos.
    for i in range(4):
        x = -0.021 + i * 0.0142
        largo = 0.060 - abs(i - 1.2) * 0.006
        solid(piel, [
            (x, -0.060, 0.003, 0.0070, 0.0070),
            (x, -0.060 - largo * 0.35, 0.004, 0.0066, 0.0066),
            (x, -0.060 - largo * 0.72, 0.004, 0.0058, 0.0058),
            (x, -0.060 - largo, 0.003, 0.0038, 0.0038),
        ], 8)
    # Pulgar.
    solid(piel, [
        (0.029, -0.038, 0.010, 0.0082, 0.0082),
        (0.038, -0.050, 0.022, 0.0076, 0.0076),
        (0.043, -0.060, 0.034, 0.0066, 0.0066),
        (0.045, -0.066, 0.040, 0.0046, 0.0046),
    ], 8)
    return piel


def pieza_muslo():
    tunica = Malla()
    solid(tunica, [
        (0.0, 0.030, 0.0, 0.076, 0.076),
        (0.0, -0.080, 0.0, 0.072, 0.072),
        (0.0, -0.200, 0.0, 0.066, 0.066),
        (0.0, -0.320, 0.0, 0.060, 0.060),
        (0.0, -0.420, 0.0, 0.056, 0.056),
    ], 12)
    return tunica


def pieza_pierna():
    piel = Malla()
    solid(piel, [
        (0.0, 0.060, 0.0, 0.054, 0.054),
        (0.0, 0.000, 0.0, 0.050, 0.050),
        (0.0, -0.070, 0.0, 0.057, 0.057),
        (0.0, -0.160, 0.0, 0.053, 0.053),
        (0.0, -0.260, 0.0, 0.043, 0.043),
        (0.0, -0.340, 0.0, 0.035, 0.035),
        (0.0, -0.400, 0.0, 0.031, 0.031),
    ], 12)
    return piel


def pieza_pie():
    piel, sandal = Malla(), Malla()
    # El pie va hacia delante (+z).
    solid(piel, [
        (0.0, 0.012, -0.030, 0.033, 0.038),
        (0.0, -0.008, -0.012, 0.037, 0.050),
        (0.0, -0.030, 0.020, 0.039, 0.068),
        (0.0, -0.046, 0.062, 0.039, 0.076),
        (0.0, -0.054, 0.100, 0.035, 0.068),
        (0.0, -0.056, 0.126, 0.025, 0.050),
    ], 12, dureza=2.8)
    # Suela.
    solid(sandal, [
        (0.0, -0.056, 0.124, 0.028, 0.054),
        (0.0, -0.066, 0.122, 0.030, 0.056),
    ], 12, dureza=2.8)
    # Correa del empeine.
    solid(sandal, [
        (0.0, -0.022, 0.028, 0.041, 0.058),
        (0.0, -0.004, 0.028, 0.042, 0.059),
    ], 12, dureza=2.8)
    return piel, sandal


# --------------------------------------------------------------------------- #
# La cabeza                                                                       #
# --------------------------------------------------------------------------- #

def banda_cabeza(malla, y0, y1, a0, a1, holgura=0.009, n=16, perfil=None):
    """Una cinta pegada al cráneo, entre dos ángulos (radianes)."""
    fila0 = []
    fila1 = []
    for k in range(n + 1):
        ang = a0 + (a1 - a0) * k / n
        rx0, rz0, cz0 = perfil_en(y0, perfil)
        rx1, rz1, cz1 = perfil_en(y1, perfil)
        fila0.append(punto_anillo(ang, rx0 + holgura, rz0 + holgura, cz0, 0.0, y0))
        fila1.append(punto_anillo(ang, rx1 + holgura, rz1 + holgura, cz1, 0.0, y1))
    a = malla.anade(fila0)
    b = malla.anade(fila1)
    for j in range(n):
        malla.quad(a[j], b[j], b[j + 1], a[j + 1])


def pieza_cabeza(pelo_largo=False, barba=False, banda=False, anillo=False,
                  turbante=False, velo=False, pluma=False, capucha=False,
                  perfil=None, mayor=False, canas=None):
    """Devuelve una malla por cada papel: piel, ojos, pupilas, pelo, labios y
    los tocados (banda, aro, turbante, velo y penacho).

    `perfil` es el perfil del cráneo (base, de mujer o de persona mayor) y
    `mayor` añade los rasgos de la edad: cejas más marcadas, hundimiento de
    las mejillas y sombras de las ojeras.
    """
    m = {nombre: Malla() for nombre in
         ("piel", "ojos", "pupilas", "pelo", "labios", "banda", "anillo",
          "turbante", "velo", "pluma", "capucha")}
    piel, ojos, pupilas, pelo, labios = (m["piel"], m["ojos"], m["pupilas"],
                                         m["pelo"], m["labios"])
    n = 20
    if perfil is None:
        perfil = PERFIL

    # Cráneo.
    filas = [seccion(y, rx, rz, cz, 0.0, n) for (y, rx, rz, cz) in perfil]
    costuras(piel, filas, True)

    # Nariz: puente, punta y base, apoyadas en la cara.
    solid(piel, [
        (0.0, 0.046, 0.071, 0.004, 0.006),
        (0.0, 0.036, 0.078, 0.005, 0.009),
        (0.0, 0.026, 0.082, 0.006, 0.010),
        (0.0, 0.015, 0.080, 0.009, 0.009),
        (0.0, 0.006, 0.073, 0.010, 0.007),
    ], 8)

    # Orejas: pegadas al cráneo de este perfil (el de mujer es más estrecho).
    for lado in (-1, 1):
        oreja = []
        for (y, z, radio_x, radio_z) in (
                (0.026, -0.008, 0.005, 0.010),
                (0.012, -0.006, 0.006, 0.013),
                (-0.008, -0.005, 0.006, 0.012),
                (-0.022, -0.004, 0.005, 0.009)):
            rx_y = perfil_en(y, perfil)[0]
            oreja.append((lado * (rx_y - 0.002), y, z, radio_x, radio_z))
        solid(piel, oreja, 8)

    # Ojos: el globo queda dentro de la cuenca; sólo asoma por delante.
    for lado in (-1, 1):
        solid(ojos, [
            (lado * 0.029, Y_CARA + 0.008, 0.066, 0.0072, 0.0064),
            (lado * 0.029, Y_CARA + 0.003, 0.070, 0.0082, 0.0074),
            (lado * 0.029, Y_CARA - 0.005, 0.069, 0.0082, 0.0072),
            (lado * 0.029, Y_CARA - 0.011, 0.065, 0.0064, 0.0056),
        ], 12)
        solid(pupilas, [
            (lado * 0.029, Y_CARA + 0.005, 0.078, 0.0058, 0.0052),
            (lado * 0.029, Y_CARA, 0.080, 0.0064, 0.0058),
            (lado * 0.029, Y_CARA - 0.005, 0.078, 0.0056, 0.0050),
        ], 12)

    # Cejas.
    ceja = 1.0 if not mayor else 1.25
    for lado in (-1, 1):
        solid(pelo, [
            (lado * 0.029 - 0.013, Y_CARA + 0.018, 0.071, 0.009 * ceja, 0.0038 * ceja),
            (lado * 0.029, Y_CARA + 0.021, 0.075, 0.011 * ceja, 0.0044 * ceja),
            (lado * 0.029 + 0.013, Y_CARA + 0.017, 0.072, 0.008 * ceja, 0.0036 * ceja),
        ], 8)

    # Labios.
    solid(labios, [
        (0.0, Y_BOCA + 0.005, 0.068, 0.017, 0.007),
        (0.0, Y_BOCA, 0.070, 0.019, 0.008),
        (0.0, Y_BOCA - 0.005, 0.066, 0.016, 0.006),
    ], 10, dureza=2.6)

    # Rasgos de la edad: surcos en la frente, bolsas bajo los ojos, surco
    # nasolabial y patas de gallo. Todo es piel esculpida, sin materiales
    # nuevos: el relieve se marca con la luz.
    if mayor:
        for (y, extension) in ((0.124, 0.42), (0.138, 0.35)):
            banda_cabeza(piel, y - 0.0013, y + 0.0013,
                         math.pi / 2 - extension, math.pi / 2 + extension,
                         holgura=0.0016, n=14, perfil=perfil)
        for lado in (-1, 1):
            # Bolsas bajo los ojos.
            solid(piel, [
                (lado * 0.019, Y_CARA - 0.019, 0.0775, 0.007, 0.0035),
                (lado * 0.029, Y_CARA - 0.022, 0.0735, 0.010, 0.0045),
                (lado * 0.038, Y_CARA - 0.019, 0.0685, 0.007, 0.0035),
            ], 8)
            # Surco nasolabial: de la aleta de la nariz a la comisura.
            solid(piel, [
                (lado * 0.015, 0.012, 0.0735, 0.0022, 0.0018),
                (lado * 0.019, 0.002, 0.0695, 0.0024, 0.0020),
                (lado * 0.024, Y_BOCA - 0.008, 0.0525, 0.0020, 0.0016),
            ], 6)
            # Patas de gallo junto al rabillo del ojo.
            solid(piel, [
                (lado * 0.041, Y_CARA + 0.003, 0.067, 0.0018, 0.0014),
                (lado * 0.050, Y_CARA - 0.001, 0.060, 0.0016, 0.0012),
            ], 6)

    # --- Pelo ---
    if pelo_largo:
        # Melena: cae por detrás de los hombros. El arco deja libre la cara:
        # la abertura queda centrada en la frente (+z, pi/2) y mide 84°.
        abertura = math.radians(42)
        inicio = math.pi / 2 + abertura
        arco = TAU - 2 * abertura
        for i in range(n):
            t0 = inicio + arco * i / n
            t1 = inicio + arco * (i + 1) / n
            tira0 = []
            tira1 = []
            for k in range(7):
                y = 0.150 + (-0.105 - 0.150) * k / 6
                rx, rz, cz = perfil_en(y, perfil)
                grow = 1.0 + 0.12 * (k / 6)
                tira0.append(punto_anillo(t0, (rx + 0.011) * grow, (rz + 0.011) * grow, cz - 0.006, 0.0, y))
                tira1.append(punto_anillo(t1, (rx + 0.011) * grow, (rz + 0.011) * grow, cz - 0.006, 0.0, y))
            a = pelo.anade(tira0)
            b = pelo.anade(tira1)
            for j in range(6):
                pelo.quad(a[j], b[j], b[j + 1], a[j + 1])
        # Casquete: cierra la coronilla entre la melena y el velo.
        filas = []
        for k in range(5):
            y = 0.150 + (Y_CIMA - 0.150) * k / 4
            rx, rz, cz = perfil_en(y, perfil)
            fila = []
            for j in range(32):
                ang = TAU * j / 32
                fila.append(punto_anillo(ang, rx + 0.011, rz + 0.011, cz, 0.0, y))
            filas.append(pelo.anade(fila))
        for i in range(4):
            for j in range(32):
                jn = (j + 1) % 32
                pelo.quad(filas[i][j], filas[i][jn], filas[i + 1][jn], filas[i + 1][j])
    elif not turbante:
        # Casquete: sigue el cráneo con raya en la frente. También asoma bajo
        # el velo y bajo la banda (mechones canosos de los mayores).
        n = 32
        for i in range(n):
            t0 = TAU * i / n
            t1 = TAU * (i + 1) / n
            tira0 = []
            tira1 = []
            for k in range(6):
                y = Y_CIMA + (corte_pelo(t0) - Y_CIMA) * k / 5
                rx, rz, cz = perfil_en(y, perfil)
                tira0.append(punto_anillo(t0, rx + 0.010, rz + 0.010, cz, 0.0, y))
                tira1.append(punto_anillo(t1, rx + 0.010, rz + 0.010, cz, 0.0, y))
            a = pelo.anade(tira0)
            b = pelo.anade(tira1)
            for j in range(5):
                pelo.quad(a[j], b[j], b[j + 1], a[j + 1])

    # Barba.
    if barba:
        fondo = -0.150 if mayor else -0.125
        for i in range(n):
            t0 = math.radians(38) + (TAU - math.radians(76)) * i / n
            t1 = math.radians(38) + (TAU - math.radians(76)) * (i + 1) / n
            tira0 = []
            tira1 = []
            for k in range(6):
                y = 0.030 + (fondo - 0.030) * k / 5
                rx, rz, cz = perfil_en(y, perfil)
                tira0.append(punto_anillo(t0, rx + 0.011, rz + 0.011, cz, 0.0, y))
                tira1.append(punto_anillo(t1, rx + 0.011, rz + 0.011, cz, 0.0, y))
            a = pelo.anade(tira0)
            b = pelo.anade(tira1)
            for j in range(5):
                pelo.quad(a[j], b[j], b[j + 1], a[j + 1])
        # Bigote.
        for lado in (-1, 1):
            solid(pelo, [
                (lado * 0.012, Y_BOCA + 0.013, 0.072, 0.011, 0.006),
                (lado * 0.024, Y_BOCA + 0.016, 0.068, 0.009, 0.005),
            ], 8)

    # Banda de la frente: un arco corto por delante.
    if banda:
        banda_cabeza(m["banda"], 0.092, 0.102,
                     math.pi / 2 - math.radians(58), math.pi / 2 + math.radians(58),
                     perfil=perfil)

    # Aro alrededor de la cabeza.
    if anillo:
        banda_cabeza(m["anillo"], 0.152, 0.166, 0.0, TAU, holgura=0.008, n=24,
                     perfil=perfil)

    # Turbante.
    if turbante:
        concha(m["turbante"], [
            (0.0, 0.055, 0.0, 0.086, 0.091),
            (0.0, 0.095, 0.0, 0.096, 0.101),
            (0.0, 0.135, 0.0, 0.094, 0.099),
            (0.0, 0.170, 0.0, 0.086, 0.091),
            (0.0, 0.198, 0.0, 0.064, 0.068),
            (0.0, 0.218, 0.0, 0.026, 0.030),
        ], math.radians(0.001), 0.012, 20)

    # Penacho de la corona.
    if pluma:
        solid(m["pluma"], [
            (0.0, 0.200, -0.008, 0.014, 0.018),
            (0.0, 0.245, -0.016, 0.011, 0.015),
            (0.0, 0.285, -0.022, 0.008, 0.011),
        ], 8)

    # Capucha: cubre el craneo y las orejas, y cae por el cuello.
    if capucha:
        n = 28
        for i in range(n):
            t0 = TAU * i / n
            t1 = TAU * (i + 1) / n
            tira0 = []
            tira1 = []
            for k in range(7):
                y = 0.222 + (corte_capucha(t0) - 0.222) * k / 6
                rx, rz, cz = perfil_en(y, perfil)
                tira0.append(punto_anillo(t0, rx + 0.016, rz + 0.016, cz, 0.0, y))
                tira1.append(punto_anillo(t1, rx + 0.016, rz + 0.016, cz, 0.0, y))
            a = m["capucha"].anade(tira0)
            b = m["capucha"].anade(tira1)
            for j in range(6):
                m["capucha"].quad(a[j], b[j], b[j + 1], a[j + 1])
        # El respaldo de la capucha, que baja por la nuca.
        concha(m["capucha"], [
            (0.0, 0.215, 0.0, 0.030, 0.034),
            (0.0, 0.170, 0.0, 0.078, 0.086),
            (0.0, 0.110, 0.0, 0.092, 0.100),
            (0.0, 0.040, 0.0, 0.100, 0.108),
            (0.0, -0.030, 0.0, 0.106, 0.114),
            (0.0, -0.090, 0.0, 0.112, 0.120),
        ], math.radians(62), 0.014, 20)

    # Velo o capucha: cae por los hombros.
    if velo:
        concha(m["velo"], [
            (0.0, 0.220, 0.0, 0.036, 0.042),
            (0.0, 0.180, 0.0, 0.072, 0.080),
            (0.0, 0.130, 0.0, 0.086, 0.094),
            (0.0, 0.060, 0.0, 0.094, 0.102),
            (0.0, -0.010, 0.0, 0.100, 0.108),
            (0.0, -0.090, 0.0, 0.110, 0.118),
        ], math.radians(58), 0.014, 20)

    return m


def corte_capucha(t):
    """Hasta dónde baja la capucha según el ángulo (la cara va por delante)."""
    d = abs(((t - math.pi / 2 + math.pi) % TAU) - math.pi)
    if d <= 0.55:
        return 0.104                      # en la frente, por encima de las cejas
    if d <= 1.45:
        u = (d - 0.55) / 0.90
        return 0.104 - 0.090 * (u * u * (3 - 2 * u))
    u = min(1.0, (d - 1.45) / (math.pi - 1.45))
    return 0.014 - 0.076 * u               # hasta la nuca


def corte_pelo(t):
    """Altura a la que llega el pelo según el ángulo.

    El ángulo 0 apunta al +x, así que la frente (el +z) está en pi/2.
    """
    d = abs(((t - math.pi / 2 + math.pi) % TAU) - math.pi)
    if d <= 0.70:
        return 0.104                      # en la frente, la raya
    if d <= 1.70:
        u = (d - 0.70) / 1.00
        return 0.104 - 0.044 * (u * u * (3 - 2 * u))
    u = min(1.0, (d - 1.70) / (math.pi - 1.70))
    return 0.060 - 0.052 * u              # hasta la nuca


# --------------------------------------------------------------------------- #
# Cómo es cada personaje                                                          #
# --------------------------------------------------------------------------- #

# Cómo se ve la cabeza de cada uno: melena, barba, tocado...
ASPECTO = {
    "nefi":      dict(pelo_largo=False, barba=False, anillo=True),
    "lehi":      dict(pelo_largo=False, barba=True, banda=True, velo=True,
                      perfil=PERFIL_MAYOR, mayor=True),
    "sariah":    dict(pelo_largo=True, barba=False, velo=True,
                      perfil=PERFIL_MUJER, mayor=True, canas="9a958c"),
    "laman":     dict(pelo_largo=True, barba=False, anillo=True),
    "lemuel":    dict(pelo_largo=False, barba=False, anillo=True),
    "sam":       dict(pelo_largo=False, barba=False, anillo=True),
    "zoram":     dict(pelo_largo=False, barba=False, anillo=True),
    "laban":     dict(pelo_largo=False, barba=False, banda=True, turbante=True, pluma=True),
    "angel":     dict(pelo_largo=True, barba=False, banda=True),
    "panadera":  dict(pelo_largo=True, barba=False, velo=True),
    "aguadora":  dict(pelo_largo=True, barba=False, velo=True),
    "mercader":  dict(pelo_largo=False, barba=False, turbante=True),
    "nino":      dict(pelo_largo=False, barba=False, anillo=True),
    "ismael":    dict(pelo_largo=False, barba=True, banda=True, velo=True),
    "sacerdote": dict(pelo_largo=False, barba=True, banda=True, anillo=True, turbante=True),
    "pastor":    dict(pelo_largo=True, barba=False, velo=True),
    "guia":      dict(pelo_largo=False, barba=False, capucha=True),

    # --- Las esposas (hijas de Ismael) y los hijos de Lehi del desierto ---
    "esposaNefi":   dict(pelo_largo=True, barba=False, velo=True),
    "esposaLaman":  dict(pelo_largo=True, barba=False, velo=True),
    "esposaLemuel": dict(pelo_largo=True, barba=False, velo=True),
    "esposaSam":    dict(pelo_largo=True, barba=False, velo=True),
    "esposaZoram":  dict(pelo_largo=True, barba=False, velo=True),
    "hijoLehi1":    dict(pelo_largo=False, barba=False, anillo=True),
    "hijoLehi2":    dict(pelo_largo=False, barba=False, anillo=True),
    "hijaLehi1":    dict(pelo_largo=True, barba=False, velo=True),
    "hijaLehi2":    dict(pelo_largo=True, barba=False, velo=True),
}

# Los papeles de las piezas sueltas de la cabeza (las que no son piel, ojos,
# pupilas ni labios), en el orden en que están en el archivo.
PAPELES_CABEZA = {
    "nefi":      ["pelo", "anillo"],
    "lehi":      ["banda", "pelo", "velo"],
    "sariah":    ["pelo", "velo"],
    "laman":     ["pelo", "anillo"],
    "lemuel":    ["pelo", "anillo"],
    "sam":       ["pelo", "anillo"],
    "zoram":     ["pelo", "anillo"],
    "laban":     ["pelo", "turbante", "pluma", "banda"],
    "angel":     ["banda", "pelo"],
    "panadera":  ["pelo", "velo"],
    "aguadora":  ["pelo", "velo"],
    "mercader":  ["pelo", "turbante"],
    "nino":      ["pelo", "anillo"],
    "ismael":    ["banda", "pelo", "velo"],
    "sacerdote": ["banda", "pelo", "turbante", "anillo"],
    "pastor":    ["pelo", "velo"],
    "guia":      ["pelo", "capucha"],

    # --- Las esposas (hijas de Ismael) y los hijos de Lehi del desierto ---
    "esposaNefi":   ["pelo", "velo"],
    "esposaLaman":  ["pelo", "velo"],
    "esposaLemuel": ["pelo", "velo"],
    "esposaSam":    ["pelo", "velo"],
    "esposaZoram":  ["pelo", "velo"],
    "hijoLehi1":    ["pelo", "anillo"],
    "hijoLehi2":    ["pelo", "anillo"],
    "hijaLehi1":    ["pelo", "velo"],
    "hijaLehi2":    ["pelo", "velo"],
}

# Las mujeres llevan faldón más ancho.
MUJERES = {"sariah", "panadera", "aguadora",
           "esposaNefi", "esposaLaman", "esposaLemuel", "esposaSam", "esposaZoram",
           "hijaLehi1", "hijaLehi2"}

# Los modelos nuevos: de qué modelo existente salen (mismo esqueleto y mismas
# animaciones) y con qué paleta se pintan. Las claves de la paleta son los
# colores del modelo base (el nombre del material, sin el prefijo "c_") y los
# valores, los colores nuevos.
NUEVOS = {
    "esposaNefi": {
        "base": "sariah", "raiz": "Esposa de Nefi",
        "paleta": {"b5553f": "3f6f8f", "d9a35b": "e8dcc0", "2f7d78": "c9d6de"},
    },
    "esposaLaman": {
        "base": "sariah", "raiz": "Esposa de Laman",
        "paleta": {"b5553f": "7a3a34", "d9a35b": "d8c8b0", "2f7d78": "b08a7a",
                   "3a2316": "2f1c12"},
    },
    "esposaLemuel": {
        "base": "sariah", "raiz": "Esposa de Lemuel",
        "paleta": {"b5553f": "4f6a3a", "d9a35b": "d8cdb0", "2f7d78": "a8b48a"},
    },
    "esposaSam": {
        "base": "sariah", "raiz": "Esposa de Sam",
        "paleta": {"b5553f": "8a6a9a", "d9a35b": "e0d0b0", "2f7d78": "c0b0d0",
                   "3a2316": "4a2a18"},
    },
    "esposaZoram": {
        "base": "sariah", "raiz": "Esposa de Zoram",
        "paleta": {"b5553f": "6a6a7a", "d9a35b": "d0c8b8", "2f7d78": "a8a8b8",
                   "3a2316": "2f2418"},
    },
    "hijoLehi1": {
        "base": "nino", "raiz": "Hijo de Lehi",
        "paleta": {"c46a3a": "4a7a8a", "3f7f6a": "d8cdb0"},
    },
    "hijoLehi2": {
        "base": "nino", "raiz": "Hijo de Lehi",
        "paleta": {"c46a3a": "8a7a4a", "3f7f6a": "e0d0b0", "d8b23c": "c9a53c"},
    },
    "hijaLehi1": {
        "base": "nino", "raiz": "Hija de Lehi",
        "paleta": {"c46a3a": "b06a8a", "3f7f6a": "e8dcc0", "d8b23c": "d9c9a3"},
    },
    "hijaLehi2": {
        "base": "nino", "raiz": "Hija de Lehi",
        "paleta": {"c46a3a": "5a8a7a", "3f7f6a": "e0d8c0", "d8b23c": "c9d9c9"},
    },
}


# --------------------------------------------------------------------------- #
# Reconstrucción de un modelo                                                     #
# --------------------------------------------------------------------------- #

def clasifica_cabeza(primitiva, posiciones) -> str:
    """Deduce qué papel cumple una pieza de la cabeza según su forma."""
    xs = [p[0] for p in posiciones]
    ys = [p[1] for p in posiciones]
    ancho = max(abs(min(xs)), abs(max(xs)))
    ymin = min(ys)
    ymax = max(ys)
    if ancho >= 0.17:
        return "velo"          # más ancha que la cabeza: es una manta
    if ancho <= 0.06 and ymin >= 0.24:
        return "pluma"          # penacho estrecho y alto
    if ymin >= 0.19 and ymax >= 0.30:
        return "turbante"       # paño que envuelve la cabeza
    if ymin >= 0.16 and ymax <= 0.21 and ancho <= 0.09:
        return "banda"          # cinta estrecha en la frente
    if ymin >= 0.19 and ymax <= 0.25:
        return "anillo"         # aro alrededor de la cabeza
    return "pelo"


def papeles_de_cabeza(nombre: str) -> list[str]:
    """Los papeles de las piezas sueltas de la cabeza, en su orden.

    Las cuatro primeras piezas de la cabeza son siempre la piel, los ojos, las
    pupilas y los labios; las que quedan son el pelo y los tocados. El orden
    se escribe a mano porque la forma que dibuja el generador no sirve para
    deducirlo: al volver a generar, una cinta ya generada se parece a un
    casquete de pelo y se confundían.
    """
    return PAPELES_CABEZA.get(nombre, [])


def rol_de_cabeza(nombre: str, indice: int) -> str:
    """El papel de la pieza `indice` de la cabeza de este modelo."""
    if indice == 0:
        return "piel"
    if indice == 1:
        return "ojos"
    if indice == 2:
        return "pupilas"
    if indice == 4:
        return "labios"
    papeles = papeles_de_cabeza(nombre)
    sueltos = [i for i in range(1, 12) if i not in (0, 1, 2, 4)]
    if indice in sueltos:
        pos = sueltos.index(indice)
        if pos < len(papeles):
            return papeles[pos]
    return "pelo"


def reconstruye(nombre: str, origen: Glb, destino: str) -> None:
    doc = origen.json
    constru = ConstructorGlb(origen)
    aspect = dict(ASPECTO.get(nombre, {}))
    mujer = nombre in MUJERES
    if mujer and "perfil" not in aspect:
        aspect["perfil"] = PERFIL_MUJER

    mallas = {m["name"]: i for i, m in enumerate(doc["meshes"])}
    mats = {m["name"]: [pr["material"] for pr in m["primitives"]]
            for m in doc["meshes"]}

    def mat(malla, idx):
        return mats[malla][idx]

    # --- cadera ---
    tunica, manto = pieza_cadera(mujer)
    constru.escribe_malla(mallas["cadera"], [
        {"malla": tunica, "material": mat("cadera", 0)},
        {"malla": manto, "material": mat("cadera", 1)},
    ])

    # --- torso (los accesorios se copian) ---
    tunica, manto, piel, cinto = pieza_torso(mujer)
    piezas = [
        {"malla": tunica, "material": mat("torso", 0)},
        {"malla": cinto, "material": mat("torso", 1)},
        {"malla": manto, "material": mat("torso", 2)},
        {"malla": piel, "material": mat("torso", 3)},
    ]
    for prim in doc["meshes"][mallas["torso"]]["primitives"][4:]:
        # Los adornos que estaban sobre la cabeza (cintas, turbantes) se
        # descartan: la cabeza nueva es mas pequena y lleva su propio tocado.
        puntos = origen.posiciones(prim["attributes"]["POSITION"])
        en_la_cabeza = (min(p[1] for p in puntos) > 0.47 and
                        max(p[2] for p in puntos) > 0.02)
        if en_la_cabeza:
            continue
        piezas.append(constru.copia_primitiva(prim))
    constru.escribe_malla(mallas["torso"], piezas)

    # --- cabeza ---
    cabeza = pieza_cabeza(**aspect)
    piezas = []
    for indice, prim in enumerate(doc["meshes"][mallas["cabeza"]]["primitives"]):
        rol = rol_de_cabeza(nombre, indice)
        if not cabeza[rol].posiciones:
            # No hay cómo rehacer ese tocado: se copia el original.
            piezas.append(constru.copia_primitiva(prim))
            continue
        piezas.append({"malla": cabeza[rol], "material": prim["material"]})
    constru.escribe_malla(mallas["cabeza"], piezas)

    # Canas: el pelo (y con él las cejas) se pinta de gris en el material que
    # ya usa la pieza de pelo, sin añadir materiales nuevos.
    canas = aspect.get("canas")
    if canas:
        for indice, prim in enumerate(constru.doc["meshes"][mallas["cabeza"]]["primitives"]):
            if rol_de_cabeza(nombre, indice) != "pelo":
                continue
            material = constru.doc["materials"][prim["material"]]
            pbr = material.setdefault("pbrMetallicRoughness", {})
            pbr["baseColorFactor"] = [int(canas[i:i + 2], 16) / 255
                                      for i in (0, 2, 4)] + [1.0]

    # --- extremidades ---
    for lado in ("izq", "der"):
        nombre_malla = "brazo_" + lado
        manga = pieza_brazo(mujer)
        # En la mujer la manga es de la túnica, no del manto: los faldones
        # dorados quedan como chal sobre los hombros, sin hombreras.
        material_brazo = mat("antebrazo_" + lado, 0) if mujer else mat(nombre_malla, 0)
        constru.escribe_malla(mallas[nombre_malla], [
            {"malla": manga, "material": material_brazo},
        ])

        nombre_malla = "antebrazo_" + lado
        manga, piel = pieza_antebrazo(mujer)
        constru.escribe_malla(mallas[nombre_malla], [
            {"malla": manga, "material": mat(nombre_malla, 0)},
            {"malla": piel, "material": mat(nombre_malla, 1)},
        ])

        nombre_malla = "mano_" + lado
        piel = pieza_mano()
        piezas = [{"malla": piel, "material": mat(nombre_malla, 0)}]
        for prim in doc["meshes"][mallas[nombre_malla]]["primitives"][1:]:
            piezas.append(constru.copia_primitiva(prim))
        constru.escribe_malla(mallas[nombre_malla], piezas)

        nombre_malla = "muslo_" + lado
        tunica = pieza_muslo()
        constru.escribe_malla(mallas[nombre_malla], [
            {"malla": tunica, "material": mat(nombre_malla, 0)},
        ])

        nombre_malla = "pierna_" + lado
        piel = pieza_pierna()
        constru.escribe_malla(mallas[nombre_malla], [
            {"malla": piel, "material": mat(nombre_malla, 0)},
        ])

        nombre_malla = "pie_" + lado
        piel, sandal = pieza_pie()
        constru.escribe_malla(mallas[nombre_malla], [
            {"malla": piel, "material": mat(nombre_malla, 0)},
            {"malla": sandal, "material": mat(nombre_malla, 1)},
        ])

    constru.ajusta_esqueleto(mujer)
    constru.finaliza(destino)


def crear_base_guia(origen: str, destino: str) -> None:
    """El modelo base del hombre del manto blanco.

    Se parte del de Saríah —mismo esqueleto, misma capucha— y se pinta todo
    de blanco: túnica, manto, capucha y cinturón.
    """
    glb = Glb(origen)
    doc = json.loads(json.dumps(glb.json))
    for mat in doc.get("materials", []):
        nombre = mat.get("name", "").replace("c_", "")
        color = PALETA_GUIA.get(nombre)
        if not color:
            continue
        pbr = mat.setdefault("pbrMetallicRoughness", {})
        pbr["baseColorFactor"] = [int(color[i:i + 2], 16) / 255 for i in (0, 2, 4)] + [1.0]
    escribir_glb(destino, doc, glb.bin)


# La paleta del hombre del manto blanco: de qué color es cada pieza del modelo
# de Saríah que se usa de base.
PALETA_GUIA = {
    "b5553f": "f4efe8",   # la túnica, blanca
    "d9a35b": "f4efe8",   # el manto, blanco
    "5b3a29": "d8cfb8",   # el cinturón, de un blanco sucio
    "c08c6a": "d9a577",   # la piel
    "3a2316": "2f2418",   # el pelo (queda tapado por la capucha)
    "2f7d78": "f4efe8",   # la capucha, blanca
}


def main() -> None:
    parser = argparse.ArgumentParser(description="Rehace los modelos 3D de los personajes")
    parser.add_argument("--modelos", default=os.path.join(RAIZ, "modelos"))
    parser.add_argument("--salida", default=None, help="carpeta donde escribir (por defecto, la de origen)")
    parser.add_argument("--solo", default=None, help="lista de modelos separados por comas")
    args = parser.parse_args()

    origen = args.modelos
    salida = args.salida or args.modelos
    os.makedirs(salida, exist_ok=True)

    # El hombre del manto blanco no tiene modelo propio todavía: se parte del
    # de Saríah, que tiene el mismo esqueleto y una capucha, y se pinta de
    # blanco. Una vez creado, el archivo se vuelve su propia base.
    base_guia = os.path.join(origen, "guia.glb")
    if not os.path.exists(base_guia):
        crear_base_guia(os.path.join(origen, "sariah.glb"), base_guia)
        print("creado el modelo base:", base_guia)

    lista = list(ASPECTO)
    if args.solo:
        lista = [x.strip() for x in args.solo.split(",") if x.strip()]

    for nombre in lista:
        ruta = os.path.join(origen, nombre + ".glb")
        if not os.path.exists(ruta):
            print("no existe:", ruta)
            continue
        destino = os.path.join(salida, nombre + ".glb")
        reconstruye(nombre, Glb(ruta), destino)
        print("rehecho:", nombre)

    # Los modelos nuevos no tienen archivo propio: se reconstruyen a partir de
    # su base (mismo esqueleto y animaciones) y se pintan con su paleta.
    for nombre, spec in NUEVOS.items():
        if args.solo and nombre not in lista:
            continue
        base = os.path.join(origen, spec["base"] + ".glb")
        if not os.path.exists(base):
            print("no existe la base:", base)
            continue
        destino = os.path.join(salida, nombre + ".glb")
        reconstruye(nombre, Glb(base), destino)
        pinta_modelo(destino, spec.get("paleta", {}), spec.get("raiz"))
        print("creado:", nombre)


if __name__ == "__main__":
    main()
