/**
 * Dónde va cada cosa. A lo ancho, en tantos por ciento del papel; a lo alto, en `rem`. Así el dibujo se ajusta a
 * cualquier ancho y a cualquier letra sin que nadie mida nada.
 *
 * Arriba la terminal; debajo bash, y de él cuelgan sus hijos, uno por orden y en el orden en el que están escritas.
 * Entre cada dos hijos, la tubería que los une. Abajo, los archivos.
 *
 * Los descriptores de un proceso van en fila. Si hay varios hijos, los suyos van en dos, al tresbolillo, como las
 * patillas de un enchufe: así cabe cada uno con un dedo encima en media página, que es lo que hay cuando se comparan dos
 * historias.
 */
import {
  abiertoDe,
  avanzar,
  iniciar,
  puedenAvanzar,
} from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import type { Configuracion, Estado, Proceso } from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import { leerOrden } from '#dominio/instrumentos/ins-arbol-de-procesos/orden.ts';

export const PID_DE_BASH = 100;

/* — Lo que va a hacer falta ————————————————————————————————————————————————— */

export interface Papel {
  /** Las órdenes de la línea, que serán los hijos de bash. */
  readonly ordenes: readonly string[];
  /** Cuántos descriptores llega a tener el que más tiene, contando los huecos. */
  readonly numeros: number;
  /** Cuántos archivos llega a haber en la carpeta. */
  readonly archivos: number;
  /** Si alguien llega a abrir alguno. */
  readonly abiertos: boolean;
  /** Las letras que llegan a verse a la vez en la terminal. */
  readonly salida: number;
}

/** Lo que se ve de lo que ha salido por la terminal: el final, y unos puntos si hay más por encima. */
export const loUltimo = (terminal: readonly string[]): readonly string[] =>
  terminal.length > 2 ? ['…', ...terminal.slice(-1)] : terminal;

/** Entre una línea y la siguiente hay el sitio de dos letras. */
const letrasDe = (terminal: readonly string[]): number => loUltimo(terminal).join('  ').length;

/** Los que no acaban nunca, como `yes`, ya han abierto para entonces todo lo que van a abrir. */
const PASOS = 120;

/** El sitio que hay que guardar, que no cambia de un paso a otro. */
export function papelPara(configuracion: Configuracion): Papel {
  const leida = leerOrden(configuracion.orden);
  let estado = iniciar(configuracion);
  let numeros = 3;
  let archivos = estado.archivos.length;
  let abiertos = false;
  let salida = 0;
  for (let paso = 0; paso < PASOS; paso += 1) {
    const [pid] = puedenAvanzar(estado);
    if (pid === undefined) break;
    ({ estado } = avanzar(estado, pid));
    archivos = Math.max(archivos, estado.archivos.length);
    abiertos ||= estado.abiertos.some(({ clase }) => clase === 'archivo');
    salida = Math.max(salida, letrasDe(estado.terminal));
    for (const { descriptores } of estado.procesos)
      numeros = Math.max(numeros, ...descriptores.map(({ numero }) => numero + 1));
  }
  return {
    ordenes: leida.valida ? leida.ordenes.map(({ palabras }) => palabras.join(' ')) : [],
    numeros,
    archivos,
    abiertos,
    salida,
  };
}

/* — A lo ancho ———————————————————————————————————————————————————————————————— */

const columnas = ({ ordenes }: Papel): number => Math.max(1, ordenes.length);

/** El centro de la columna de un hijo. */
export const centroDe = (papel: Papel, orden: number): number => (100 * (orden + 0.5)) / columnas(papel);

const ANCHO_DE_BASH = 62;
export const anchoDeHoja = (papel: Papel, pid: number): number =>
  pid === PID_DE_BASH || columnas(papel) === 1 ? ANCHO_DE_BASH : 100 / columnas(papel) - 3;

/** En cuántas filas van los descriptores de un proceso. */
export const filasDe = (papel: Papel, pid: number): 1 | 2 =>
  pid === PID_DE_BASH || columnas(papel) === 1 ? 1 : 2;
export const filaDeNumero = (papel: Papel, pid: number, numero: number): number =>
  numero % filasDe(papel, pid);
/** El sitio de un descriptor dentro de su hoja, en partes de ella. En dos filas, cada uno cae entre dos de la otra. */
export const sitioDeNumero = (papel: Papel, pid: number, numero: number): number =>
  filasDe(papel, pid) === 1
    ? (100 * (numero + 0.5)) / papel.numeros
    : (100 * (numero + 1)) / (papel.numeros + 1);

/** El centro de la hoja de un proceso. Bash va en medio, y sus hijos debajo. */
export const centroDeProceso = (papel: Papel, pid: number): number =>
  pid === PID_DE_BASH ? 50 : centroDe(papel, pid - PID_DE_BASH - 1);

/** Las dos bocas de una tubería caen debajo de los dos procesos que une. */
export function bocasDe(
  papel: Papel,
  tuberia: number,
): { readonly escritura: number; readonly lectura: number } {
  const aparte = 13 / columnas(papel);
  return {
    escritura: centroDe(papel, tuberia) + aparte,
    lectura: centroDe(papel, tuberia + 1) - aparte,
  };
}

export const centroDeArchivo = ({ archivos }: Papel, lugar: number): number =>
  (100 * (lugar + 0.5)) / Math.max(1, archivos);

/* — A lo alto ————————————————————————————————————————————————————————————————— */

/** Una hoja con una sola fila de descriptores. La llamada coge 44 px, porque es un botón. */
const ALTO_DE_HOJA = 5.375;
const FILA = 1.5;
const TERMINAL = 1.875;
const ALTO_DE_TUBO = 1.875;
const LENGUETA = 1.5;
const ALTO_DE_ARCHIVO = 1.8125;

export const altoDeHoja = (papel: Papel, pid: number): number =>
  ALTO_DE_HOJA + (filasDe(papel, pid) - 1) * FILA;

export interface Alturas {
  readonly bash: number;
  readonly hijos: number;
  readonly tubos: number;
  /** Donde asoman las lengüetas de los archivos abiertos. */
  readonly lenguetas: number;
  readonly archivos: number;
  readonly entero: number;
}

export function alturasDe(papel: Papel): Alturas {
  const bash = TERMINAL + 0.125;
  const hijos = bash + ALTO_DE_HOJA + 0.75;
  const pie = hijos + altoDeHoja(papel, PID_DE_BASH + 1);
  const tubos = pie + 0.9375;
  const suelo = papel.ordenes.length > 1 ? tubos + ALTO_DE_TUBO : pie;
  const lenguetas = suelo + 1;
  const archivos = papel.abiertos ? lenguetas + LENGUETA : suelo + 0.375;
  return {
    bash,
    hijos,
    tubos,
    lenguetas,
    archivos,
    entero: papel.archivos === 0 ? suelo : archivos + ALTO_DE_ARCHIVO,
  };
}

/* — Los hilos ————————————————————————————————————————————————————————————————— */

export interface Hilo {
  /** `100/3`: el descriptor del que sale. */
  readonly id: string;
  readonly pid: number;
  readonly numero: number;
  /** La pieza a la que lleva. */
  readonly hacia: string;
  readonly clase: 'lectura' | 'escritura' | 'archivo';
  readonly camino: string;
}

const n = (numero: number): string => String(Number(numero.toFixed(2)));

/** Baja, se corre hacia un lado y sigue bajando. */
const bajar = (x1: number, y1: number, x2: number, y2: number): string => {
  const medio = n((y1 + y2) / 2);
  return `C${n(x1)} ${medio} ${n(x2)} ${medio} ${n(x2)} ${n(y2)}`;
};

const numeroDe = (id: string): number => Number(/\d+/u.exec(id)?.[0] ?? 0);

/** De cada descriptor a lo que lleva. Los de la terminal no se dibujan: llevan su marca. */
export function hilosDe(estado: Estado, papel: Papel): readonly Hilo[] {
  const alto = alturasDe(papel);
  const sale = ({ pid }: Proceso, numero: number): number =>
    centroDeProceso(papel, pid) + (anchoDeHoja(papel, pid) * (sitioDeNumero(papel, pid, numero) - 50)) / 100;
  return estado.procesos.flatMap((proceso) =>
    proceso.descriptores.flatMap(({ numero }): readonly Hilo[] => {
      const abierto = abiertoDe(estado, proceso, numero);
      if (abierto === undefined || abierto.clase === 'terminal') return [];
      const x = sale(proceso, numero);
      const deBash = proceso.pid === PID_DE_BASH;
      const pie = (deBash ? alto.bash : alto.hijos) + altoDeHoja(papel, proceso.pid);
      // El de la fila de arriba baja primero entre dos de la de abajo.
      const fila = filaDeNumero(papel, proceso.pid, numero);
      const y = pie - (filasDe(papel, proceso.pid) - 1 - fila) * FILA;
      const hasta = (altura: number): string => (y < altura - 0.01 ? `V${n(altura)}` : '');
      const comun = {
        id: `${String(proceso.pid)}/${String(numero)}`,
        pid: proceso.pid,
        numero,
        hacia: abierto.id,
      };
      if (abierto.clase === 'archivo') {
        const lugar = estado.archivos.findIndex(({ nombre }) => nombre === abierto.nombre);
        const hermanos = estado.abiertos.filter(
          (otro) => otro.clase === 'archivo' && otro.nombre === abierto.nombre,
        );
        const sitio = sitioDeAbierto(
          papel,
          lugar,
          hermanos.findIndex(({ id }) => id === abierto.id),
          hermanos.length,
        );
        const codo = alto.lenguetas - 1;
        return [
          {
            ...comun,
            clase: 'archivo',
            camino: `M${n(x)} ${n(y)}${hasta(codo)}${bajar(x, Math.max(pie, codo), sitio, alto.lenguetas)}`,
          },
        ];
      }
      const tuberia = numeroDe(abierto.tuberia) - 1;
      const boca = bocasDe(papel, tuberia)[abierto.clase];
      if (!deBash)
        return [
          {
            ...comun,
            clase: abierto.clase,
            camino: `M${n(x)} ${n(y)}${hasta(pie)}${bajar(x, pie, boca, alto.tubos)}`,
          },
        ];
      // Los de bash bajan por el pasillo que queda entre los dos hijos.
      const pasillo = (100 * (tuberia + 1)) / columnas(papel) + (abierto.clase === 'escritura' ? -0.8 : 0.8);
      const salida = alto.hijos + altoDeHoja(papel, PID_DE_BASH + 1) - 0.25;
      return [
        {
          ...comun,
          clase: abierto.clase,
          camino: `M${n(x)} ${n(y)}${bajar(x, y, pasillo, alto.hijos)}V${n(salida)}${bajar(pasillo, salida, boca, alto.tubos)}`,
        },
      ];
    }),
  );
}

/** Un archivo puede estar abierto varias veces, y cada una lleva su cuenta. */
export function sitioDeAbierto(papel: Papel, archivo: number, cual: number, cuantos: number): number {
  const ancho = 100 / Math.max(1, papel.archivos);
  return centroDeArchivo(papel, archivo) + ((cual + 0.5) / Math.max(1, cuantos) - 0.5) * ancho * 0.9;
}

/** Lo que se aparta del centro de bash una rama, como mucho: ahí cae entre dos descriptores, y no tapa ningún hilo. */
const LO_QUE_SE_ABRE = (ANCHO_DE_BASH * 3) / 10;

/** La rama que une a bash con un hijo suyo, de la hoja de uno a la del otro. */
export function ramaDe(papel: Papel, orden: number): string {
  const { bash, hijos } = alturasDe(papel);
  const x = centroDe(papel, orden);
  const media = anchoDeHoja(papel, PID_DE_BASH + 1) / 2 - 4;
  const sale = Math.min(50 + LO_QUE_SE_ABRE, Math.max(50 - LO_QUE_SE_ABRE, x));
  const llega = Math.min(x + media, Math.max(x - media, sale));
  const pie = bash + altoDeHoja(papel, PID_DE_BASH);
  return `M${n(sale)} ${n(pie)}${bajar(sale, pie, llega, hijos)}`;
}
