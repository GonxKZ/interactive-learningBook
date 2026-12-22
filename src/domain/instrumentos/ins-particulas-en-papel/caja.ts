/**
 * La caja de partículas que se calcula con lápiz en el primer capítulo: unas casillas en fila y unas
 * partículas que en cada paso avanzan una casilla y rebotan en las paredes. Es la misma regla que
 * programa `particulas.c` en el capítulo siguiente, para que el lector compare las dos hojas.
 */
export type Sentido = 1 | -1;

export interface Particula {
  readonly nombre: string;
  /** La casilla en la que está, contada desde 0. */
  readonly x: number;
  /** La velocidad: +1 hacia la derecha, −1 hacia la izquierda. */
  readonly v: Sentido;
}

export interface Caja {
  readonly ancho: number;
  readonly particulas: readonly Particula[];
}

/** Con diez casillas y cuatro partículas hay 160 000 estados, que se miran uno a uno en un momento. */
export const ANCHO_MAXIMO = 10;
export const PARTICULAS_MAXIMAS = 4;
const ANCHO_MINIMO = 2;

export const cajaDelCapitulo: Caja = {
  ancho: 10,
  particulas: [
    { nombre: 'A', x: 0, v: 1 },
    { nombre: 'B', x: 3, v: -1 },
    { nombre: 'C', x: 7, v: 1 },
    { nombre: 'D', x: 9, v: -1 },
  ],
};

export const estaDentro = (x: number, ancho: number): boolean => x >= 0 && x < ancho;

export const contrario = (v: Sentido): Sentido => (v === 1 ? -1 : 1);

/** Un paso de una partícula. Si la casilla siguiente está fuera, cambia de sentido y avanza igual. */
export function mover(particula: Particula, ancho: number, rebote: boolean): Particula {
  const { x, v } = particula;
  if (!rebote || estaDentro(x + v, ancho)) return { ...particula, x: x + v };
  const vuelta = contrario(v);
  return { ...particula, x: x + vuelta, v: vuelta };
}

export const darPaso = (caja: Caja, rebote: boolean): Caja => ({
  ...caja,
  particulas: caja.particulas.map((particula) => mover(particula, caja.ancho, rebote)),
});

/** La caja en una línea: una `o` en cada casilla ocupada y un punto en las vacías. */
export function dibujar({ ancho, particulas }: Caja): string {
  const ocupadas = new Set(particulas.map(({ x }) => x));
  return Array.from({ length: ancho }, (_, casilla) => (ocupadas.has(casilla) ? 'o' : '.')).join('');
}

export interface Reunion {
  readonly casilla: number;
  readonly nombres: readonly string[];
}

/** Las casillas en las que hay más de una partícula, de izquierda a derecha. Las que se han salido no cuentan. */
export function juntas({ ancho, particulas }: Caja): readonly Reunion[] {
  const porCasilla = Map.groupBy(
    particulas.filter(({ x }) => estaDentro(x, ancho)),
    ({ x }) => x,
  );
  return [...porCasilla]
    .filter(([, grupo]) => grupo.length > 1)
    .map(([casilla, grupo]) => ({ casilla, nombres: grupo.map(({ nombre }) => nombre) }))
    .sort((una, otra) => una.casilla - otra.casilla);
}

/** Las parejas que se han cambiado la casilla en un paso, sin haber estado nunca en la misma. */
export function seCruzan(antes: Caja, despues: Caja): readonly (readonly [string, string])[] {
  const viajes = antes.particulas.map(({ nombre, x }, i) => ({
    nombre,
    desde: x,
    hasta: despues.particulas[i]?.x,
  }));
  return viajes.flatMap((uno, i) =>
    viajes
      .slice(i + 1)
      .filter((otro) => uno.hasta === otro.desde && otro.hasta === uno.desde)
      .map((otro): readonly [string, string] => [uno.nombre, otro.nombre]),
  );
}

/** Lo que hay que apuntar para poder seguir: la posición y la velocidad de cada una. */
export const huella = ({ particulas }: Caja): string => particulas.map(({ x, v }) => `${x},${v}`).join(';');

export interface Ciclo {
  /** El primer instante cuyo estado vuelve a aparecer. */
  readonly empiezaEn: number;
  readonly periodo: number;
}

/** Con rebote los estados son finitos, así que alguno se repite siempre y la búsqueda acaba. */
export function buscarCiclo(caja: Caja): Ciclo {
  const vistos = new Map<string, number>();
  let actual = caja;
  for (let t = 0; ; t += 1) {
    const marca = huella(actual);
    const antes = vistos.get(marca);
    if (antes !== undefined) return { empiezaEn: antes, periodo: t - antes };
    vistos.set(marca, t);
    actual = darPaso(actual, true);
  }
}

const acotar = (valor: number, minimo: number, maximo: number): number =>
  Number.isNaN(valor) ? minimo : Math.min(maximo, Math.max(minimo, Math.trunc(valor)));

/** Convierte lo que pida el lector en una caja que se puede mover: enteros, dentro y sin pasarse. */
export function normalizar({ ancho, particulas }: Caja): Caja {
  const casillas = acotar(ancho, ANCHO_MINIMO, ANCHO_MAXIMO);
  return {
    ancho: casillas,
    particulas: particulas
      .slice(0, PARTICULAS_MAXIMAS)
      .map(({ nombre, x, v }) => ({ nombre, x: acotar(x, 0, casillas - 1), v })),
  };
}
