/**
 * Una declaración compuesta con tipos de imprenta, un bloque por palabra y en el orden en el que se escriben. Los de
 * cobre son los que entran en el tipo de la función: de cada uno sale una copia que va a su sitio en la bandeja de
 * delante. A la derecha está el cuerpo. Los demás bloques son de papel, y cada uno le dice algo a alguien.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const DEL_TIPO = [
  { pieza: 'delante/retorno', texto: 'int', renglon: 0 },
  { pieza: 'parametros/tipos', texto: '(int, int)', renglon: 0 },
  { pieza: 'detras/const', texto: 'const', renglon: 1 },
  { pieza: 'detras/referencia', texto: '&', renglon: 1 },
  { pieza: 'detras/noexcept', texto: 'noexcept', renglon: 1 },
] as const;
type DelTipo = (typeof DEL_TIPO)[number]['pieza'];

/** Para quién son las otras, y dónde se pone su nombre: detrás de su bloque o en el sitio que queda libre a la derecha. */
const DESTINOS = [
  { pieza: 'delante/atributos', quien: ['compilador'], en: [-8, -8.9] },
  { pieza: 'delante/enlace', quien: ['enlazador'], en: [1.4, -8.9] },
  { pieza: 'delante/inline', quien: ['los dos'], en: [8.5, -8.9] },
  { pieza: 'parametros/nombres', quien: ['quien la', 'escribe'], en: [11.8, -1.4] },
  { pieza: 'parametros/defecto', quien: ['quien la', 'llama'], en: [11.8, -4] },
] as const;
type ConDestino = (typeof DESTINOS)[number]['pieza'];

export interface Estado {
  readonly mira?: DelTipo | ConDestino | 'tipo';
  /** Cuántas palabras del tipo están ya puestas. */
  readonly puestas: number;
  /** De cuántas se sabe para quién son. */
  readonly destinos: number;
}

export const REPOSO: Estado = { puestas: DEL_TIPO.length, destinos: 0 };
export const estadoDelPaso = pasosDe<Estado>({
  'lo-que-entra': [
    ...DEL_TIPO.map(({ pieza }, i): Estado => ({ mira: pieza, puestas: i + 1, destinos: 0 })),
    { mira: 'tipo', puestas: DEL_TIPO.length, destinos: 0 },
  ],
  'lo-que-queda-fuera': DESTINOS.map(({ pieza }, i): Estado => ({
    mira: pieza,
    puestas: DEL_TIPO.length,
    destinos: i + 1,
  })),
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.3;
const HONDO = 2.05;
const HONDO_DELANTE = 4.4;
const ENTRE = 0.35;
const [IZQUIERDA, DERECHA] = [-14.3, 14.3] as const;
const ANCHO = DERECHA - IZQUIERDA + 0.8;
const Z = { primera: -6.5, segunda: -4, nombre: -1.4, detras: 1.2, delante: 5 } as const;

/** La letra crece hacia el fondo lo que la encoge la distancia, y en todas las filas se ve igual de grande. */
const cuerpoEn = (z: number): number => 1.33 - 0.024 * z;
const anchoDe = (texto: string, z: number): number =>
  anchoDeLetra(texto, cuerpoEn(z)) + (/^[(),]$/u.test(texto) ? 0.5 : 0.7);
const SUBE: Mas = { aparte: [0, 1.2, 0], turno: 0.3 };

type Palabra = readonly [pieza: string, texto: string];
/** Los que entran en el tipo son más altos, y de cobre. La flecha dice lo mismo que lo de delante: va una o va la otra. */
const ENTRAN: ReadonlySet<string> = new Set<string>([...DEL_TIPO.map(({ pieza }) => pieza), 'detras/flecha']);

const enciende = (pieza: string, { mira, destinos }: Estado): number => {
  if (mira === pieza) return 1;
  if (mira === 'delante/retorno' && pieza === 'detras/flecha') return 0.4;
  return DESTINOS.slice(0, destinos).some((una) => una.pieza === pieza) ? 0.35 : 0;
};

function bloque(
  id: string,
  [pieza, texto]: Palabra,
  [x, y, z]: readonly [x: number, y: number, z: number],
  estado: Estado,
): Solido {
  const entra = ENTRAN.has(pieza);
  return caja(
    id,
    pieza,
    [x, y, z],
    [anchoDe(texto, z), entra ? (pieza === 'detras/flecha' ? 0.5 : 1) : 0.4, HONDO],
    entra ? 'cobre' : 'papel',
    {
      impresos: [letra(texto, cuerpoEn(z), [texto === ',' ? -0.2 : 0, 0])],
      luz: enciende(pieza, estado),
      ...SUBE,
    },
  );
}

/** Bloques en fila desde la izquierda. */
function fila(z: number, palabras: readonly Palabra[], estado: Estado): readonly Solido[] {
  let x = IZQUIERDA;
  return palabras.map((palabra) => {
    const ancho = anchoDe(palabra[1], z);
    x += ancho + ENTRE;
    return bloque(`bloque-${palabra[0]}`, palabra, [x - ENTRE - ancho / 2, SUELO, z], estado);
  });
}

const delante = (estado: Estado): readonly Solido[] => [
  caja(
    'suelo-delante',
    'delante',
    [0, 0, (Z.primera + Z.segunda) / 2],
    [ANCHO, SUELO, Z.segunda - Z.primera + HONDO + 0.3],
    'carton',
  ),
  ...fila(
    Z.primera,
    [
      ['delante/atributos', '[[nodiscard]]'],
      ['delante/enlace', 'static'],
      ['delante/inline', 'inline'],
    ],
    estado,
  ),
  ...fila(
    Z.segunda,
    [
      ['delante/constexpr', 'constexpr'],
      ['delante/virtual', 'virtual'],
      ['delante/retorno', 'int'],
    ],
    estado,
  ),
];

/** Lo que va detrás del nombre, en una placa. Los paréntesis y la coma son de la placa. */
const ENTRE_PARENTESIS: readonly Palabra[] = [
  ['parametros', '('],
  ['parametros/tipos', 'int'],
  ['parametros/nombres', 'a'],
  ['parametros', ','],
  ['parametros/tipos', 'int'],
  ['parametros/nombres', 'b'],
  ['parametros/defecto', '= 0'],
  ['parametros', ')'],
];
const PLACA = 0.15;

function parametros(desde: number, estado: Estado): readonly Solido[] {
  let x = desde + 0.1;
  const bloques = ENTRE_PARENTESIS.map((palabra, lugar) => {
    const ancho = anchoDe(palabra[1], Z.nombre) + 0.1;
    x += ancho;
    return bloque(`parametro-${String(lugar)}`, palabra, [x - ancho / 2, SUELO + PLACA, Z.nombre], estado);
  });
  const ancho = x + 0.1 - desde;
  return [
    caja(
      'placa-de-parametros',
      'parametros',
      [desde + ancho / 2, SUELO, Z.nombre],
      [ancho, PLACA, HONDO + 0.2],
      'carton',
      { tono: 0.35, ...SUBE },
    ),
    ...bloques,
  ];
}

const nombre = (estado: Estado): readonly Solido[] => [
  caja('suelo-del-nombre', null, [0, 0, Z.nombre], [ANCHO, SUELO, HONDO + 0.4], 'carton'),
  ...fila(Z.nombre, [['nombre', 'sumar']], estado),
  ...parametros(IZQUIERDA + anchoDe('sumar', Z.nombre) + ENTRE, estado),
];

const detras = (estado: Estado): readonly Solido[] => [
  caja('suelo-detras', 'detras', [0, 0, Z.detras], [ANCHO, SUELO, HONDO + 0.4], 'carton'),
  ...fila(
    Z.detras,
    [
      ['detras/const', 'const'],
      ['detras/referencia', '&'],
      ['detras/noexcept', 'noexcept'],
      ['detras/flecha', '-> int'],
      ['detras/requires', 'requires'],
    ],
    estado,
  ),
];

/** El cuerpo usa los nombres de los parámetros, y por eso se enciende un poco con ellos. */
function cuerpo({ mira }: Estado): Solido {
  const [desde, hasta] = [3.95, DERECHA + 0.4];
  const x = -(hasta - desde) / 2 + 0.7;
  const alto = cuerpoEn(Z.delante);
  return caja(
    'cuerpo',
    'cuerpo',
    [(desde + hasta) / 2, 0, Z.delante],
    [hasta - desde, 0.7, HONDO_DELANTE],
    'papel',
    {
      luz: mira === 'parametros/nombres' ? 0.35 : 0,
      impresos: [
        letra('{', alto, [x, -1.4]),
        letra('return a + b;', alto, [0.25, 0]),
        letra('}', alto, [x, 1.4]),
      ],
      ...SUBE,
    },
  );
}

/** El tipo: las palabras que ya han entrado, en una bandeja. Las que faltan siguen dentro de su bloque. */
function tipo({ mira, puestas }: Estado, declaracion: readonly Solido[]): readonly Solido[] {
  const [desde, hasta] = [IZQUIERDA - 0.4, 3.6];
  const alto = cuerpoEn(Z.delante);
  return [
    caja(
      'suelo-tipo',
      'tipo',
      [(desde + hasta) / 2, 0, Z.delante],
      [hasta - desde, SUELO, HONDO_DELANTE],
      'carton',
      {
        tono: -0.15,
        luz: mira === 'tipo' ? 0.6 : 0,
      },
    ),
    caja('rotulo-del-tipo', 'tipo', [desde + 2.55, SUELO, Z.delante], [4.6, 0.12, 1.9], 'carton', {
      luz: mira === 'tipo' ? 0.6 : 0,
      impresos: [letra('su tipo', 1.2, [0, 0], { letra: 'interfaz' })],
      ...SUBE,
    }),
    ...[0, 1].flatMap((renglon) => {
      let x = desde + 5.4;
      return DEL_TIPO.flatMap((una, i) => {
        if (una.renglon !== renglon) return [];
        // Se leen seguidas, y solo delante de las que van detrás de los paréntesis hay un espacio.
        const ancho = anchoDeLetra(una.texto, alto) + (renglon === 0 ? 0.25 : 0.7);
        x += ancho;
        const en = [x - ancho / 2, SUELO, Z.delante + (renglon - 0.5) * 2] as const;
        const [deX, deY, deZ] = declaracion.find(({ pieza }) => pieza === una.pieza)?.en ?? en;
        const puesta = i < puestas;
        return [
          caja(`hueco-${una.pieza}`, 'tipo', en, [ancho - 0.1, 0.04, 1.75], 'papel'),
          caja(
            `tipo-${una.pieza}`,
            una.pieza,
            puesta ? [en[0], SUELO + 0.04, en[2]] : [deX, deY + 0.2, deZ],
            puesta ? [ancho, 0.4, 1.8] : [0.6, 0.2, 0.6],
            'cobre',
            {
              luz: mira === una.pieza || mira === 'tipo' ? 1 : 0,
              impresos: puesta ? [letra(una.texto, alto)] : [],
              ...SUBE,
            },
          ),
        ];
      });
    }),
  ];
}

const destinos = ({ mira, destinos: cuantos }: Estado): readonly Solido[] =>
  DESTINOS.slice(0, cuantos).map(({ pieza, quien, en: [x, z] }) => {
    const alto = cuerpoEn(z) - 0.08;
    const largo = Math.max(...quien.map((texto) => texto.length)) * alto * 0.52;
    return caja(
      `para-${pieza}`,
      pieza,
      [x, z < Z.primera ? 0 : SUELO, z],
      [largo + 0.45, z < Z.primera ? 0.3 : 0.55, quien.length > 1 ? 2.5 : 1.9],
      'carton',
      {
        tono: 0.35,
        luz: mira === pieza ? 1 : 0.35,
        impresos: quien.map((texto, i) =>
          letra(texto, alto, [0, (i - (quien.length - 1) / 2) * 1.2], { letra: 'interfaz' }),
        ),
        ...SUBE,
      },
    );
  });

function solidos(estado: Estado): readonly Solido[] {
  const declaracion = [...delante(estado), ...nombre(estado), ...detras(estado)];
  return [...declaracion, ...tipo(estado, declaracion), cuerpo(estado), ...destinos(estado)];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
