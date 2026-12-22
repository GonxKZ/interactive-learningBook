/**
 * Las dos tablas que guardan las claves en las propias casillas y, si la suya está ocupada, prueban con la
 * siguiente: el sondeo lineal de toda la vida y el de Robin Hood, que le quita el sitio a quien esté más
 * cerca del suyo.
 */
import type { ClaveMudada, FinDeSondeo, GrabadoraDeTabla, Manera } from './hechos.ts';
import { crecer } from './mudanza.ts';
import type { Traslado } from './mudanza.ts';
import {
  CASILLA,
  LAPIDA,
  VACIA,
  direccionDeCasilla,
  distancia,
  seEncuentraLoQueHay,
  sitioDe,
} from './modelo.ts';
import type { Forma, Tabla } from './modelo.ts';

const LINEA = 64;

/** Una casilla y lo que se acaba de leer en ella. */
interface Leida {
  readonly casilla: number;
  readonly contenido: number;
}

interface Sondeo {
  readonly esta: boolean;
  /** Donde se ha parado: la clave, una vacía o, en Robin Hood, una que está más cerca de su sitio. */
  readonly parada: Leida;
  /** La primera marca de borrado que ha visto por el camino. */
  readonly lapida: number | null;
}

const lee = (g: GrabadoraDeTabla, tabla: Tabla, casilla: number): number =>
  g.leer(direccionDeCasilla(tabla, casilla), CASILLA);
const escribe = (g: GrabadoraDeTabla, tabla: Tabla, casilla: number, contenido: number): void =>
  g.escribir(direccionDeCasilla(tabla, casilla), CASILLA, contenido);
const siguienteA = ({ capacidad }: Tabla, casilla: number): number => (casilla + 1) & (capacidad - 1);

const cambiaDeLinea = (tabla: Tabla, casilla: number): boolean =>
  siguienteA(tabla, casilla) === 0 || direccionDeCasilla(tabla, casilla + 1) % LINEA === 0;

const finDe = (forma: Forma, tabla: Tabla, clave: number, { casilla, contenido }: Leida): FinDeSondeo => {
  if (contenido === clave) return 'esta';
  if (contenido === VACIA) return 'vacia';
  if (forma.estrategia !== 'robin-hood') return 'sigue';
  return distancia(forma, tabla, contenido, casilla) < distancia(forma, tabla, clave, casilla)
    ? 'mas-cerca'
    : 'sigue';
};

/** Mira casillas desde la que le toca a la clave. Cada paso son las de una misma línea de caché. */
function sondear(g: GrabadoraDeTabla, forma: Forma, clave: number): Sondeo {
  const { tabla } = g.cabecera();
  const sitio = sitioDe(forma, tabla, clave);
  const fiable = seEncuentraLoQueHay(forma);
  let lapida: number | null = null;
  let desde = sitio;
  let lapidas = 0;
  for (let casilla = sitio; ; casilla = siguienteA(tabla, casilla)) {
    const contenido = lee(g, tabla, casilla);
    g.comparar();
    const fin = finDe(forma, tabla, clave, { casilla, contenido });
    if (contenido === LAPIDA) {
      lapida ??= casilla;
      lapidas += 1;
    }
    if (fin === 'sigue' && !cambiaDeLinea(tabla, casilla)) continue;
    g.paso({ tipo: 'sondea', clave, desde, hasta: casilla, fin, lapidas, empieza: desde === sitio, fiable });
    if (fin !== 'sigue') return { esta: fin === 'esta', parada: { casilla, contenido }, lapida };
    desde = siguienteA(tabla, casilla);
    lapidas = 0;
  }
}

/** La primera casilla, desde la que le toca, donde la clave se puede quedar. Se sabe que no está dentro. */
function buscarHueco(g: GrabadoraDeTabla, forma: Forma, tabla: Tabla, clave: number): Leida {
  for (let casilla = sitioDe(forma, tabla, clave); ; casilla = siguienteA(tabla, casilla)) {
    const contenido = lee(g, tabla, casilla);
    g.comparar();
    if (finDe(forma, tabla, clave, { casilla, contenido }) !== 'sigue') return { casilla, contenido };
  }
}

/**
 * Deja la clave en la casilla en la que se paró la búsqueda. Si allí había otra, esa sigue buscando sitio,
 * y puede quitárselo a una tercera.
 */
function colocar(
  g: GrabadoraDeTabla,
  forma: Forma,
  tabla: Tabla,
  clave: number,
  parada: Leida,
  alDejar?: (dejada: number, donde: Leida) => void,
): void {
  let lleva = clave;
  let { casilla, contenido } = parada;
  escribe(g, tabla, casilla, lleva);
  alDejar?.(lleva, { casilla, contenido });
  while (contenido !== VACIA) {
    lleva = contenido;
    do {
      casilla = siguienteA(tabla, casilla);
      contenido = lee(g, tabla, casilla);
      g.comparar();
    } while (finDe(forma, tabla, lleva, { casilla, contenido }) === 'sigue');
    escribe(g, tabla, casilla, lleva);
    alDejar?.(lleva, { casilla, contenido });
  }
}

const traslado = (forma: Forma): Traslado => ({
  tanda: LINEA / CASILLA,
  limpiar: (g, tabla) => {
    for (let casilla = 0; casilla < tabla.capacidad; casilla += 1) escribe(g, tabla, casilla, VACIA);
  },
  mudar: (g, vieja, nueva, desde, hasta) => {
    const claves: ClaveMudada[] = [];
    for (let casilla = desde; casilla < hasta; casilla += 1) {
      const clave = lee(g, vieja, casilla);
      if (clave >= LAPIDA) continue;
      colocar(g, forma, nueva, clave, buscarHueco(g, forma, nueva, clave));
      claves.push({ clave, nodo: null });
    }
    return claves;
  },
});

/** Corre hacia el hueco las claves que dejarían de encontrarse, hasta dar con una casilla vacía. */
function cerrarHueco(g: GrabadoraDeTabla, forma: Forma, quitada: number): void {
  const { tabla } = g.cabecera();
  const { capacidad } = tabla;
  let hueco = quitada;
  for (let casilla = siguienteA(tabla, quitada); ; casilla = siguienteA(tabla, casilla)) {
    const clave = lee(g, tabla, casilla);
    g.comparar();
    const lejos = clave === VACIA ? 0 : distancia(forma, tabla, clave, casilla);
    if (clave === VACIA || (forma.estrategia === 'robin-hood' && lejos === 0)) {
      escribe(g, tabla, hueco, VACIA);
      g.paso({ tipo: 'cierra-hueco', casilla: hueco, vista: casilla });
      return;
    }
    // Puede retroceder hasta su sitio, y no más: si el hueco está antes, se queda donde está.
    if (lejos >= (casilla - hueco + capacidad) % capacidad) {
      escribe(g, tabla, hueco, clave);
      g.paso({ tipo: 'corre', clave, de: casilla, a: hueco });
      hueco = casilla;
    } else {
      g.paso({ tipo: 'se-queda', clave, casilla, hueco });
    }
  }
}

export const sondeo: Manera = {
  buscar: (g, forma, clave) => {
    const { esta, parada } = sondear(g, forma, clave);
    return esta ? parada.casilla : null;
  },
  poner: (g, forma, clave) => {
    const { esta, parada, lapida } = sondear(g, forma, clave);
    if (esta) return false;
    let donde: Leida = lapida === null ? parada : { casilla: lapida, contenido: LAPIDA };
    if (lapida === null && g.cabecera().libres === 0) {
      crecer(g, forma, traslado(forma));
      const { tabla } = g.cabecera();
      donde = buscarHueco(g, forma, tabla, clave);
      const { casilla, contenido } = donde;
      const ocupadaPor = contenido === VACIA ? null : contenido;
      g.paso({ tipo: 'busca-hueco', clave, casilla, ocupadaPor, conControl: false });
    }
    const { tabla, n, libres } = g.cabecera();
    if (donde.contenido === LAPIDA) {
      escribe(g, tabla, donde.casilla, clave);
      g.ponerCabecera({ n: n + 1 });
      g.paso({ tipo: 'ocupa', clave, casilla: donde.casilla, era: 'lapida', etiqueta: null });
      return true;
    }
    colocar(g, forma, tabla, clave, donde, (dejada, { casilla, contenido }) => {
      if (contenido === VACIA) {
        g.ponerCabecera({ n: n + 1, libres: libres - 1 });
        g.paso({ tipo: 'ocupa', clave: dejada, casilla, era: 'vacia', etiqueta: null });
        return;
      }
      g.paso({
        tipo: 'desaloja',
        clave: dejada,
        casilla,
        sale: contenido,
        lejos: distancia(forma, tabla, dejada, casilla),
        cerca: distancia(forma, tabla, contenido, casilla),
      });
    });
    return true;
  },
  quitar: (g, forma, clave) => {
    const {
      esta,
      parada: { casilla },
    } = sondear(g, forma, clave);
    if (!esta) return false;
    const { tabla, n, libres } = g.cabecera();
    if (forma.borrado === 'desplazar') {
      g.ponerCabecera({ n: n - 1, libres: libres + 1 });
      cerrarHueco(g, forma, casilla);
      return true;
    }
    const conLapida = forma.borrado === 'lapidas';
    escribe(g, tabla, casilla, conLapida ? LAPIDA : VACIA);
    // Una marca sigue ocupando sitio: las búsquedas tienen que pasar por encima.
    g.ponerCabecera({ n: n - 1, libres: conLapida ? libres : libres + 1 });
    g.paso({ tipo: 'borra', clave, casilla, queda: conLapida ? 'lapida' : 'vacia', nadiePasa: false });
    return true;
  },
};
