/**
 * Cómo se llama cada hilo cuando se habla de él: «la salida de la NAND 1», «el hilo entre `n1` y `n2`», «el acarreo
 * de la tercera cifra». Es lo que diría alguien señalándolo con el dedo; el identificador no lo ve nadie.
 */
import {
  esInterruptor,
  GND,
  RESISTENCIA,
  VDD,
  type Caja,
  type Cajon,
  type Nodo,
  type PiezaPuesta,
  type Red,
  type Tablero,
  type Terminal,
} from '../../circuitos/red.ts';
import { cajonDe, redDe } from './circuito.ts';
import { enumerar, nombreDeClase } from './textos.ts';

interface ConCircuito {
  readonly tablero: Tablero;
  readonly cajas: readonly Caja[];
}

/** El tablero que hay dentro de una ruta: «» es la mesa, y «m1/nand-3», la tercera NAND de la caja m1. */
export function tableroEn({ tablero: mesa, cajas }: ConCircuito, ruta: string): Tablero | null {
  const cajon = cajonDe(cajas);
  let tablero: Tablero | null = mesa;
  if (ruta === '') return tablero;
  for (const id of ruta.split('/')) {
    const clase: string | undefined = tablero?.piezas.find((pieza) => pieza.id === id)?.clase;
    tablero = clase === undefined ? null : (cajon[clase]?.tablero ?? null);
  }
  return tablero;
}

export const padreDe = (ruta: string): string | null => {
  const corte = ruta.lastIndexOf('/');
  return corte === -1 ? null : ruta.slice(0, corte);
};

/** El nivel en el que está cableado un hilo: su terminal pertenece a una pieza, y la pieza, a un nivel. */
export const nivelDeHilo = (nodo: Nodo): string => nodo.split('/').slice(0, -2).join('/');

const terminales = new WeakMap<Red, ReadonlyMap<Nodo, readonly Terminal[]>>();

/** Todos los terminales que están unidos en cada hilo. */
export function terminalesDeCadaHilo(red: Red): ReadonlyMap<Nodo, readonly Terminal[]> {
  const guardados = terminales.get(red);
  if (guardados !== undefined) return guardados;
  const suyos = Map.groupBy(Object.keys(red.nodoDe), (terminal) => red.nodoDe[terminal] ?? terminal);
  terminales.set(red, suyos);
  return suyos;
}

const CIFRAS = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava'] as const;

const CON_ARTICULO: Readonly<Record<string, string>> = {
  no: 'el NO',
  nand: 'la NAND',
  nor: 'la NOR',
  y: 'la Y',
  o: 'la O',
  xor: 'la O exclusiva',
  mitad: 'la media suma',
  semisumador: 'el semisumador',
  'sumador-completo': 'el sumador completo',
};

/** De qué cifra se ocupa un sumador puesto en fila, si lo está: `suma-2` es el de la tercera. */
export const cifraDe = (id: string): string | undefined => CIFRAS[Number(/^suma-(\d)$/u.exec(id)?.[1])];

/** «la NAND 1», «`m1`», «la tercera cifra». */
export function referirse({ id, clase }: PiezaPuesta, cajon: Cajon): string {
  const cifra = cifraDe(id);
  if (cifra !== undefined) return `la ${cifra} cifra`;
  if (id === 'bombilla') return 'la bombilla';
  if (!id.startsWith(`${clase}-`)) return `\`${id}\``;
  const nombre = CON_ARTICULO[clase] ?? `la caja ${nombreDeClase(clase, cajon)}`;
  return `${nombre} ${id.slice(clase.length + 1)}`;
}

export const conDe = (algo: string): string =>
  algo.startsWith('el ') ? `del ${algo.slice(3)}` : `de ${algo}`;

/** Lo que sale por cada puerto de una caja con varias salidas. */
const LO_QUE_SALE: Readonly<Record<string, string>> = {
  s: 'la suma',
  acarreo: 'el acarreo',
  'sin-acarreo': 'el acarreo negado',
};

interface Extremo {
  readonly pieza: PiezaPuesta;
  readonly terminal: string;
}

/** Un puerto de una caja: «la salida de la NAND 1», «la entrada `b` de la NAND 2», «el acarreo de `m1`». */
function decirPuerto({ pieza, terminal }: Extremo, cajon: Cajon): string {
  const { salidas = [] } = cajon[pieza.clase]?.tablero ?? {};
  const suya = conDe(referirse(pieza, cajon));
  if (!salidas.includes(terminal)) return `la entrada \`${terminal}\` ${suya}`;
  return salidas.length === 1
    ? `la salida ${suya}`
    : `${LO_QUE_SALE[terminal] ?? `la salida \`${terminal}\``} ${suya}`;
}

/** Los contactos se llaman como el interruptor que los mueve: de `a` hay uno de trabajo y otro de reposo. */
function decirExtremos(
  extremos: readonly Extremo[],
  mandoDe: (pieza: PiezaPuesta) => string,
  cajon: Cajon,
): readonly string[] {
  const deContacto = ({ clase }: PiezaPuesta): boolean => clase === 'trabajo' || clase === 'reposo';
  const piezas = [...new Map(extremos.map(({ pieza }) => [pieza.id, pieza])).values()];
  const contactos = Map.groupBy(piezas.filter(deContacto), mandoDe);
  const iguales = new Set(piezas.filter(deContacto).map(({ clase }) => clase)).size === 1;
  if (contactos.size > 1 && contactos.size === piezas.length && iguales)
    return [`los contactos de ${enumerar([...contactos.keys()].map((mando) => `\`${mando}\``))}`];
  const deReles = [...contactos].map(([mando, suyos], lugar) => {
    const [solo, otro] = suyos;
    const primero = lugar === 0 ? ' contacto' : '';
    if (solo !== undefined && otro === undefined) return `el${primero} de ${solo.clase} de \`${mando}\``;
    return `los${lugar === 0 ? ' contactos' : ''} de \`${mando}\``;
  });
  return [
    ...deReles,
    ...piezas.filter((pieza) => !deContacto(pieza)).map((pieza) => referirse(pieza, cajon)),
  ];
}

/** Un hilo, con su artículo. Los de la pila, las entradas y las salidas se llaman por su nombre. */
export function nombrarHilo(circuito: ConCircuito, nodo: Nodo): string {
  if (nodo === VDD) return 'la alimentación';
  if (nodo === GND) return 'tierra';
  if (!nodo.includes('/')) return `\`${nodo}\``;
  const red = redDe(circuito);
  const cajon = cajonDe(circuito.cajas);
  const nivel = nivelDeHilo(nodo);
  const prefijo = nivel === '' ? '' : `${nivel}/`;
  const tablero = tableroEn(circuito, nivel);
  const extremos = (terminalesDeCadaHilo(red).get(nodo) ?? [nodo]).flatMap((completo): readonly Extremo[] => {
    if (!completo.startsWith(prefijo)) return [];
    const [id, terminal, ...mas] = completo.slice(prefijo.length).split('/');
    const pieza = tablero?.piezas.find((una) => una.id === id);
    return pieza === undefined || terminal === undefined || mas.length > 0 ? [] : [{ pieza, terminal }];
  });
  const dentroDe = nivel === '' ? '' : ` ${conDe(decirPieza(circuito, nivel))}`;
  return `${decirUnion(extremos, circuito, prefijo, cajon) ?? `\`${nodo}\``}${dentroDe}`;
}

function decirUnion(
  extremos: readonly Extremo[],
  circuito: ConCircuito,
  prefijo: string,
  cajon: Cajon,
): string | null {
  const esCaja = ({ pieza: { clase } }: Extremo): boolean => !esInterruptor(clase) && clase !== RESISTENCIA;
  const sale = extremos.find(
    (extremo) => esCaja(extremo) && cajon[extremo.pieza.clase]?.tablero.salidas.includes(extremo.terminal),
  );
  if (sale !== undefined) return decirPuerto(sale, cajon);
  const { nodoDe } = redDe(circuito);
  const mandoDe = ({ id }: PiezaPuesta): string => {
    const mando = nodoDe[`${prefijo}${id}/mando`] ?? id;
    return mando.includes('/') ? id : mando;
  };
  const contactos = extremos.filter((extremo) => !esCaja(extremo) && extremo.terminal !== 'mando');
  const [uno, ...mas] = decirExtremos(contactos, mandoDe, cajon);
  if (uno !== undefined) {
    const entreVarios = mas.length > 0 || (uno.startsWith('los ') && contactos.length > 1);
    return entreVarios ? `el hilo entre ${enumerar([uno, ...mas])}` : `el hilo que sale ${conDe(uno)}`;
  }
  const [suelto] = extremos;
  if (suelto === undefined) return null;
  return esCaja(suelto) ? decirPuerto(suelto, cajon) : `el mando de \`${suelto.pieza.id}\``;
}

/** Una pieza de cualquier nivel: «la NAND 3 de `m1`». */
export function decirPieza(circuito: ConCircuito, ruta: string): string {
  const padre = padreDe(ruta);
  const id = padre === null ? ruta : ruta.slice(padre.length + 1);
  const pieza = tableroEn(circuito, padre ?? '')?.piezas.find((una) => una.id === id);
  const suya = pieza === undefined ? `\`${id}\`` : referirse(pieza, cajonDe(circuito.cajas));
  return padre === null ? suya : `${suya} ${conDe(decirPieza(circuito, padre))}`;
}

const TOMAS: Readonly<Record<string, string>> = {
  mando: 'el mando',
  arriba: 'el extremo de arriba',
  abajo: 'el extremo de abajo',
};

/** Donde se enchufa un cable: «el mando de `p2`», «la entrada `a` de la NAND 1». */
export function decirToma(circuito: ConCircuito, terminal: Terminal): string {
  const [id, toma] = terminal.split('/');
  const pieza = circuito.tablero.piezas.find((una) => una.id === id);
  if (toma === undefined || pieza === undefined) return nombrarHilo(circuito, terminal);
  const cajon = cajonDe(circuito.cajas);
  const suya = TOMAS[toma];
  if (suya === undefined || cajon[pieza.clase] !== undefined)
    return decirPuerto({ pieza, terminal: toma }, cajon);
  return `${suya} ${conDe(referirse(pieza, cajon))}`;
}

/** El mismo nombre para encabezar una nota: «Salida de la NAND 1». */
export function titularHilo(circuito: ConCircuito, nodo: Nodo): string {
  const sinArticulo = nombrarHilo(circuito, nodo).replace(/^(?:el|la|los) /u, '');
  return sinArticulo.charAt(0).toUpperCase() + sinArticulo.slice(1);
}
