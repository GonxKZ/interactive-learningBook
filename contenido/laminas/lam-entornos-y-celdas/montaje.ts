/**
 * Dos caminos que van de izquierda a derecha, el de `a` detrás y el de `b` delante: un nombre, su celda, la clausura que
 * hay en ella y la `n` a la que llega esa clausura. En medio está el código, que es uno solo, y en él se juntan las dos.
 * Al fondo está la cadena de fuera, con sus doce eslabones: `a` entra en ella por `contador` y las dos `n`, por el
 * siguiente, porque cuando se declaró `contador` todavía no estaba.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { bandeja, caja, conCamara, flecha, letra, medidaDe, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que nace al llamar a `contador` por segunda vez, en su orden. */
const NACEN = ['celda-de-n-2', 'eslabon-de-n-2', 'clausura-2', 'eslabon-de-b'] as const;

export interface Estado {
  /** Cuánto vale la `n` de `a`. */
  readonly cuenta: 0 | 1;
  /** Cuántas cosas de las que nacen con el segundo contador están ya. */
  readonly nacidas: number;
  /** Los hilos que ya se han seguido. */
  readonly seguidos: readonly string[];
  readonly habla?: string;
}

export const REPOSO: Estado = { cuenta: 0, nacidas: NACEN.length, seguidos: [] };
/** Lo que se recorre al escribir `a()`: cada paso sigue un hilo más. */
const CAMINO = [
  ['eslabon-de-b', null],
  ['eslabon-de-a', 'b-a'],
  ['celda-de-a', 'a-celda'],
  ['clausura-1', 'celda-clausura-1'],
  ['codigo', 'clausura-codigo-1'],
  ['eslabon-de-n-1', 'clausura-n-1'],
  ['celda-de-n-1', 'n-celda-1'],
] as const;
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'llamar-a-a': CAMINO.map(([habla], i) => ({
    ...REPOSO,
    habla,
    seguidos: CAMINO.slice(0, i + 1).flatMap(([, hilo]) => hilo ?? []),
    cuenta: i === CAMINO.length - 1 ? 1 : 0,
  })),
  'crear-un-contador': [
    { ...REPOSO, nacidas: 0, habla: 'eslabones-de-fuera' },
    { ...REPOSO, nacidas: 1, habla: 'celda-de-n-2' },
    { ...REPOSO, nacidas: 2, habla: 'eslabon-de-n-2', seguidos: ['n-celda-2', 'n-fuera-2'] },
    { ...REPOSO, nacidas: 2, habla: 'codigo' },
    { ...REPOSO, nacidas: 3, habla: 'clausura-2', seguidos: ['clausura-codigo-2', 'clausura-n-2'] },
    { ...REPOSO, nacidas: 4, habla: 'eslabon-de-b', seguidos: ['b-a', 'b-celda', 'celda-clausura-2'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const GROSOR = 0.5;
/** Lo que se levanta de su bandeja al despiezarla. Los hilos van con lo que unen. */
const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.6 };
const A = -1.4;
const B = 6;
const NOMBRE = 1.7;

interface Contexto {
  readonly luz: (pieza: string) => number;
  readonly sigue: (hilo: string) => boolean;
}

/** Un nombre de la cadena. */
const eslabon = (id: string, pieza: string, nombre: string, en: V3, luz: number, cuerpo = NOMBRE): Solido => {
  const [ancho, fondo] = medidaDe({ renglones: [nombre], cuerpo, ancho: 2.9 });
  return caja(id, pieza, en, [ancho, GROSOR, fondo], 'papel', {
    ...SUBE,
    luz,
    impresos: [letra(nombre, cuerpo)],
  });
};

/** Un hilo que solo se enciende cuando se ha pasado por él. */
const hilo = (
  id: string,
  pieza: string,
  de: V3,
  a: V3,
  { sigue }: Contexto,
  { arco = 0.7, material = 'cobre' as const } = {},
): readonly Solido[] =>
  flecha(
    id,
    pieza,
    de,
    a,
    { arco, radio: sigue(id) ? 0.12 : 0.08, material },
    { ...SUBE, luz: sigue(id) ? 1 : 0 },
  );

/** El hueco en el que está el valor. Al despiezarla sale primero lo que hay dentro. */
function celda(
  id: string,
  pieza: string,
  [x, , z]: V3,
  valor: string | null,
  luz: number,
): readonly Solido[] {
  const pared = 0.35;
  const mide = 2.9;
  const lado = (cual: string, dx: number, dz: number): Solido =>
    caja(
      `${id}/${cual}`,
      pieza,
      [x + dx * ((mide - pared) / 2), SUELO, z + dz * ((mide - pared) / 2)],
      dx === 0 ? [mide, 0.8, pared] : [pared, 0.8, mide - 2 * pared],
      'carton',
      { ...SUBE, tono: -0.15, luz },
    );
  return [
    // Las de `n`, un poco menores: si las cuatro fueran iguales, al tocar el almacén la cámara se iría a una.
    caja(
      `${id}/almacen`,
      'almacen',
      [x, 0, z],
      [mide + (valor === null ? 1 : 0.8), SUELO, mide + (valor === null ? 1 : 0.8)],
      'carton',
      { tono: -0.3 },
    ),
    caja(`${id}/fondo`, pieza, [x, SUELO, z], [mide - 2 * pared, 0.12, mide - 2 * pared], 'carton', {
      ...SUBE,
      tono: -0.35,
    }),
    lado('izquierda', -1, 0),
    lado('derecha', 1, 0),
    lado('detras', 0, -1),
    lado('delante', 0, 1),
    ...(valor === null
      ? []
      : [
          caja(
            `${id}/valor`,
            pieza,
            [x, SUELO + 0.12, z],
            [mide - 2 * pared - 0.2, 0.55, mide - 2 * pared - 0.2],
            'papel',
            { aparte: [0, 2.3, 0], turno: 0, luz, impresos: [letra(valor, NOMBRE)] },
          ),
        ]),
  ];
}

/** Una clausura son dos hilos: uno al código y otro al entorno. Cada uno sale de su mitad. */
function clausura(pieza: string, [x, , z]: V3, haciaElCodigo: 1 | -1, luz: number): readonly Solido[] {
  const mitad = (texto: string, lado: 1 | -1): Solido =>
    caja(`${pieza}/${texto}`, pieza, [x, SUELO + 0.2, z + lado * 1.05], [6, GROSOR, 1.95], 'papel', {
      ...SUBE,
      luz,
      impresos: [letra(texto, 1.2)],
    });
  return [
    caja(`${pieza}/tapa`, pieza, [x, SUELO, z], [6.4, 0.2, 4.4], 'carton', { ...SUBE, tono: -0.15, luz }),
    mitad('código', haciaElCodigo),
    mitad('entorno', haciaElCodigo === 1 ? -1 : 1),
  ];
}

const X = { nombre: -16, celda: -10.4, clausura: -3.9, codigo: 3.6 } as const;
/** El camino de `b` está corrido hacia la derecha: así su hilo hacia el fondo no pasa por encima del de `a`. */
const N1 = { eslabon: 4.4, celda: 9.4 } as const;
const N2 = { eslabon: 10.9, celda: 15.9 } as const;
const CODIGO_Z = 2.35;

function principal(estado: Estado, contexto: Contexto): readonly Solido[] {
  const { luz } = contexto;
  const hayB = estado.nacidas >= NACEN.length;
  return [
    caja('bandeja-de-principal', 'cadena', [X.nombre, 0, 3.4], [6.8, SUELO, 13.4], 'carton', {
      impresos: [letra('principal', 1.1, [0, 5.75])],
    }),
    eslabon('a', 'eslabon-de-a', 'a', [X.nombre, SUELO, A], luz('eslabon-de-a')),
    ...hilo(
      'a-fuera',
      'eslabon-de-a',
      [X.nombre + 1, SUELO + 0.3, A - 1.3],
      [ENTRADA_A[0] - 1.6, SUELO + 0.3, ENTRADA_A[2] + 1.1],
      contexto,
      { arco: 0.9 },
    ),
    ...hilo(
      'a-celda',
      'eslabon-de-a',
      [X.nombre + 1.45, SUELO + 0.3, A],
      [X.celda - 1.6, SUELO + 0.6, A],
      contexto,
    ),
    ...celda('celda-a', 'celda-de-a', [X.celda, 0, A], null, luz('celda-de-a')),
    ...hilo(
      'celda-clausura-1',
      'celda-de-a',
      [X.celda, SUELO + 0.2, A],
      [X.clausura - 3.2, SUELO + 0.4, A],
      contexto,
      { arco: 1.3 },
    ),
    ...(hayB
      ? [
          eslabon('b', 'eslabon-de-b', 'b', [X.nombre, SUELO, B], luz('eslabon-de-b')),
          ...hilo(
            'b-a',
            'eslabon-de-b',
            [X.nombre, SUELO + 0.3, B - 1.4],
            [X.nombre, SUELO + 0.3, A + 1.5],
            contexto,
          ),
          ...hilo(
            'b-celda',
            'eslabon-de-b',
            [X.nombre + 1.45, SUELO + 0.3, B],
            [X.celda - 1.6, SUELO + 0.6, B],
            contexto,
          ),
          ...celda('celda-b', 'celda-de-b', [X.celda, 0, B], null, luz('celda-de-b')),
          ...hilo(
            'celda-clausura-2',
            'celda-de-b',
            [X.celda, SUELO + 0.2, B],
            [X.clausura - 3.2, SUELO + 0.4, B],
            contexto,
            { arco: 1.3 },
          ),
        ]
      : []),
  ];
}

function contadores(estado: Estado, contexto: Contexto): readonly Solido[] {
  const { luz } = contexto;
  const hay = (pieza: (typeof NACEN)[number]): boolean => NACEN.indexOf(pieza) < estado.nacidas;
  const alto = SUELO + 0.45;
  const deUno = (n: 1 | 2): readonly Solido[] => {
    const z = n === 1 ? A : B;
    const lado = n === 1 ? 1 : -1;
    const sitio = n === 1 ? N1 : N2;
    const piezas = {
      clausura: `clausura-${String(n)}`,
      n: `eslabon-de-n-${String(n)}`,
      celda: `celda-de-n-${String(n)}`,
    };
    return [
      ...(n === 2 && !hay('clausura-2')
        ? []
        : [
            ...clausura(piezas.clausura, [X.clausura, 0, z], lado, luz(piezas.clausura)),
            ...hilo(
              `clausura-codigo-${String(n)}`,
              piezas.clausura,
              [X.clausura + 2.9, alto, z + lado * 1.05],
              [X.codigo - 3.6, SUELO + 0.6, CODIGO_Z - lado * 1.1],
              contexto,
              { arco: 0.5 },
            ),
            ...hilo(
              `clausura-n-${String(n)}`,
              piezas.clausura,
              [X.clausura + 2.9, alto, z - lado * 1.05],
              [sitio.eslabon - 1.6, SUELO + 0.3, z - lado * 0.5],
              contexto,
              { arco: 0.6 },
            ),
          ]),
      ...(n === 2 && !hay('eslabon-de-n-2')
        ? []
        : [
            eslabon(`n-${String(n)}`, piezas.n, 'n', [sitio.eslabon, SUELO, z], luz(piezas.n)),
            ...hilo(
              `n-celda-${String(n)}`,
              piezas.n,
              [sitio.eslabon + 1.45, SUELO + 0.3, z],
              [sitio.celda - 1.6, SUELO + 0.6, z],
              contexto,
            ),
            ...hilo(
              `n-fuera-${String(n)}`,
              piezas.n,
              [sitio.eslabon + (n === 1 ? 0.6 : 1), SUELO + 0.3, z - 1.35],
              [ENTRADA_N[0] + (n === 1 ? -1.4 : 0.6), SUELO + 0.3, ENTRADA_N[2] + 1.1],
              contexto,
              { arco: 0.9 },
            ),
          ]),
      ...(n === 2 && !hay('celda-de-n-2')
        ? []
        : celda(
            `celda-n-${String(n)}`,
            piezas.celda,
            [sitio.celda, 0, z],
            n === 1 ? String(estado.cuenta) : '0',
            luz(piezas.celda),
          )),
    ];
  };
  return [
    ...deUno(1),
    ...deUno(2),
    caja('codigo', 'codigo', [X.codigo, 0, CODIGO_Z], [7.4, SUELO, 3.7], 'carton', {
      luz: luz('codigo') * 0.4,
    }),
    ...['n = n + 1;', 'devuelve n;'].map((texto, i) =>
      caja(
        `linea-${String(i)}`,
        'codigo',
        [X.codigo, SUELO, CODIGO_Z - 0.82 + i * 1.64],
        [7, 0.3, 1.55],
        'papel',
        {
          ...SUBE,
          luz: i === 0 ? luz('codigo') : 0,
          impresos: [letra(texto, 1.05)],
        },
      ),
    ),
  ];
}

/** Los de fuera. Delante, los dos por los que se entra, uno a cada lado. Los demás siguen detrás, y dan la vuelta al final. */
const [PRIMERO, SEGUNDO] = ['contador', 'LADO'] as const;
const DETRAS = [
  { nombres: ['RADIO', 'max', 'min', 'abs', 'ent'], hacia: -1, z: -8.4 },
  { nombres: ['num', 'suelo', 'raiz', 'texto', 'escribe'], hacia: 1, z: -10.9 },
] as const;
const LETRA_DE_FUERA = 1.3;
const anchoDe = (nombre: string): number => anchoDeLetra(nombre, LETRA_DE_FUERA) + 0.7 * LETRA_DE_FUERA;
const HUECO = 0.4;
const ENTRADA_A: V3 = [-6.9, SUELO, -5.9];
const ENTRADA_N: V3 = [13.2, SUELO, -5.9];
/** Hasta dónde llegan las filas de detrás. */
const ORILLAS = { izquierda: -10.5, derecha: 15.6 } as const;

function fuera({ luz }: Contexto): readonly Solido[] {
  const sitios: readonly (readonly [nombre: string, en: V3])[] = [
    [PRIMERO, ENTRADA_A],
    [SEGUNDO, ENTRADA_N],
    ...DETRAS.flatMap(({ nombres, hacia, z }) => {
      let x: number = hacia === 1 ? ORILLAS.izquierda : ORILLAS.derecha;
      return nombres.map((nombre): readonly [string, V3] => {
        const ancho = anchoDe(nombre);
        const centro = x + (hacia * ancho) / 2;
        x += hacia * (ancho + HUECO);
        return [nombre, [centro, SUELO, z]];
      });
    }),
  ];
  const eslabones = sitios.map(([nombre, en]) =>
    caja(
      `fuera-${nombre}`,
      'eslabones-de-fuera',
      en,
      [anchoDe(nombre), GROSOR, 1.6 * LETRA_DE_FUERA],
      'papel',
      {
        ...SUBE,
        luz: luz('eslabones-de-fuera'),
        impresos: [letra(nombre, LETRA_DE_FUERA)],
      },
    ),
  );
  /** De un eslabón al siguiente. */
  const siguientes = sitios.slice(1).flatMap(([nombre, a], i) => {
    const [antes, de] = sitios[i] ?? [nombre, a];
    const seguida = de[2] === a[2];
    const hacia = Math.sign(a[0] - de[0]);
    return flecha(
      `fuera-${antes}-${nombre}`,
      'eslabones-de-fuera',
      seguida
        ? [de[0] + hacia * (anchoDe(antes) / 2 - 0.25), SUELO + GROSOR, de[2]]
        : [de[0], SUELO + 0.3, de[2] - 0.8 * LETRA_DE_FUERA],
      seguida
        ? [a[0] - hacia * (anchoDe(nombre) / 2 - 0.25), SUELO + GROSOR, a[2]]
        : [a[0], SUELO + 0.3, a[2] + 0.8 * LETRA_DE_FUERA],
      { arco: seguida ? 0.4 : 0.15, radio: 0.07 },
      { ...SUBE, luz: 0 },
    );
  });
  return [
    bandeja('bandeja-de-fuera', 'cadena', eslabones, { margen: 0.6, grosor: SUELO }),
    ...eslabones,
    ...siguientes,
  ];
}

function todos(estado: Estado): readonly Solido[] {
  const contexto: Contexto = {
    luz: (pieza) => (estado.habla === pieza ? 1 : 0),
    sigue: (cual) => estado.seguidos.includes(cual),
  };
  return [...fuera(contexto), ...principal(estado, contexto), ...contadores(estado, contexto)];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -8, altura: 50 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
