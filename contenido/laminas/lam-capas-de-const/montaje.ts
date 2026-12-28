/**
 * La declaración está escrita detrás, en un estante, y debajo de cada trozo está el objeto del que habla. Como se lee de
 * derecha a izquierda, el camino también va así: de `p` al puntero del medio y de ahí al entero. Cada `const` baja un
 * candado al objeto que tiene debajo, y al de `p` no le toca ninguno.
 *
 * Por la izquierda llega `q`, que señala al mismo entero sin pasar por ningún candado. Delante están las pruebas, con lo
 * que dicen GCC 15.2 y Clang 21 de cada una.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Prueba = 'p' | 'medio' | 'entero' | 'q';

export interface Estado {
  readonly valor: 10 | 50;
  readonly pruebas: readonly Prueba[];
  readonly luz: readonly string[];
}

export const REPOSO: Estado = { valor: 10, pruebas: ['p', 'medio', 'entero'], luz: [] };

export const estadoDelPaso = pasosDe<Estado>({
  'tres-asignaciones': [
    { valor: 10, pruebas: ['p'], luz: ['camino/p'] },
    { valor: 10, pruebas: ['p', 'medio'], luz: ['camino/medio'] },
    { valor: 10, pruebas: ['p', 'medio'], luz: ['candados/del-medio'] },
    { valor: 10, pruebas: ['p', 'medio', 'entero'], luz: ['camino/entero'] },
    { valor: 10, pruebas: ['p', 'medio', 'entero'], luz: ['candados/del-int'] },
  ],
  'cambia-solo': [
    { valor: 10, pruebas: [], luz: ['camino/entero'] },
    { valor: 50, pruebas: ['q'], luz: ['otro-camino'] },
    { valor: 50, pruebas: ['q'], luz: ['camino/entero'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const MESA = 0.4;
const ESTANTE = 3;
const FONDO = -7.8;
const PARED = -4.2;
const DELANTE = 7.4;
const MITAD = 21.4;
const Z = { escrito: -6, caja: -0.4, nombre: 1.75, prueba: 5.1 } as const;
const X = { q: -17, entero: -5.8, medio: 5.8, p: 16.8 } as const;
const ANCHO = { q: 8, entero: 8.4, medio: 9.6, p: 8.4 } as const;
/** Dónde está cada `const` del renglón, y debajo su candado. */
const CANDADO = { entero: X.entero + 1.7, medio: X.medio + 1.2 } as const;

const ARRIBA: Mas = { aparte: [0, 2.4, -1.4], turno: 0 };
const SUBE: Mas = { aparte: [0, 1, 0], turno: 0.6 };
const DE_PRUEBA: Mas = { aparte: [0, 0.4, 1.6], turno: 0.3 };

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);

const MESAS: readonly Solido[] = [
  caja('mesa', null, [0, 0, (FONDO + DELANTE) / 2], [2 * MITAD, MESA, DELANTE - FONDO], 'carton', {
    tono: -0.35,
  }),
  caja(
    'estante',
    'camino',
    [0, MESA, (FONDO + PARED) / 2],
    [2 * MITAD, ESTANTE - MESA, PARED - FONDO],
    'carton',
    { tono: 0.1, ...ARRIBA },
  ),
];

/** El renglón `int const* const* p`, partido por donde se parte al leerlo. */
function declaracion(estado: Estado): readonly Solido[] {
  const palabra = (id: string, pieza: string, x: number, texto: string): Solido =>
    caja(id, pieza, [x, ESTANTE, Z.escrito], [texto.length * 0.98 + 0.9, 0.5, 2.6], 'papel', {
      luz: enciende(estado, pieza),
      tono: pieza === 'camino' ? 0.2 : -0.1,
      impresos: [letra(texto, 1.6)],
      ...ARRIBA,
    });
  return [
    palabra('escrito/int', 'camino', X.entero - 3.3, 'int'),
    palabra('escrito/const-del-int', 'candados/del-int', CANDADO.entero, 'const'),
    palabra('escrito/asterisco-del-medio', 'camino', X.medio - 2.8, '*'),
    palabra('escrito/const-del-medio', 'candados/del-medio', CANDADO.medio, 'const'),
    palabra('escrito/asterisco-de-p', 'camino', X.p - 1.1, '*'),
    palabra('escrito/p', 'camino', X.p + 1.1, 'p'),
    palabra('escrito/q', 'otro-camino', X.q, 'int* q'),
  ];
}

/** Un candado: el cuerpo y el arco. Cuelga del `const` que lo pone. */
function candado(cual: 'entero' | 'medio', pieza: string, estado: Estado): readonly Solido[] {
  const x = CANDADO[cual];
  const z = Z.caja - 1.5;
  const luz = enciende(estado, pieza);
  const alto = MESA + 1.3;
  return [
    caja(`candado/${cual}`, pieza, [x, alto, z], [2, 1.3, 0.9], 'cobre', { luz, ...ARRIBA }),
    {
      id: `candado/${cual}/arco`,
      pieza,
      forma: 'hilo',
      en: [x - 0.6, alto + 1.3, z],
      hasta: [x + 0.6, alto + 1.3, z],
      radio: 0.17,
      arco: 1.1,
      material: 'aluminio',
      luz: luz * 0.4,
      ...ARRIBA,
    },
    ...flecha(
      `candado/${cual}/lo-pone`,
      pieza,
      [x, ESTANTE + 0.5, Z.escrito + 1.2],
      [x, alto + 2, z],
      { arco: 0.5 },
      { luz, ...ARRIBA },
    ),
  ];
}

const AL_ENTERO = '…e4c';
const AL_MEDIO = '…e50';

function objetos(estado: Estado): readonly Solido[] {
  const objeto = (cual: Prueba, pieza: string, valor: string, nombre: string): readonly Solido[] => {
    const luz = enciende(estado, pieza);
    return [
      caja(`objeto/${cual}`, pieza, [X[cual], MESA, Z.caja], [ANCHO[cual], 1.3, 2.7], 'laca', {
        luz,
        impresos: [letra(valor, 1.6, [0, 0.35])],
        ...SUBE,
      }),
      caja(`objeto/${cual}/nombre`, pieza, [X[cual], MESA, Z.nombre], [ANCHO[cual], 0.06, 1.5], 'papel', {
        impresos: [letra(nombre, 1.35)],
        ...SUBE,
      }),
    ];
  };
  const lleva = (id: string, pieza: string, de: number, a: number): readonly Solido[] =>
    flecha(
      id,
      pieza,
      [de, MESA + 1, Z.caja + 0.4],
      [a, MESA + 1, Z.caja + 0.4],
      { arco: 0.5, radio: 0.12 },
      {
        luz: enciende(estado, pieza),
        ...SUBE,
      },
    );
  return [
    ...objeto('p', 'camino/p', AL_MEDIO, 'p'),
    ...objeto('medio', 'camino/medio', AL_ENTERO, '*p'),
    ...objeto('entero', 'camino/entero', String(estado.valor), '**p'),
    ...objeto('q', 'otro-camino', AL_ENTERO, 'q'),
    ...lleva('va/p', 'camino/p', X.p - ANCHO.p / 2 + 0.2, X.medio + ANCHO.medio / 2 - 0.2),
    ...lleva('va/medio', 'camino/medio', X.medio - ANCHO.medio / 2 + 0.2, X.entero + ANCHO.entero / 2 - 0.2),
    ...lleva('va/q', 'otro-camino', X.q + ANCHO.q / 2 - 0.2, X.entero - ANCHO.entero / 2 + 0.2),
  ];
}

const PRUEBAS: Readonly<
  Record<Prueba, { readonly pieza: string; readonly codigo: string; readonly compila: boolean }>
> = {
  p: { pieza: 'camino/p', codigo: 'p = &m;', compila: true },
  medio: { pieza: 'camino/medio', codigo: '*p = &otro;', compila: false },
  entero: { pieza: 'camino/entero', codigo: '**p = 5;', compila: false },
  q: { pieza: 'otro-camino', codigo: '*q = 50;', compila: true },
};

const pruebas = (estado: Estado): readonly Solido[] =>
  estado.pruebas.map((cual) => {
    const { pieza, codigo, compila } = PRUEBAS[cual];
    return caja(`prueba/${cual}`, pieza, [X[cual], MESA, Z.prueba], [ANCHO[cual], 0.45, 3.9], 'papel', {
      luz: enciende(estado, pieza) * 0.7,
      tono: compila ? 0.3 : -0.35,
      impresos: [
        letra(codigo, 1.38, [0, -0.8]),
        letra(compila ? 'compila' : 'no compila', 1.3, [0, 0.95], { letra: 'interfaz' }),
      ],
      ...DE_PRUEBA,
    });
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...MESAS,
  ...declaracion(estado),
  ...objetos(estado),
  ...candado('entero', 'candados/del-int', estado),
  ...candado('medio', 'candados/del-medio', estado),
  ...pruebas(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
