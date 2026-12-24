/**
 * La misma escena dos veces, una al lado de otra. Delante están los dos objetos, con sus 16 bytes, y detrás las alturas:
 * tres columnas que miden lo que dicen. A la izquierda los dos hilos acaban en el mismo trozo. A la derecha cada objeto
 * tiene el suyo, y la columna que crece solo crece en uno.
 *
 * El 99 no cabe a escala, y su columna va cortada. Al devolver un trozo se llevan las columnas y queda la bandeja, así que
 * el hilo de quien todavía tiene la dirección acaba donde ya no hay nada.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Copia = 'superficial' | 'profunda';
type Quien = 'real' | 'prueba';

interface Escena {
  readonly prueba: 'no' | 'viva' | 'muerta';
  readonly corregida: boolean;
  /** Cuántas veces se ha devuelto el trozo en el que escribe `prueba`. */
  readonly devuelto: 0 | 1 | 2;
}

export interface Estado extends Readonly<Record<Copia, Escena>> {
  readonly luz: readonly string[];
}

const SOLA: Escena = { prueba: 'no', corregida: false, devuelto: 0 };
const COPIADA: Escena = { ...SOLA, prueba: 'viva' };
const CORREGIDA: Escena = { ...COPIADA, corregida: true };
const SIN_PRUEBA: Escena = { prueba: 'muerta', corregida: true, devuelto: 1 };

export const REPOSO: Estado = { superficial: CORREGIDA, profunda: CORREGIDA, luz: [] };

export const estadoDelPaso = pasosDe<Estado>({
  'probar-con-la-del-compilador': [
    { ...REPOSO, superficial: SOLA, luz: ['superficial/real'] },
    { ...REPOSO, superficial: COPIADA, luz: ['superficial/prueba/y'] },
    { ...REPOSO, superficial: CORREGIDA, luz: ['superficial/alturas/ultima'] },
    { ...REPOSO, superficial: SIN_PRUEBA, luz: ['superficial/alturas'] },
    { ...REPOSO, superficial: { ...SIN_PRUEBA, devuelto: 2 }, luz: ['superficial/real/y'] },
  ],
  'probar-con-una-de-verdad': [
    { ...REPOSO, profunda: SOLA, luz: ['profunda/real/alturas'] },
    { ...REPOSO, profunda: COPIADA, luz: ['profunda/prueba/alturas'] },
    { ...REPOSO, profunda: CORREGIDA, luz: ['profunda/prueba/alturas/ultima'] },
    { ...REPOSO, profunda: SIN_PRUEBA, luz: ['profunda/prueba'] },
    { ...REPOSO, profunda: SIN_PRUEBA, luz: ['profunda/real'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Lo que mide una unidad de altura. El 99 mediría 36, y se corta. */
const POR_UNIDAD = 0.36;
const ALTURAS = [
  { texto: '10', alto: 10 * POR_UNIDAD },
  { texto: '9,5', alto: 9.5 * POR_UNIDAD },
  { texto: '8,1', alto: 8.1 * POR_UNIDAD },
] as const;
const ULTIMA = ALTURAS.length - 1;

const CELDA = 4.4;
const OBJETO = 2 * CELDA + 0.6;
const SEPARADOS = OBJETO + 1;
const COLUMNA = 2.95;
const SUELO = 0.5;
const Z = { trozo: -4.8, objeto: 3, nombre: 7.3 } as const;
const CENTRO: Readonly<Record<Copia, number>> = { superficial: -11.3, profunda: 11.3 };
const TITULO: Readonly<Record<Copia, string>> = {
  superficial: 'copia del compilador',
  profunda: 'copia de verdad',
};

const enX = (copia: Copia, quien: Quien): number =>
  CENTRO[copia] + (quien === 'real' ? -SEPARADOS / 2 : SEPARADOS / 2);
/** El único trozo de la copia superficial está entre los dos objetos. */
const delTrozo = (copia: Copia, quien: Quien): number =>
  copia === 'superficial' ? CENTRO.superficial : enX(copia, quien);

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);

const OBJETOS: Mas = { aparte: [0, 1.6, 0.4], turno: 0.3 };
const TROZOS: Mas = { aparte: [0, 1.6, -2.6], turno: 0.3 };

/** Una estela: cuántas alturas hay y dónde está la primera. */
function objeto(copia: Copia, quien: Quien, estado: Estado): readonly Solido[] {
  const { prueba } = estado[copia];
  if (quien === 'prueba' && prueba === 'no') return [];
  const id = `${copia}/${quien}`;
  const vivo = quien === 'real' || prueba === 'viva';
  const x = enX(copia, quien);
  const luz = enciende(estado, id);
  const direccion = copia === 'profunda' && quien === 'prueba' ? '…2d0' : '…2b0';
  // De las dos copias, solo la primera tiene explicados sus miembros por separado.
  const deN = copia === 'superficial' && quien === 'real' ? `${id}/n` : id;
  const deY = copia === 'superficial' ? `${id}/y` : id;
  const miembro = (
    nombre: string,
    pieza: string,
    lado: -1 | 1,
    valor: string,
    suya: number,
  ): readonly Solido[] => [
    caja(
      `${id}/${nombre}`,
      pieza,
      [x + (lado * CELDA) / 2, SUELO + 0.4, Z.objeto - 1.35],
      [CELDA - 0.12, 0.8, 2.2],
      'papel',
      {
        luz: suya,
        tono: lado < 0 ? 0.25 : -0.05,
        impresos: [letra(valor, 1.35)],
        ...OBJETOS,
      },
    ),
    caja(
      `${id}/${nombre}/pie`,
      pieza,
      [x + (lado * CELDA) / 2, SUELO + 0.4, Z.objeto + 0.45],
      [CELDA - 0.12, 0.06, 1.3],
      'papel',
      {
        impresos: [letra(nombre, 1.1)],
        ...OBJETOS,
      },
    ),
  ];
  return [
    caja(`${id}/bandeja`, id, [x, SUELO, Z.objeto], [OBJETO, 0.4, 5.4], 'carton', {
      tono: vivo ? 0.2 : -0.6,
      luz: vivo ? luz : luz * 0.5,
      impresos: [letra(quien, 1.4, [0, vivo ? 1.95 : 0])],
      ...OBJETOS,
    }),
    ...(vivo
      ? [
          ...miembro('n_', deN, -1, '3', Math.max(luz, enciende(estado, deN))),
          ...miembro('y_', deY, 1, direccion, Math.max(luz, enciende(estado, deY))),
        ]
      : []),
  ];
}

/** Las alturas de un trozo, o lo que queda de él cuando se ha devuelto. */
function trozo(copia: Copia, quien: Quien, estado: Estado): readonly Solido[] {
  const { prueba, corregida, devuelto } = estado[copia];
  if (quien === 'prueba' && (copia === 'superficial' || prueba === 'no')) return [];
  const id = copia === 'superficial' ? 'superficial/alturas' : `profunda/${quien}/alturas`;
  const esElDePrueba = copia === 'superficial' || quien === 'prueba';
  const x = delTrozo(copia, quien);
  const luz = enciende(estado, id);
  const libre = esElDePrueba && devuelto > 0;
  const ultima = esElDePrueba ? `${id}/ultima` : id;
  const enLaUltima = Math.max(luz, enciende(estado, ultima));
  const columna = (i: number, y: number, alto: number, texto: string | null, cual = ''): Solido => ({
    id: `${id}/${String(i)}${cual}`,
    pieza: i === ULTIMA ? ultima : id,
    forma: 'cilindro',
    en: [x + (i - 1) * COLUMNA, y, Z.trozo - 0.6],
    mide: [COLUMNA - 0.2, alto, COLUMNA - 0.2],
    material: 'resina',
    luz: i === ULTIMA ? enLaUltima : luz,
    impresos: texto === null ? [] : [letra(texto, 1.5, [0, 0], { letra: 'interfaz' })],
    ...TROZOS,
  });
  const base = SUELO + 0.4;
  return [
    caja(`${id}/bandeja`, id, [x, SUELO, Z.trozo], [OBJETO, 0.4, 5], 'carton', {
      tono: libre ? -0.75 : -0.3,
      luz: libre ? luz * 0.6 : luz,
      impresos: [
        libre
          ? letra(devuelto === 2 ? 'devuelto otra vez' : 'devuelto', 1.25, [0, 0], { letra: 'interfaz' })
          : letra('24 bytes', 1.3, [1.7, 1.7], { letra: 'interfaz' }),
      ],
      ...TROZOS,
    }),
    ...(libre
      ? []
      : ALTURAS.flatMap(({ texto, alto }, i) =>
          i === ULTIMA && esElDePrueba && corregida
            ? [columna(i, base, 4.6, null), columna(i, base + 4.95, 1, '99', '/encima')]
            : [columna(i, base, alto, texto)],
        )),
  ];
}

/** El hilo va de `y_` a la primera altura. Cuando el trozo se ha devuelto, el hilo no lo sabe. */
function hilo(copia: Copia, quien: Quien, estado: Estado): readonly Solido[] {
  const { prueba } = estado[copia];
  if (quien === 'prueba' && prueba !== 'viva') return [];
  const id = `${copia}/${quien}`;
  const pieza = copia === 'superficial' ? `${id}/y` : id;
  const desde: V3 = [enX(copia, quien) + CELDA / 2, SUELO + 1.2, Z.objeto - 2.2];
  const hasta: V3 = [
    delTrozo(copia, quien) - COLUMNA + (copia === 'superficial' && quien === 'prueba' ? 0.5 : -0.5),
    SUELO + 0.3,
    Z.trozo + 2.6,
  ];
  return flecha(
    `${id}/hilo`,
    pieza,
    desde,
    hasta,
    { arco: 0.2, radio: 0.1 },
    {
      luz: enciende(estado, pieza),
      ...OBJETOS,
    },
  );
}

function escena(copia: Copia, estado: Estado): readonly Solido[] {
  return [
    caja(copia, copia, [CENTRO[copia], 0, 0.3], [2 * OBJETO + 2, SUELO, 16.4], 'carton', {
      tono: -0.15,
      luz: enciende(estado, copia),
      impresos: [letra(TITULO[copia], 1.4, [0, Z.nombre - 0.3], { letra: 'interfaz' })],
    }),
    ...(['real', 'prueba'] as const).flatMap((quien) => [
      ...objeto(copia, quien, estado),
      ...trozo(copia, quien, estado),
      ...hilo(copia, quien, estado),
    ]),
    ...(estado[copia].devuelto === 2
      ? [
          tarjeta(
            'aborta',
            'superficial/real/y',
            [CENTRO[copia], SUELO + 3.2, Z.trozo - 1.4],
            { renglones: ['double free detected', 'in tcache 2'], cuerpo: 1.15, grosor: 0.35 },
            { luz: 0.6, giro: [35, 0, 0] },
          ),
        ]
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...escena('superficial', estado),
  ...escena('profunda', estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
