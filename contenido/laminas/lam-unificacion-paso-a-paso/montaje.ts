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
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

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
  /** Las fichas en las que se ha puesto otra cosa, por su nombre en el dibujo. */
  readonly puesto: Puesto;
  /** Lo que se suma detrás de la llamada de fuera. */
  readonly suma?: '+ 1' | '+ x';
  /** Lo que da `g` no es lo que recibe `f`. */
  readonly choque?: boolean;
  /** Lo que se le ha dado ya a la función, y lo que ha salido. */
  readonly dadas: Readonly<Partial<Record<(typeof DATOS)[number], string>>>;
  /** El programa se ha rechazado, y de lo que sale ya no se puede decir nada. */
  readonly rechazado?: boolean;
  /** Las dos funciones ya se han dado, y del tipo queda lo que falta. */
  readonly gastadas?: boolean;
}

/** Un texto, que con una barra se parte en dos renglones, u otra letra, y entonces toma también su forma. */
type Cosa = string | { readonly es: Letra };
type Puesto = Readonly<Record<string, Cosa>>;

/** Las que quedan sin resolver, y cómo se escriben al final. */
const AL_FINAL = { t3: "'c", t4: "'a", t5: "'b" } as const;
type Letra = keyof typeof AL_FINAL;
const LETRAS = ['t3', 't4', 't5'] as const;
const DATOS = ['f', 'g', 'x', 'sale'] as const;

export const REPOSO: Estado = {
  letras: 5,
  igualdades: 2,
  cambiadas: true,
  seguidos: [],
  visitados: [],
  puesto: {},
  dadas: {},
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
/** Dónde sale cada letra en el tipo. */
const EN_EL_TIPO = {
  t3: ['tipo/g/t3', 'tipo/x'],
  t4: ['tipo/f/t4', 'tipo/g/t4'],
  t5: ['tipo/f/t5', 'tipo/sale'],
} as const;
const poner = (letras: Partial<Record<Letra, Cosa>>): Puesto =>
  Object.fromEntries(
    LETRAS.flatMap((cual) => {
      const texto = letras[cual];
      return texto === undefined ? [] : EN_EL_TIPO[cual].map((id) => [id, texto]);
    }),
  );
/** Las dos funciones con las que se prueba: hacer una pareja con lo que llega, y sumarle 1. */
const [HAZ_PAREJA, SUMA_UNO] = ['fn n => (n, n)', 'fn n => n + 1'];
const BIEN: Estado = { ...REPOSO, dadas: { f: HAZ_PAREJA, g: SUMA_UNO } };
const CON_4: Estado = { ...BIEN, dadas: { ...BIEN.dadas, x: '4' } };
const MAL: Estado = { ...REPOSO, dadas: { f: SUMA_UNO, g: HAZ_PAREJA }, choque: true };
const REPETIDA: Estado = { ...REPOSO, dadas: { f: 'h', g: 'h' } };
const PAREJA = poner({ t3: 'int', t4: 'int', t5: 'int *|int' });
const NO_ENCAJAN: Puesto = { ...poner({ t3: "'d", t4: 'int', t5: 'int' }), 'tipo/g/t4': "'d *|'d" };
const CALCULADA: Puesto = { ...PAREJA, 'letra-de-x': '4', 'da-dentro': '5', 'da-fuera': '(5,|5)' };
const SUMADO: Puesto = { 'da-fuera': 'int', 'igualdades/otra/da': 'int' };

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
  usarla: [
    { ...REPOSO, dadas: { f: HAZ_PAREJA }, puesto: poner({ t5: "'a *|'a" }), habla: 'tipo/f' },
    { ...BIEN, puesto: PAREJA, habla: 'tipo/g', seguidos: ['a-a'] },
    { ...CON_4, letras: 3, puesto: { ...PAREJA, 'letra-de-x': '4' }, habla: 'parametros/x' },
    {
      ...CON_4,
      letras: 4,
      puesto: { ...PAREJA, 'letra-de-x': '4', 'da-dentro': '5' },
      habla: 'llamadas/dentro',
      seguidos: ['x-dentro', 'g-dentro'],
    },
    { ...CON_4, puesto: CALCULADA, habla: 'llamadas/fuera', seguidos: ['f-fuera'] },
    {
      ...CON_4,
      dadas: { ...CON_4.dadas, sale: '(5, 5)' },
      puesto: CALCULADA,
      habla: 'tipo/sale',
      seguidos: ['fuera-sale'],
    },
  ],
  'al-reves-no-encajan': [
    {
      ...REPOSO,
      dadas: { f: SUMA_UNO },
      puesto: poner({ t4: 'int', t5: 'int' }),
      habla: 'tipo/f',
      seguidos: ['a-a'],
    },
    { ...MAL, puesto: NO_ENCAJAN, habla: 'tipo/g' },
    { ...MAL, puesto: NO_ENCAJAN, rechazado: true, habla: 'tipo' },
    {
      ...MAL,
      dadas: { ...MAL.dadas, x: '4' },
      rechazado: true,
      letras: 4,
      puesto: { ...NO_ENCAJAN, 'letra-de-x': '4', 'da-dentro': '(4,|4)' },
      habla: 'llamadas/fuera',
      seguidos: ['f-fuera'],
    },
  ],
  'la-misma-dos-veces': [
    { ...REPOSO, dadas: { f: 'h' }, habla: 'tipo/f' },
    { ...REPETIDA, habla: 'tipo/g' },
    { ...REPETIDA, puesto: poner({ t3: { es: 't4' } }), habla: 'tipo/x' },
    { ...REPETIDA, puesto: poner({ t3: { es: 't4' }, t5: { es: 't4' } }), habla: 'tipo/sale' },
    { ...REPETIDA, puesto: poner({ t3: { es: 't4' }, t5: { es: 't4' } }), gastadas: true, habla: 'tipo' },
  ],
  'sumar-al-resultado': [
    {
      ...REPOSO,
      igualdades: 1,
      suma: '+ 1',
      puesto: { 'da-fuera': 'int' },
      cambiadas: false,
      habla: 'llamadas/fuera',
    },
    {
      ...REPOSO,
      suma: '+ 1',
      puesto: SUMADO,
      cambiadas: false,
      habla: 'igualdades/otra',
      seguidos: ['fuera-otra'],
    },
    {
      ...REPOSO,
      suma: '+ 1',
      puesto: { ...SUMADO, ...poner({ t3: "'b", t5: 'int' }) },
      habla: 'tipo',
      seguidos: ['otra-f'],
    },
    {
      ...REPOSO,
      suma: '+ x',
      puesto: {
        ...SUMADO,
        ...poner({ t3: 'int', t5: 'int' }),
        'letra-de-x': 'int',
        'igualdades/una/recibe': 'int',
      },
      habla: 'parametros/x',
      seguidos: ['x-x'],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Una columna por cada trozo del tipo. */
const X = { f: -14.3, g: -2.5, x: 6, sale: 15.6 } as const;
/** Las tres filas, de atrás adelante. */
const Z = { nombres: -5.9, letras: -3.75, igualdades: 0, tipo: 4.4, dadas: 7.6 } as const;
const MESA = 0.3;
const FICHA = 0.5;
const CUERPO = 1.7;
/** Las flechas de los tipos, que van entre dos letras. */
const DE_FLECHA = 1.4;
/** Lo que se levanta de su bandeja al despiezarla. */
const SUBE: Mas = { aparte: [0, 1.2, 0.6], turno: 0.4 };
const SUBE_MAS: Mas = { aparte: [0, 1.5, 0.7], turno: 0 };

interface Contexto extends Pick<Estado, 'puesto' | 'visitados'> {
  readonly luz: (pieza: string) => number;
  /** La luz de una letra. Al seguir a `t4` solo se encienden las suyas. */
  readonly luzDe: (pieza: string, cual: Letra) => number;
  readonly sigue: (hilo: string) => boolean;
}

/** Una o dos líneas de letra, del tamaño que quepa en su ficha. */
function escribir(texto: string): readonly Impreso[] {
  const [uno = '', dos] = texto.split('|');
  if (dos !== undefined) return [letra(uno, 0.95, [0, -0.48]), letra(dos, 0.95, [0, 0.48])];
  return [letra(uno, uno.length > 2 ? 1.2 : CUERPO)];
}

/** Una letra con su forma, o lo que se haya puesto en ella. */
function ficha(
  id: string,
  pieza: string,
  era: Letra,
  en: V3,
  { puesto, visitados }: Contexto,
  mas: Mas & { readonly texto?: string } = {},
): Solido {
  const { texto = era, ...resto } = mas;
  const otra = puesto[id];
  const cual = typeof otra === 'object' ? otra.es : era;
  const impresos = escribir(typeof otra === 'object' ? AL_FINAL[otra.es] : (otra ?? texto));
  const comun = { id, pieza, en, material: 'papel' as const, ...resto };
  if (cual === 't3') return { ...comun, forma: 'caja', mide: [2.1, FICHA, 2.1], impresos };
  // Al seguirla, la ficha de cada sitio por el que se pasa se queda en alto.
  const grosor = era === 't4' && visitados.includes(pieza) ? 1.5 : FICHA;
  if (cual === 't4') return { ...comun, forma: 'cilindro', mide: [2.5, grosor, 2.5], impresos };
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
    ficha('letra-de-x', 'parametros/x', 't3', [X.x, MESA, Z.letras], contexto, {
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
function llamadas({ letras, suma, habla }: Estado, contexto: Contexto): readonly Solido[] {
  const { luz, luzDe } = contexto;
  const [fuera, dentro] = ['llamadas/fuera', 'llamadas/dentro'];
  // Lo que ha dado una llamada se mira junto con quien lo recibe, para que entren los dos en la página.
  const [loQueDaDentro, loQueDaFuera] = [
    letras === 4 && habla === fuera ? fuera : dentro,
    habla === 'tipo/sale' ? 'tipo/sale' : fuera,
  ];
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
          ficha('da-dentro', loQueDaDentro, 't4', [X.sale + 1.2, masAlto, -3.95], contexto, {
            aparte: [0, 2.2, 0],
            turno: 0,
            luz: luzDe(dentro, 't4'),
          }),
        ]),
    ...(letras < 5
      ? []
      : [
          ficha('da-fuera', loQueDaFuera, 't5', [X.sale, alto, -1.55], contexto, {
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
    ...(suma === undefined
      ? []
      : [
          caja('lo-que-se-suma', fuera, [X.sale + 3.3, alto, -1.55], [3, FICHA, 1.9], 'papel', {
            aparte: [0, 1.4, 0],
            turno: 0.4,
            luz: luz(fuera),
            impresos: [letra(suma, CUERPO)],
          }),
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
    ficha(`${pieza}/recibe`, pieza, recibe, [x - 0.1, 2 * MESA, Z.igualdades], contexto, {
      ...SUBE,
      luz: luzDe(pieza, recibe),
    }),
    ficha(`${pieza}/da`, pieza, da, [x + 4.1, 2 * MESA, Z.igualdades], contexto, {
      ...SUBE,
      luz: luzDe(pieza, da),
    }),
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
function tipo(estado: Estado, contexto: Contexto): readonly Solido[] {
  const { letras, cambiadas, choque, dadas, rechazado, gastadas } = estado;
  const { luz, luzDe } = contexto;
  const suya = (pieza: string, cual: Letra): number => Math.max(luz('tipo'), luzDe(pieza, cual));
  const suelta = (pieza: 'tipo/x' | 'tipo/sale', cual: Letra, x: number): Solido =>
    ficha(pieza, pieza, cual, [x, MESA, Z.tipo], contexto, {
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
            ficha(`${pieza}/${cual}`, pieza, cual, [x + corre, 2 * MESA, Z.tipo], contexto, {
              ...SUBE_MAS,
              texto: AL_FINAL[cual],
              luz: suya(pieza, cual),
            }),
          ),
        ]
      : [provisional(`${pieza}/${era}`, pieza, era, [x, MESA, Z.tipo], SUBE)];
  return [
    caja('mesa-del-tipo', 'tipo', [-0.85, 0, Z.tipo], [37.8, MESA, 3.8], 'carton', {
      impresos: (gastadas === true ? [10.8] : [(X.f + X.g) / 2, 3.5, 10.8]).map((x) =>
        letra('->', DE_FLECHA, [x + 0.85, 0]),
      ),
    }),
    ...(gastadas === true
      ? []
      : [...funcion('tipo/f', X.f, ['t1', 't4', 't5']), ...funcion('tipo/g', X.g, ['t2', 't3', 't4'])]),
    suelta('tipo/x', 't3', X.x),
    ...((letras < 5 && !cambiadas) || rechazado === true ? [] : [suelta('tipo/sale', 't5', X.sale)]),
    ...(cambiadas && gastadas !== true ? entreLasDos(choque === true, contexto) : []),
    ...DATOS.flatMap((cual) => {
      const texto = dadas[cual];
      return texto === undefined ? [] : [dada(cual, texto)];
    }),
  ];
}

/** De la letra que da `g` a la que recibe `f`. Si no son la misma, el hilo está cortado. */
function entreLasDos(choque: boolean, contexto: Contexto): readonly Solido[] {
  const en = (x: number): V3 => [x, 2 * MESA + 0.2, Z.tipo + 1.4];
  const [da, recibe] = [X.g + 2.35, X.f - 2.35];
  if (!choque) return hilo('a-a', 'tipo/g', en(da), en(recibe), 0.05, contexto);
  return [
    ...flecha('a-a/da', 'tipo/g', en(da), en(da - 6.2), { arco: 0.05, radio: 0.12 }),
    ...flecha('a-a/recibe', 'tipo/f', en(recibe), en(recibe + 6.2), { arco: 0.05, radio: 0.12 }),
  ];
}

/** Lo que se le da a la función al usarla, y lo que sale, delante del trozo del tipo que le toca. */
const dada = (cual: (typeof DATOS)[number], texto: string): Solido =>
  caja(
    `dada-${cual}`,
    `tipo/${cual}`,
    [X[cual], 0, Z.dadas],
    [texto.length * 0.66 + 1.4, FICHA, 2],
    'papel',
    {
      tono: -0.12,
      luz: 0.5,
      impresos: [letra(texto, 1.2)],
    },
  );

function todos(estado: Estado): readonly Solido[] {
  const { habla, seguidos, visitados } = estado;
  const luz = (pieza: string): number => (habla === pieza ? 1 : 0);
  const contexto: Contexto = {
    puesto: estado.puesto,
    visitados,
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
/** Una en cada recorrido: si se calculara en cada paso, la lámina daría saltos. Lo que se le da va delante y pide más sitio. */
const MIRAR = { grados: -6, altura: 52 } as const;
const { pose: POSE } = conCamara(todos(REPOSO), MIRAR);
const { pose: CON_LO_QUE_SE_DA } = conCamara(todos(CON_4), MIRAR);
export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: Object.keys(estado.dadas).length === 0 ? POSE : CON_LO_QUE_SE_DA,
  solidos: todos(estado),
});
