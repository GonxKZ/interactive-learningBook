/** Treinta y dos partículas de 64 bytes colocadas de cuatro maneras, y en qué línea cae cada campo. */
export const PARTICULAS = 32;
export const LINEA = 64;
export const POR_BLOQUE = 16;
/** Cada campo es un `float`. */
export const BYTES = 4;
export const CALIENTES = ['x', 'y', 'vx', 'vy'] as const;
export type Campo = (typeof CALIENTES)[number];
/** Los doce `float` que solo se usan al pintar. */
export const FRIOS = 12;

export type Disposicion = 'juntas' | 'calientes' | 'columnas' | 'bloques';
export const DISPOSICIONES = ['juntas', 'calientes', 'columnas', 'bloques'] as const satisfies readonly [
  Disposicion,
  ...Disposicion[],
];

const PARTIDOS = CALIENTES.length * BYTES * PARTICULAS;

/** A cuántos bytes del principio está un campo caliente de una partícula. */
export function lugarDe(disposicion: Disposicion, particula: number, campo: Campo): number {
  const cual = CALIENTES.indexOf(campo);
  switch (disposicion) {
    case 'juntas':
      return particula * (CALIENTES.length + FRIOS) * BYTES + cual * BYTES;
    case 'calientes':
      return (particula * CALIENTES.length + cual) * BYTES;
    case 'columnas':
      return (cual * PARTICULAS + particula) * BYTES;
    case 'bloques': {
      const bloque = Math.floor(particula / POR_BLOQUE);
      return ((bloque * CALIENTES.length + cual) * POR_BLOQUE + (particula % POR_BLOQUE)) * BYTES;
    }
  }
}

/** Dónde está el frío número `cual`. Salvo en la primera, los fríos van en un array aparte, detrás. */
export const lugarDelFrio = (disposicion: Disposicion, particula: number, cual: number): number =>
  disposicion === 'juntas'
    ? particula * LINEA + (CALIENTES.length + cual) * BYTES
    : PARTIDOS + (particula * FRIOS + cual) * BYTES;

export const LINEAS = PARTICULAS;
export const lineaDe = (lugar: number): number => Math.floor(lugar / LINEA);

export type Recorrido = 'mover' | 'solo-la-x' | 'una-suelta' | 'pintar';
export const RECORRIDOS = ['mover', 'solo-la-x', 'una-suelta', 'pintar'] as const satisfies readonly [
  Recorrido,
  ...Recorrido[],
];
/** La que se coge cuando se pide una sola. */
export const SUELTA = 21;

export const particulasDe = (recorrido: Recorrido): readonly number[] =>
  recorrido === 'una-suelta' ? [SUELTA] : Array.from({ length: PARTICULAS }, (_, i) => i);

/** Los sitios que se tocan con una partícula. */
export function lugares(
  disposicion: Disposicion,
  recorrido: Recorrido,
  particula: number,
): readonly number[] {
  const calientes = CALIENTES.map((campo) => lugarDe(disposicion, particula, campo));
  switch (recorrido) {
    case 'mover':
    case 'una-suelta':
      return calientes;
    case 'solo-la-x':
      return [lugarDe(disposicion, particula, 'x')];
    case 'pintar':
      return [
        lugarDe(disposicion, particula, 'x'),
        lugarDe(disposicion, particula, 'y'),
        ...Array.from({ length: FRIOS }, (_, cual) => lugarDelFrio(disposicion, particula, cual)),
      ];
  }
}

/** De quién es cada trozo de una línea, para poder contarlo. */
export function contenidoDe(disposicion: Disposicion, linea: number): string {
  const dentro = (lugar: number): boolean => lineaDe(lugar) === linea;
  const cuales = Array.from({ length: PARTICULAS }, (_, i) => i);
  const suyos = CALIENTES.map((campo) => ({
    campo,
    de: cuales.filter((particula) => dentro(lugarDe(disposicion, particula, campo))),
  })).filter(({ de }) => de.length > 0);
  const frios = cuales.filter((particula) =>
    Array.from({ length: FRIOS }, (_, cual) => lugarDelFrio(disposicion, particula, cual)).some(dentro),
  );
  const nombres = suyos.map(({ campo }) => campo);
  const calientes = suyos[0] === undefined ? [] : [`${enumerar(nombres)} de ${tramo(suyos[0].de)}`];
  const aparte = frios.length === 0 ? [] : [`lo de pintar de ${tramo(frios)}`];
  return [...calientes, ...aparte].join(' y ');
}

const enumerar = (nombres: readonly string[]): string =>
  nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1) ?? ''}`;

const tramo = (cuales: readonly number[]): string => {
  const [primera = 0] = cuales;
  const ultima = cuales.at(-1) ?? primera;
  return primera === ultima ? `la partícula ${primera}` : `las partículas ${primera} a ${ultima}`;
};
