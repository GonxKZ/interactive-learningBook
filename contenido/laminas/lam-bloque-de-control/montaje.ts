/**
 * Dos montones de memoria, a la misma escala que los punteros. En el de la izquierda todo está en una pieza de 32 bytes:
 * la cuenta y la partícula. En el de la derecha hay dos piezas, de 16 y de 24. Detrás de cada montón están los dueños, que
 * llegan a los dos sitios. Delante está el que solo mira, que únicamente llega a la cuenta. Los contadores dicen siempre
 * cuántos hay.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que mide un byte. */
const BYTE = 0.64;
const SUELO = 0.4;
const ALTO = 1.1;
const FONDO = 4;

export interface Estado {
  /** `naciendo`: `make_shared` ya ha contado un dueño y todavía no lo ha devuelto. */
  readonly junto: { readonly duenos: 0 | 1 | 2; readonly mira: boolean; readonly naciendo?: boolean };
  readonly aparte: { readonly objeto: boolean; readonly bloque: boolean };
  readonly luz: readonly string[];
}

const DE_PIE: Estado = {
  junto: { duenos: 1, mira: false },
  aparte: { objeto: true, bloque: true },
  luz: [],
};
export const REPOSO: Estado = { ...DE_PIE, junto: { duenos: 2, mira: true } };

export const estadoDelPaso = pasosDe<Estado>({
  'nacer-y-morir': [
    { ...DE_PIE, junto: { duenos: 1, mira: false, naciendo: true }, luz: ['junto/objeto', 'junto'] },
    { ...DE_PIE, junto: { duenos: 1, mira: false }, luz: ['shared-1'] },
    { ...DE_PIE, junto: { duenos: 2, mira: false }, luz: ['junto/duenos', 'shared-2'] },
    { ...DE_PIE, junto: { duenos: 2, mira: true }, luz: ['junto/observadores', 'weak'] },
    { ...DE_PIE, junto: { duenos: 0, mira: true }, luz: ['junto/duenos'] },
    { ...DE_PIE, junto: { duenos: 0, mira: false }, luz: ['junto/tabla', 'junto/observadores'] },
  ],
  'dos-peticiones': [
    { ...DE_PIE, aparte: { objeto: true, bloque: false }, luz: ['aparte/objeto'] },
    { ...DE_PIE, luz: ['aparte/bloque', 'shared-new'] },
    { ...DE_PIE, luz: ['aparte/objeto', 'aparte/bloque'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

interface Trozo {
  readonly id: string;
  readonly pieza: string;
  readonly bytes: number;
  readonly renglones: readonly string[];
  readonly cuerpo?: number;
  readonly luz?: number;
  readonly material?: Solido['material'];
}

/** Varias cosas seguidas, cada una del ancho de sus bytes. Devuelve también el centro de cada una. */
function seguidas(trozos: readonly Trozo[], [x, y, z]: V3, mas: Mas = {}): readonly Solido[] {
  const total = trozos.reduce((suma, { bytes }) => suma + bytes, 0);
  return trozos.map(({ id, pieza, bytes, renglones, cuerpo = 0.85, luz = 0, material = 'papel' }, i) => {
    const antes = trozos.slice(0, i).reduce((suma, uno) => suma + uno.bytes, 0);
    const centro = x + (antes + bytes / 2 - total / 2) * BYTE;
    return caja(id, pieza, [centro, y, z], [bytes * BYTE - 0.12, ALTO, FONDO], material, {
      luz,
      impresos: renglones.map((texto, renglon) =>
        letra(texto, renglon === 0 ? cuerpo : 0.7, [0, (renglon - (renglones.length - 1) / 2) * 1.5], {
          letra: 'interfaz',
        }),
      ),
      ...mas,
    });
  });
}

const IZQUIERDA = -12.6;
const DERECHA = 14.6;
const ANCHO_JUNTO = 32 * BYTE;

const hayLuz = ({ luz }: Estado, id: string): number => (luz.includes(id) ? 1 : 0);
/** El borde de un sólido, por arriba: el de delante, o el de detrás con un −1. Así el hilo no cruza lo que lleva escrito. */
const encimaDe = (solidos: readonly Solido[], id: string, corre = 0, haciaDelante = 1): V3 => {
  const solido = solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return [solido.en[0] + corre, solido.en[1] + ALTO, solido.en[2] + haciaDelante * (FONDO / 2 - 0.35)];
};

/** Un puntero de 16 bytes: a la izquierda la dirección del objeto y a la derecha la del bloque. */
const puntero = (id: string, pieza: string, nombre: string, en: V3, estado: Estado): readonly Solido[] => [
  ...seguidas(
    [
      {
        id: `${id}/objeto`,
        pieza: pieza === 'puntero' ? 'puntero/objeto' : pieza,
        bytes: 8,
        renglones: ['al objeto'],
        luz: hayLuz(estado, id),
      },
      {
        id: `${id}/bloque`,
        pieza: pieza === 'puntero' ? 'puntero/bloque' : pieza,
        bytes: 8,
        renglones: ['al bloque'],
        luz: hayLuz(estado, id),
      },
    ],
    en,
    { aparte: [0, 1.5, -2], turno: 0 },
  ),
  tarjeta(
    `${id}/nombre`,
    pieza,
    [en[0], en[1], en[2] + (en[2] < 0 ? -1 : 1) * (FONDO / 2 + 0.9)],
    { renglones: [nombre], cuerpo: 0.95, ancho: 16 * BYTE - 0.12, fondo: 1.6, grosor: ALTO },
    { aparte: [0, 1.5, -2], turno: 0 },
  ),
];

const Z_PUNTEROS = -7.8;
const Z_BLOQUE = 0.6;
const Z_DELANTE = 8.6;

function conMakeShared(estado: Estado): readonly Solido[] {
  const { duenos, mira, naciendo = false } = estado.junto;
  // Mientras quede algún dueño, entre todos cuentan como un observador más.
  const observadores = (mira ? 1 : 0) + (duenos > 0 ? 1 : 0);
  const devuelto = observadores === 0;
  const en: V3 = [IZQUIERDA, SUELO + (devuelto ? 0.35 : 0), Z_BLOQUE + (devuelto ? 2.6 : 0)];
  const bloque = seguidas(
    [
      {
        id: 'junto/tabla',
        pieza: 'junto/tabla',
        bytes: 8,
        renglones: ['cómo se', 'destruye'],
        cuerpo: 0.7,
        luz: hayLuz(estado, 'junto/tabla'),
        material: 'cobre',
      },
      {
        id: 'junto/duenos',
        pieza: 'junto/duenos',
        bytes: 4,
        renglones: [String(duenos), 'dueños'],
        cuerpo: 1.7,
        luz: hayLuz(estado, 'junto/duenos'),
      },
      {
        id: 'junto/observadores',
        pieza: 'junto/observadores',
        bytes: 4,
        renglones: [String(observadores), 'miran'],
        cuerpo: 1.7,
        luz: hayLuz(estado, 'junto/observadores'),
      },
    ],
    [en[0] - 8 * BYTE, en[1], en[2]],
    { aparte: [0, 2, 0], turno: 0.5 },
  );
  const viva = duenos > 0;
  const objeto = [
    caja(
      'junto/sitio-del-objeto',
      'junto/objeto',
      [en[0] + 8 * BYTE, en[1], en[2]],
      [16 * BYTE - 0.12, 0.25, FONDO],
      'carton',
      {
        tono: -0.25,
        impresos: [letra('16 bytes, ya sin partícula', 0.6, [0, 0], { letra: 'interfaz' })],
        aparte: [0, 2, 0],
        turno: 0.5,
      },
    ),
    ...(viva
      ? [
          caja(
            'junto/objeto',
            'junto/objeto',
            [en[0] + 8 * BYTE, en[1] + 0.25, en[2]],
            [16 * BYTE - 0.5, 1.9, FONDO - 0.4],
            'resina',
            {
              luz: hayLuz(estado, 'junto/objeto'),
              impresos: [
                letra('Partícula', 1.15, [0, -0.6], { letra: 'interfaz' }),
                letra('x    y', 0.9, [0, 0.9]),
              ],
              aparte: [0, 4, 0],
              turno: 0.5,
            },
          ),
        ]
      : []),
  ];
  const punteros = [
    ...(duenos > 0 && !naciendo
      ? puntero('shared-1', 'puntero', 'shared_ptr p', [IZQUIERDA - 5.6, SUELO, Z_PUNTEROS], estado)
      : []),
    ...(duenos > 1
      ? puntero('shared-2', 'puntero', 'shared_ptr q', [IZQUIERDA + 5.6, SUELO, Z_PUNTEROS], estado)
      : []),
    ...(mira
      ? puntero('weak', 'junto/observadores', 'weak_ptr w', [IZQUIERDA - 5.6, SUELO, Z_DELANTE], estado)
      : []),
  ];
  const quienes = [
    ...(duenos > 0 && !naciendo ? ['shared-1'] : []),
    ...(duenos > 1 ? ['shared-2'] : []),
    ...(mira ? ['weak'] : []),
  ];
  const llega = (id: string, cual: 'objeto' | 'bloque', a: V3): readonly Solido[] =>
    flecha(
      `${id}/${cual}/flecha`,
      id === 'weak' ? 'junto/observadores' : `puntero/${cual}`,
      encimaDe(punteros, `${id}/${cual}`, 0, id === 'weak' ? -1 : 1),
      a,
      { arco: 1.6 },
      { luz: Math.max(0.15, hayLuz(estado, id)), aparte: [0, 1.5, 0], turno: 0.2 },
    );
  return [
    caja(
      'junto/monton',
      'junto',
      [IZQUIERDA, 0, Z_BLOQUE],
      [ANCHO_JUNTO + 1.6, SUELO, FONDO + 3.4],
      'carton',
      {
        tono: -0.35,
        luz: 0,
        impresos: [
          letra(devuelto ? '32 bytes libres' : '32 bytes de una vez', 0.95, [0, devuelto ? -1.6 : 2.85], {
            letra: 'interfaz',
          }),
        ],
      },
    ),
    ...bloque,
    ...objeto,
    ...punteros,
    ...quienes.flatMap((id, i) => [
      ...(id === 'weak' || !viva
        ? []
        : llega(id, 'objeto', [IZQUIERDA + BYTE + i * 1.4, en[1] + 2.15, en[2] - 1.5])),
      ...llega(id, 'bloque', [
        IZQUIERDA - 15 * BYTE + i * 1.2,
        en[1] + ALTO,
        en[2] + (id === 'weak' ? 1.7 : -1.7),
      ]),
    ]),
  ];
}

function conNew(estado: Estado): readonly Solido[] {
  const { bloque: hayBloque } = estado.aparte;
  // El puntero y la partícula se corren media pieza, y así cada flecha baja recta hasta donde apunta.
  const corrido = DERECHA - 12 * BYTE;
  const enObjeto: V3 = [corrido, SUELO, Z_DELANTE];
  const enBloque: V3 = [DERECHA, SUELO, Z_BLOQUE];
  const bloque = seguidas(
    [
      {
        id: 'aparte/tabla',
        bytes: 8,
        renglones: ['cómo se', 'destruye'],
        cuerpo: 0.7,
        material: 'cobre' as const,
      },
      { id: 'aparte/duenos', bytes: 4, renglones: ['1', 'dueño'], cuerpo: 1.7 },
      { id: 'aparte/observadores', bytes: 4, renglones: ['1', 'mira'], cuerpo: 1.7 },
      { id: 'aparte/direccion', bytes: 8, renglones: ['qué hay', 'que liberar'], cuerpo: 0.7 },
    ].map((uno) => ({ ...uno, pieza: 'aparte/bloque', luz: hayLuz(estado, 'aparte/bloque') })),
    enBloque,
    { aparte: [0, 2, 0], turno: 0.5 },
  );
  const suPuntero = puntero('shared-new', 'puntero', 'shared_ptr r', [corrido, SUELO, Z_PUNTEROS], estado);
  const objeto = caja(
    'aparte/objeto',
    'aparte/objeto',
    enObjeto,
    [16 * BYTE - 0.12, 1.9, FONDO - 0.4],
    'resina',
    {
      luz: hayLuz(estado, 'aparte/objeto'),
      impresos: [letra('Partícula', 1.15, [0, -0.6], { letra: 'interfaz' }), letra('x    y', 0.9, [0, 0.9])],
      aparte: [0, 2, 0],
      turno: 0.5,
    },
  );
  const monton = (id: string, [x, , z]: V3, bytes: number, libre: boolean): Solido =>
    caja(id, 'aparte', [x, 0, z], [bytes * BYTE + 1, SUELO, FONDO + 1.2], 'carton', {
      tono: -0.35,
      impresos: libre ? [letra(`${String(bytes)} bytes`, 0.95, [0, 0], { letra: 'interfaz' })] : [],
    });
  return [
    monton('aparte/monton-del-objeto', enObjeto, 16, false),
    monton('aparte/monton-del-bloque', enBloque, 24, !hayBloque),
    objeto,
    ...(hayBloque
      ? [
          ...bloque,
          ...suPuntero,
          ...flecha(
            'shared-new/objeto/flecha',
            'puntero/objeto',
            encimaDe(suPuntero, 'shared-new/objeto', -1.4),
            [corrido - 4 * BYTE - 1.4, SUELO + 1.9, Z_DELANTE - 1.5],
            { arco: 1.4 },
            { luz: 0.15, aparte: [0, 1.5, 0], turno: 0.2 },
          ),
          ...flecha(
            'shared-new/bloque/flecha',
            'puntero/bloque',
            encimaDe(suPuntero, 'shared-new/bloque', -1.8),
            [DERECHA - 12 * BYTE + 0.8, SUELO + ALTO, Z_BLOQUE - 1.7],
            { arco: 1.2 },
            { luz: 0.15, aparte: [0, 1.5, 0], turno: 0.2 },
          ),
          ...flecha(
            'aparte/que-liberar',
            'aparte/bloque',
            encimaDe(bloque, 'aparte/direccion'),
            [corrido + 8 * BYTE - 0.6, SUELO + 1.9, Z_DELANTE - 0.6],
            { arco: 1.4 },
            { luz: Math.max(0.15, hayLuz(estado, 'aparte/bloque')), aparte: [0, 1.5, 0], turno: 0.2 },
          ),
        ]
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [...conMakeShared(estado), ...conNew(estado)];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 48 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
