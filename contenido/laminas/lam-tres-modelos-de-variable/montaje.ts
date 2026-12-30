/**
 * El mismo programa en C, en Java y en Python, tal como acaba. Una variable es una caja verde, un objeto es una bandeja
 * gris y un nombre de Python, una etiqueta con su cordel.
 *
 * En C los números están dentro de la caja. En Java, en la caja de `p` hay un cordel que lleva al objeto, y en la de `n`,
 * el número. En Python no hay cajas: se atan los cuatro nombres y también los dos campos. Son los tres programas de
 * `ejemplos/nombres-en-python/tres-modelos`, y lo que cambia en cada recorrido está ejecutado en `cambios`, a su lado.
 *
 * Lo que un programa todavía no ha creado espera metido en el tablero, y sale cuando lo crea.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, type Mas, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Numero = 5 | 6;

interface DeC {
  /** Sin declarar, con su copia de la partícula o con la dirección de `p`. */
  readonly q: 'sin' | 'copia' | 'puntero';
  /** Lo que vale `x` en cada partícula. */
  readonly enP: 0 | 9;
  readonly enQ: 0 | 9;
  readonly m: 'sin' | Numero;
}

interface DeJava {
  /** A quién lleva `q`. `falla`, cuando se ha querido llegar a un campo sin tener a quién. */
  readonly q: 'sin' | 'p' | 'otra' | 'null' | 'falla';
  readonly enP: 0 | 9;
  /** Lo que vale `x` en la segunda partícula, si la hay. */
  readonly enOtra: null | 0 | 9;
  /** Un `int` está dentro de su caja y un `Integer`, en un objeto. `aún no`, si el programa no ha llegado a ellos. */
  readonly numeros: 'int' | 'Integer' | 'aún no';
  readonly m: 'sin' | Numero;
}

/** A qué está atado un campo `x`. Entre el 0 y el 9 pasa un momento suelto. */
type Campo = 'cero' | 'suelto' | 'nueve';

interface DePython {
  readonly p: boolean;
  readonly q: 'sin' | 'p' | 'otra';
  /** El campo `x` de la partícula, o `null` si ya se ha ido. */
  readonly enP: Campo | null;
  /** El de la segunda. `vacía`, cuando se acaba de crear y no tiene campos. */
  readonly enOtra: Campo | 'vacía' | null;
  readonly numeros: boolean;
  readonly m: 'sin' | 'cinco' | 'seis';
  /** Lo que lleva escrito cada bandeja. */
  readonly cinco: 'int 5' | 'int 6';
  readonly seis: null | 'int 6' | 'str seis';
}

export interface Estado {
  readonly c: DeC;
  readonly java: DeJava;
  readonly python: DePython;
  /** Lo que se enciende: el nombre de su pieza, u `otra` con la segunda partícula. */
  readonly mira?: string;
}

export const REPOSO: Estado = {
  c: { q: 'copia', enP: 0, enQ: 9, m: 6 },
  java: { q: 'p', enP: 9, enOtra: null, numeros: 'int', m: 6 },
  python: {
    p: true,
    q: 'p',
    enP: 'nueve',
    enOtra: null,
    numeros: true,
    m: 'seis',
    cinco: 'int 5',
    seis: 'int 6',
  },
};

const c = (mira: string, cambia: Partial<DeC> = {}): Estado => ({
  ...REPOSO,
  c: { ...REPOSO.c, ...cambia },
  mira,
});
const java = (mira: string, cambia: Partial<DeJava> = {}): Estado => ({
  ...REPOSO,
  java: { ...REPOSO.java, ...cambia },
  mira,
});
const python = (mira: string, cambia: Partial<DePython> = {}): Estado => ({
  ...REPOSO,
  python: { ...REPOSO.python, ...cambia },
  mira,
});

/** La segunda partícula ocupa el sitio de los números, y por eso en sus casos se para antes de llegar a ellos. */
const DOS_EN_JAVA: Partial<DeJava> = { enP: 0, numeros: 'aún no' };
const CON_INTEGER: Partial<DeJava> = { enP: 0, q: 'sin', numeros: 'Integer' };
const DOS_EN_PYTHON: Partial<DePython> = { enP: 'cero', numeros: false };

export const estadoDelPaso = pasosDe<Estado>({
  'dos-particulas': [c('p-c', { q: 'sin' }), c('q-c', { enQ: 0 }), c('q-c')],
  'un-numero-en-c': [c('n-c', { m: 'sin' }), c('m-c', { m: 5 }), c('m-c')],
  'c-con-un-puntero': [
    c('p-c', { q: 'sin' }),
    c('q-c', { q: 'puntero' }),
    c('p-c', { q: 'puntero', enP: 9 }),
  ],

  'una-en-java': [java('p-java', { q: 'sin', enP: 0 }), java('q-java', { enP: 0 }), java('objeto-java')],
  'java-otro-new': [
    java('q-java', DOS_EN_JAVA),
    java('otra', { ...DOS_EN_JAVA, enOtra: 0 }),
    java('q-java', { ...DOS_EN_JAVA, enOtra: 0, q: 'otra' }),
    java('otra', { ...DOS_EN_JAVA, enOtra: 9, q: 'otra' }),
  ],
  'java-null': [
    java('q-java', DOS_EN_JAVA),
    java('q-java', { ...DOS_EN_JAVA, q: 'null' }),
    java('q-java', { ...DOS_EN_JAVA, q: 'falla' }),
  ],
  'java-con-integer': [
    java('n-java', { ...CON_INTEGER, m: 'sin' }),
    java('m-java', { ...CON_INTEGER, m: 5 }),
    java('m-java', CON_INTEGER),
  ],

  'una-en-python': [
    python('p-python', { q: 'sin', enP: 'cero' }),
    python('q-python', { enP: 'cero' }),
    python('objeto-python', { enP: 'suelto' }),
    python('nueve'),
  ],
  'python-otra-particula': [
    python('q-python', DOS_EN_PYTHON),
    python('otra', { ...DOS_EN_PYTHON, enOtra: 'cero' }),
    python('q-python', { ...DOS_EN_PYTHON, enOtra: 'cero', q: 'otra' }),
    python('otra', { ...DOS_EN_PYTHON, enOtra: 'nueve', q: 'otra' }),
  ],
  'python-una-copia': [
    python('objeto-python', { ...DOS_EN_PYTHON, q: 'sin' }),
    python('otra', { ...DOS_EN_PYTHON, q: 'sin', enOtra: 'vacía' }),
    python('tres', { ...DOS_EN_PYTHON, q: 'otra', enOtra: 'cero' }),
    python('nueve', { ...DOS_EN_PYTHON, q: 'otra', enOtra: 'nueve' }),
  ],
  'quitar-los-nombres': [
    python('p-python'),
    python('objeto-python', { p: false }),
    python('q-python', { p: false, q: 'sin' }),
    python('tres', { p: false, q: 'sin', enP: null }),
  ],
  'un-numero-en-python': [
    python('n-python', { m: 'sin', seis: null }),
    python('cinco', { m: 'cinco', seis: null }),
    python('seis', { m: 'cinco' }),
    python('m-python'),
  ],
  'a-un-texto': [
    python('m-python', { m: 'cinco', seis: null }),
    python('seis', { m: 'cinco', seis: 'str seis' }),
    python('m-python', { seis: 'str seis' }),
  ],
  'el-cinco-forzado': [
    python('n-python', { m: 'sin', seis: null }),
    python('m-python', { m: 'cinco', seis: null }),
    python('cinco', { m: 'cinco', seis: null, cinco: 'int 6' }),
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const FONDO = 2.8;
const Z = { rotulo: -6.7, p: -3.7, q: -0.1, numeros: 4.5 } as const;
/** Todo lo que está atado se levanta a la vez, con sus cordeles. */
const SUBE: Mas = { aparte: [0, 0.6, 0], turno: 0.4 };
const GRIS = -0.7;

/** Lo mismo, metido en el grueso del tablero y sin letra. */
const guardado = (solido: Solido): Solido =>
  solido.forma === 'caja' || solido.forma === 'cilindro'
    ? {
        ...solido,
        en: [solido.en[0], 0.1, solido.en[2]],
        mide: [solido.mide[0], 0.1, solido.mide[2]],
        impresos: [],
        luz: 0,
        aparte: [0, 0, 0],
      }
    : solido;
const siEsta = (esta: boolean, solidos: readonly Solido[]): readonly Solido[] =>
  esta ? solidos : solidos.map(guardado);

const tablero = (
  id: string,
  dice: string,
  [x0, x1]: readonly [number, number],
  ancho: number,
): readonly Solido[] => [
  caja(`${id}-tablero`, id, [(x0 + x1) / 2, 0, -0.35], [x1 - x0, SUELO, 14.7], 'carton'),
  caja(`${id}-rotulo`, id, [x0 + 0.4 + ancho / 2, SUELO, Z.rotulo], [ancho, 0.35, 1.7], 'resina', {
    impresos: [letra(dice, 1.2, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
  }),
];

const LENGUETA = 1.5;
const PARED = 0.22;

/** Una caja con su nombre a la izquierda. Mientras no se declara, solo está su sitio. */
function variable(
  id: string,
  dice: string,
  [x0, z]: readonly [x0: number, z: number],
  ancho: number,
  { esta = true, mira }: { readonly esta?: boolean; readonly mira: string | undefined },
): readonly Solido[] {
  const x = x0 + LENGUETA + ancho / 2;
  const luz = mira === id ? 1 : 0;
  const alto = esta ? 0.9 : 0.03;
  const pared = (cual: string, en: readonly [number, number], mide: readonly [number, number]): Solido =>
    caja(`${id}-${cual}`, id, [en[0], SUELO, en[1]], [mide[0], alto, mide[1]], 'laca', { luz: luz * 0.6 });
  return [
    caja(`${id}-nombre`, id, [x0 + LENGUETA / 2, SUELO, z], [LENGUETA, esta ? 0.45 : 0.03, FONDO], 'papel', {
      tono: esta ? 0 : -0.3,
      impresos: esta ? [letra(dice, 1.4, [-0.14, 0])] : [],
      luz,
    }),
    caja(`${id}-fondo`, id, [x, SUELO, z], [ancho, 0.02, FONDO], 'laca'),
    pared('detras', [x, z - FONDO / 2 + PARED / 2], [ancho, PARED]),
    pared('delante', [x, z + FONDO / 2 - PARED / 2], [ancho, PARED]),
    pared('izquierda', [x - ancho / 2 + PARED / 2, z], [PARED, FONDO - 2 * PARED]),
    pared('derecha', [x + ancho / 2 - PARED / 2, z], [PARED, FONDO - 2 * PARED]),
  ];
}

const FICHA = { ancho: 2.75, alto: 0.6, fondo: 2.2 } as const;

/** Un valor escrito en una ficha. */
const valor = (
  id: string,
  pieza: string,
  en: V3,
  dice: string,
  luz: number,
  { ancho = FICHA.ancho, cuerpo = 1.2 }: { readonly ancho?: number; readonly cuerpo?: number } = {},
): Solido =>
  caja(id, pieza, en, [ancho, FICHA.alto, FICHA.fondo], 'papel', {
    impresos: [letra(dice, cuerpo)],
    luz,
    aparte: [0, 0.7, 0],
    turno: 0.5,
  });

/** Dentro de otra ficha, más pequeña y sin letra: de ahí sale al copiarla. */
const escondidoEn = (ficha: Solido): Solido =>
  ficha.forma === 'caja' ? { ...ficha, mide: [1, 0.3, 1], impresos: [], luz: 0 } : ficha;

/** De dónde sale un cordel. */
const nudo = (id: string, pieza: string, en: V3, esta: boolean, mas: Mas = {}): Solido => ({
  id,
  pieza,
  forma: 'cilindro',
  en,
  mide: esta ? [0.9, 0.3, 0.9] : [0.9, 0.02, 0.9],
  material: 'cobre',
  ...mas,
});

/** Dónde empieza cada caja de los números, y el centro de su hueco. */
const DE_NUMERO = 2.3;
function cajaDeNumero(x0: number, cual: 'n' | 'm'): { readonly desde: number; readonly centro: number } {
  const desde = x0 + (cual === 'n' ? 0 : LENGUETA + DE_NUMERO + 0.35);
  return { desde, centro: desde + LENGUETA + DE_NUMERO / 2 };
}

/** Las cajas de `n` y de `m`, con su número dentro. El de `m` sale del de `n`, y después le escriben otro encima. */
function losNumeros(
  lengua: 'c' | 'java',
  x0: number,
  m: 'sin' | Numero,
  { dentro = true, mira }: { readonly dentro?: boolean; readonly mira: string | undefined },
): readonly Solido[] {
  return (['n', 'm'] as const).flatMap((cual) => {
    const id = `${cual}-${lengua}`;
    const { desde, centro } = cajaDeNumero(x0, cual);
    const esta = cual === 'n' || m !== 'sin';
    const cuanto = cual === 'n' || m === 'sin' ? 5 : m;
    const en: V3 = [esta ? centro : cajaDeNumero(x0, 'n').centro, SUELO + 0.02, Z.numeros];
    const suyo = valor(`${id}-valor`, id, en, String(cuanto), mira === id ? 1 : 0, { ancho: 1.7 });
    return [
      ...variable(id, cual, [desde, Z.numeros], DE_NUMERO, { esta, mira }),
      ...siEsta(dentro, [esta ? suyo : escondidoEn(suyo)]),
    ];
  });
}

const X_C = -15.65;

function enC({ c: { q, enP, enQ, m }, mira }: Estado): readonly Solido[] {
  const ancho = 6.3;
  const medio = X_C + LENGUETA + ancho / 2;
  const enX = (campo: 0 | 1): number => medio + (campo - 0.5) * (FICHA.ancho + 0.1);
  const y = SUELO + 0.02;
  const luz = (id: string): number => (mira === id ? 1 : 0);
  /** Los dos números de `q` salen de los de `p`. Hasta entonces están metidos en ellos. */
  const deQ = (campo: 0 | 1, dice: string): Solido => {
    const copiado = q === 'copia';
    const suyo = valor(`q-c-${String(campo)}`, 'q-c', [enX(campo), y, copiado ? Z.q : Z.p], dice, luz('q-c'));
    return copiado ? suyo : escondidoEn(suyo);
  };
  const apunta = q === 'puntero';
  const cobre = apunta ? luz('q-c') || 0.15 : 0;
  return [
    ...tablero('c', 'C', [-16, -7.5], 2),
    ...variable('p-c', 'p', [X_C, Z.p], ancho, { mira }),
    valor('p-c-0', 'p-c', [enX(0), y, Z.p], `x ${String(enP)}`, luz('p-c')),
    valor('p-c-1', 'p-c', [enX(1), y, Z.p], 'v 3', luz('p-c')),
    ...variable('q-c', 'q', [X_C, Z.q], ancho, { esta: q !== 'sin', mira }),
    deQ(0, `x ${String(enQ)}`),
    deQ(1, 'v 3'),
    ...siEsta(apunta, [nudo('q-c-nudo', 'q-c', [medio, y, Z.q], true, { luz: cobre })]),
    ...flecha(
      'q-c-cordel',
      'q-c',
      [medio, SUELO + 0.3, Z.q],
      // La dirección de una estructura es la de su primer byte, y ahí empieza `x`.
      [enX(0) - FICHA.ancho / 2 + 0.15, SUELO + 0.9, Z.p + FONDO / 2 - PARED / 2],
      { tendida: apunta, arco: 0.7, radio: 0.13 },
      { luz: cobre },
    ),
    ...losNumeros('c', X_C, m, { mira }),
  ];
}

const X_JAVA = -6.75;

/** Las dos bandejas de Java. La segunda sale donde estarían los números. */
const EN_JAVA = { x: 0.3, ancho: 3.4, fondo: 5.6, z: (Z.p + Z.q) / 2, otra: 4.1 } as const;
const BORDE_EN_JAVA = EN_JAVA.x - EN_JAVA.ancho / 2 + 0.2;

function particulaDeJava(cual: 'objeto-java' | 'otra', equis: 0 | 9, encendida: boolean): readonly Solido[] {
  const id = cual === 'otra' ? 'objeto-java-otra' : cual;
  const z = cual === 'otra' ? EN_JAVA.otra : EN_JAVA.z;
  const luz = encendida ? 1 : 0;
  const campo = (nombre: 'x' | 'v', dice: string, lado: -1 | 1): Solido =>
    valor(
      `${id}-${nombre}`,
      'objeto-java',
      [EN_JAVA.x + 0.1, SUELO + 0.5, z + lado * 1.25],
      dice,
      nombre === 'x' ? luz : 0,
    );
  return [
    caja(id, 'objeto-java', [EN_JAVA.x, SUELO, z], [EN_JAVA.ancho, 0.5, EN_JAVA.fondo], 'oxido', {
      tono: GRIS,
      luz: luz * 0.4,
    }),
    campo('x', `x ${String(equis)}`, -1),
    campo('v', 'v 3', 1),
  ];
}

/** El objeto de un `Integer` y el cordel que lleva hasta él. Los dos se ponen en el sitio de la partícula. */
const INTEGER = { x: 0, ancho: 4.4, fondo: 3, cinco: -3.2, seis: 0.2 } as const;
function enSuObjeto(cual: 'n' | 'm', { numeros, m }: DeJava, mira: string | undefined): readonly Solido[] {
  const id = `${cual}-java`;
  const { centro } = cajaDeNumero(X_JAVA, cual);
  const fuera = numeros === 'Integer';
  const suyo = fuera && (cual === 'n' || m === 6);
  const ata = fuera && (cual === 'n' || m !== 'sin');
  const luz = mira === id ? 1 : 0.15;
  const encima = SUELO + 0.6;
  const hasta: V3 =
    cual === 'n'
      ? [INTEGER.x - INTEGER.ancho / 2 + 0.3, encima, INTEGER.cinco + 0.5]
      : [1.4, encima, (m === 6 ? INTEGER.seis : INTEGER.cinco) + INTEGER.fondo / 2 - 0.2];
  return [
    ...siEsta(suyo, [
      caja(
        `${id}-objeto`,
        id,
        [INTEGER.x, SUELO, cual === 'n' ? INTEGER.cinco : INTEGER.seis],
        [INTEGER.ancho, 0.6, INTEGER.fondo],
        'oxido',
        {
          tono: GRIS,
          luz: mira === id ? 0.6 : 0,
          impresos: [letra('Integer', 0.9, [0, -0.65]), letra(cual === 'n' ? '5' : '6', 1.2, [0, 0.55])],
        },
      ),
    ]),
    ...siEsta(ata, [nudo(`${id}-nudo`, id, [centro, SUELO + 0.02, Z.numeros], true, { luz })]),
    ...flecha(
      `${id}-cordel`,
      id,
      [centro, SUELO + 0.3, Z.numeros],
      hasta,
      { tendida: ata, arco: 1.6, radio: 0.13 },
      { luz: ata ? luz : 0 },
    ),
  ];
}

function enJava({ java, mira }: Estado): readonly Solido[] {
  const { q, enP, enOtra, numeros, m } = java;
  const ancho = 2.3;
  const x = X_JAVA + LENGUETA + ancho / 2;
  const hayParticula = numeros !== 'Integer';
  const laCaja = (cual: 'p' | 'q', lleva: 'nadie' | 'p' | 'otra'): readonly Solido[] => {
    const id = `${cual}-java`;
    const ata = lleva !== 'nadie';
    const luz = !ata ? 0 : mira === id || (mira === 'objeto-java' && cual === 'q') ? 1 : 0.15;
    const hasta: V3 = [
      BORDE_EN_JAVA,
      SUELO + 0.5,
      lleva === 'otra' ? EN_JAVA.otra - 0.75 : EN_JAVA.z + (cual === 'p' ? -0.75 : 0.75),
    ];
    return [
      ...siEsta(
        hayParticula,
        variable(id, cual, [X_JAVA, Z[cual]], ancho, { esta: cual === 'p' || q !== 'sin', mira }),
      ),
      ...siEsta(ata, [nudo(`${id}-nudo`, id, [x, SUELO + 0.02, Z[cual]], true, { luz })]),
      ...flecha(
        `${id}-cordel`,
        id,
        [x, SUELO + 0.3, Z[cual]],
        hasta,
        { tendida: ata, arco: 1.1, radio: 0.13 },
        { luz },
      ),
    ];
  };
  return [
    ...tablero('java', 'Java', [-7.1, 2.4], 4.4),
    ...laCaja('p', hayParticula ? 'p' : 'nadie'),
    ...laCaja('q', q === 'p' || q === 'otra' ? q : 'nadie'),
    ...siEsta(q === 'null' || q === 'falla', [
      valor('q-java-null', 'q-java', [x, SUELO + 0.02, Z.q], 'null', mira === 'q-java' ? 1 : 0, {
        ancho: 1.85,
        cuerpo: 0.75,
      }),
    ]),
    ...siEsta(q === 'falla', [
      caja('q-java-aviso', 'q-java', [-2.35, SUELO, 3.6], [9.1, 0.35, 2.2], 'papel', {
        impresos: [letra('NullPointerException', 0.75)],
        luz: 0.6,
      }),
    ]),
    ...siEsta(hayParticula, particulaDeJava('objeto-java', enP, mira === 'objeto-java')),
    ...siEsta(enOtra !== null, particulaDeJava('otra', enOtra ?? 0, mira === 'otra')),
    ...siEsta(numeros !== 'aún no', losNumeros('java', X_JAVA, m, { dentro: numeros === 'int', mira })),
    ...enSuObjeto('n', java, mira),
    ...enSuObjeto('m', java, mira),
  ];
}

/** Los nombres, a la izquierda, y los enteros, a la derecha. */
const NOMBRES = { x: 4.65, ancho: 2.9, nudo: 5.55, p: -4, q: -1, n: 2.7, m: 5.4 } as const;
const ENTEROS = { x: 13.6, ancho: 4, cero: -6.3, nueve: -3.7, tres: -1, cinco: 2.7, seis: 5.4 } as const;
/** La segunda partícula sale donde están los números. */
const BANDEJA = { x: 9, ancho: 3, fondo: 5.2, z: -2.5, otra: 3.7 } as const;
const BORDE_DEL_ENTERO = ENTEROS.x - ENTEROS.ancho / 2 + 0.25;

/** Una etiqueta con su nudo, y el cordel que lleva al objeto. */
function nombre(
  cual: 'p' | 'q' | 'n' | 'm',
  a: V3,
  { ata, luz, arco = 0.9 }: { readonly ata: boolean; readonly luz: number; readonly arco?: number },
): readonly Solido[] {
  const id = `${cual}-python`;
  const z = NOMBRES[cual];
  return [
    caja(`${id}-etiqueta`, id, [NOMBRES.x, SUELO, z], [NOMBRES.ancho, ata ? 0.25 : 0.03, 2], 'papel', {
      tono: ata ? 0 : -0.3,
      impresos: ata ? [letra(cual, 1.4, [-0.45, 0])] : [],
      luz,
      ...(ata && SUBE),
    }),
    nudo(`${id}-nudo`, id, [NOMBRES.nudo, SUELO + (ata ? 0.25 : 0), z], ata, {
      luz: ata ? Math.max(luz, 0.15) : 0,
      ...(ata && SUBE),
    }),
    ...flecha(
      `${id}-cordel`,
      id,
      [NOMBRES.nudo, SUELO + 0.45, z],
      a,
      { tendida: ata, arco, radio: 0.13 },
      { luz: ata ? Math.max(luz, 0.15) : 0, ...(ata && SUBE) },
    ),
  ];
}

const ALTO_DEL_ENTERO = 0.8;

function entero(
  id: string,
  pieza: string,
  z: number,
  dice: string,
  { luz = 0, esta = true, suelto = false }: { luz?: number; esta?: boolean; suelto?: boolean } = {},
): Solido {
  return caja(
    id,
    pieza,
    [ENTEROS.x, SUELO, z],
    [ENTEROS.ancho, esta ? ALTO_DEL_ENTERO : 0.03, 2.1],
    esta ? 'oxido' : 'carton',
    {
      tono: esta ? (suelto ? -0.35 : GRIS) : -0.3,
      // Un poco a la derecha, que por la izquierda entran los cordeles.
      impresos: esta ? [letra(dice, dice.length > 5 ? 0.75 : 1.1, [0.2, 0])] : [],
      luz,
      ...(esta && SUBE),
    },
  );
}

/** Una partícula con sus dos campos, que en Python también son nombres atados a un objeto. */
function particulaDePython(
  cual: 'objeto-python' | 'otra',
  campoX: Campo | 'vacía' | null,
  mira: string | undefined,
): readonly Solido[] {
  const id = cual === 'otra' ? 'objeto-python-otra' : cual;
  const z = cual === 'otra' ? BANDEJA.otra : BANDEJA.z;
  // Las dos pueden acabar en los mismos enteros, con sus cordeles uno al lado del otro.
  const lado = cual === 'otra' ? 0.5 : -0.2;
  const conCampos = campoX !== null && campoX !== 'vacía';
  const campo = (nombre: 'x' | 'v', entero: number, ata: boolean, luz: number): readonly Solido[] => {
    const suya = z + (nombre === 'x' ? -1.2 : 1.2);
    return [
      ...siEsta(conCampos, [
        caja(`${id}-${nombre}`, 'objeto-python', [BANDEJA.x, SUELO + 0.5, suya], [2.5, 0.35, 2], 'papel', {
          impresos: [letra(nombre, 1.3, [-0.5, 0])],
          luz,
          ...SUBE,
        }),
        nudo(`${id}-${nombre}-nudo`, 'objeto-python', [BANDEJA.x + 0.6, SUELO + 0.85, suya], true, {
          luz: Math.max(luz, 0.15),
          ...SUBE,
        }),
      ]),
      ...flecha(
        `${id}-${nombre}-cordel`,
        'objeto-python',
        [BANDEJA.x + 0.6, SUELO + 1.05, suya],
        [BORDE_DEL_ENTERO, SUELO + ALTO_DEL_ENTERO, entero + lado],
        { tendida: ata, arco: cual === 'otra' ? 1.7 : 0.9, radio: 0.13 },
        { luz: ata ? Math.max(luz, 0.15) : 0, ...(ata && SUBE) },
      ),
    ];
  };
  /** Se enciende el campo del que se habla. */
  const cambia = campoX === 'suelto' || (campoX === 'nueve' && (mira === 'nueve' || mira === cual)) ? 1 : 0;
  return [
    ...siEsta(campoX !== null, [
      caja(id, 'objeto-python', [BANDEJA.x, SUELO, z], [BANDEJA.ancho, 0.5, BANDEJA.fondo], 'oxido', {
        tono: GRIS,
        luz: mira === cual ? 0.7 : 0,
        ...SUBE,
      }),
    ]),
    ...campo(
      'x',
      campoX === 'nueve' ? ENTEROS.nueve : ENTEROS.cero,
      campoX === 'cero' || campoX === 'nueve',
      cambia,
    ),
    ...campo('v', ENTEROS.tres, conCampos, mira === 'tres' && cual === 'otra' ? 1 : 0),
  ];
}

function enPython({ python, mira }: Estado): readonly Solido[] {
  const { p, q, enP, enOtra, numeros, m, cinco, seis } = python;
  const alEntero = (z: number): V3 => [BORDE_DEL_ENTERO, SUELO + ALTO_DEL_ENTERO, z];
  const aLaBandeja = (z: number): V3 => [BANDEJA.x - BANDEJA.ancho / 2 + 0.15, SUELO + 0.5, z];
  const encendida = (id: string): number => (mira === id ? 1 : 0);
  const tieneAlgun = (campo: Campo): boolean => enP === campo || enOtra === campo;
  /** El 9 aparece al escribirlo, y ya no se va. */
  const hayNueve = enP === null || tieneAlgun('nueve') || tieneAlgun('suelto');
  /** Los cordeles que llegan al 5, cuando se habla de él. */
  const alCinco = mira === 'cinco' ? 0.6 : 0;
  return [
    ...tablero('python', 'Python', [2.8, 16], 6),
    ...nombre('p', aLaBandeja(BANDEJA.z - 0.8), { ata: p, luz: encendida('p-python') }),
    ...nombre('q', aLaBandeja(q === 'otra' ? BANDEJA.otra - 0.8 : BANDEJA.z + 0.8), {
      ata: q !== 'sin',
      luz: encendida('q-python'),
    }),
    ...particulaDePython('objeto-python', enP, mira),
    ...particulaDePython('otra', enOtra, mira),
    // El 0 sigue ahí cuando ya no lo tiene nadie de este programa.
    entero('cero', 'nueve', ENTEROS.cero, 'int 0', { suelto: !tieneAlgun('cero') }),
    entero('nueve', 'nueve', ENTEROS.nueve, 'int 9', {
      esta: hayNueve,
      suelto: !tieneAlgun('nueve'),
      luz: encendida('nueve'),
    }),
    entero('tres', 'tres', ENTEROS.tres, 'int 3', { suelto: enP === null, luz: encendida('tres') }),
    ...siEsta(numeros, [
      ...nombre('n', alEntero(ENTEROS.cinco - 0.35), {
        ata: numeros,
        luz: encendida('n-python') || alCinco,
        arco: 1.4,
      }),
      ...nombre('m', alEntero(m === 'cinco' ? ENTEROS.cinco + 0.55 : ENTEROS.seis), {
        ata: numeros && m !== 'sin',
        luz: encendida('m-python') || (m === 'cinco' ? alCinco : 0),
        arco: 1.4,
      }),
      entero('cinco', 'cinco', ENTEROS.cinco, cinco, { luz: encendida('cinco') }),
      entero('seis', 'seis', ENTEROS.seis, seis ?? '', { esta: seis !== null, luz: encendida('seis') }),
    ]),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [...enC(estado), ...enJava(estado), ...enPython(estado)];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
