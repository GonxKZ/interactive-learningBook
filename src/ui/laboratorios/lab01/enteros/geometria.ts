/**
 * Las cuentas del dibujo: cuánto ha girado la aguja, dónde va cada número de las coronas y en qué columna se está.
 * Una vuelta es 1, se cuenta desde arriba y en el sentido de las agujas del reloj.
 */
import { decimal, leerConSigno, mascara, potenciaDeDos } from '#dominio/laboratorios/lab01/comun/bits.ts';
import type { EstadoDeEnteros, SucesoDeEnteros } from '#dominio/laboratorios/lab01/enteros/estado.ts';
import { ruedaDe } from '#dominio/laboratorios/lab01/enteros/piezas.ts';

/** La parte de la rueda que hay hasta una marca, sin pasar por números que un `number` no puede guardar. */
function parteDe(marca: bigint, anchura: number): number {
  const sobran = Math.max(0, anchura - 48);
  return Number(marca >> BigInt(sobran)) / 2 ** (anchura - sobran);
}

/** Lo que ha girado la aguja desde el 0, con las vueltas enteras que lleve. */
export function giroDe(estado: EstadoDeEnteros): number {
  const { anchura, marca, vueltas } = ruedaDe(estado);
  return Number(vueltas ?? 0n) + parteDe(marca, anchura);
}

const alDerecho = (giro: number): number => giro - Math.floor(giro);

/** Con más vueltas por paso, la aguja solo se vería temblar. */
const VUELTAS_QUE_SE_SIGUEN = 2;

export interface Recorrido {
  readonly desde: number;
  readonly hasta: number;
}

/**
 * De dónde a dónde va la aguja en un paso. Si la cuenta se hace girando, por donde gira de verdad. Si no, solo cambia
 * de marca, y va por el camino corto.
 */
export function recorridoDe(anterior: EstadoDeEnteros | null, estado: EstadoDeEnteros): Recorrido {
  const hasta = giroDe(estado);
  if (anterior === null) return { desde: hasta, hasta };
  const desde = giroDe(anterior);
  const gira =
    ruedaDe(estado).vueltas !== null &&
    ruedaDe(anterior).vueltas !== null &&
    anterior.operacion === estado.operacion &&
    anterior.a === estado.a &&
    anterior.b === estado.b;
  if (!gira) {
    const salto = alDerecho(hasta - desde + 0.5) - 0.5;
    return { desde: hasta - salto, hasta };
  }
  const salto = hasta - desde;
  const vueltas = Math.trunc(salto);
  const seSiguen = Math.max(-VUELTAS_QUE_SE_SIGUEN, Math.min(VUELTAS_QUE_SE_SIGUEN, vueltas));
  return { desde: hasta - (salto - vueltas + seSiguen), hasta };
}

export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** Un punto de la rueda, que mide 200 de lado. */
export function puntoEn(giro: number, radio: number): Punto {
  const angulo = 2 * Math.PI * giro;
  const redondo = (cuanto: number): number => Math.round(cuanto * 100) / 100;
  return { x: redondo(100 + radio * Math.sin(angulo)), y: redondo(100 - radio * Math.cos(angulo)) };
}

/** El arco que ha barrido la aguja, o `null` si no se ha movido. De una vuelta para arriba, el círculo entero. */
export function arcoDe({ desde, hasta }: Recorrido, radio: number): string | null {
  const salto = hasta - desde;
  if (salto === 0) return null;
  const lado = salto > 0 ? 1 : 0;
  const tramo = (de: number, a: number): string => {
    const { x, y } = puntoEn(a, radio);
    return `A ${String(radio)} ${String(radio)} 0 ${Math.abs(a - de) > 0.5 ? '1' : '0'} ${String(lado)} ${String(x)} ${String(y)}`;
  };
  const { x, y } = puntoEn(desde, radio);
  const sale = `M ${String(x)} ${String(y)}`;
  if (Math.abs(salto) < 1) return `${sale} ${tramo(desde, hasta)}`;
  const mitad = desde + Math.sign(salto) / 2;
  return `${sale} ${tramo(desde, mitad)} ${tramo(mitad, desde + Math.sign(salto))}`;
}

export interface Rotulo {
  readonly giro: number;
  readonly texto: string;
}

export interface Coronas {
  /** Los números sin signo, por fuera. El corte está arriba: a su izquierda, el mayor, y a su derecha, el 0. */
  readonly fuera: readonly Rotulo[];
  /** Los números con signo, por dentro. El corte está abajo: a su derecha, el mayor, y a su izquierda, el menor. */
  readonly dentro: readonly Rotulo[];
  readonly corteSinSigno: readonly [string, string];
  readonly corteConSigno: readonly [string, string];
}

const cuartosDe = (n: number): Coronas => {
  const [cuarto, medio] = [potenciaDeDos(n - 2), potenciaDeDos(n - 1)];
  return {
    fuera: [
      { giro: 0.25, texto: cuarto },
      { giro: 0.5, texto: medio },
      { giro: 0.75, texto: `3·${cuarto}` },
    ],
    dentro: [
      { giro: 0, texto: '0' },
      { giro: 0.25, texto: cuarto },
      { giro: 0.75, texto: `−${cuarto}` },
    ],
    corteSinSigno: [`${potenciaDeDos(n)}−1`, '0'],
    corteConSigno: [`${medio}−1`, `−${medio}`],
  };
};

/** Qué números llevan escritos las dos coronas. Con más de 8 bits solo caben los de los cuartos, como potencias. */
export function coronasDe(anchura: number): Coronas {
  if (anchura > 8) return cuartosDe(anchura);
  const octavos = Array.from({ length: 8 }, (_, cual) => BigInt(cual) << BigInt(anchura - 3));
  const total = 2 ** anchura;
  const alto = 1n << BigInt(anchura - 1);
  return {
    fuera: octavos.slice(1).map((marca) => ({ giro: Number(marca) / total, texto: decimal(marca) })),
    dentro: octavos
      .filter((marca) => marca !== alto)
      .map((marca) => ({ giro: Number(marca) / total, texto: decimal(leerConSigno(marca, anchura)) })),
    corteSinSigno: [decimal(mascara(anchura)), '0'],
    corteConSigno: [decimal(alto - 1n), decimal(-alto)],
  };
}

/** La columna en la que se ha trabajado en este paso, o `null` si el paso no va por columnas. */
export function columnaHecha(sucesos: readonly SucesoDeEnteros[]): number | null {
  for (const suceso of sucesos) {
    if (suceso.tipo !== 'movimiento') continue;
    const { movimiento } = suceso;
    if (movimiento.tipo === 'columna' || movimiento.tipo === 'copia') return movimiento.columna;
    if (movimiento.tipo === 'bajar-bit') return movimiento.posicion;
  }
  return null;
}

/** Por dónde sigue la cuenta. */
function columnaQueToca({ cuenta, anchura, final }: EstadoDeEnteros): number {
  switch (cuenta.clase) {
    case 'sumar':
    case 'multiplicar':
      return Math.min(cuenta.columna, anchura - 1);
    case 'dividir':
      return final !== null || cuenta.columna === anchura ? 0 : anchura - 1 - cuenta.columna;
    case 'desplazar':
      return cuenta.como === 'shl' || cuenta.como === 'rol' ? anchura - 1 : 0;
    case 'directa':
      return 0;
  }
}

/** El byte que hay que tener a la vista cuando no caben todos: el de la columna recién hecha o, si no hay, el que toca. */
export const byteALaVista = (estado: EstadoDeEnteros, sucesos: readonly SucesoDeEnteros[]): number =>
  Math.floor((columnaHecha(sucesos) ?? columnaQueToca(estado)) / 8);

/** Cuántas casillas, huecos entre cuartetos y huecos entre bytes hay a la derecha de una columna de la cinta. */
export function huecosHasta(columna: number): {
  readonly casillas: number;
  readonly cuartetos: number;
  readonly bytes: number;
} {
  const bytes = Math.floor(columna / 8);
  return { casillas: columna, cuartetos: Math.floor(columna / 4) - bytes, bytes };
}
