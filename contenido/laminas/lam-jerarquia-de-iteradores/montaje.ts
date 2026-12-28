/**
 * Una escalera con un peldaño por categoría, y encima de cada uno la misma secuencia de cuatro números. Lo que cambia es
 * por dónde se puede mover el iterador, y eso son los hilos: hacia delante, otra vez hasta el principio, hacia atrás, de un
 * salto. En el último los números están pegados. El hilo que estrena cada peldaño es de oro, y los que ya sabía el de
 * abajo, de cobre. A la izquierda está quién da uno así, y a la derecha lo que añade. El de salida va aparte, en el suelo.
 *
 * Los cuatro números son los de `ordenar.cpp`, que tampoco compila con una lista.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** De abajo arriba. */
const PELDANOS = [
  { id: 'entrada', nombre: 'de entrada', quien: 'cin', puede: '*i  ++i' },
  { id: 'avance', nombre: 'de avance', quien: 'forward_list', puede: 'otra vez' },
  { id: 'bidireccional', nombre: 'bidireccional', quien: 'list', puede: '--i' },
  { id: 'aleatorio', nombre: 'aleatorio', quien: 'deque', puede: 'j - i' },
  { id: 'contiguo', nombre: 'contiguo', quien: 'vector', puede: '&*i' },
] as const;
type Peldano = (typeof PELDANOS)[number]['id'];

export interface Estado {
  readonly mira?: Peldano | 'salida';
  /** Lo que le pide `std::sort`: restar y saltar a la mitad. Primero a uno que sabe y luego a una lista. */
  readonly sort?: 'resta' | 'no-sabe' | 'no-compila';
}

export const REPOSO: Estado = {};
export const estadoDelPaso = pasosDe<Estado>({
  subir: [
    { mira: 'entrada' },
    { mira: 'avance' },
    { mira: 'bidireccional' },
    { mira: 'aleatorio' },
    { mira: 'contiguo' },
    { mira: 'salida' },
  ],
  'ordenar-una-lista': [
    { mira: 'aleatorio', sort: 'resta' },
    { mira: 'bidireccional', sort: 'no-sabe' },
    { mira: 'bidireccional', sort: 'no-compila' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* Los peldaños ------------------------------------------------------------------------------------- */

const SUELO = 0.4;
const SUBE = 0.8;
const FONDO = 3.4;
const ANCHO = 31;
/** El primero es el que está más cerca. */
const zDe = (peldano: number): number => 6.6 - peldano * FONDO;
const altoDe = (peldano: number): number => SUELO + peldano * SUBE;
/** Lo de más lejos, con la letra más grande. */
const cuerpoEn = (peldano: number): number => 1.26 + 0.035 * peldano;

const APARTE: Mas = { aparte: [0, 1, 0], turno: 0.2 };

/** De izquierda a derecha: cómo se llama y quién da uno así, la secuencia, y lo que añade. */
const X = { nombre: -9.75, secuencia: 1.85, puede: 11.6 } as const;
const ANCHOS = { nombre: 10.9, puede: 7.2 } as const;

const nombre = (
  id: string,
  pieza: string,
  [titulo, quien]: readonly [string, string],
  [y, z]: readonly [number, number],
  cuerpo: number,
  luz: number,
): Solido =>
  caja(`nombre-${id}`, pieza, [X.nombre, y, z], [ANCHOS.nombre, 0.4, FONDO - 0.4], 'papel', {
    luz,
    impresos: [
      letra(titulo, cuerpo, [0, -0.6], { letra: 'interfaz' }),
      letra(quien, cuerpo * 0.97, [0, 0.78]),
    ],
    ...APARTE,
  });

interface Dicho {
  readonly texto: string;
  readonly material?: Material;
  readonly luz: number;
  readonly letra?: 'codigo' | 'interfaz';
}
const puede = (
  id: string,
  pieza: string,
  { texto, material = 'papel', luz, letra: cual = 'codigo' }: Dicho,
  [y, z]: readonly [number, number],
  cuerpo: number,
): Solido =>
  caja(`puede-${id}`, pieza, [X.puede, y, z], [ANCHOS.puede, 0.6, 2.2], material, {
    luz,
    impresos: [letra(texto, cuerpo, [0, 0], { letra: cual })],
    ...APARTE,
  });

/* La secuencia -------------------------------------------------------------------------------------- */

const NUMEROS = ['5', '3', '9', '1'] as const;
const CELDA = { ancho: 1.9, fondo: 1.9, alto: 0.6 } as const;
/** El hueco que hay entre dos números. En el contiguo no hay. */
const pasoDe = (id: Peldano): number => CELDA.ancho + (id === 'contiguo' ? 0.05 : 1.3);
const xDeLaCelda = (id: Peldano, cual: number): number =>
  X.secuencia + (cual - (NUMEROS.length - 1) / 2) * pasoDe(id);

/** De un iterador de entrada, lo leído ya no está y lo que viene detrás no ha llegado. */
function secuencia(id: Peldano, peldano: number, luz: number): readonly Solido[] {
  return NUMEROS.map((numero, cual) => {
    const como = id !== 'entrada' || cual === 1 ? 'esta' : cual === 0 ? 'leido' : 'por-llegar';
    return caja(
      `numero-${id}-${String(cual)}`,
      `escalera/${id}`,
      [xDeLaCelda(id, cual), altoDe(peldano), zDe(peldano) - 0.2],
      [CELDA.ancho, como === 'leido' ? 0.06 : CELDA.alto, CELDA.fondo],
      como === 'esta' ? 'papel' : 'carton',
      {
        tono: como === 'por-llegar' ? -0.25 : 0,
        luz: id === 'contiguo' ? luz : 0,
        impresos: como === 'leido' ? [] : [letra(como === 'esta' ? numero : '?', cuerpoEn(peldano))],
        ...APARTE,
      },
    );
  });
}

/** Por dónde se puede mover. */
function movimientos({ mira, sort }: Estado, id: Peldano, peldano: number): readonly Solido[] {
  const z = zDe(peldano) - 0.2;
  const y = altoDe(peldano);
  /** Del costado de un número al costado del que lo sigue, o del que tiene antes. */
  const alLado = (de: number, a: number, nuevo: boolean): readonly Solido[] => {
    const lado = Math.sign(a - de);
    const medio = CELDA.ancho / 2;
    // Los de vuelta van un poco por delante de los de ida.
    const zSuya = z + (lado > 0 ? -0.35 : 0.45);
    return hilo(
      `${lado > 0 ? 'sigue' : 'vuelve'}-${String(de)}`,
      [xDeLaCelda(id, de) + lado * medio, y + 0.35, zSuya],
      [xDeLaCelda(id, a) - lado * (medio + 0.2), y + 0.35, zSuya],
      0.05,
      nuevo,
    );
  };
  const hilo = (cual: string, de: V3, a: V3, arco: number, nuevo: boolean): readonly Solido[] =>
    flecha(
      `${cual}-${id}`,
      `escalera/${id}`,
      de,
      a,
      { radio: 0.11, arco, material: nuevo ? 'oro' : 'cobre' },
      { ...APARTE, luz: nuevo && mira === id && sort !== 'no-sabe' && sort !== 'no-compila' ? 1 : 0 },
    );
  const adelante = [0, 1, 2].flatMap((de) => alLado(de, de + 1, false));
  switch (id) {
    case 'entrada':
      return alLado(1, 2, true);
    case 'avance':
      return [
        ...adelante,
        // Por delante de los números, para no taparlos.
        ...hilo(
          'repite',
          [xDeLaCelda(id, 3), y + 0.2, z + 1.15],
          [xDeLaCelda(id, 0), y + 0.2, z + 1.15],
          0.12,
          true,
        ),
      ];
    case 'bidireccional':
      return [...adelante, ...[3, 2, 1].flatMap((de) => alLado(de, de - 1, true))];
    case 'aleatorio': {
      const resta = sort === 'resta';
      // La resta cuenta hasta detrás del último, que es donde está `end()`.
      const final = xDeLaCelda(id, 3) + (resta ? CELDA.ancho / 2 + 0.2 : 0);
      return [
        // Por detrás de los números, para no taparlos.
        ...hilo(
          'salta',
          [xDeLaCelda(id, 0), y + CELDA.alto, z - 0.95],
          [final, y + CELDA.alto, z - 0.95],
          1.1,
          true,
        ),
        ...(resta
          ? hilo(
              'a-la-mitad',
              [xDeLaCelda(id, 0), y + 0.2, z + 1.15],
              [xDeLaCelda(id, 2), y + 0.2, z + 1.15],
              0.12,
              true,
            )
          : []),
      ];
    }
    case 'contiguo':
      return [];
  }
}

/** Lo que añade, o lo que contesta cuando `std::sort` le pide restar. */
function dicho({ mira, sort }: Estado, id: Peldano, normal: string): Dicho {
  const luz = mira === id ? 1 : 0;
  if (sort === 'resta' && id === 'aleatorio') return { texto: 'j - i = 4', luz };
  if (sort === 'no-sabe' && id === 'bidireccional') return { texto: '¿j - i?', luz };
  if (sort === 'no-compila' && id === 'bidireccional')
    return { texto: 'no compila', luz, letra: 'interfaz', material: 'resina' };
  return { texto: normal, luz };
}

const losPeldanos = (estado: Estado): readonly Solido[] =>
  PELDANOS.flatMap(({ id, nombre: titulo, quien, puede: normal }, peldano) => {
    const { mira, sort } = estado;
    const pieza = `escalera/${id}`;
    const [y, z] = [altoDe(peldano), zDe(peldano)];
    const luz = mira === id && sort === undefined ? 1 : 0;
    const cuerpo = cuerpoEn(peldano);
    return [
      caja(`peldano-${id}`, 'escalera', [0, 0, z], [ANCHO, y, FONDO - 0.06], 'carton', {
        tono: peldano % 2 === 0 ? 0 : -0.12,
      }),
      nombre(id, pieza, [titulo, quien], [y, z], cuerpo, luz * 0.5),
      ...secuencia(id, peldano, luz),
      ...movimientos(estado, id, peldano),
      puede(id, pieza, dicho(estado, id, normal), [y, z - 0.2], cuerpo),
    ];
  });

/* El de salida, aparte ------------------------------------------------------------------------------- */

const Z_DE_SALIDA = zDe(0) + FONDO + 0.8;
/** Va escribiendo por orden, y no puede leer lo que ya ha puesto. */
const ESCRITOS = 2;
function salida({ mira }: Estado): readonly Solido[] {
  const luz = mira === 'salida' ? 1 : 0;
  const cuerpo = 1.26;
  return [
    caja('suelo-de-salida', 'salida', [0, 0, Z_DE_SALIDA], [ANCHO, SUELO, FONDO], 'carton', { tono: 0.2 }),
    nombre('salida', 'salida', ['de salida', 'back_inserter'], [SUELO, Z_DE_SALIDA], cuerpo, luz * 0.5),
    ...NUMEROS.map((numero, cual) => {
      const hay = cual < ESCRITOS;
      return caja(
        `escrito-${String(cual)}`,
        'salida',
        [xDeLaCelda('avance', cual), SUELO, Z_DE_SALIDA - 0.2],
        [CELDA.ancho, hay ? CELDA.alto : 0.06, CELDA.fondo],
        hay ? 'papel' : 'carton',
        {
          impresos: hay ? [letra(numero, cuerpo)] : [],
          luz: cual === ESCRITOS - 1 ? luz : 0,
          ...APARTE,
        },
      );
    }),
    puede('salida', 'salida', { texto: '*i = x', luz }, [SUELO, Z_DE_SALIDA - 0.2], cuerpo),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [...losPeldanos(estado), ...salida(estado)];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
