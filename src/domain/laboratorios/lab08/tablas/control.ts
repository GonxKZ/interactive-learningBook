/**
 * La tabla con bytes de control: por cada casilla hay un byte que dice si está vacía y, si no, guarda siete
 * bits de la huella de su clave. Las casillas se miran de dieciséis en dieciséis con una instrucción.
 */
import type { ClaveMudada, GrabadoraDeTabla, Manera } from './hechos.ts';
import { crecer } from './mudanza.ts';
import type { Traslado } from './mudanza.ts';
import {
  CASILLA,
  CONTROL_LAPIDA,
  CONTROL_VACIA,
  GRUPO,
  direccionDeCasilla,
  etiquetaDe,
  seEncuentraLoQueHay,
  sitioDe,
} from './modelo.ts';
import type { Forma, Tabla } from './modelo.ts';

/** Una casilla y su byte de control, que ya se ha leído. */
interface Hueco {
  readonly casilla: number;
  readonly control: number;
}

interface Busqueda {
  readonly casilla: number | null;
  /** Si en el grupo donde ha acabado queda alguna casilla vacía. */
  readonly hayVacia: boolean;
  /** La primera casilla sin clave que ha visto. */
  readonly hueco: Hueco | null;
}

const direccionDeControl = ({ control, casillas }: Tabla, casilla: number): number =>
  (control ?? casillas) + casilla;

function leerGrupo(g: GrabadoraDeTabla, juntos: boolean, tabla: Tabla, grupo: number): readonly number[] {
  const desde = direccionDeControl(tabla, grupo * GRUPO);
  if (juntos) return g.leerJuntos(desde, 1, GRUPO);
  return Array.from({ length: GRUPO }, (_, orden) => g.leer(desde + orden, 1));
}

function primerHueco(bytes: readonly number[], grupo: number): Hueco | null {
  const orden = bytes.findIndex((control) => control >= CONTROL_VACIA);
  const control = bytes[orden];
  return control === undefined ? null : { casilla: grupo * GRUPO + orden, control };
}

/** Los grupos en que se busca: el suyo y luego a saltos de 1, 2, 3… que pasan por todos una vez. */
const otroGrupo = ({ capacidad }: Tabla, grupo: number, vuelta: number): number =>
  (grupo + vuelta) & (capacidad / GRUPO - 1);

function recorrer(g: GrabadoraDeTabla, forma: Forma, clave: number): Busqueda {
  const { tabla } = g.cabecera();
  const etiqueta = etiquetaDe(forma, clave);
  const fiable = seEncuentraLoQueHay(forma);
  let hueco: Hueco | null = null;
  let grupo = sitioDe(forma, tabla, clave);
  for (let vuelta = 1; ; vuelta += 1) {
    const juntos = forma.deUnVistazo;
    const bytes = leerGrupo(g, juntos, tabla, grupo);
    g.comparar(juntos ? 1 : GRUPO);
    const primera = grupo * GRUPO;
    const coinciden = bytes.flatMap((control, orden) => (control === etiqueta ? [primera + orden] : []));
    const hayVacia = bytes.includes(CONTROL_VACIA);
    g.paso({
      tipo: 'mira-grupo',
      clave,
      etiqueta,
      grupo,
      coinciden,
      hayVacia,
      lapidas: bytes.filter((control) => control === CONTROL_LAPIDA).length,
      juntos,
      empieza: vuelta === 1,
      fiable,
    });
    for (const casilla of coinciden) {
      const suya = g.leer(direccionDeCasilla(tabla, casilla), CASILLA);
      g.comparar();
      const queda = casilla !== coinciden.at(-1) ? 'otra' : hayVacia ? 'no-esta' : 'otro-grupo';
      g.paso({
        tipo: 'mira-casilla',
        clave,
        casilla,
        suya,
        despues: suya === clave ? 'esta' : queda,
        fiable,
      });
      if (suya === clave) return { casilla, hayVacia, hueco };
    }
    hueco ??= primerHueco(bytes, grupo);
    if (hayVacia) return { casilla: null, hayVacia, hueco };
    grupo = otroGrupo(tabla, grupo, vuelta);
  }
}

/** La primera casilla sin clave en el camino de una clave que se sabe que no está. */
function buscarHueco(g: GrabadoraDeTabla, forma: Forma, tabla: Tabla, clave: number): Hueco {
  let grupo = sitioDe(forma, tabla, clave);
  for (let vuelta = 1; ; vuelta += 1) {
    const hueco = primerHueco(leerGrupo(g, forma.deUnVistazo, tabla, grupo), grupo);
    g.comparar(forma.deUnVistazo ? 1 : GRUPO);
    if (hueco !== null) return hueco;
    grupo = otroGrupo(tabla, grupo, vuelta);
  }
}

function escribir(g: GrabadoraDeTabla, forma: Forma, tabla: Tabla, casilla: number, clave: number): void {
  g.escribir(direccionDeControl(tabla, casilla), 1, etiquetaDe(forma, clave));
  g.escribir(direccionDeCasilla(tabla, casilla), CASILLA, clave);
}

const traslado = (forma: Forma): Traslado => ({
  tanda: GRUPO,
  limpiar: (g, tabla) => {
    for (let casilla = 0; casilla < tabla.capacidad; casilla += GRUPO)
      g.escribirJuntos(
        direccionDeControl(tabla, casilla),
        1,
        Array.from({ length: GRUPO }, () => CONTROL_VACIA),
      );
  },
  mudar: (g, vieja, nueva, desde) => {
    const claves: ClaveMudada[] = [];
    for (const [orden, control] of leerGrupo(g, forma.deUnVistazo, vieja, desde / GRUPO).entries()) {
      if (control >= CONTROL_VACIA) continue;
      const clave = g.leer(direccionDeCasilla(vieja, desde + orden), CASILLA);
      escribir(g, forma, nueva, buscarHueco(g, forma, nueva, clave).casilla, clave);
      claves.push({ clave, nodo: null });
    }
    return claves;
  },
});

export const control: Manera = {
  buscar: (g, forma, clave) => recorrer(g, forma, clave).casilla,
  poner: (g, forma, clave) => {
    const { casilla: suya, hueco } = recorrer(g, forma, clave);
    if (suya !== null) return false;
    let donde = hueco;
    if (donde === null || (donde.control === CONTROL_VACIA && g.cabecera().libres === 0)) {
      crecer(g, forma, traslado(forma));
      const { tabla } = g.cabecera();
      donde = buscarHueco(g, forma, tabla, clave);
      g.paso({ tipo: 'busca-hueco', clave, casilla: donde.casilla, ocupadaPor: null, conControl: true });
    }
    const { tabla, n, libres } = g.cabecera();
    const { casilla, control: antes } = donde;
    escribir(g, forma, tabla, casilla, clave);
    const eraVacia = antes === CONTROL_VACIA;
    g.ponerCabecera({ n: n + 1, libres: eraVacia ? libres - 1 : libres });
    const era = eraVacia ? 'vacia' : 'lapida';
    g.paso({ tipo: 'ocupa', clave, casilla, era, etiqueta: etiquetaDe(forma, clave) });
    return true;
  },
  quitar: (g, forma, clave) => {
    const { casilla, hayVacia } = recorrer(g, forma, clave);
    if (casilla === null) return false;
    const { tabla, n, libres } = g.cabecera();
    // Si al grupo le queda una vacía, ninguna búsqueda ha pasado nunca de él: no hace falta marca. Eso vale
    // si las vacías lo han estado siempre, y no si alguna se vació sin mirar.
    const nadiePasa = hayVacia && seEncuentraLoQueHay(forma);
    const queda = nadiePasa || forma.borrado === 'a-lo-bruto' ? 'vacia' : 'lapida';
    g.escribir(direccionDeControl(tabla, casilla), 1, queda === 'vacia' ? CONTROL_VACIA : CONTROL_LAPIDA);
    g.ponerCabecera({ n: n - 1, libres: queda === 'vacia' ? libres + 1 : libres });
    g.paso({ tipo: 'borra', clave, casilla, queda, nadiePasa });
    return true;
  },
};
