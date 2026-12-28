/**
 * Cuatro dudas, una por bandeja, y las cinco cosas que se hacen con cada una, de izquierda a derecha. Lo que se esperaba es
 * una nota, y las cuatro notas estaban mal. Quien manda es un libro cerrado, menos en dos: en la tercera manda el propio
 * programa, y en la última el libro está abierto y en blanco.
 *
 * Por el borde de atrás va quién contesta. Por el de delante, lo que se ha mirado. Los dos acaban en lo que queda.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const DUDAS = ['media', 'hueco', 'salto', 'visita'] as const;
type Duda = (typeof DUDAS)[number];
const FASES = ['pregunta', 'espera', 'manda', 'mira', 'queda'] as const;
type Fase = (typeof FASES)[number];
type Paso = `${Duda}/${Fase}`;

export interface Estado {
  readonly habla?: Paso;
  /** Lo que todavía no se ha hecho. */
  readonly sin: readonly Paso[];
}
export const REPOSO: Estado = { sin: [] };
/** Las cinco cosas en el orden en que se cuentan, y en cada paso faltan las de después. */
const poco = (duda: Duda, orden: readonly Fase[]): readonly Estado[] =>
  orden.map((fase, i) => ({
    habla: `${duda}/${fase}`,
    sin: orden.slice(i + 1).map((otra): Paso => `${duda}/${otra}`),
  }));
export const estadoDelPaso = pasosDe<Estado>({
  'la-que-se-lee': poco('media', FASES),
  'la-que-hay-que-vigilar': poco('salto', FASES),
  'la-que-hay-que-reducir': poco('visita', ['pregunta', 'espera', 'mira', 'manda', 'queda']),
  'quien-contesta': DUDAS.map((duda) => ({ ...REPOSO, habla: `${duda}/manda` })),
}) satisfies EstadoDelPaso<Estado>;

/* — Dónde va cada cosa ——————————————————————————————————————————————————————————— */

const SUELO = 0.4;
const CUERPO = 1.36;
const RENGLON = 1.42;
const HONDO = 4.15;
const ENTRE = 0.4;
const DETRAS = -10.2;
const zDe = (duda: Duda): number => DETRAS + 2.3 + HONDO / 2 + DUDAS.indexOf(duda) * (HONDO + 0.45);

const COLUMNAS = [
  { id: 'duda', rotulo: 'la duda', ancho: 8 },
  { id: 'pregunta', rotulo: 'se pregunta', ancho: 8.2 },
  { id: 'espera', rotulo: 'se espera', ancho: 6.6 },
  { id: 'manda', rotulo: 'manda', ancho: 8.6 },
  { id: 'mira', rotulo: 'se mira', ancho: 8.8 },
  { id: 'queda', rotulo: 'queda', ancho: 8.8 },
] as const;
type Columna = (typeof COLUMNAS)[number]['id'];
const ANCHO = COLUMNAS.reduce((suma, { ancho }) => suma + ancho, 0) + ENTRE * (COLUMNAS.length - 1);
function columna(cual: Columna): { readonly x: number; readonly ancho: number } {
  let desde = -ANCHO / 2;
  for (const { id, ancho } of COLUMNAS) {
    if (id === cual) return { x: desde + ancho / 2, ancho };
    desde += ancho + ENTRE;
  }
  return { x: 0, ancho: 0 };
}

/* — Las formas ——————————————————————————————————————————————————————————————————— */

type Letra = 'codigo' | 'interfaz';
const renglones = (textos: readonly string[], cual: Letra, x = 0): Mas => ({
  impresos: textos.flatMap((texto, i) =>
    texto === '' ? [] : [letra(texto, CUERPO, [x, (i - (textos.length - 1) / 2) * RENGLON], { letra: cual })],
  ),
});
const ALTO_DE_FICHA = 2 * RENGLON + 0.3;

/** Lo que uno cree antes de mirar: una nota con la esquina doblada. */
function nota(
  pieza: string,
  [x, y, z]: V3,
  ancho: number,
  textos: readonly string[],
  cual: Letra,
  mas: Mas,
): Solido {
  const [m, f, q] = [ancho / 2, ALTO_DE_FICHA / 2, 0.75];
  return {
    id: pieza,
    pieza,
    forma: 'hoja',
    en: [x, y, z],
    grosor: 0.16,
    material: 'papel',
    ...mas,
    tono: -0.22,
    hoja: {
      contorno: [
        [-m, -f],
        [m - q, -f],
        [m, -f + q],
        [m, f],
        [-m, f],
      ],
      ...renglones(textos, cual),
    },
  };
}

/** Un libro cerrado: las hojas y la tapa, con su nombre. */
function tomo(pieza: string, [x, y, z]: V3, ancho: number, dice: string, mas: Mas): readonly Solido[] {
  const fondo = ALTO_DE_FICHA - 0.2;
  return [
    caja(`${pieza}/hojas`, pieza, [x + 0.08, y, z], [ancho - 0.35, 0.8, fondo - 0.25], 'papel', {
      ...mas,
      tono: -0.12,
    }),
    caja(pieza, pieza, [x, y + 0.8, z], [ancho, 0.16, fondo], 'carton', {
      ...mas,
      tono: 0.5,
      ...renglones([dice], 'interfaz'),
    }),
  ];
}

/** El mismo libro, abierto. No hay nada escrito. */
function enBlanco(pieza: string, [x, y, z]: V3, ancho: number, mas: Mas): readonly Solido[] {
  const fondo = ALTO_DE_FICHA - 0.2;
  const pagina = ancho / 2 - 0.12;
  return [
    caja(`${pieza}/tapas`, pieza, [x, y, z], [ancho, 0.14, fondo], 'carton', { ...mas, tono: 0.5 }),
    ...([-1, 1] as const).map((lado) =>
      caja(
        `${pieza}/pagina-${lado === 1 ? 'derecha' : 'izquierda'}`,
        pieza,
        [x + lado * (pagina / 2 + 0.04), y + 0.14, z],
        [pagina, 0.34, fondo - 0.25],
        'papel',
        mas,
      ),
    ),
  ];
}

/* — Lo que hay en cada una ————————————————————————————————————————————————————————— */

const PREGUNTAN: Readonly<Record<Duda, readonly [string, string]>> = {
  media: ['media(', '200, 100)'],
  hueco: ['25 + ?', '= 28'],
  salto: ['sigo->x', '= 92'],
  visita: ['-O0: 0', '-O2: 1'],
};
const DICEN: Readonly<Record<Duda, readonly [string, string]>> = {
  media: ['esto', 'desborda'],
  hueco: ['sobran', 'tres bytes'],
  salto: ['se ha', 'movido sola'],
  visita: ['Clang', 'está roto'],
};
const ESPERAN: Readonly<Record<Duda, { readonly dice: readonly string[]; readonly letra: Letra }>> = {
  media: { dice: ['22'], letra: 'codigo' },
  hueco: { dice: ['25'], letra: 'codigo' },
  salto: { dice: ['avanza'], letra: 'codigo' },
  visita: { dice: ['un fallo', 'de Clang'], letra: 'interfaz' },
};
/** La respuesta, y hasta dónde vale. */
const QUEDAN: Readonly<Record<Duda, readonly [respuesta: string, vale: string]>> = {
  media: ['150', 'en todo C'],
  hueco: ['28', 'con esta ABI'],
  salto: ['es la 3', 'en ese sitio'],
  visita: ['INT_MAX', 'sin definir'],
};

/** Por dónde va la partícula al acabar cada paso (`investigar-una-duda/salto`). */
const PASOS = [21, 22, 92, 93, 94] as const;
/** Los 28 bytes de una partícula. `viva` es el 20, y detrás van los tres que sobran. */
const BYTES = { total: 28, viva: 20, hueco: [21, 22, 23] } as const;

type EnSuSitio = (pieza: Paso, en: V3, ancho: number, mas: Mas) => readonly Solido[];

const MANDAN: Readonly<Record<Duda, EnSuSitio>> = {
  media: (pieza, en, ancho, mas) => tomo(pieza, en, ancho - 0.6, 'la norma', mas),
  hueco: (pieza, en, ancho, mas) => tomo(pieza, en, ancho - 0.6, 'la ABI', mas),
  // Lo que ha escrito el programa: una barra por paso.
  salto: (pieza, [x, y, z], ancho, mas) => {
    const paso = (ancho - 0.3) / PASOS.length;
    return PASOS.map((vale, i) =>
      caja(
        `paso-${String(i + 1)}`,
        pieza,
        [x + (i - 2) * paso, y, z + 0.4],
        [paso - 0.1, vale / 115, 1.7],
        'papel',
        { ...mas, impresos: [letra(String(vale), 1.3)] },
      ),
    );
  },
  visita: (pieza, en, ancho, mas) => enBlanco(pieza, en, ancho - 0.4, mas),
};

const MIRAN: Readonly<Record<Duda, EnSuSitio>> = {
  // El árbol de Clang, con las dos conversiones que no están escritas.
  media: (pieza, [x, y, z], ancho, mas) => [
    {
      id: 'suma',
      pieza,
      forma: 'cilindro',
      en: [x, y, z - 0.85],
      mide: [1.5, 0.4, 1.5],
      material: 'papel',
      ...mas,
      impresos: [letra('+', CUERPO)],
    },
    ...(['a', 'b'] as const).flatMap((cual, i): readonly Solido[] => {
      const lado = i === 0 ? -1 : 1;
      return [
        caja(
          `convierte-${cual}`,
          pieza,
          [x + (lado * ancho) / 4, y, z + 0.8],
          [ancho / 2 - 0.25, 0.4, 1.6],
          'papel',
          {
            ...mas,
            ...renglones([`int ${cual}`], 'codigo'),
          },
        ),
        ...flecha(
          `rama-${cual}`,
          pieza,
          [x + lado * 0.8, y + 0.25, z - 0.85],
          [x + (lado * ancho) / 4, y + 0.4, z + 0.1],
          { arco: 0.25, radio: 0.07 },
          { luz: mas.luz ?? 0 },
        ),
      ];
    }),
  ],
  // Lo que enseña pahole: los tres de detrás de `viva` están vacíos.
  hueco: (pieza, [x, y, z], ancho, mas) => {
    const uno = (ancho - 0.3) / BYTES.total;
    const deByte = (i: number): number => x + (i - (BYTES.total - 1) / 2) * uno;
    const vacios: readonly number[] = BYTES.hueco;
    return [
      caja('particula', pieza, [x, y, z - 0.55], [ancho - 0.1, 0.12, 1.8], 'carton', { ...mas, tono: -0.35 }),
      ...Array.from({ length: BYTES.total }, (_, i) => i)
        .filter((i) => !vacios.includes(i))
        .map((i) =>
          caja(
            `byte-${String(i)}`,
            pieza,
            [deByte(i), y + 0.12, z - 0.55],
            [uno - (i % 4 === 3 ? 0.09 : 0.03), i === BYTES.viva ? 0.8 : 0.45, 1.5],
            'papel',
            { ...mas, tono: Math.floor(i / 4) % 2 === 0 ? 0 : -0.14 },
          ),
        ),
      caja('es-viva', pieza, [deByte(BYTES.viva) + 0.1, y, z + 1.1], [3.4, 0.02, 1.4], 'carton', {
        ...mas,
        ...renglones(['viva'], 'codigo'),
      }),
    ];
  },
  // Las cuatro casillas de `mundo` cuando para gdb: `quita` ha copiado la 3 encima de la 2.
  salto: (pieza, [x, y, z], ancho, mas) => {
    const paso = (ancho - 0.2) / 4;
    const casilla = (i: number): number => x + (i - 1.5) * paso;
    return [
      ...['0', '1', '3', ''].map((dice, i) =>
        caja(`casilla-${String(i)}`, pieza, [casilla(i), y, z - 0.7], [paso - 0.12, 0.4, 1.7], 'papel', {
          ...mas,
          luz: (mas.luz ?? 0) * (i === 2 ? 1 : 0.35),
          tono: dice === '' ? -0.4 : 0,
          ...renglones([dice], 'codigo'),
        }),
      ),
      ...flecha(
        'copia',
        pieza,
        [casilla(3), y + 0.4, z - 0.9],
        [casilla(2) + 0.55, y + 0.4, z - 1.1],
        { arco: 0.7, radio: 0.08 },
        { luz: mas.luz ?? 0 },
      ),
      caja('es-quita', pieza, [casilla(2), y, z + 0.95], [4.7, 0.3, 1.5], 'papel', {
        ...mas,
        tono: -0.12,
        ...renglones(['quita'], 'codigo'),
      }),
    ];
  },
  // Del programa de treinta líneas a la única que se desborda.
  visita: (pieza, [x, y, z], ancho, mas) => {
    const hoja = ancho / 2 - 0.7;
    const [izquierda, derecha] = [x - ancho / 2 + hoja / 2 + 0.05, x + ancho / 2 - hoja / 2 - 0.05];
    const LARGAS = [2.6, 1.6, 2.9, 1.2, 2.2, 2.7, 1.8, 2.4, 1.4, 2.8] as const;
    return [
      ...[izquierda, derecha].map((donde, i) =>
        caja(`programa-${String(i)}`, pieza, [donde, y, z], [hoja, 0.16, ALTO_DE_FICHA], 'papel', mas),
      ),
      ...LARGAS.map((largo, i) =>
        caja(
          `linea-${String(i)}`,
          pieza,
          [izquierda - hoja / 2 + 0.3 + largo / 2, y + 0.16, z + (i - 4.5) * 0.28],
          [largo, 0.06, 0.13],
          'carton',
          { ...mas, tono: -0.45 },
        ),
      ),
      ...([-0.55, 0, 0.55] as const).map((corre, i) =>
        caja(
          `queda-linea-${String(i)}`,
          pieza,
          [derecha + (i === 1 ? 0.2 : -0.35), y + 0.16, z + corre],
          [i === 1 ? 2.6 : 2, i === 1 ? 0.26 : 0.06, i === 1 ? 0.34 : 0.13],
          'carton',
          { ...mas, tono: i === 1 ? -0.7 : -0.45 },
        ),
      ),
      ...flecha(
        'reduce',
        pieza,
        [izquierda + hoja / 2, y + 0.25, z],
        [derecha - hoja / 2 - 0.05, y + 0.25, z],
        { arco: 0.3, radio: 0.09 },
        { luz: mas.luz ?? 0 },
      ),
    ];
  },
};

/* — Lo que une a cada una con la siguiente ————————————————————————————————————————————— */

const BORDE = 1.83;
const LLEVAN: readonly (readonly [de: Fase, a: Fase, lado: -1 | 1])[] = [
  ['pregunta', 'espera', 1],
  ['espera', 'mira', 1],
  ['mira', 'queda', 1],
  ['pregunta', 'manda', -1],
  ['manda', 'queda', -1],
];
const hilos = (duda: Duda, { habla, sin }: Estado): readonly Solido[] =>
  LLEVAN.flatMap(([de, a, lado]) => {
    if (sin.includes(`${duda}/${de}`) || sin.includes(`${duda}/${a}`)) return [];
    const [sale, llega] = [columna(de), columna(a)];
    const luce = habla === `${duda}/${a}`;
    const z = zDe(duda) + lado * BORDE;
    return flecha(
      `${duda}/${de}-${a}`,
      `${duda}/${a}`,
      [sale.x + sale.ancho / 2 - 1.1, SUELO + 0.15, z],
      [llega.x - llega.ancho / 2 + 1.1, SUELO + 0.15, z],
      { arco: 0.12, radio: luce ? 0.12 : 0.07 },
      { luz: luce ? 1 : 0 },
    );
  });

function bandeja(duda: Duda, estado: Estado): readonly Solido[] {
  const { habla, sin } = estado;
  const z = zDe(duda);
  const hay = (fase: Fase): boolean => !sin.includes(`${duda}/${fase}`);
  const mas = (fase: Fase): Mas => ({
    aparte: [0, 0.8, 1],
    turno: 0.2 + FASES.indexOf(fase) * 0.1,
    luz: habla === `${duda}/${fase}` ? 1 : 0,
  });
  const [laDuda, pregunta, espera, manda, mira, queda] = [
    columna('duda'),
    columna('pregunta'),
    columna('espera'),
    columna('manda'),
    columna('mira'),
    columna('queda'),
  ];
  return [
    caja(`bandeja-${duda}`, duda, [0, 0, z], [ANCHO + 0.7, SUELO, HONDO], 'carton'),
    caja(`dice-${duda}`, duda, [laDuda.x, SUELO, z], [laDuda.ancho, 0.3, ALTO_DE_FICHA], 'carton', {
      tono: 0.55,
      aparte: [0, 0.8, 1],
      ...renglones(DICEN[duda], 'interfaz'),
    }),
    ...(hay('pregunta')
      ? [
          caja(
            `${duda}/pregunta`,
            `${duda}/pregunta`,
            [pregunta.x, SUELO, z],
            [pregunta.ancho, 0.45, ALTO_DE_FICHA],
            'papel',
            { ...mas('pregunta'), ...renglones(PREGUNTAN[duda], 'codigo') },
          ),
        ]
      : []),
    ...(hay('espera')
      ? [
          nota(
            `${duda}/espera`,
            [espera.x, SUELO, z],
            espera.ancho - 0.4,
            ESPERAN[duda].dice,
            ESPERAN[duda].letra,
            mas('espera'),
          ),
        ]
      : []),
    ...(hay('manda') ? MANDAN[duda](`${duda}/manda`, [manda.x, SUELO, z], manda.ancho, mas('manda')) : []),
    ...(hay('mira') ? MIRAN[duda](`${duda}/mira`, [mira.x, SUELO, z], mira.ancho, mas('mira')) : []),
    ...(hay('queda')
      ? [
          caja(
            `${duda}/queda`,
            `${duda}/queda`,
            [queda.x, SUELO, z],
            [queda.ancho, 0.8, ALTO_DE_FICHA],
            'papel',
            { ...mas('queda'), ...renglones(QUEDAN[duda], 'interfaz') },
          ),
        ]
      : []),
    ...hilos(duda, estado),
  ];
}

const cabecera = (): readonly Solido[] => [
  caja('cabecera', null, [0, 0, DETRAS + 0.95], [ANCHO + 0.7, SUELO, 1.9], 'carton', {
    tono: 0.3,
    impresos: COLUMNAS.map(({ id, rotulo }) =>
      letra(rotulo, 1.42, [columna(id).x, 0], { letra: 'interfaz' }),
    ),
  }),
];

const todos = (estado: Estado): readonly Solido[] => [
  ...cabecera(),
  ...DUDAS.flatMap((duda) => bandeja(duda, estado)),
];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -2, altura: 57 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
