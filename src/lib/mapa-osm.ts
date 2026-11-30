// Mapas con OpenStreetMap + Leaflet: no requieren llave de API ni facturación.
// Leaflet se carga desde CDN (igual que antes se cargaba Google Maps), sin instalar paquetes.

// Tipo laxo a propósito: Leaflet se carga en tiempo de ejecución desde el CDN.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Leaflet = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type MapaLeaflet = any;

export type TipoMapa = "satellite" | "roadmap";

export const CENTRO_COSTA_RICA = { lat: 9.9281, lng: -84.0907 };

const LEAFLET_VERSION = "1.9.4";
const LEAFLET_CSS = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css`;
const LEAFLET_JS = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js`;

const OSM_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const ESRI_IMAGEN_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const ESRI_ETIQUETAS_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
const ESRI_ATTR = "Imágenes &copy; Esri, Maxar, Earthstar Geographics";

let pendiente: Promise<Leaflet> | null = null;

export function cargarLeaflet(): Promise<Leaflet> {
  const ventana = window as unknown as { L?: Leaflet };
  if (ventana.L) return Promise.resolve(ventana.L);
  if (pendiente) return pendiente;
  pendiente = new Promise<Leaflet>((resolve, reject) => {
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.id = "leaflet-js";
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => {
      if (ventana.L) {
        resolve(ventana.L);
      } else {
        pendiente = null;
        reject(new Error("No se pudo cargar el mapa."));
      }
    };
    script.onerror = () => {
      script.remove();
      pendiente = null;
      reject(new Error("No se pudo cargar el mapa."));
    };
    document.head.appendChild(script);
  });
  return pendiente;
}

// Capa base: "satellite" = imagen satelital con nombres de calles y lugares; "roadmap" = mapa clásico.
export function crearCapaBase(L: Leaflet, tipo: TipoMapa): MapaLeaflet {
  const grupo: MapaLeaflet = L.layerGroup();
  if (tipo === "satellite") {
    L.tileLayer(ESRI_IMAGEN_URL, { attribution: ESRI_ATTR, maxZoom: 19 }).addTo(grupo);
    L.tileLayer(ESRI_ETIQUETAS_URL, { maxZoom: 19 }).addTo(grupo);
  } else {
    L.tileLayer(OSM_URL, { attribution: OSM_ATTR, maxZoom: 19, subdomains: "abc" }).addTo(grupo);
  }
  return grupo;
}

const ESCAPE_HTML: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escaparHtml(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ESCAPE_HTML[c]);
}
