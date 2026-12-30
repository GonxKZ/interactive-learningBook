/**
 * Al fondo, la línea tal como está escrita. De cada signo baja un hilo a la llamada en la que se convierte, y lo que da cada
 * llamada entra por detrás en la siguiente: la taza y el 1, ya hecho fracción, en la suma, y la suma, en la salida. A la
 * derecha, los tres sitios en los que se busca quién puede sumar, y el que se queda con el trabajo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántas llamadas se han hecho: elegir la taza, convertir el 1, sumar y escribir. */
  readonly hechas: 0 | 1 | 2 | 3 | 4;
  /** Cuántos de los tres sitios se han mirado. */
  readonly mirados: 0 | 1 | 2 | 3;
  readonly mira?: string;
}

const [ELEGIR, CONVERTIR, SUMAR, ESCRIBIR] = [1, 2, 3, 4] as const;
export const REPOSO: Estado = { hechas: ESCRIBIR, mirados: 3 };
export const estadoDelPaso = pasosDe<Estado>({
  'de-dentro-afuera': [
    { hechas: ELEGIR, mirados: 3, mira: 'llamadas/elegir' },
    { hechas: CONVERTIR, mirados: 3, mira: 'llamadas/convertir' },
    { hechas: SUMAR, mirados: 3, mira: 'llamadas/sumar' },
    { hechas: ESCRIBIR, mirados: 3, mira: 'llamadas/escribir' },
  ],
  'elegir-la-suma': [
    { hechas: 0, mirados: 0, mira: 'expresion/sumar' },
    { hechas: 0, mirados: 1, mira: 'candidatos/miembros' },
    { hechas: 0, mirados: 2, mira: 'candidatos/libres' },
    { hechas: 0, mirados: 3, mira: 'candidatos/del-lenguaje' },
    { hechas: SUMAR, mirados: 3, mira: 'llamadas/sumar' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const RADIO = 0.13;
const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.3 };
const luzDe = (mira: string | undefined, pieza: string): number => (mira === pieza ? 1 : 0);

const Z = {
  escrito: -8.6,
  tazas: -6.4,
  primeras: -3.9,
  dadas: -1.75,
  suma: 0.8,
  sumado: 2.95,
  salida: 5.35,
} as const;

/** La línea, trozo a trozo. Los signos son las piezas que se tocan. */
const TROZOS = [
  { id: 'cout', texto: 'std::cout', x: -18, ancho: 9.9, signo: null },
  { id: 'escribir', texto: '<<', x: -11.3, ancho: 3, signo: 'expresion/escribir' },
  { id: 'uno', texto: '1', x: -8.2, ancho: 2.4, signo: null },
  { id: 'sumar', texto: '+', x: -5.4, ancho: 2.4, signo: 'expresion/sumar' },
  { id: 'tazas', texto: 'tazas', x: -0.9, ancho: 6, signo: null },
  { id: 'subindice', texto: '[2]', x: 4.5, ancho: 4, signo: 'expresion/subindice' },
] as const;

function loEscrito({ mira }: Estado): readonly Solido[] {
  return TROZOS.map(({ id, texto, x, ancho, signo }) =>
    caja(
      `trozo-${id}`,
      signo ?? 'expresion',
      [x, 0, Z.escrito],
      [ancho, signo === null ? 0.5 : 0.9, 2.6],
      signo === null ? 'papel' : 'laca',
      {
        ...SUBE,
        luz: signo === null ? 0 : luzDe(mira, signo),
        impresos: [letra(texto, 1.6, [0, 0], signo === null ? {} : { tinta: 'claro' })],
      },
    ),
  );
}

/** Las tres tazas, debajo de su nombre. La última es la que se saca. */
const TAZAS = ['1/2', '1/3', '1/4'] as const;
function lasTazas({ hechas, mira }: Estado): readonly Solido[] {
  return TAZAS.map((valor, i) =>
    caja(`taza-${String(i)}`, 'llamadas/elegir', [-3.5 + i * 2.6, 0, Z.tazas], [2.5, 0.35, 1.5], 'aluminio', {
      ...SUBE,
      tono: hechas >= ELEGIR && i === 2 ? -0.2 : 0,
      luz: i === 2 ? luzDe(mira, 'llamadas/elegir') : 0,
      impresos: [letra(valor, 1.15)],
    }),
  );
}

const LLAMADAS = {
  elegir: { texto: 'tazas.operator[](2)', x: 4, ancho: 15.4, z: Z.primeras, cuerpo: 1.15 },
  convertir: { texto: 'Fraccion(1)', x: -18, ancho: 9.8, z: Z.primeras, cuerpo: 1.25 },
  sumar: { texto: 'operator+(…, …)', x: -5, ancho: 13.4, z: Z.suma, cuerpo: 1.25 },
  escribir: { texto: 'operator<<(std::cout, …)', x: -12.4, ancho: 20.6, z: Z.salida, cuerpo: 1.25 },
} as const;
type Llamada = keyof typeof LLAMADAS;

/** Lo que da cada una, y por dónde entra en la siguiente. */
const VALORES = [
  { de: 'elegir', texto: '1/4', x: -0.4, z: Z.dadas, desde: ELEGIR },
  { de: 'convertir', texto: '1/1', x: -9.4, z: Z.dadas, desde: CONVERTIR },
  { de: 'sumar', texto: '5/4', x: -5, z: Z.sumado, desde: SUMAR },
] as const;

function lasLlamadas({ hechas, mira }: Estado): readonly Solido[] {
  const maquina = (id: Llamada): Solido => {
    const { texto, x, ancho, z, cuerpo } = LLAMADAS[id];
    return caja(`llamada-${id}`, `llamadas/${id}`, [x, 0, z], [ancho, 0.8, 2.4], 'papel', {
      ...SUBE,
      luz: luzDe(mira, `llamadas/${id}`),
      impresos: [letra(texto, cuerpo)],
    });
  };
  return [
    maquina('elegir'),
    maquina('convertir'),
    maquina('sumar'),
    maquina('escribir'),
    ...VALORES.map(({ de, texto, x, z, desde }) => {
      const hay = hechas >= desde;
      return caja(
        `valor-${de}`,
        `llamadas/${de}`,
        [x, 0, z],
        [3.4, hay ? 0.5 : 0.05, 1.7],
        hay ? 'oro' : 'papel',
        {
          ...SUBE,
          luz: hay ? luzDe(mira, `llamadas/${de}`) : 0,
          impresos: hay ? [letra(texto, 1.2)] : [],
        },
      );
    }),
    caja(
      'salida',
      'llamadas/escribir',
      [4.6, 0, Z.salida],
      [6.4, hechas >= ESCRIBIR ? 0.3 : 0.05, 3],
      'papel',
      {
        ...SUBE,
        luz: hechas >= ESCRIBIR ? luzDe(mira, 'llamadas/escribir') : 0,
        impresos: hechas >= ESCRIBIR ? [letra('5/4', 1.9)] : [],
      },
    ),
  ];
}

/** Las del lenguaje son muchas: se lee la de encima y las demás asoman por debajo. */
const CANDIDATOS = [
  { id: 'miembros', rotulo: 'miembros de int', carta: 'no hay', cuantas: 1, z: -4.3 },
  { id: 'libres', rotulo: 'funciones libres', carta: 'operator+', cuantas: 1, z: 0.4 },
  { id: 'del-lenguaje', rotulo: 'del lenguaje', carta: 'int + int', cuantas: 3, z: 5.1 },
] as const;
const TABLERO = { x: 17.9, ancho: 11.6 } as const;

function candidatos({ mirados, mira }: Estado): readonly Solido[] {
  return [
    caja('suelo-candidatos', 'candidatos', [TABLERO.x, 0, -1.2], [TABLERO.ancho, 0.3, 17.4], 'carton', {
      tono: -0.1,
      impresos: [letra('¿quién suma?', 1.35, [0, -7.6], { letra: 'interfaz' })],
    }),
    ...CANDIDATOS.flatMap(({ id, rotulo, carta, cuantas, z }, i) => {
      const pieza = `candidatos/${id}`;
      const mirado = mirados > i;
      const vale = mirado && id === 'libres';
      const luz = luzDe(mira, pieza);
      return [
        caja(`sitio-${id}`, pieza, [TABLERO.x, 0.3, z], [TABLERO.ancho - 0.6, 0.15, 4.4], 'papel', {
          ...SUBE,
          tono: 0.05,
          luz: luz * 0.6,
          impresos: [letra(rotulo, 1.2, [0, -1.3], { letra: 'interfaz' })],
        }),
        ...Array.from({ length: cuantas }, (_, debajo) =>
          caja(
            `carta-${id}-${String(debajo)}`,
            pieza,
            [
              TABLERO.x - 0.5 + (mirado ? debajo * 0.7 : 0),
              0.45 + (cuantas - 1 - debajo) * (mirado ? 0.2 : 0.06),
              z + 0.9 + (mirado ? debajo * 0.15 : 0),
            ],
            [7.8, mirado ? (vale ? 0.5 : 0.18) : 0.05, 1.9],
            vale ? 'laca' : mirado ? 'carton' : 'papel',
            {
              ...SUBE,
              tono: debajo * -0.12,
              luz: mirado ? luz : 0,
              impresos:
                mirado && debajo === 0
                  ? [
                      letra(carta, 1.25, [0, 0], {
                        letra: id === 'miembros' ? 'interfaz' : 'codigo',
                        ...(vale && { tinta: 'claro' }),
                      }),
                    ]
                  : [],
            },
          ),
        ),
      ];
    }),
  ];
}

/** De cada signo a su llamada, de lo que da cada una a la siguiente, y de la suma a quien la hace. */
function hilos({ hechas, mirados, mira }: Estado): readonly Solido[] {
  const cable = (id: string, pieza: string, de: V3, a: V3, tendida: boolean, luz: number, arco = 0.3) =>
    flecha(id, pieza, de, a, { radio: RADIO, arco, tendida }, { ...SUBE, luz });
  const luzDeLlamada = (id: Llamada): number => luzDe(mira, `llamadas/${id}`);
  const elegida = mirados === 3 && hechas >= SUMAR;
  return [
    ...cable(
      'signo-elegir',
      'llamadas/elegir',
      [4.5, 0.5, Z.escrito + 1.3],
      [4.5, 0.8, Z.primeras - 1.1],
      hechas >= ELEGIR,
      luzDeLlamada('elegir'),
    ),
    ...cable(
      'signo-sumar',
      'llamadas/sumar',
      [-5.4, 0.5, Z.escrito + 1.3],
      [-5.4, 0.8, Z.suma - 1.1],
      hechas >= SUMAR,
      luzDeLlamada('sumar'),
    ),
    ...cable(
      'signo-escribir',
      'llamadas/escribir',
      [-12.4, 0.5, Z.escrito + 1.3],
      [-12.4, 0.8, Z.salida - 1.1],
      hechas >= ESCRIBIR,
      luzDeLlamada('escribir'),
    ),
    ...cable(
      'uno',
      'llamadas/convertir',
      [-9.2, 0.3, Z.escrito + 1.3],
      [-13.4, 0.6, Z.primeras - 0.7],
      hechas >= CONVERTIR,
      luzDeLlamada('convertir'),
    ),
    ...cable(
      'sale-uno',
      'llamadas/convertir',
      [-14, 0.3, Z.primeras + 1.2],
      [-11.1, 0.4, Z.dadas],
      hechas >= CONVERTIR,
      luzDeLlamada('convertir'),
    ),
    ...cable(
      'escrito',
      'llamadas/escribir',
      [-2.1, 0.4, Z.salida],
      [1.4, 0.3, Z.salida],
      hechas >= ESCRIBIR,
      luzDeLlamada('escribir'),
    ),
    ...cable(
      'se-busca',
      'expresion/sumar',
      [-5.4, 0.9, Z.escrito - 1.3],
      [12.4, 0.35, -9.5],
      mirados > 0,
      luzDe(mira, 'expresion/sumar'),
      0.8,
    ),
    ...cable(
      'elegida',
      'candidatos/libres',
      [12.2, 0.7, 1.2],
      [1.8, 0.6, Z.suma],
      elegida,
      elegida ? luzDeLlamada('sumar') : 0,
      0.5,
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...loEscrito(estado),
  ...lasTazas(estado),
  ...lasLlamadas(estado),
  ...candidatos(estado),
  ...hilos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
