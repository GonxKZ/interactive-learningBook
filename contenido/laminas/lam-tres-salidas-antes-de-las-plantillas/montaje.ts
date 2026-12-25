/**
 * Una cerradura con tres pasadores y cuatro llaves. Cada llave es una manera de escribir un máximo, y lleva escrito cómo
 * empieza su línea. Tiene un diente por cada cosa que da, y donde le falta uno dice lo que pasa. La que se prueba sube a la
 * boca de la cerradura y levanta los pasadores que puede. Solo la plantilla los levanta todos, y entonces se retira el
 * cerrojo.
 *
 * De la llave de copiar hacen falta tantas como tipos: al probarla, las otras dos se cuelgan en el tablón de al lado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PASADORES = ['una-vez', 'comprobada', 'directa'] as const;
type Pasador = (typeof PASADORES)[number];
type Llave = 'copiar' | 'void' | 'macro' | 'plantilla';

export interface Estado {
  /** La que está en la cerradura. */
  readonly prueba: Llave | null;
}

export const REPOSO: Estado = { prueba: null };

export const estadoDelPaso = pasosDe<Estado>({
  'que-pierde-cada-una': [
    { prueba: 'copiar' },
    { prueba: 'void' },
    { prueba: 'macro' },
    { prueba: 'plantilla' },
  ],
}) satisfies EstadoDelPaso<Estado>;

interface DatosDeLlave {
  readonly id: Llave;
  readonly codigo: string;
  /** Lo que pasa, en el sitio del diente que no tiene. */
  readonly pierde: Partial<Readonly<Record<Pasador, string>>>;
}

/** Por filas, de la cerradura hacia quien mira. */
const LLAVES: readonly DatosDeLlave[] = [
  { id: 'copiar', codigo: 'int maximo', pierde: { 'una-vez': '3 veces' } },
  { id: 'void', codigo: 'void *maximo', pierde: { comprobada: 'sin tipo', directa: 'llama' } },
  { id: 'macro', codigo: '#define MAX', pierde: { comprobada: 'no mira' } },
  { id: 'plantilla', codigo: 'T maximo', pierde: {} },
];
/** Las otras dos funciones que hay que escribir si se copia. */
const COPIAS = ['double maximo', 'string maximo'] as const;

const LETREROS: Readonly<Record<Pasador, readonly string[]>> = {
  'una-vez': ['escrita', 'una vez'],
  comprobada: ['con sus', 'tipos'],
  directa: ['sin', 'llamar'],
};

/** Medidas de una llave: el ojo, el nombre y una columna por pasador. */
const LLAVE = { ancho: 26.6, grosor: 0.4, fondo: 2.8 } as const;
const OJO = 2.5;
const NOMBRE = { x: -8.55, ancho: 9.4 } as const;
const X: Readonly<Record<Pasador, number>> = { 'una-vez': -1, comprobada: 4.7, directa: 10.4 };
const DIENTE = 0.85;

/** En el sentido de las agujas del reloj, visto desde arriba. */
const circulo = (radio: number): readonly (readonly [number, number])[] =>
  Array.from({ length: 32 }, (_, i) => {
    const angulo = (2 * Math.PI * i) / 32;
    return [radio * Math.cos(angulo), radio * Math.sin(angulo)];
  });
const PLIEGO = 0.15;
const Z = { boca: -5.4, primera: -2.2, entre: 3 } as const;

const CAMA = 0.7;
/** Por delante llega hasta donde acaba la letra de la llave, y así se lee también desde arriba. */
const VIGA = { x: X.comprobada, ancho: 17.2, y: 2.2, alto: 1.1, z: Z.boca - 1.15, fondo: 2 } as const;
/** Los pasadores bajan por la parte de atrás de la llave, y así no pisan la letra. */
const DE_LOS_PASADORES = Z.boca - 0.95;
/** Lo que va escrito en la cerradura mira hacia arriba, como en un atril. */
const ATRIL: Mas = { giro: [50, 0, 0] };
const ESCALON = { y: 4.6, z: Z.boca - 2.9 } as const;

const AL_FONDO: Mas = { aparte: [0, 2.2, -2], turno: 0 };

const levanta = (llave: Llave | null, pasador: Pasador): boolean => {
  const suya = LLAVES.find(({ id }) => id === llave);
  return suya !== undefined && suya.pierde[pasador] === undefined;
};

/** Hasta dónde baja: encima del diente, encima de la llave si ahí no tiene, o en el fondo si no hay llave. */
const alturaDelPasador = (llave: Llave | null, pasador: Pasador): number =>
  llave === null ? CAMA + 0.02 : CAMA + LLAVE.grosor + (levanta(llave, pasador) ? DIENTE : 0);

function cerradura({ prueba }: Estado): readonly Solido[] {
  const abierta = PASADORES.every((pasador) => levanta(prueba, pasador));
  const canto = VIGA.x + VIGA.ancho / 2;
  const carton = (id: string, en: V3, mide: V3, tono: number): Solido =>
    caja(id, null, en, mide, 'carton', { tono, ...AL_FONDO });
  const ancho = LLAVE.ancho + 0.5;
  return [
    carton('cama', [0, 0, Z.boca], [ancho, CAMA, LLAVE.fondo], -0.45),
    carton('fondo', [0, 0, ESCALON.z - 0.9], [ancho, 4.8, 1.2], -0.1),
    carton('peldano', [NOMBRE.x - 0.1, 0, Z.boca - 2.1], [NOMBRE.ancho + 0.4, 2, 1.4], -0.2),
    carton('viga', [VIGA.x, VIGA.y, VIGA.z], [VIGA.ancho, VIGA.alto, VIGA.fondo], 0.1),
    carton('marco', [canto + 2.6, 0, VIGA.z], [1.4, 4.6, VIGA.fondo], -0.2),
    caja(
      'cerrojo',
      null,
      [canto + (abierta ? -1.7 : 0.5), VIGA.y, VIGA.z],
      [4, 1.05, 1.2],
      'estaño',
      AL_FONDO,
    ),
    ...PASADORES.flatMap((pasador): readonly Solido[] => {
      const arriba = levanta(prueba, pasador);
      return [
        {
          id: `${pasador}/pasador`,
          pieza: pasador,
          forma: 'cilindro',
          en: [X[pasador], alturaDelPasador(prueba, pasador), DE_LOS_PASADORES],
          mide: [1.2, 2.45, 1.2],
          material: 'cobre',
          luz: arriba ? 0.6 : 0,
          aparte: [0, 4, -1],
          turno: 0.2,
        },
        tarjeta(
          `${pasador}/letrero`,
          pasador,
          [X[pasador], ESCALON.y, ESCALON.z],
          {
            renglones: LETREROS[pasador],
            cuerpo: 0.98,
            ancho: 5.3,
            fondo: 2.7,
            grosor: PLIEGO,
            letra: 'interfaz',
          },
          { ...ATRIL, luz: arriba ? 0.3 : 0, ...AL_FONDO },
        ),
      ];
    }),
  ];
}

function llave({ id, codigo, pierde }: DatosDeLlave, fila: number, { prueba }: Estado): readonly Solido[] {
  const dentro = prueba === id;
  const [y, z] = dentro ? [CAMA, Z.boca] : [0, Z.primera + fila * Z.entre];
  const encima = y + LLAVE.grosor;
  const suya: Mas = { aparte: [0, 0.2, 1.2 * (fila + 1)], turno: 0.6 - fila * 0.1 };
  const copias = id === 'copiar' ? COPIAS : [];
  return [
    caja(id, id, [0, y, z], [LLAVE.ancho, LLAVE.grosor, LLAVE.fondo], 'carton', { tono: 0.1, ...suya }),
    {
      id: `${id}/ojo`,
      pieza: id,
      forma: 'hoja',
      en: [-(LLAVE.ancho + OJO) / 2 + 0.3, y, z],
      hoja: { contorno: circulo(OJO / 2), huecos: [circulo(OJO / 2 - 0.6)] },
      grosor: LLAVE.grosor,
      material: 'cobre',
      ...suya,
    },
    // Las otras copias van debajo de la primera, en blanco. Al probarla se cuelgan en el atril, y se ve qué son.
    ...copias.map((texto, i): Solido => {
      const en: V3 = dentro
        ? [NOMBRE.x, i === 0 ? 2.6 : ESCALON.y, i === 0 ? Z.boca - 1.75 : ESCALON.z]
        : [NOMBRE.x + 0.22 * (2 - i), encima + i * PLIEGO, z - 0.18 * (2 - i)];
      return caja(`${id}/copia-${String(i)}`, id, en, [NOMBRE.ancho, PLIEGO, 1.7], 'papel', {
        tono: -0.12 * (i + 1),
        ...suya,
        ...(dentro ? { ...ATRIL, luz: 0.4, impresos: [letra(texto, 1.13)] } : {}),
      });
    }),
    caja(
      `${id}/nombre`,
      id,
      [NOMBRE.x, encima + copias.length * PLIEGO, z],
      [NOMBRE.ancho, PLIEGO, 1.8],
      'papel',
      { luz: dentro ? 0.8 : 0, impresos: [letra(codigo, 1.15)], ...suya },
    ),
    ...PASADORES.map((pasador): Solido => {
      const falta = pierde[pasador];
      const parte = `${id}/${pasador}`;
      return falta === undefined
        ? caja(parte, id, [X[pasador], encima, z - 0.1], [3.8, DIENTE, 2.2], 'cobre', {
            luz: dentro ? 0.5 : 0,
            impresos: [letra('sí', 1.13, [0, 0.55], { letra: 'interfaz' })],
            ...suya,
          })
        : caja(parte, id, [X[pasador], encima, z + 0.55], [5.5, PLIEGO, 1.4], 'papel', {
            luz: dentro ? 0.6 : 0,
            impresos: [letra(falta, 1.13, [0, 0], { letra: 'interfaz' })],
            ...suya,
          });
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...cerradura(estado),
  ...LLAVES.flatMap((una, fila) => llave(una, fila, estado)),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
