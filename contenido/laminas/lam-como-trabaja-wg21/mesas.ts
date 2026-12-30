/**
 * Una carpeta que pasa de mesa en mesa. Las de atrás van en el orden en el que se visitan: la de quien propone, los grupos de
 * estudio, los dos que discuten si conviene, los dos que escriben el texto y la reunión entera. Delante se vuelve hacia la
 * izquierda por el borrador, los países que lo votan y los compiladores que lo siguen. En las mesas dobles, la de atrás es la
 * del lenguaje y la de delante, la de la biblioteca.
 *
 * Un voto es una lámina de su montón, así que se ve quién gana y por cuánto.
 */
import { caja, flecha, flechaConCodos, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Carpeta {
  /** Como lo escribe el comité: `P3668`. */
  readonly numero: string;
  /** Se empieza en la 0. Sin ella es un documento que no la lleva. */
  readonly version?: number;
  /** Lo que pide, en dos palabras. */
  readonly pide: string;
  readonly esta: Sitio;
}

export interface Votos {
  readonly en: 'ewg' | 'pleno';
  readonly si: number;
  readonly no: number;
}

export interface Compilador {
  /** Desde cuál la tiene. Sin ella, no la tiene ninguna. */
  readonly version?: number;
  readonly dice: string;
}

export interface Estado {
  readonly carpeta: Carpeta;
  /** Otro papel, si la idea va en dos, o el mismo, si lo miran dos grupos a la vez. */
  readonly otra?: Carpeta;
  readonly votos?: Votos;
  /** La edición que se está preparando. */
  readonly edicion: string;
  /** El grupo que la estudia, si no es ninguno de los tres que tienen mesa. */
  readonly estudia?: string;
  readonly clang?: Compilador;
  readonly gcc?: Compilador;
  /** Lo que han mandado los países. */
  readonly nota?: string;
  /** Los que dicen que sí y los que dicen que no. Los demás no han votado. */
  readonly paises?: Pick<Votos, 'si' | 'no'>;
  /** El camino por el que se ha llegado hasta aquí. */
  readonly por?: Camino;
  readonly mira: readonly string[];
}

const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.3 };
/** Lo que va encima de lo que sube. */
const ENCIMA: Mas = { aparte: [0, 2, 0], turno: 0.3 };
const luzDe = ({ mira }: Estado, pieza: string): number => (mira.includes(pieza) ? 1 : 0);

const ALTO = 0.3;
/** Lo que queda en la mesa de lo que todavía no está. */
const HUELLA = 0.04;
/** La letra más pequeña que se lee en un teléfono, y la de la carpeta, que se lee con la lámina entera. */
const CUERPO = 1.25;
const GRANDE = 1.47;
/** La cámara se acerca hasta que se lee el rótulo. Si fuera mayor, los nombres de las mesas se quedarían por debajo. */
const DE_ROTULO = 1.55;
/** Lo de atrás se ve más pequeño, así que lleva la letra algo mayor, y todos los nombres se leen a la vez. */
const cuerpoEn = (z: number): number => CUERPO + Math.max(0, -z) * 0.0225;

/** Las cinco zonas de atrás, de izquierda a derecha. */
const ZONAS = {
  papel: { x: -23.2, ancho: 9.2 },
  estudio: { x: -12.9, ancho: 9 },
  diseno: { x: -0.1, ancho: 14.4 },
  texto: { x: 13, ancho: 9.6 },
  pleno: { x: 23.5, ancho: 9.2 },
} as const;
const ATRAS = { z: -6.4, fondo: 12.2, rotulo: -11.5 } as const;
/** Dentro de una zona, las dos mesas, y dónde se deja la carpeta y se escribe el nombre en cada una. */
const MESA = { lenguaje: -7.85, biblioteca: -2.8, fondo: 4.9, carpeta: -0.55, nombre: 1.8 } as const;
/** Lo que levantan del suelo las mesas de los grupos. */
const SOBRE_LA_MESA = 0.5;

const CARPETA = { ancho: 8.9, fondo: 3.4, alto: 0.2 } as const;
const LIBRO = { x: 20.5, z: 4.85, ancho: 15.2, fondo: 7.3 } as const;
const LOS_COMPILADORES = { x: -18.1, z: 4.85, ancho: 19.4, fondo: 7.5 } as const;

/** Dónde se puede dejar la carpeta: el centro de su base. */
export const SITIOS = {
  origen: [ZONAS.papel.x, ALTO, MESA.lenguaje + MESA.carpeta],
  estudio: [ZONAS.estudio.x, ALTO, -2.25],
  ewg: [ZONAS.diseno.x - 2.6, SOBRE_LA_MESA, MESA.lenguaje + MESA.carpeta],
  lewg: [ZONAS.diseno.x - 2.6, SOBRE_LA_MESA, MESA.biblioteca + MESA.carpeta],
  cwg: [ZONAS.texto.x, SOBRE_LA_MESA, MESA.lenguaje + MESA.carpeta],
  lwg: [ZONAS.texto.x, SOBRE_LA_MESA, MESA.biblioteca + MESA.carpeta],
  pleno: [ZONAS.pleno.x, ALTO, MESA.lenguaje + MESA.carpeta],
  'pleno, al lado': [ZONAS.pleno.x, ALTO, -4.6],
  borrador: [LIBRO.x, 2.1, LIBRO.z + 1.6],
  compiladores: [LOS_COMPILADORES.x, ALTO, 6.75],
} as const satisfies Readonly<Record<string, V3>>;
export type Sitio = keyof typeof SITIOS;

/* Las zonas de atrás --------------------------------------------------------------------------------- */

/** El suelo de una zona y su rótulo, que sube tanto como la carpeta y así ella no lo tapa. */
const zona = (estado: Estado, id: keyof typeof ZONAS, dice: string, corrido = 0): readonly Solido[] => {
  const { x, ancho } = ZONAS[id];
  const luz = luzDe(estado, id);
  return [
    caja(`suelo-${id}`, id, [x, 0, ATRAS.z], [ancho, ALTO, ATRAS.fondo], 'carton', { luz: luz * 0.5 }),
    caja(`rotulo-${id}`, id, [x, ALTO, ATRAS.rotulo], [ancho - 0.4, 0.15, 1.9], 'carton', {
      ...ENCIMA,
      tono: 0.15,
      luz,
      impresos: [letra(dice, DE_ROTULO, [corrido, 0], { letra: 'interfaz' })],
    }),
  ];
};

const DE_ESTUDIO = [
  { id: 'sg1', nombre: 'SG1', tema: 'hilos', z: -9.35 },
  { id: 'sg7', nombre: 'SG7', tema: 'reflexión', z: -7.35 },
  { id: 'sg16', nombre: 'SG16', tema: 'Unicode', z: -5.35 },
] as const;

const MESAS = [
  { id: 'ewg', zona: 'diseno', nombre: 'EWG', carril: 'lenguaje' },
  { id: 'lewg', zona: 'diseno', nombre: 'LEWG', carril: 'biblioteca' },
  { id: 'cwg', zona: 'texto', nombre: 'CWG', carril: 'lenguaje' },
  { id: 'lwg', zona: 'texto', nombre: 'LWG', carril: 'biblioteca' },
] as const;

const lasMesas = (estado: Estado): readonly Solido[] => [
  ...zona(estado, 'papel', 'propuesta'),
  ...zona(estado, 'estudio', estado.estudia ?? 'estudio'),
  ...DE_ESTUDIO.map(({ id, nombre, tema, z }) =>
    caja(
      `mesa-${id}`,
      `estudio/${id}`,
      [ZONAS.estudio.x, ALTO, z],
      [8.6, SOBRE_LA_MESA - ALTO, 1.85],
      'papel',
      {
        ...SUBE,
        luz: luzDe(estado, `estudio/${id}`),
        impresos: [
          letra(nombre, cuerpoEn(z), [-2.6, 0]),
          letra(tema, cuerpoEn(z), [1.5, 0], { letra: 'interfaz' }),
        ],
      },
    ),
  ),
  ...zona(estado, 'diseno', '¿conviene?', -2.6),
  ...zona(estado, 'texto', 'el texto'),
  ...MESAS.map(({ id, zona: suya, nombre, carril }) => {
    const { x, ancho } = ZONAS[suya];
    // Los nombres van debajo de la carpeta, que en las de diseño está a la izquierda.
    const centro = suya === 'diseno' ? -2.6 : 0;
    const cuerpo = cuerpoEn(MESA[carril] + MESA.nombre);
    return caja(
      `mesa-${id}`,
      `${suya}/${id}`,
      [x, ALTO, MESA[carril]],
      [ancho - 0.3, SOBRE_LA_MESA - ALTO, MESA.fondo],
      'papel',
      {
        ...SUBE,
        luz: luzDe(estado, `${suya}/${id}`),
        impresos: [
          letra(nombre, cuerpo, [centro - 2.8, MESA.nombre]),
          letra(carril, cuerpo, [centro + 1.7, MESA.nombre], { letra: 'interfaz' }),
        ],
      },
    );
  }),
  ...zona(estado, 'pleno', 'el pleno'),
];

/* La carpeta ------------------------------------------------------------------------------------------ */

const HUECOS = [
  ['origen', 'papel'],
  ['estudio', 'estudio'],
  ['ewg', 'diseno/ewg'],
  ['lewg', 'diseno/lewg'],
  ['cwg', 'texto/cwg'],
  ['lwg', 'texto/lwg'],
  ['pleno', 'pleno'],
  ['borrador', 'borrador'],
  ['compiladores', 'compilador'],
] as const satisfies readonly (readonly [Sitio, string])[];
/** El hueco de la carpeta en cada sitio. El del borrador va encima de su tapa. */
const losHuecos: readonly Solido[] = HUECOS.map(([sitio, pieza]) =>
  caja(`hueco-${sitio}`, pieza, SITIOS[sitio], [CARPETA.ancho, HUELLA, CARPETA.fondo], 'papel', {
    ...SUBE,
    tono: -0.12,
  }),
);

/** La letra de lo que pide, tan grande como deje su tira. Una de código ocupa seis décimas de su cuerpo. */
const cuerpoDe = (pide: string): number => Math.min(1.42, 8.3 / (0.6 * pide.length));

/** Las piezas de una carpeta: la tapa, el número, la versión y lo que pide. */
function unaCarpeta(id: string, estado: Estado, { numero, version, pide, esta }: Carpeta): readonly Solido[] {
  const [x, y, z] = SITIOS[esta];
  const alto = y + CARPETA.alto;
  const deQue = luzDe(estado, 'papel');
  return [
    caja(id, 'papel', [x, y, z], [CARPETA.ancho, CARPETA.alto, CARPETA.fondo], 'laca', {
      ...SUBE,
      luz: deQue,
    }),
    caja(`${id}-numero`, 'papel/numero', [x - 1.65, alto, z - 0.8], [5.3, 0.12, 1.65], 'papel', {
      ...ENCIMA,
      luz: luzDe(estado, 'papel/numero'),
      impresos: [letra(numero, GRANDE)],
    }),
    caja(
      `${id}-version`,
      'papel/version',
      [x + 2.75, alto, z - 0.8],
      [3.1, version === undefined ? HUELLA : 0.12, 1.65],
      version === undefined ? 'papel' : 'oro',
      {
        ...ENCIMA,
        luz: luzDe(estado, 'papel/version'),
        impresos: version === undefined ? [] : [letra(`R${String(version)}`, GRANDE)],
      },
    ),
    caja(`${id}-pide`, 'papel', [x, alto, z + 0.85], [8.6, 0.1, 1.5], 'papel', {
      ...ENCIMA,
      luz: deQue * 0.6,
      impresos: [letra(pide, cuerpoDe(pide))],
    }),
  ];
}

/** Las de antes, en un montón que engorda. */
const POR_VERSION = 0.11;
function lasDeAntes(estado: Estado): Solido {
  const { version = 0 } = estado.carpeta;
  const dice = version === 0 ? '' : version === 1 ? 'R0' : `R0 a R${String(version - 1)}`;
  return caja(
    'las-de-antes',
    'papel/version',
    [ZONAS.papel.x, ALTO, -3.4],
    [7.6, version === 0 ? HUELLA : 0.2 + version * POR_VERSION, 3],
    'papel',
    {
      ...SUBE,
      tono: -0.1,
      luz: luzDe(estado, 'papel/version') * 0.6,
      impresos: dice === '' ? [] : [letra(dice, 1.35)],
    },
  );
}

const lasCarpetas = (estado: Estado): readonly Solido[] => [
  ...losHuecos,
  ...unaCarpeta('carpeta', estado, estado.carpeta),
  // Si la idea cabe en un papel, el segundo está debajo del primero, con lo mismo escrito.
  ...unaCarpeta('otra', estado, estado.otra ?? estado.carpeta).map((solido) =>
    estado.otra === undefined ? guardado(solido) : solido,
  ),
  lasDeAntes(estado),
];

/** Metido en la tapa de la carpeta, donde no se ve. */
const guardado = (solido: Solido): Solido => {
  const { impresos: _, ...liso } = solido;
  const [x, y, z] = liso.en;
  return {
    ...liso,
    en: [x, Math.min(y, SOBRE_LA_MESA), z],
    luz: 0,
    ...('mide' in liso && { mide: [1, HUELLA, 1] }),
  };
};

/* Los votos ------------------------------------------------------------------------------------------- */

const VOTACIONES = {
  ewg: {
    pieza: 'diseno/ewg',
    y: SOBRE_LA_MESA,
    alto: 2.2,
    z: MESA.lenguaje + MESA.carpeta,
    letrero: MESA.lenguaje + MESA.nombre,
    si: 3.1,
    no: 5.6,
    ancho: 2.3,
  },
  pleno: { pieza: 'pleno', y: ALTO, alto: 2.8, z: -3.4, letrero: -1.25, si: 21.3, no: 25.7, ancho: 3 },
} as const;
/** Lo que ocupa un voto, si son pocos. Si son muchos se aprietan, para que el montón no pase de lo que dice su sitio. */
const UN_VOTO = 0.28;

function losVotos(estado: Estado): readonly Solido[] {
  const { votos } = estado;
  return (['ewg', 'pleno'] as const).flatMap((donde) => {
    const { pieza, y, alto, z, letrero, ancho } = VOTACIONES[donde];
    const suyos = votos?.en === donde ? votos : undefined;
    const porVoto = Math.min(UN_VOTO, alto / Math.max(1, suyos?.si ?? 0, suyos?.no ?? 0));
    const { si, no } = VOTACIONES[donde];
    const enMedio = (si + no) / 2;
    const montones = (['si', 'no'] as const).flatMap((cual): readonly Solido[] => {
      const x = VOTACIONES[donde][cual];
      const cuantos = suyos?.[cual] ?? 0;
      const material = cual === 'si' ? 'laca' : 'aluminio';
      const luz = suyos === undefined ? 0 : luzDe(estado, pieza);
      return [
        {
          ...caja(
            `${donde}-${cual}`,
            pieza,
            [x, y, z],
            [ancho, cuantos === 0 ? HUELLA : porVoto * 0.72, 2.2],
            cuantos === 0 ? 'papel' : material,
            { ...SUBE, luz: luz * 0.5 },
          ),
          copias: { cuantas: [1, Math.max(1, cuantos), 1], paso: [0, porVoto, 0] },
        },
        caja(
          `${donde}-${cual}-cuantos`,
          pieza,
          [x, y + cuantos * porVoto, z],
          [ancho, suyos === undefined ? HUELLA : 0.12, 2.2],
          suyos === undefined ? 'papel' : material,
          { ...SUBE, luz, impresos: suyos === undefined ? [] : [letra(String(cuantos), GRANDE)] },
        ),
      ];
    });
    return [
      ...montones,
      caja(`${donde}-dice`, pieza, [enMedio, y, letrero], [no - si + ancho, HUELLA, 1.4], 'papel', {
        ...SUBE,
        impresos: [
          letra('sí', cuerpoEn(letrero), [si - enMedio, 0], { letra: 'interfaz' }),
          letra('no', cuerpoEn(letrero), [no - enMedio, 0], { letra: 'interfaz' }),
        ],
      }),
    ];
  });
}

/* Delante --------------------------------------------------------------------------------------------- */

function elBorrador(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'borrador');
  const { x, z, ancho, fondo } = LIBRO;
  return [
    caja('borrador-tapa-de-abajo', 'borrador', [x, 0, z], [ancho, 0.2, fondo], 'electrodo', SUBE),
    caja('borrador-hojas', 'borrador', [x, 0.2, z], [ancho - 0.4, 1.5, fondo - 0.4], 'papel', {
      ...SUBE,
      luz,
    }),
    caja('borrador-tapa', 'borrador', [x, 1.7, z], [ancho, 0.4, fondo], 'electrodo', {
      ...SUBE,
      luz,
      impresos: [letra('el borrador', GRANDE, [-2.6, -2.2], { letra: 'interfaz' })],
    }),
    caja('borrador-edicion', 'borrador', [x + 4.7, 2.1, z - 2.2], [4.9, 0.15, 1.8], 'oro', {
      ...SUBE,
      luz,
      impresos: [letra(estado.edicion, GRANDE)],
    }),
  ];
}

/**
 * Con la letra algo mayor que la de las mesas, la cámara se queda más lejos, y en un teléfono no se lee ninguna de las de atrás.
 * Un poco más cerca se leerían unas sí y otras no.
 */
const PAISES = { x: -0.6, z: 4.2, ancho: 13.4, fondo: 6.2, cuerpo: 1.31 } as const;
/** Quince, los que había cuando se votó C++20, en tres filas. */
const CADA_PAIS = [-0.9, 0.1, 1.1].flatMap((fila) =>
  [-4.8, -2.4, 0, 2.4, 4.8].map((x) => [x, fila] as const),
);
function losPaises(estado: Estado): readonly Solido[] {
  const { nota, paises } = estado;
  const luz = luzDe(estado, 'paises');
  const { x, z, ancho, fondo } = PAISES;
  const { si = 0, no = 0 } = paises ?? {};
  return [
    caja('suelo-paises', 'paises', [x, 0, z], [ancho, ALTO, fondo], 'carton', {
      ...SUBE,
      luz: luz * 0.5,
      impresos: [letra('los países', PAISES.cuerpo, [0, -2.4], { letra: 'interfaz' })],
    }),
    ...CADA_PAIS.map(([columna, fila], i) => {
      const haVotado = i < si + no;
      return caja(
        `pais-${String(i)}`,
        'paises',
        [x + columna, ALTO, z + fila],
        [1.7, haVotado ? 0.5 : 0.2, 0.7],
        // Sin luz: encendidos, el sí y el no saldrían del mismo color.
        haVotado ? (i < si ? 'laca' : 'aluminio') : 'papel',
        SUBE,
      );
    }),
    caja(
      'nota',
      'paises',
      [x, ALTO, z + 2.25],
      [11.6, nota === undefined ? HUELLA : 0.3, 1.5],
      nota === undefined ? 'papel' : 'oro',
      {
        ...SUBE,
        luz: nota === undefined ? 0 : luz,
        impresos: nota === undefined ? [] : [letra(nota, CUERPO)],
      },
    ),
  ];
}

const DE_CADA_UNO = [
  { id: 'clang', nombre: 'Clang', x: -4.8 },
  { id: 'gcc', nombre: 'GCC', x: 4.8 },
] as const;
function losCompiladores(estado: Estado): readonly Solido[] {
  const { x: centro, z, ancho, fondo } = LOS_COMPILADORES;
  return [
    caja('suelo-compiladores', 'compilador', [centro, 0, z], [ancho, ALTO, fondo], 'carton', {
      luz: luzDe(estado, 'compilador') * 0.5,
    }),
    ...DE_CADA_UNO.flatMap(({ id, nombre, x }) => {
      const pieza = `compilador/${id}`;
      const suyo = estado[id];
      const { version, dice = 'todavía no' } = suyo ?? {};
      const tiene = version !== undefined;
      const luz = Math.max(luzDe(estado, pieza), luzDe(estado, 'compilador'));
      return [
        caja(`compilador-${id}`, pieza, [centro + x, ALTO, z - 1.65], [9.3, 0.9, 3.8], 'plastico', {
          ...SUBE,
          luz: luz * 0.5,
        }),
        caja(`nombre-${id}`, pieza, [centro + x, ALTO + 0.9, z - 2.5], [8.8, 0.1, 1.7], 'papel', {
          ...SUBE,
          luz,
          impresos: [letra(tiene ? `${nombre} ${String(version)}` : nombre, CUERPO)],
        }),
        caja(
          `sabe-${id}`,
          pieza,
          [centro + x, ALTO + 0.9, z - 0.75],
          [8.8, tiene ? 0.3 : HUELLA, 1.6],
          tiene ? 'oro' : 'papel',
          {
            ...SUBE,
            luz: tiene ? luz : 0,
            impresos: [letra(dice, tiene ? 1.22 : 1.2, [0, 0], { letra: tiene ? 'codigo' : 'interfaz' })],
          },
        ),
      ];
    }),
  ];
}

/* Los caminos ----------------------------------------------------------------------------------------- */

/**
 * Siempre están tendidos: son el circuito, y brilla el que se acaba de recorrer. No son de ninguna pieza, porque la cámara se
 * alejaría hasta ver enteros los de la que se mira. El que se salta la mesa de estudio pasa por detrás de ella.
 */
const CAMINOS = {
  'a-estudio': [
    [-18.8, 0.5, -8.5],
    [-17.2, 0.5, -8.5],
  ],
  directa: [
    [-22, 0.4, -12.5],
    [-22, 0.4, -13.3],
    [-4, 0.4, -13.3],
    [-4, 0.5, -12.4],
  ],
  'de-estudio': [
    [-8.6, 0.6, -8.5],
    [-7, 0.7, -8.5],
  ],
  ewg: [
    [6.8, 0.7, -7.8],
    [8.5, 0.7, -7.8],
  ],
  lewg: [
    [6.8, 0.7, -2.8],
    [8.5, 0.7, -2.8],
  ],
  cwg: [
    [17.5, 0.7, -7.8],
    [19.1, 0.5, -7.8],
  ],
  lwg: [
    [17.5, 0.7, -2.8],
    [19.1, 0.5, -2.8],
  ],
  entra: [
    [23.5, 0.4, -0.5],
    [23.5, 2.2, 1.6],
  ],
  'a-votar': [
    [12.8, 1.2, 2.9],
    [6.2, 0.4, 2.9],
  ],
  comentarios: [
    [6.2, 0.4, 6.2],
    [12.8, 1.2, 6.2],
  ],
  'a-programar': [
    [12.8, 0.9, 8.1],
    [-8.3, 0.4, 8.1],
  ],
  'a-probar': [
    [-6.5, 0.4, -0.3],
    [-8.9, 0.6, 1.6],
  ],
} as const satisfies Readonly<Record<string, readonly [V3, V3, ...V3[]]>>;
export type Camino = keyof typeof CAMINOS;

const losCaminos = ({ por }: Estado): readonly Solido[] =>
  Object.entries(CAMINOS).flatMap(([id, puntos]) => {
    const [de, a, ...codos] = puntos;
    const luz = { luz: id === por ? 1 : 0 };
    return codos.length === 0
      ? flecha(`camino-${id}`, null, de, a, { radio: 0.13, arco: 0.25 }, luz)
      : flechaConCodos(`camino-${id}`, null, puntos, { radio: 0.13 }, luz);
  });

export const laMesaEntera = (estado: Estado): readonly Solido[] => [
  ...lasMesas(estado),
  ...losVotos(estado),
  ...elBorrador(estado),
  ...losPaises(estado),
  ...losCompiladores(estado),
  ...losCaminos(estado),
  ...lasCarpetas(estado),
];
