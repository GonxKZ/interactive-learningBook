/**
 * El programa, al fondo, y su tipo, delante, los dos en el mismo orden: `f`, `g`, `x` y lo que sale. En medio, encima de
 * cada trozo del tipo, está lo que se ha averiguado de él. De `x` no ha dicho nada nadie, y su letra baja sola.
 *
 * Las letras que llegan al final tienen cada una su forma, y la conservan cuando se escriben con apóstrofo: `t3` es
 * cuadrada, `t4` redonda y `t5` de seis lados. Por eso se ve que lo que da `g` es lo que recibe `f`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Las letras que ya están puestas. Primero las de los tres nombres, y luego lo que da cada llamada. */
  readonly letras: 3 | 4 | 5;
  readonly igualdades: 0 | 1 | 2;
  /** En el tipo, si `t1` y `t2` se han cambiado ya por lo que son. */
  readonly cambiadas: boolean;
  readonly habla?: string;
  /** Los hilos que ya se han seguido. */
  readonly seguidos: readonly string[];
  /** Los sitios de `t4` en los que ya se ha estado. */
  readonly visitados: readonly string[];
}

export const REPOSO: Estado = {
  letras: 5,
  igualdades: 2,
  cambiadas: true,
  seguidos: [],
  visitados: [],
};
const AL_EMPEZAR: Estado = { ...REPOSO, letras: 3, igualdades: 0, cambiadas: false };
/** Dónde está `t4`, en el orden en el que se cuenta, y el hilo por el que se llega. */
const SITIOS_DE_T4 = [
  ['llamadas/dentro', null],
  ['igualdades/una', 'dentro-una'],
  ['igualdades/otra', null],
  ['tipo/g', 'una-g'],
  ['tipo/f', 'a-a'],
] as const;
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'del-programa-al-tipo': [
    { ...AL_EMPEZAR, habla: 'parametros' },
    { ...AL_EMPEZAR, letras: 4, habla: 'llamadas/dentro', seguidos: ['g-dentro', 'x-dentro'] },
    { ...AL_EMPEZAR, letras: 4, igualdades: 1, habla: 'igualdades/una', seguidos: ['dentro-una'] },
    { ...AL_EMPEZAR, letras: 5, igualdades: 1, habla: 'llamadas/fuera', seguidos: ['f-fuera', 'fuera-sale'] },
    { ...AL_EMPEZAR, letras: 5, igualdades: 2, habla: 'igualdades/otra', seguidos: ['fuera-otra'] },
    { ...REPOSO, habla: 'tipo', seguidos: ['una-g', 'otra-f', 'x-x', 'fuera-sale'] },
  ],
  'seguir-a-t4': SITIOS_DE_T4.map((_, i) => {
    const hasta = SITIOS_DE_T4.slice(0, i + 1);
    return {
      ...REPOSO,
      visitados: hasta.map(([sitio]) => sitio),
      seguidos: hasta.flatMap(([, hilo]) => hilo ?? []),
    };
  }),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Una columna por cada trozo del tipo. */
const X = { f: -14.3, g: -2.5, x: 6, sale: 15.6 } as const;
/** Las tres filas, de atrás adelante. */
const Z = { nombres: -5.9, letras: -3.75, igualdades: 0, tipo: 4.4 } as const;
const MESA = 0.3;
const FICHA = 0.5;
const CUERPO = 1.7;
/** Las flechas de los tipos, que van entre dos letras. */
const DE_FLECHA = 1.4;
/** Lo que se levanta de su bandeja al despiezarla. */
const SUBE: Mas = { aparte: [0, 1.2, 0.6], turno: 0.4 };
const SUBE_MAS: Mas = { aparte: [0, 1.5, 0.7], turno: 0 };

interface Contexto {
  readonly luz: (pieza: string) => number;
  /** La luz de una letra. Al seguir a `t4` solo se encienden las suyas. */
  readonly luzDe: (pieza: string, cual: Letra) => number;
  readonly sigue: (hilo: string) => boolean;
}

/** Las que quedan sin resolver, y cómo se escriben al final. */
const AL_FINAL = { t3: "'c", t4: "'a", t5: "'b" } as const;
type Letra = keyof typeof AL_FINAL;

/** Una letra con su forma. */
function ficha(
  id: string,
  pieza: string,
  cual: Letra,
  en: V3,
  mas: Mas & { readonly texto?: string } = {},
): Solido {
  const { texto = cual, ...resto } = mas;
  const impresos = [letra(texto, CUERPO)];
  const comun = { id, pieza, en, material: 'papel' as const, ...resto };
  if (cual === 't3') return { ...comun, forma: 'caja', mide: [2.1, FICHA, 2.1], impresos };
  if (cual === 't4') return { ...comun, forma: 'cilindro', mide: [2.5, FICHA, 2.5], impresos };
  const [lado, alto] = [1.4, 1.2];
  return {
    ...comun,
    forma: 'hoja',
    grosor: FICHA,
    hoja: {
      contorno: [
        [-lado, 0],
        [-lado / 2, -alto],
        [lado / 2, -alto],
        [lado, 0],
        [lado / 2, alto],
        [-lado / 2, alto],
      ],
      impresos,
    },
  };
}

/** Las dos que se van a cambiar por otra cosa: una tira de papel, sin forma propia. */
const provisional = (id: string, pieza: string, texto: string, en: V3, mas: Mas = {}): Solido =>
  caja(id, pieza, en, [2.9, FICHA * 0.7, 1.9], 'papel', {
    tono: -0.18,
    impresos: [letra(texto, CUERPO)],
    ...mas,
  });

/** Un hilo que se ve siempre y se enciende cuando se pasa por él. */
const hilo = (
  id: string,
  pieza: string,
  de: V3,
  a: V3,
  arco: number,
  { sigue }: Contexto,
): readonly Solido[] =>
  flecha(id, pieza, de, a, { arco, radio: sigue(id) ? 0.12 : 0.07 }, { luz: sigue(id) ? 1 : 0 });

function parametros(contexto: Contexto): readonly Solido[] {
  const { luz } = contexto;
  const suya = (id: string): number => Math.max(luz('parametros'), luz(id));
  const nombre = (cual: 'f' | 'g' | 'x'): Solido =>
    caja(`fn-${cual}`, `parametros/${cual}`, [X[cual], MESA, Z.nombres], [7.2, FICHA, 2], 'papel', {
      ...SUBE,
      impresos: [letra(`fn ${cual} =>`, 1.6)],
    });
  return [
    caja('mesa-de-parametros', 'parametros', [-4.15, 0, -4.8], [28.6, MESA, 4.6], 'carton'),
    nombre('f'),
    nombre('g'),
    nombre('x'),
    provisional('letra-de-f', 'parametros/f', 't1', [X.f, MESA, Z.letras], {
      ...SUBE,
      luz: suya('parametros/f'),
    }),
    provisional('letra-de-g', 'parametros/g', 't2', [X.g, MESA, Z.letras], {
      ...SUBE,
      luz: suya('parametros/g'),
    }),
    ficha('letra-de-x', 'parametros/x', 't3', [X.x, MESA, Z.letras], {
      ...SUBE,
      luz: suya('parametros/x'),
    }),
    ...hilo(
      'x-x',
      'parametros/x',
      [X.x, MESA + 0.3, Z.letras + 1.1],
      [X.x, 0.5, Z.tipo - 1.3],
      0.5,
      contexto,
    ),
  ];
}

/** La llamada de fuera es una bandeja, y la de dentro, otra puesta encima. Cada una deja delante lo que da. */
function llamadas({ letras }: Estado, contexto: Contexto): readonly Solido[] {
  const { luz, luzDe } = contexto;
  const [fuera, dentro] = ['llamadas/fuera', 'llamadas/dentro'];
  const [alto, masAlto] = [2 * MESA, 3 * MESA];
  const nombre = (id: string, pieza: string, texto: string, x: number, y: number, mas: Mas): Solido =>
    caja(id, pieza, [x, y, Z.nombres], [2, FICHA, 1.7], 'papel', {
      ...mas,
      luz: luz(pieza),
      impresos: [letra(texto, CUERPO)],
    });
  return [
    caja('mesa-de-llamadas', 'llamadas', [X.sale, 0, -3.65], [10.9, MESA, 7.3], 'carton', { tono: -0.2 }),
    caja('fuera', fuera, [X.sale, MESA, -3.65], [10.3, MESA, 6.8], 'carton', {
      aparte: [0, 0.6, 0],
      turno: 0.8,
    }),
    nombre('f-en-fuera', fuera, 'f', X.sale - 3.8, alto, { aparte: [0, 1.4, 0], turno: 0.4 }),
    caja('dentro', dentro, [X.sale + 1.3, alto, -4.8], [7.5, MESA, 4.2], 'carton', {
      aparte: [0, 1.4, 0],
      turno: 0.4,
      tono: 0.2,
      impresos: [letra('(', CUERPO, [-3.2, Z.nombres + 4.8]), letra(')', CUERPO, [3.25, Z.nombres + 4.8])],
    }),
    nombre('g-en-dentro', dentro, 'g', X.sale - 0.3, masAlto, { aparte: [0, 2.2, 0], turno: 0 }),
    nombre('x-en-dentro', dentro, 'x', X.sale + 2.6, masAlto, { aparte: [0, 2.2, 0], turno: 0 }),
    ...(letras < 4
      ? []
      : [
          ficha('da-dentro', dentro, 't4', [X.sale + 1.2, masAlto, -3.95], {
            aparte: [0, 2.2, 0],
            turno: 0,
            luz: luzDe(dentro, 't4'),
          }),
        ]),
    ...(letras < 5
      ? []
      : [
          ficha('da-fuera', fuera, 't5', [X.sale, alto, -1.55], {
            aparte: [0, 1.4, 0],
            turno: 0.4,
            luz: luzDe(fuera, 't5'),
          }),
          ...hilo(
            'fuera-sale',
            fuera,
            [X.sale, alto + 0.3, -0.3],
            [X.sale, 0.5, Z.tipo - 1.3],
            0.5,
            contexto,
          ),
        ]),
    ...hilo('f-fuera', 'parametros/f', [X.f, 0.8, -6.9], [X.sale - 3.8, alto + 0.5, -6.75], 1.7, contexto),
    ...hilo(
      'g-dentro',
      'parametros/g',
      [X.g, 0.8, -6.9],
      [X.sale - 0.3, masAlto + 0.5, -6.75],
      1.4,
      contexto,
    ),
    ...hilo(
      'x-dentro',
      'parametros/x',
      [X.x, 0.8, -6.9],
      [X.sale + 2.6, masAlto + 0.5, -6.75],
      1.1,
      contexto,
    ),
  ];
}

/** Lo que es `f` y lo que es `g`, cada uno en su columna: la letra, y a su derecha lo que recibe y lo que da. */
function igualdades({ igualdades: cuantas }: Estado, contexto: Contexto): readonly Solido[] {
  const { luz, luzDe } = contexto;
  const una = (
    pieza: 'igualdades/una' | 'igualdades/otra',
    x: number,
    [esta, recibe, da]: readonly ['t1' | 't2', Letra, Letra],
  ): readonly Solido[] => [
    caja(pieza, pieza, [x, MESA, Z.igualdades], [11.4, MESA, 2.8], 'carton', {
      aparte: [0, 0.5, 0],
      turno: 0.6,
      tono: 0.2,
      impresos: [letra('=', CUERPO, [-1.93, 0]), letra('->', DE_FLECHA, [1.95, 0])],
    }),
    provisional(`${pieza}/${esta}`, pieza, esta, [x - 4.2, 2 * MESA, Z.igualdades], {
      ...SUBE,
      luz: luz(pieza),
    }),
    ficha(`${pieza}/recibe`, pieza, recibe, [x - 0.1, 2 * MESA, Z.igualdades], {
      ...SUBE,
      luz: luzDe(pieza, recibe),
    }),
    ficha(`${pieza}/da`, pieza, da, [x + 4.1, 2 * MESA, Z.igualdades], { ...SUBE, luz: luzDe(pieza, da) }),
  ];
  return [
    caja('mesa-de-igualdades', 'igualdades', [(X.f + X.g) / 2, 0, Z.igualdades], [23.4, MESA, 3.3], 'carton'),
    ...(cuantas < 1
      ? []
      : [
          ...una('igualdades/una', X.g, ['t2', 't3', 't4']),
          ...hilo(
            'dentro-una',
            'llamadas/dentro',
            [X.sale - 2.2, 3 * MESA, -2.8],
            [X.g + 5.6, 2 * MESA, Z.igualdades],
            0.6,
            contexto,
          ),
          ...hilo('una-g', 'igualdades/una', [X.g, 2 * MESA, 1.5], [X.g, 0.6, Z.tipo - 1.5], 0.3, contexto),
        ]),
    ...(cuantas < 2
      ? []
      : [
          ...una('igualdades/otra', X.f, ['t1', 't4', 't5']),
          ...hilo(
            'fuera-otra',
            'llamadas/fuera',
            [X.sale - 5.2, 2 * MESA, -2.2],
            [X.f + 5.4, 2 * MESA, -1.5],
            0.2,
            contexto,
          ),
          ...hilo('otra-f', 'igualdades/otra', [X.f, 2 * MESA, 1.5], [X.f, 0.6, Z.tipo - 1.5], 0.3, contexto),
        ]),
  ];
}

/** El tipo del programa entero. Donde ponía `t1` y `t2` se pone lo que son, y las otras tres cambian de nombre. */
function tipo({ letras, cambiadas }: Estado, contexto: Contexto): readonly Solido[] {
  const { luz, luzDe } = contexto;
  const suya = (pieza: string, cual: Letra): number => Math.max(luz('tipo'), luzDe(pieza, cual));
  const suelta = (pieza: 'tipo/x' | 'tipo/sale', cual: Letra, x: number): Solido =>
    ficha(pieza, pieza, cual, [x, MESA, Z.tipo], {
      ...SUBE,
      ...(cambiadas && { texto: AL_FINAL[cual] }),
      luz: suya(pieza, cual),
    });
  const funcion = (
    pieza: 'tipo/f' | 'tipo/g',
    x: number,
    [era, recibe, da]: readonly ['t1' | 't2', Letra, Letra],
  ): readonly Solido[] =>
    cambiadas
      ? [
          caja(pieza, pieza, [x, MESA, Z.tipo], [10, MESA, 3], 'carton', {
            aparte: [0, 0.6, 0],
            turno: 0.6,
            tono: 0.2,
            impresos: [
              letra('(', CUERPO, [-4.5, 0]),
              letra('->', DE_FLECHA, [0, 0]),
              letra(')', CUERPO, [4.5, 0]),
            ],
          }),
          ...[
            { cual: recibe, corre: -2.35 },
            { cual: da, corre: 2.35 },
          ].map(({ cual, corre }) =>
            ficha(`${pieza}/${cual}`, pieza, cual, [x + corre, 2 * MESA, Z.tipo], {
              ...SUBE_MAS,
              texto: AL_FINAL[cual],
              luz: suya(pieza, cual),
            }),
          ),
        ]
      : [provisional(`${pieza}/${era}`, pieza, era, [x, MESA, Z.tipo], SUBE)];
  return [
    caja('mesa-del-tipo', 'tipo', [-0.85, 0, Z.tipo], [37.8, MESA, 3.8], 'carton', {
      impresos: [(X.f + X.g) / 2, 3.5, 10.8].map((x) => letra('->', DE_FLECHA, [x + 0.85, 0])),
    }),
    ...funcion('tipo/f', X.f, ['t1', 't4', 't5']),
    ...funcion('tipo/g', X.g, ['t2', 't3', 't4']),
    suelta('tipo/x', 't3', X.x),
    ...(letras < 5 ? [] : [suelta('tipo/sale', 't5', X.sale)]),
    ...(cambiadas
      ? hilo(
          'a-a',
          'tipo/g',
          [X.g + 2.35, 2 * MESA + 0.2, Z.tipo + 1.4],
          [X.f - 2.35, 2 * MESA + 0.2, Z.tipo + 1.4],
          0.05,
          contexto,
        )
      : []),
  ];
}

function todos(estado: Estado): readonly Solido[] {
  const { habla, seguidos, visitados } = estado;
  const luz = (pieza: string): number => (habla === pieza ? 1 : 0);
  const contexto: Contexto = {
    luz,
    luzDe: (pieza, cual) => (cual === 't4' && visitados.includes(pieza) ? 1 : luz(pieza)),
    sigue: (cual) => seguidos.includes(cual),
  };
  return [
    ...parametros(contexto),
    ...llamadas(estado, contexto),
    ...igualdades(estado, contexto),
    ...tipo(estado, contexto),
  ];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -6, altura: 52 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
