/**
 * Cinco maneras de guardar los mismos números. En todas, cada casilla resume un tramo seguido de la lista. Lo que cambia
 * de una a otra es qué tramos se guardan y cuáles se leen para contestar.
 */

export type Operacion = 'suma' | 'minimo';
export type Estructura = 'lista' | 'totales' | 'fenwick' | 'segmentos' | 'dispersa';

/** El tramo empieza en `de` y acaba antes de `hasta`, contando desde cero. */
export interface Tramo {
  readonly de: number;
  readonly hasta: number;
}

export interface Casilla extends Tramo {
  readonly estructura: Estructura;
  readonly fila: number;
}

/** Una casilla que se lee, y si lo que dice se quita en lugar de añadirse. */
export interface Lectura {
  readonly casilla: Casilla;
  readonly quita: boolean;
}

/** Cuántos números hay. Una potencia de dos, para que los árboles salgan enteros. */
export const CUANTOS = 16;
const PISOS = Math.log2(CUANTOS);

const lista = <Cosa>(cuantas: number, hacer: (cual: number) => Cosa): readonly Cosa[] =>
  Array.from({ length: cuantas }, (_, cual) => hacer(cual));

/** Lo que vale el último uno de un número. */
const ultimoUno = (numero: number): number => numero & -numero;

const casillaDe: Readonly<Record<Estructura, (de: number, hasta: number) => Casilla>> = {
  lista: (de, hasta) => ({ estructura: 'lista', fila: 0, de, hasta }),
  totales: (de, hasta) => ({ estructura: 'totales', fila: 0, de, hasta }),
  // Las más largas, arriba.
  fenwick: (de, hasta) => ({ estructura: 'fenwick', fila: PISOS - Math.log2(hasta - de), de, hasta }),
  segmentos: (de, hasta) => ({ estructura: 'segmentos', fila: PISOS - Math.log2(hasta - de), de, hasta }),
  // En el primer renglón, las parejas. La lista ya tiene las sueltas.
  dispersa: (de, hasta) => ({ estructura: 'dispersa', fila: Math.log2(hasta - de) - 1, de, hasta }),
};

const potencias = lista(PISOS + 1, (piso) => 2 ** piso);

const CASILLAS: Readonly<Record<Estructura, readonly Casilla[]>> = {
  lista: lista(CUANTOS, (sitio) => casillaDe.lista(sitio, sitio + 1)),
  totales: lista(CUANTOS, (sitio) => casillaDe.totales(0, sitio + 1)),
  fenwick: lista(CUANTOS, (sitio) => casillaDe.fenwick(sitio + 1 - ultimoUno(sitio + 1), sitio + 1)),
  segmentos: potencias.flatMap((largo) =>
    lista(CUANTOS / largo, (cual) => casillaDe.segmentos(cual * largo, (cual + 1) * largo)),
  ),
  dispersa: potencias
    .slice(1)
    .flatMap((largo) => lista(CUANTOS - largo + 1, (de) => casillaDe.dispersa(de, de + largo))),
};

export const casillasDe = (estructura: Estructura): readonly Casilla[] => CASILLAS[estructura];

export const filasDe = (estructura: Estructura): number =>
  1 + Math.max(...CASILLAS[estructura].map(({ fila }) => fila));

const pon = (casilla: Casilla): Lectura => ({ casilla, quita: false });
const quita = (casilla: Casilla): Lectura => ({ casilla, quita: true });

/** Las casillas de Fenwick que juntas dan los `cuantos` primeros. */
function deFenwick(cuantos: number): readonly Casilla[] {
  const leidas: Casilla[] = [];
  for (let hasta = cuantos; hasta > 0; hasta -= ultimoUno(hasta)) {
    leidas.push(casillaDe.fenwick(hasta - ultimoUno(hasta), hasta));
  }
  return leidas;
}

/** Los nodos más grandes que caben en el tramo sin salirse, de izquierda a derecha. */
function deSegmentos({ de, hasta }: Tramo, nodo: Tramo = { de: 0, hasta: CUANTOS }): readonly Casilla[] {
  if (nodo.hasta <= de || nodo.de >= hasta) return [];
  if (nodo.de >= de && nodo.hasta <= hasta) return [casillaDe.segmentos(nodo.de, nodo.hasta)];
  const mitad = (nodo.de + nodo.hasta) / 2;
  return [
    ...deSegmentos({ de, hasta }, { de: nodo.de, hasta: mitad }),
    ...deSegmentos({ de, hasta }, { de: mitad, hasta: nodo.hasta }),
  ];
}

/** Los dos trozos iguales, el que empieza donde el tramo y el que acaba con él, aunque se pisen. */
function deDispersa({ de, hasta }: Tramo): readonly Casilla[] {
  const largo = 2 ** Math.floor(Math.log2(hasta - de));
  if (largo === 1) return [casillaDe.lista(de, hasta)];
  return [casillaDe.dispersa(de, de + largo), casillaDe.dispersa(hasta - largo, hasta)];
}

/** Qué se lee para contestar por un tramo. */
export function lecturasDe(estructura: Estructura, tramo: Tramo): readonly Lectura[] {
  const { de, hasta } = tramo;
  switch (estructura) {
    case 'lista':
      return CASILLAS.lista.slice(de, hasta).map(pon);
    case 'totales':
      return [pon(casillaDe.totales(0, hasta)), ...(de === 0 ? [] : [quita(casillaDe.totales(0, de))])];
    case 'fenwick':
      return [...deFenwick(hasta).map(pon), ...deFenwick(de).map(quita)];
    case 'segmentos':
      return deSegmentos(tramo).map(pon);
    case 'dispersa':
      return deDispersa(tramo).map(pon);
  }
}

/** Las que hay que corregir al cambiar un número. */
export const escriturasDe = (estructura: Estructura, sitio: number): readonly Casilla[] =>
  CASILLAS[estructura].filter(({ de, hasta }) => de <= sitio && sitio < hasta);

export function resumir(operacion: Operacion, numeros: readonly number[]): number {
  return operacion === 'suma' ? numeros.reduce((total, numero) => total + numero, 0) : Math.min(...numeros);
}

export const valorDe = (operacion: Operacion, numeros: readonly number[], { de, hasta }: Tramo): number =>
  resumir(operacion, numeros.slice(de, hasta));

/** Lo que sale de juntar lo leído. `null` si hay que quitar algo y con el mínimo no se puede. */
export function contestar(
  operacion: Operacion,
  numeros: readonly number[],
  lecturas: readonly Lectura[],
): number | null {
  const suyos = lecturas.map(({ casilla }) => valorDe(operacion, numeros, casilla));
  if (operacion === 'suma') {
    return suyos.reduce(
      (total, suyo, cual) => (lecturas[cual]?.quita === true ? total - suyo : total + suyo),
      0,
    );
  }
  return lecturas.some((lectura) => lectura.quita) ? null : Math.min(...suyos);
}

/** De cuáles sale cada una al construir la estructura. */
export function salenDe({ estructura, de, hasta }: Casilla): readonly Casilla[] {
  const largo = hasta - de;
  const suelta = casillaDe.lista(hasta - 1, hasta);
  switch (estructura) {
    case 'lista':
      return [];
    case 'totales':
      return largo === 1 ? [suelta] : [casillaDe.totales(0, hasta - 1), suelta];
    case 'fenwick':
      // El último, y los tramos que acaban antes de él: de largo 1, 2, 4… por detrás.
      return [
        suelta,
        ...potencias
          .filter((trozo) => trozo < largo)
          .map((trozo) => casillaDe.fenwick(hasta - 2 * trozo, hasta - trozo)),
      ];
    case 'segmentos':
      return largo === 1
        ? [suelta]
        : [casillaDe.segmentos(de, de + largo / 2), casillaDe.segmentos(de + largo / 2, hasta)];
    case 'dispersa': {
      const debajo = largo === 2 ? casillaDe.lista : casillaDe.dispersa;
      return [debajo(de, de + largo / 2), debajo(de + largo / 2, hasta)];
    }
  }
}
