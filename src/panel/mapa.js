// El mapa del panel: dónde está cada visitante.
//
// Los puntos celestes salen de la IP (una estimación) y los naranjas de la
// posición que el jugador compartió a mano. El mundo se descarga una vez y
// se queda en memoria; si no hay red, el mapa se dibuja sin fondo.

import { fechaHora } from "./panel.js";

const MUNDO = "/src/datos/mundo.geojson";
const COLOR_IP = "#56cfe1";
const COLOR_GPS = "#f4a261";

const estado = { mapa: null, capa: null, mundo: null };

function inicializarMapa(contenedor) {
  if (estado.mapa) return true;
  if (typeof window.L === "undefined") return false;
  const mapa = window.L.map(contenedor, {
    center: [20, 0],
    zoom: 2,
    minZoom: 2,
    maxZoom: 10,
    maxBounds: [[-85, -200], [85, 200]],
    maxBoundsViscosity: 0.8,
    worldCopyJump: false
  });
  mapa.attributionControl.setPrefix(false);
  mapa.attributionControl.addAttribution("Natural Earth · Leaflet");
  estado.mapa = mapa;
  estado.capa = window.L.layerGroup().addTo(mapa);
  return true;
}

async function cargarMundo() {
  if (estado.mundo) return estado.mundo;
  const respuesta = await fetch(MUNDO, { cache: "force-cache" });
  if (!respuesta.ok) throw new Error("No se pudo cargar el mapa mundial.");
  estado.mundo = await respuesta.json();
  return estado.mundo;
}

// "México · Jalisco · Guadalajara", o lo que se sepa del sitio.
export function lugarDe(visitante) {
  const partes = [visitante.country, visitante.region, visitante.city];
  const texto = partes.filter((parte) => parte && String(parte).trim()).join(" · ");
  return texto || "Sin lugar";
}

export function coordenadasDe(visitante) {
  if (typeof visitante.latitude !== "number" || typeof visitante.longitude !== "number") {
    return "Sin coordenadas";
  }
  return visitante.latitude.toFixed(4) + ", " + visitante.longitude.toFixed(4);
}

function fechaDe(visitante) {
  const marca = Number(visitante.updated_at) * 1000;
  return marca ? fechaHora(marca) : "—";
}

function fichaDe(visitante) {
  const ficha = document.createElement("div");
  ficha.className = "ficha";
  const gps = visitante.source === "gps";
  const titulo = document.createElement("p");
  titulo.className = "nombre";
  titulo.textContent = (gps ? "GPS" : "IP") + " · " + visitante.visitor_id;
  ficha.appendChild(titulo);
  for (const linea of [
    "Fuente: " + (gps ? "ubicación compartida" : "estimación por la IP"),
    "Lugar: " + lugarDe(visitante),
    "Coordenadas: " + coordenadasDe(visitante),
    "Actualizado: " + fechaDe(visitante)
  ]) {
    const parrafo = document.createElement("p");
    parrafo.textContent = linea;
    ficha.appendChild(parrafo);
  }
  return ficha;
}

// Pinta los puntos. Devuelve { ok, mensaje } para que la página avise.
export function pintarMapa(contenedor, visitantes) {
  if (!contenedor) return { ok: false, mensaje: "No se pudo preparar el mapa." };
  if (!inicializarMapa(contenedor)) {
    return { ok: false, mensaje: "No se pudo cargar la librería del mapa." };
  }
  const capa = estado.capa;
  capa.clearLayers();
  if (estado.mundo) {
    const fondo = window.L.geoJSON(estado.mundo, {
      interactive: false,
      style: { color: "#a69e88", weight: 0.6, fillColor: "#d9d2be", fillOpacity: 0.92 }
    });
    fondo.addTo(capa);
  }
  let pintados = 0;
  for (const visitante of visitantes || []) {
    if (typeof visitante.latitude !== "number" || typeof visitante.longitude !== "number") continue;
    const gps = visitante.source === "gps";
    const radio = 5 + Math.min(9, Math.sqrt(Math.max(1, visitante.location_count || 1)) * 2.5);
    const marcador = window.L.circleMarker([visitante.latitude, visitante.longitude], {
      radius: radio,
      color: "#ffffff",
      weight: 1.2,
      fillColor: gps ? COLOR_GPS : COLOR_IP,
      fillOpacity: 0.88
    });
    marcador.bindPopup(fichaDe(visitante), { minWidth: 220 });
    marcador.addTo(capa);
    pintados += 1;
  }
  return {
    ok: true,
    pintados,
    mensaje: pintados
      ? pintados + (pintados === 1 ? " punto en el mapa." : " puntos en el mapa.")
      : "Todavía no hay ningún punto en el mapa."
  };
}

// Carga el mundo y pinta los puntos. Devuelve { ok, mensaje }.
export async function mostrarMapa(contenedor, visitantes) {
  if (!contenedor) return { ok: false, mensaje: "No se pudo preparar el mapa." };
  try {
    await cargarMundo();
  } catch (e) {
    // El mundo es lo bonito: sin él, los puntos se pintan igual.
    estado.mundo = null;
  }
  return pintarMapa(contenedor, visitantes);
}
