/**
 * El mismo trozo de memoria dos veces: ocho filas de cuatro sectores, y en cada sector ocho números. Son treinta y dos
 * partículas de ocho campos. A la izquierda va cada partícula entera, y las x quedan repartidas en cuatro columnas. A la
 * derecha va cada campo entero, y las x son la primera fila. Delante de cada una, el mismo warp pidiendo lo mismo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Pieza = 'warp' | 'juntas/particula' | 'juntas/particula/equis' | 'aparte/equis' | 'aparte/los-demas';
export interface Estado {
  /** Lo que lee el kernel: solo las x, o los ocho campos. */
  readonly lee: 'equis' | 'todo';
  readonly enciende: Pieza | null;
}

export const REPOSO: Estado = { lee: 'equis', enciende: null };

export const estadoDelPaso = pasosDe<Estado>({
  'solo-la-equis': (['warp', 'juntas/particula', 'juntas/particula/equis', 'aparte/equis'] as const).map(
    (enciende) => ({ lee: 'equis', enciende }),
  ),
  'los-ocho-campos': (['juntas/particula', 'aparte/equis', 'aparte/los-demas'] as const).map((enciende) => ({
    lee: 'todo',
    enciende,
  })),
}) satisfies EstadoDelPaso<Estado>;

const [CARRILES, CAMPOS, FILAS, SECTORES] = [32, 8, 8, 4];
/** Lo que hay de un número al siguiente, y de una fila a la de delante. */
const [ANCHO, FONDO] = [0.43, 0.84];
const [JUNTAS, APARTE] = [-7.4, 7.4];
const [WARP, LETRERO] = [4.8, 8.7];
const SUELO = 0.3;

const luzDe = ({ enciende }: Estado, pieza: Pieza, cuanta = 0.6): number => (enciende === pieza ? cuanta : 0);

/** El sitio de un número: su tabla, su fila y su columna. */
const sitioDe = (tabla: number, fila: number, columna: number, y: number): V3 => [
  tabla + (columna - (CARRILES - 1) / 2) * ANCHO,
  y,
  (fila - (FILAS - 1) / 2) * FONDO - 1,
];

/** Los sectores de una fila. Los que viajan se levantan un poco. */
const sectores = (
  id: string,
  pieza: Pieza,
  tabla: number,
  fila: number,
  viajan: boolean,
  luz: number,
): Solido => {
  const [x, , z] = sitioDe(tabla, fila, (CAMPOS - 1) / 2, 0);
  return {
    ...caja(
      id,
      pieza,
      [x, SUELO, z],
      [CAMPOS * ANCHO - 0.1, viajan ? 0.24 : 0.06, FONDO - 0.12],
      'ceramica',
      {
        luz,
        tono: viajan ? 0 : -0.25,
      },
    ),
    copias: { cuantas: [SECTORES, 1, 1], paso: [CAMPOS * ANCHO, 1, 1] },
  };
};

const numeros = (
  id: string,
  pieza: Pieza,
  [x, y, z]: V3,
  cuantos: readonly [number, number],
  pasoX: number,
  esEquis: boolean,
  luz: number,
): Solido => ({
  ...caja(
    id,
    pieza,
    [x, y, z],
    [ANCHO - 0.12, esEquis ? 0.34 : 0.16, FONDO - 0.3],
    esEquis ? 'oro' : 'aluminio',
    {
      luz,
    },
  ),
  copias: { cuantas: [cuantos[0], 1, cuantos[1]], paso: [pasoX, 1, FONDO] },
});

/** Los hilos del warp. Cada uno, a la x de su partícula. */
const warp = (
  estado: Estado,
  id: string,
  tabla: number,
  xDe: (carril: number) => V3,
  pide: boolean,
): readonly Solido[] => {
  const [x] = sitioDe(tabla, 0, 0, 0);
  return [
    {
      ...caja(`${id}/warp`, 'warp', [x, 0, WARP], [ANCHO - 0.08, 0.35, 1], 'papel', {
        luz: luzDe(estado, 'warp'),
      }),
      copias: { cuantas: [CARRILES, 1, 1], paso: [ANCHO, 1, 1] },
    },
    ...Array.from({ length: CARRILES }, (_, carril) =>
      flecha(
        `${id}/pide/${String(carril)}`,
        'warp',
        [x + carril * ANCHO, 0.4, WARP - 0.4],
        xDe(carril),
        { arco: 1, radio: 0.035, tendida: pide },
        { luz: 0 },
      ),
    ).flat(),
  ];
};

function juntas(estado: Estado): readonly Solido[] {
  const { lee, enciende } = estado;
  const [particula, equis] = ['juntas/particula', 'juntas/particula/equis'] as const;
  const viajan = enciende !== 'warp';
  const alto = SUELO + (viajan ? 0.24 : 0.06);
  const suya = enciende === particula || enciende === equis;
  return [
    caja('juntas', 'juntas', [JUNTAS, 0, -1], [CARRILES * ANCHO + 0.5, SUELO, FILAS * FONDO + 0.4], 'carton'),
    ...Array.from({ length: FILAS }, (_, fila) =>
      sectores(
        `juntas/sector/${String(fila)}`,
        particula,
        JUNTAS,
        fila,
        viajan,
        luzDe(estado, particula, 0.3) || luzDe(estado, equis, 0.1),
      ),
    ),
    ...Array.from({ length: CAMPOS }, (_, campo) => {
      const esEquis = campo === 0;
      // Leyendo la partícula entera se usan los ocho. Leyendo solo la x, los otros siete viajan para nada.
      const usado = lee === 'todo' && enciende === particula;
      return numeros(
        `juntas/campo/${String(campo)}`,
        esEquis ? equis : particula,
        sitioDe(JUNTAS, 0, campo, alto),
        [SECTORES, FILAS],
        CAMPOS * ANCHO,
        esEquis,
        esEquis ? luzDe(estado, equis, 1) || (usado ? 0.6 : 0) : usado ? 0.6 : 0,
      );
    }),
    ...warp(
      estado,
      'juntas',
      JUNTAS,
      (carril) => sitioDe(JUNTAS, Math.floor(carril / SECTORES), (carril % SECTORES) * CAMPOS, alto + 0.36),
      enciende === null || suya,
    ),
    ...cartela('juntas/dice', 'juntas', [JUNTAS, 0, LETRERO], {
      renglones: [lee === 'todo' ? 'p[i]' : 'p[i].x', viajan ? '32 sectores' : '…'],
      cuerpo: 1.1,
      ancho: 13.6,
    }),
  ];
}

function aparte(estado: Estado): readonly Solido[] {
  const { lee, enciende } = estado;
  const [equis, demas] = ['aparte/equis', 'aparte/los-demas'] as const;
  const todo = lee === 'todo';
  // Con los ocho campos no se sabe cuántos son hasta que se han visto los otros siete.
  const contado = enciende === null || enciende === demas || (!todo && enciende === equis);
  return [
    caja(
      'aparte',
      'aparte',
      [APARTE, 0, -1],
      [CARRILES * ANCHO + 0.5, SUELO, FILAS * FONDO + 0.4],
      'carton',
      {
        tono: -0.12,
      },
    ),
    ...Array.from({ length: CAMPOS }, (_, campo): readonly Solido[] => {
      const esEquis = campo === 0;
      const pieza = esEquis ? equis : demas;
      const viajan = esEquis ? enciende !== 'warp' : todo && enciende === demas;
      return [
        sectores(`aparte/sector/${String(campo)}`, pieza, APARTE, campo, viajan, luzDe(estado, pieza, 0.3)),
        numeros(
          `aparte/campo/${String(campo)}`,
          pieza,
          sitioDe(APARTE, campo, 0, SUELO + (viajan ? 0.24 : 0.06)),
          [CARRILES, 1],
          ANCHO,
          esEquis,
          luzDe(estado, pieza, 0.6),
        ),
      ];
    }).flat(),
    ...warp(
      estado,
      'aparte',
      APARTE,
      (carril) => sitioDe(APARTE, 0, carril, SUELO + 0.6),
      enciende === null || enciende === equis,
    ),
    ...cartela('aparte/dice', 'aparte', [APARTE, 0, LETRERO], {
      renglones: [todo ? 'x[i], y[i], z[i]…' : 'x[i]', contado ? `${todo ? '32' : '4'} sectores` : '…'],
      cuerpo: 1.1,
      ancho: 13.6,
    }),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...juntas(estado), ...aparte(estado)], { grados: -6, altura: 48 });
