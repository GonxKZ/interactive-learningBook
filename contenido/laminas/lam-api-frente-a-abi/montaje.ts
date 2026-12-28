/**
 * Los mismos bytes de la pila entre dos plantillas. La de detrás es la del programa y la de delante, la de la
 * biblioteca. Cada una les pone nombre a su manera, y con un campo nuevo delante quedan corridas cuatro bytes.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Campo = 'gravedad' | 'rebote';
interface Escrito {
  readonly pieza: `programa/${Campo}`;
  readonly campo: Campo;
  readonly vale: string;
}
/** Lo que escribe el programa, cuatro bytes cada uno, en el orden de su `motor.h`. */
const ESCRITOS: readonly Escrito[] = [
  { pieza: 'programa/gravedad', campo: 'gravedad', vale: '9,8' },
  { pieza: 'programa/rebote', campo: 'rebote', vale: '0,9' },
];
/** Lo que espera la biblioteca en los mismos sitios. */
const ESPERADOS = ['version', 'gravedad', 'rebote'] as const;

type Mira = 'fuente' | 'cargador' | Escrito['pieza'] | `biblioteca/${(typeof ESPERADOS)[number]}`;
export interface Estado {
  /** Cuántos campos ha escrito ya el programa. */
  readonly escritos: 0 | 1 | 2;
  readonly mira?: Mira;
  /** La cuenta que hace la biblioteca con lo que ha leído. */
  readonly cuenta?: boolean;
}
export const REPOSO: Estado = { escritos: 2 };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'la-gravedad': [
    { escritos: 0, mira: 'fuente' },
    { escritos: 1, mira: 'programa/gravedad' },
    { escritos: 1, mira: 'biblioteca/version' },
  ],
  'de-donde-sale-el-1-80': [
    { escritos: 1, mira: 'cargador' },
    { escritos: 2, mira: 'programa/rebote' },
    { escritos: 2, mira: 'biblioteca/gravedad', cuenta: true },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.5;
/** Cuatro bytes. */
const ANCHO = 9;
const campoX = (i: number): number => (i - 1) * ANCHO + 3.6;
const FUENTE_Z = -10.2;
const PROGRAMA_Z = -3.5;
const PILA_Z = 0.7;
const BIBLIOTECA_Z = 5.9;

/** Una plantilla: un cartón con una etiqueta por campo, tan largo como la `struct` que espera. */
function plantilla(
  cual: 'programa' | 'biblioteca',
  z: number,
  campos: readonly string[],
  mira: Mira | undefined,
): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1.6, cual === 'programa' ? -1.6 : 1.6], turno: 0.4 };
  return [
    caja(
      `mesa-${cual}`,
      cual,
      [campoX((campos.length - 1) / 2), 0, z],
      [campos.length * ANCHO + 0.5, SUELO, 3.1],
      'carton',
    ),
    ...campos.map((campo, i) =>
      tarjeta(
        `${cual}-${campo}`,
        `${cual}/${campo}`,
        [campoX(i), SUELO, z],
        { renglones: [campo], cuerpo: CUERPO, ancho: ANCHO - 0.3, fondo: 2.5, grosor: 0.5 },
        { ...mas, luz: mira === `${cual}/${campo}` ? 1 : 0 },
      ),
    ),
  ];
}

function pila({ escritos, mira }: Estado): readonly Solido[] {
  return [
    caja('mesa-de-la-pila', 'programa', [campoX(1), 0, PILA_Z], [3 * ANCHO + 0.5, SUELO, 4.2], 'carton', {
      tono: CLARO,
    }),
    ...ESPERADOS.map((campo, i) => {
      const suyo = ESCRITOS[i];
      const puesto = i < escritos;
      const deQuien = suyo?.pieza ?? 'biblioteca/rebote';
      const leido = mira === `biblioteca/${campo}`;
      return caja(
        `bytes-${String(4 * i)}`,
        deQuien,
        [campoX(i), SUELO, PILA_Z - 0.5],
        [ANCHO - 0.3, puesto ? 1.2 : 0.12, 2.5],
        'papel',
        {
          tono: puesto ? 0 : -0.3,
          luz: mira === deQuien || (leido && puesto) ? 0.8 : 0,
          aparte: [0, 0.6, 0],
          turno: 0.1,
          impresos: [letra(puesto ? (suyo?.vale ?? '?') : '?', CUERPO + 0.2)],
        },
      );
    }),
    // En qué byte empieza cada uno, en el canto de delante.
    ...ESPERADOS.map((_, i) =>
      caja(
        `cuenta-${String(4 * i)}`,
        'programa',
        [campoX(i) - ANCHO / 2 + 1.1, SUELO, PILA_Z + 1.45],
        [1.9, 0.05, 1.2],
        'carton',
        { tono: CLARO, impresos: [letra(String(4 * i), 1.3)] },
      ),
    ),
  ];
}

const flechas = ({ escritos, mira }: Estado): readonly Solido[] => [
  ...flecha(
    'compila',
    'fuente',
    [campoX(0) + 4.5, 0.5, FUENTE_Z + 2.9],
    [campoX(0) + 4.5, SUELO + 0.5, PROGRAMA_Z - 0.9],
    { arco: 1 },
    { luz: mira === 'fuente' ? 1 : 0 },
  ),
  ...ESCRITOS.flatMap(({ pieza, campo }, i) =>
    flecha(
      `escribe-${campo}`,
      pieza,
      [campoX(i) + 3.7, SUELO + 0.5, PROGRAMA_Z + 0.9],
      [campoX(i) + 3.7, SUELO + 1.2, PILA_Z - 1.1],
      { tendida: i < escritos, arco: 1 },
      { luz: mira === pieza ? 1 : 0 },
    ),
  ),
  ...ESPERADOS.flatMap((campo, i) =>
    flecha(
      `lee-${campo}`,
      `biblioteca/${campo}`,
      [campoX(i) + 3.7, SUELO + (i < escritos ? 1.2 : 0.12), PILA_Z + 0.2],
      [campoX(i) + 3.7, SUELO + 0.5, BIBLIOTECA_Z - 0.8],
      { tendida: campo === 'gravedad' && escritos === 2, arco: 1 },
      { luz: mira === `biblioteca/${campo}` ? 1 : 0 },
    ),
  ),
];

/** Lo único que mira el enlazador dinámico: que las dos `caida` se llamen igual. */
function cargador(mira: Mira | undefined): readonly Solido[] {
  const luz = mira === 'cargador' ? 1 : 0;
  const x = campoX(0) - ANCHO / 2 - 6.2;
  const nombre = (cual: string, z: number): Solido =>
    tarjeta(
      `caida-${cual}`,
      'cargador',
      [x, SUELO + 0.8, z],
      { renglones: ['caida'], cuerpo: CUERPO, ancho: 7.6, fondo: 2.5 },
      { luz, aparte: [0, 1.2, 0], turno: 0.7 },
    );
  const medio = (PROGRAMA_Z + BIBLIOTECA_Z) / 2;
  return [
    caja(
      'cargador',
      'cargador',
      [x, 0, medio],
      [8.2, SUELO + 0.8, BIBLIOTECA_Z - PROGRAMA_Z + 3.1],
      'carton',
      {
        tono: CLARO,
        luz: luz * 0.4,
        impresos: [letra('ld.so', CUERPO, [0, 0])],
      },
    ),
    nombre('del-programa', PROGRAMA_Z),
    nombre('de-la-biblioteca', BIBLIOTECA_Z),
    ...flecha(
      'encuentra',
      'cargador',
      [x + 3.8, SUELO + 1.2, BIBLIOTECA_Z],
      [campoX(0) - ANCHO / 2, SUELO + 0.3, BIBLIOTECA_Z],
      { arco: 0.6 },
      { luz },
    ),
  ];
}

function solidos(estado: Estado): readonly Solido[] {
  const { mira, cuenta = false } = estado;
  return [
    tarjeta(
      'fuente',
      'fuente',
      [campoX(1) - 4.5, 0, FUENTE_Z],
      {
        renglones: ['{.gravedad = 9.8f,', ' .rebote = 0.9f}', 'caida(&tierra, 2)'],
        cuerpo: CUERPO,
        grosor: 0.5,
      },
      { luz: mira === 'fuente' ? 1 : 0, aparte: [0, 0.8, -1], turno: 0 },
    ),
    ...plantilla(
      'programa',
      PROGRAMA_Z,
      ESCRITOS.map(({ campo }) => campo),
      mira,
    ),
    ...pila(estado),
    ...plantilla('biblioteca', BIBLIOTECA_Z, ESPERADOS, mira),
    ...flechas(estado),
    ...cargador(mira),
    ...(cuenta
      ? [
          tarjeta(
            'cuenta',
            'biblioteca/gravedad',
            [campoX(1), SUELO + 0.5, BIBLIOTECA_Z + 3.1],
            { renglones: ['0,9 · 2 · 2 / 2 = 1,80'], cuerpo: CUERPO, fondo: 2.5 },
            { luz: 0.6 },
          ),
        ]
      : []),
  ];
}

const POSE = conCamara(solidos({ ...REPOSO, cuenta: true }), { grados: 0, altura: 54 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
