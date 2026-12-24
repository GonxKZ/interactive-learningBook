/**
 * Dónde va cada cosa. A lo ancho, en tantos por ciento del papel; a lo alto, en `rem`. Así el dibujo se ajusta a
 * cualquier ancho y a cualquier letra sin que nadie mida nada.
 *
 * Arriba la terminal; debajo bash, y de él cuelgan sus hijos, uno por orden y en el orden en el que están escritas.
 * Entre cada dos hijos, la tubería que los une. Abajo, los archivos.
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
}

/** Los que no acaban nunca, como `yes`, ya han abierto para entonces todo lo que van a abrir. */
const PASOS = 120;

/** El sitio que hay que guardar, que no cambia de un paso a otro. */
export function papelPara(configuracion: Configuracion): Papel {
  const leida = leerOrden(configuracion.orden);
  let estado = iniciar(configuracion);
  let numeros = 3;
  let archivos = estado.archivos.length;
  for (let paso = 0; paso < PASOS; paso += 1) {
    const [pid] = puedenAvanzar(estado);
    if (pid === undefined) break;
    ({ estado } = avanzar(estado, pid));
    archivos = Math.max(archivos, estado.archivos.length);
    for (const { descriptores } of estado.procesos)
      numeros = Math.max(numeros, ...descriptores.map(({ numero }) => numero + 1));
  }
  return {
    ordenes: leida.valida ? leida.ordenes.map(({ palabras }) => palabras.join(' ')) : [],
    numeros,
    archivos,
  };
}

/* — A lo ancho ———————————————————————————————————————————————————————————————— */

const columnas = ({ ordenes }: Papel): number => Math.max(1, ordenes.length);

/** El centro de la columna de un hijo. */
export const centroDe = (papel: Papel, orden: number): number => (100 * (orden + 0.5)) / columnas(papel);
export const anchoDeHoja = (papel: Papel): number => (columnas(papel) === 1 ? 62 : 100 / columnas(papel) - 3);
/** El sitio de un descriptor dentro de su hoja, en partes de ella. */
export const sitioDeNumero = ({ numeros }: Papel, numero: number): number => (100 * (numero + 0.5)) / numeros;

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

/** Con la llamada en un renglón de 44 px, que es un botón. */
export const ALTO_DE_HOJA = 5.375;
const TERMINAL = 2.875;
const ALTO_DE_TUBO = 2;
const ALTO_DE_ARCHIVO = 3.75;

export interface Alturas {
  readonly bash: number;
  readonly hijos: number;
  readonly tubos: number;
  readonly archivos: number;
  readonly entero: number;
}

export function alturasDe({ ordenes, archivos }: Papel): Alturas {
  const bash = TERMINAL + 0.375;
  const hijos = bash + ALTO_DE_HOJA + 0.875;
  const tubos = hijos + ALTO_DE_HOJA + 1.125;
  const suelo = ordenes.length > 1 ? tubos + ALTO_DE_TUBO : hijos + ALTO_DE_HOJA;
  const abajo = suelo + 1;
  return {
    bash,
    hijos,
    tubos,
    archivos: abajo,
    entero: archivos === 0 ? suelo : abajo + ALTO_DE_ARCHIVO,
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
  const sale = (proceso: Proceso, numero: number): number =>
    centroDeProceso(papel, proceso.pid) + (anchoDeHoja(papel) * (sitioDeNumero(papel, numero) - 50)) / 100;
  return estado.procesos.flatMap((proceso) =>
    proceso.descriptores.flatMap(({ numero }): readonly Hilo[] => {
      const abierto = abiertoDe(estado, proceso, numero);
      if (abierto === undefined || abierto.clase === 'terminal') return [];
      const x = sale(proceso, numero);
      const deBash = proceso.pid === PID_DE_BASH;
      const y = (deBash ? alto.bash : alto.hijos) + ALTO_DE_HOJA;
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
        const hasta = sitioDeAbierto(
          papel,
          lugar,
          hermanos.findIndex(({ id }) => id === abierto.id),
          hermanos.length,
        );
        const codo = alto.archivos - 1;
        const recto = y < codo - 0.01 ? `V${n(codo)}` : '';
        return [
          {
            ...comun,
            clase: 'archivo',
            camino: `M${n(x)} ${n(y)}${recto}${bajar(x, Math.max(y, codo), hasta, alto.archivos)}`,
          },
        ];
      }
      const tuberia = numeroDe(abierto.tuberia) - 1;
      const boca = bocasDe(papel, tuberia)[abierto.clase];
      if (!deBash)
        return [
          { ...comun, clase: abierto.clase, camino: `M${n(x)} ${n(y)}${bajar(x, y, boca, alto.tubos)}` },
        ];
      // Los de bash bajan por el pasillo que queda entre los dos hijos.
      const pasillo = (100 * (tuberia + 1)) / columnas(papel) + (abierto.clase === 'escritura' ? -0.8 : 0.8);
      const pie = alto.hijos + ALTO_DE_HOJA - 0.25;
      return [
        {
          ...comun,
          clase: abierto.clase,
          camino: `M${n(x)} ${n(y)}${bajar(x, y, pasillo, alto.hijos)}V${n(pie)}${bajar(pasillo, pie, boca, alto.tubos)}`,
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

/** La rama que une a bash con un hijo suyo, de la hoja de uno a la del otro. */
export function ramaDe(papel: Papel, orden: number): string {
  const { bash, hijos } = alturasDe(papel);
  const x = centroDe(papel, orden);
  const media = anchoDeHoja(papel) / 2;
  const [izquierda, derecha] = [50 - media + 4, 50 + media - 4];
  const sale = Math.min(derecha, Math.max(izquierda, x));
  const pie = bash + ALTO_DE_HOJA;
  return `M${n(sale)} ${n(pie)}${bajar(sale, pie, x < sale ? Math.min(x + media - 4, sale) : Math.max(x - media + 4, sale), hijos)}`;
}
