/**
 * Una caja dentro de otra, cortadas por delante, como unas gradas. Arriba, al fondo, está quien llama; abajo, en el
 * centro, lo que quería. Un hilo baja con lo que entra y otro sube con lo que se devuelve. En cada capa se lee su nombre
 * y, al lado, lo que hace con esta llamada. Si se quita, queda el cartón, y se ve en qué acaba la llamada sin ella.
 *
 * Los programas son los del capítulo, con sus nombres. Lo que queda al optimizar es lo que escriben Clang 21.1 y GCC 15.2
 * con `-O2` para una función que recibe `Persona& ana` y solo hace esa llamada. Los 32 bytes son los del nombre, que va
 * delante de la edad.
 */
import { PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** De fuera adentro. */
const CAPAS = [
  { id: 'variadica', nombre: 'typename... Args' },
  { id: 'requisito', nombre: 'requires' },
  { id: 'reenvio', nombre: '&& std::forward' },
  { id: 'invoke', nombre: 'std::invoke' },
  { id: 'constexpr', nombre: 'constexpr' },
  { id: 'promesa', nombre: 'noexcept(…)' },
  { id: 'vuelta', nombre: 'decltype(auto)' },
] as const;
type Capa = (typeof CAPAS)[number]['id'];

export interface Estado {
  /** Por dónde va la llamada, desde quien la hace hasta lo que queda de ella al optimizar. */
  readonly van: number;
  /** La capa que se ha quitado. */
  readonly sin?: Capa;
  readonly mira?: string;
}

const [LLEGA, CUENTA, PREGUNTA, REENVIA, INVOCA, DENTRO, VUELVE, QUEDA] = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const quitada = (sin: Capa): Estado => ({ van: VUELVE, sin, mira: `capas/${sin}` });
export const REPOSO: Estado = { van: VUELVE };
export const estadoDelPaso = pasosDe<Estado>({
  'de-fuera-adentro': [
    { van: LLEGA, mira: 'llega' },
    { van: CUENTA, mira: 'capas/variadica' },
    { van: PREGUNTA, mira: 'capas/requisito' },
    { van: REENVIA, mira: 'capas/reenvio' },
    { van: INVOCA, mira: 'capas/invoke' },
    { van: DENTRO, mira: 'dentro' },
    { van: VUELVE, mira: 'capas/vuelta' },
    { van: QUEDA, mira: 'queda' },
  ],
  'lo-que-se-pierde': [
    quitada('variadica'),
    quitada('reenvio'),
    quitada('vuelta'),
    quitada('invoke'),
    quitada('requisito'),
    quitada('promesa'),
    quitada('constexpr'),
  ],
}) satisfies EstadoDelPaso<Estado>;

/* Lo que se llama, y lo que pasa ------------------------------------------------------------------- */

interface Programa {
  /** Lo que escribe quien llama. */
  readonly renglon: string;
  /** El trozo que baja por las capas. */
  readonly baja: string;
  /** Lo que se llama y, si es un dato, lo que vale. */
  readonly dentro: readonly [que: string, vale?: string];
}

const LA_EDAD: Programa = {
  renglon: 'invocar(&Persona::edad, ana) = 32',
  baja: 'ana',
  dentro: ['ana.edad', '31'],
};

interface Perdida extends Programa {
  /** Lo que se ve en el sitio de la capa, y lo que contesta el compilador. */
  readonly enSuSitio: string;
  readonly contesta?: string;
  /** Hasta dónde baja la llamada. */
  readonly llega: Capa | 'dentro';
}

/** Para cada capa, un programa que nota su falta. */
const SIN: Readonly<Record<Capa, Perdida>> = {
  variadica: {
    renglon: 'invocar(sumar, 2, 3)',
    baja: '2',
    dentro: ['sumar(2, 3)'],
    enSuSitio: '2',
    contesta: 'no compila',
    llega: 'variadica',
  },
  requisito: {
    renglon: 'invocar(doble, "siete")',
    baja: 'siete',
    dentro: ['doble(int)'],
    enSuSitio: 'nadie mira',
    llega: 'invoke',
  },
  reenvio: {
    renglon: 'invocar(subir, nota)',
    baja: 'nota',
    dentro: ['nota: 7'],
    enSuSitio: 'copia: 8',
    llega: 'reenvio',
  },
  invoke: { ...LA_EDAD, enSuSitio: 'f(ana)', contesta: 'no compila', llega: 'invoke' },
  constexpr: {
    renglon: 'static_assert(invocar(cuadrado, 4) == 16)',
    baja: '4',
    dentro: ['cuadrado(4)', '16'],
    enSuSitio: 'al ejecutar',
    contesta: 'no compila',
    llega: 'dentro',
  },
  promesa: {
    renglon: 'noexcept(invocar(seguro, 1))',
    baja: '1',
    dentro: ['seguro(1)', 'noexcept'],
    enSuSitio: 'no lo dice',
    contesta: 'false',
    llega: 'dentro',
  },
  vuelta: { ...LA_EDAD, enSuSitio: 'copia: 31', contesta: 'no compila', llega: 'dentro' },
};

/** Lo que no es código. */
const EN_PALABRAS: ReadonlySet<string> = new Set([
  'se puede',
  'nadie mira',
  'al compilar',
  'al ejecutar',
  'no lo dice',
  'no compila',
]);
const enQueLetra = (texto: string): 'interfaz' | 'codigo' => (EN_PALABRAS.has(texto) ? 'interfaz' : 'codigo');

/* Las gradas --------------------------------------------------------------------------------------- */

/** El sitio de quien llama, que es la grada más alta. Las capas van detrás, de la 1 a la 7. */
const QUIEN_LLAMA = 0;
const GRADAS = CAPAS.length + 1;
const FONDO = 2.2;
const BAJA = 0.5;
const GROSOR = 0.45;
/** Lo que queda en el sitio de una capa que no está. */
const HUELLA = 0.05;
const BRAZO = 0.62;
const JUNTA = 0.06;
const FONDO_DEL_CENTRO = 4;
const SUELO = 0.3;

const zDe = (grada: number): number => (grada - 4.4) * FONDO;
const CENTRO_EN_Z = zDe(GRADAS - 0.5) + FONDO_DEL_CENTRO / 2;
const DELANTE = CENTRO_EN_Z + FONDO_DEL_CENTRO / 2;
/** Hasta dónde llega el cartón de cada una, y encima va su capa. */
const altoDe = (grada: number): number => (GRADAS - grada) * BAJA;
const mitadDe = (grada: number): number => 24 - grada * BRAZO;
/** Cuanto más lejos, más grande la letra. */
const cuerpoDe = (grada: number): number => 1.47 - 0.028 * grada;
const gradaDe = (capa: Capa): number => CAPAS.findIndex(({ id }) => id === capa) + 1;

interface Trozo {
  readonly id: string;
  readonly pieza: string;
  readonly grada: number;
  readonly y: number;
  readonly alto: number;
  readonly material: Material;
}

/** Tres lados de una caja: el de detrás, que es donde se escribe, y los dos que llegan hasta delante. */
function tresLados(
  { id, pieza, grada, y, alto, material }: Trozo,
  impresos: readonly Impreso[],
  mas: Mas,
): readonly Solido[] {
  const mitad = mitadDe(grada) - JUNTA / 2;
  const empieza = zDe(grada) + FONDO / 2;
  const largo = DELANTE - empieza;
  const lado = (cual: string, x: number): Solido =>
    caja(
      `${id}-${cual}`,
      pieza,
      [x, y, empieza + largo / 2],
      [BRAZO - JUNTA, alto, largo - JUNTA],
      material,
      mas,
    );
  return [
    caja(id, pieza, [0, y, zDe(grada)], [2 * mitad, alto, FONDO - JUNTA], material, { impresos, ...mas }),
    lado('izquierda', -mitad + (BRAZO - JUNTA) / 2),
    lado('derecha', mitad - (BRAZO - JUNTA) / 2),
  ];
}

const LAS_GRADAS = Array.from({ length: GRADAS }, (_, grada) =>
  tresLados(
    {
      id: `grada-${String(grada)}`,
      pieza: grada === QUIEN_LLAMA ? 'llega' : 'capas',
      grada,
      y: 0,
      alto: altoDe(grada),
      material: 'carton',
    },
    [],
    {},
  ),
).flat();

/** Lo que avanza la letra de código en cada carácter, en veces su cuerpo. */
const AVANCE = 0.6 * PARTE_DE_LETRA;
const largoDe = (texto: string, cuerpo: number): number => Array.from(texto).length * AVANCE * cuerpo;
/** Un renglón de código que empieza en `x`. */
const desde = (x: number, texto: string, cuerpo: number): Impreso =>
  letra(texto, cuerpo, [x + largoDe(texto, cuerpo) / 2, 0]);

/** Cada capa se levanta un poco más que la de fuera, y así se ven separadas. */
const seLevanta = (grada: number): Mas => ({ aparte: [0, 1 + 0.5 * grada, 0], turno: grada - 1 });

const NOMBRES = -18.4;
const lasCapas = ({ van, sin, mira }: Estado): readonly Solido[] =>
  CAPAS.flatMap(({ id, nombre }, i) => {
    const grada = i + 1;
    const pieza = `capas/${id}`;
    const falta = van >= QUEDA || sin === id;
    return tresLados(
      {
        id: `capa-${id}`,
        pieza,
        grada,
        y: altoDe(grada),
        alto: falta ? HUELLA : GROSOR,
        material: falta ? 'carton' : 'aluminio',
      },
      van >= QUEDA ? [] : [desde(NOMBRES, nombre, cuerpoDe(grada))],
      { luz: mira === pieza && !falta ? 1 : 0, ...seLevanta(grada) },
    );
  });

/* Lo que hace cada una ----------------------------------------------------------------------------- */

/** Lo que hace cada capa, con el hilo que baja en su borde de la derecha. */
const HACE = { izquierda: -6, ancho: 9, letra: -2.2 } as const;
/** Dónde se para lo que sube, si falta la capa que lo dejaba pasar. */
const SE_PARA = { izquierda: 2.8, ancho: 9.4, letra: 7.3 } as const;

/** Por dónde baja lo que se pasa y por dónde sube lo que se devuelve. */
const BAJA_EN = 2.24;
/** El renglón se corre para que lo que baja quede encima de su hilo. */
const empiezaEn = ({ renglon, baja }: Programa): number => {
  const antes = Array.from(renglon.slice(0, renglon.lastIndexOf(baja))).length;
  return BAJA_EN - (antes + Array.from(baja).length / 2) * AVANCE * cuerpoDe(QUIEN_LLAMA);
};
const SUBE_EN =
  empiezaEn(LA_EDAD) +
  largoDe(LA_EDAD.renglon, cuerpoDe(QUIEN_LLAMA)) -
  largoDe('32', cuerpoDe(QUIEN_LLAMA)) / 2;

const encimaDe = (grada: number, falta = false): number => altoDe(grada) + (falta ? HUELLA : GROSOR);

interface Ficha {
  readonly id: string;
  readonly capa: Capa;
  readonly texto: string;
  readonly luz: number;
  readonly columna?: typeof HACE | typeof SE_PARA;
  readonly material?: Material;
  readonly grada?: number;
  readonly falta?: boolean;
}

const FICHA = 0.4;
const FONDO_DE_FICHA = FONDO - 0.35;

function ficha({
  id,
  capa,
  texto,
  luz,
  columna = HACE,
  material = 'papel',
  grada = gradaDe(capa),
  falta = false,
}: Ficha): Solido {
  const x = columna.izquierda + columna.ancho / 2;
  return caja(
    id,
    `capas/${capa}`,
    [x, encimaDe(grada, falta), zDe(grada)],
    [columna.ancho, FICHA, FONDO_DE_FICHA],
    material,
    {
      luz,
      impresos: [
        letra(texto, columna === HACE ? cuerpoDe(grada) - 0.06 : 1.34, [columna.letra - x, 0], {
          letra: enQueLetra(texto),
        }),
      ],
      ...seLevanta(grada),
    },
  );
}

/** El primero es más ancho, porque por su borde pasa el hilo. */
const SITIOS = [
  { x: 0.95, ancho: 3.7, letra: -0.45 },
  { x: 4.35, ancho: 2.8, letra: 0 },
  { x: 7.3, ancho: 2.8, letra: 0 },
] as const;
/** Los sitios para los argumentos. Con la capa hay los que hagan falta, y sin ella, uno. */
function losArgumentos({ van, sin, mira }: Estado): readonly Solido[] {
  if (van < CUENTA || van >= QUEDA || (sin ?? 'variadica') !== 'variadica') return [];
  const falta = sin === 'variadica';
  const grada = gradaDe('variadica');
  const y = encimaDe(grada, falta);
  const sitio = (i: 0 | 1 | 2, texto = ''): Solido =>
    caja(
      `argumento-${String(i)}`,
      'capas/variadica',
      [SITIOS[i].x, y, zDe(grada)],
      [SITIOS[i].ancho, texto === '' ? HUELLA : FICHA, FONDO_DE_FICHA],
      texto === '' ? 'carton' : 'papel',
      {
        luz: texto !== '' && mira === 'capas/variadica' ? 1 : 0,
        impresos: texto === '' ? [] : [letra(texto, cuerpoDe(grada) + 0.04, [SITIOS[i].letra, 0])],
        ...seLevanta(grada),
      },
    );
  return falta
    ? [sitio(0, '2'), { ...sitio(1, '3'), en: [5.4, y, zDe(grada)], giro: [0, 16, 0] }]
    : [sitio(0, 'ana'), sitio(1), sitio(2)];
}

/** Lo que hace cada capa con `ana`, según va llegando. Las que hablan de la función entera lo dicen desde el principio. */
const CON_LA_EDAD: readonly (readonly [cuando: number, capa: Capa, texto: string])[] = [
  [PREGUNTA, 'requisito', 'se puede'],
  [REENVIA, 'reenvio', 'Persona&'],
  [INVOCA, 'invoke', 'ana.*f'],
  [LLEGA, 'constexpr', 'al compilar'],
  [LLEGA, 'promesa', 'true'],
  [VUELVE, 'vuelta', 'int&'],
];

const lasFichas = ({ van, sin, mira }: Estado): readonly Solido[] =>
  sin !== undefined || van >= QUEDA
    ? []
    : CON_LA_EDAD.filter(([cuando]) => van >= cuando).map(([, capa, texto]) =>
        ficha({
          id: `hace-${capa}`,
          capa,
          texto,
          luz: mira === `capas/${capa}` ? 1 : 0,
          material: capa === 'vuelta' ? 'oro' : 'papel',
        }),
      );

/** Lo que se ve en el sitio de la capa que se ha quitado. Sin el requisito, el error sale más adentro. */
function enSuSitio({ sin }: Estado): readonly Solido[] {
  if (sin === undefined) return [];
  const { enSuSitio: texto, llega } = SIN[sin];
  const comun = { capa: sin, falta: true, luz: 1 } as const;
  return [
    ...(sin === 'variadica'
      ? []
      : [
          ficha({
            ...comun,
            id: `hace-${sin}`,
            texto,
            columna: llega === 'dentro' ? SE_PARA : HACE,
          }),
        ]),
    ...(sin === 'requisito'
      ? [ficha({ ...comun, id: 'el-error', texto: 'error', grada: gradaDe('invoke'), falta: false })]
      : []),
  ];
}

/**
 * Lo que contesta el compilador, en la grada que venía después: la de debajo si la llamada iba bajando, y la de encima si
 * ya volvía. Al lado de lo que ha fallado, el teléfono enseña las dos cosas a la vez.
 */
function loQueContesta({ sin }: Estado): readonly Solido[] {
  if (sin === undefined) return [];
  const { contesta: texto, llega } = SIN[sin];
  if (texto === undefined) return [];
  const [columna, grada] = llega === 'dentro' ? [SE_PARA, gradaDe(sin) - 1] : [HACE, gradaDe(sin) + 1];
  return [ficha({ id: 'contesta', capa: sin, texto, luz: 1, columna, grada })];
}

/* Quien llama, y lo de dentro ---------------------------------------------------------------------- */

const programaDe = ({ sin }: Estado): Programa => (sin === undefined ? LA_EDAD : SIN[sin]);

const quienLlama = (estado: Estado): readonly Solido[] =>
  tresLados(
    {
      id: 'llamada',
      pieza: 'llega',
      grada: QUIEN_LLAMA,
      y: altoDe(QUIEN_LLAMA),
      alto: GROSOR,
      material: 'resina',
    },
    [desde(empiezaEn(programaDe(estado)), programaDe(estado).renglon, cuerpoDe(QUIEN_LLAMA))],
    { luz: estado.mira === 'llega' ? 1 : 0, aparte: [0, 1, 0], turno: 0 },
  );

const CELDA = 0.9;
function loDeDentro(estado: Estado): readonly Solido[] {
  const [que, vale] = programaDe(estado).dentro;
  const vuelto = estado.sin === undefined && estado.van >= VUELVE;
  const luz = estado.mira === 'dentro' ? 1 : 0;
  const celda = (id: string, izquierda: number, texto: string): Solido =>
    caja(id, 'dentro', [izquierda + HACE.ancho / 2, SUELO, CENTRO_EN_Z], [HACE.ancho, CELDA, 3], 'cobre', {
      // La nota de verdad no se ha movido, y eso es lo que hay que mirar.
      luz: estado.sin === 'reenvio' ? 1 : luz,
      impresos: [letra(texto, 1.22, [0, 0.35])],
    });
  return [
    celda('lo-de-dentro', HACE.izquierda, que),
    ...(vale === undefined
      ? []
      : [celda('lo-que-vale', HACE.izquierda + HACE.ancho + 0.3, vuelto ? '32' : vale)]),
  ];
}

/** Lo que queda de la llamada con `ana`. En los otros programas sería otra cosa, y su sitio se deja en blanco. */
const loQueQueda = ({ van, sin, mira }: Estado): Solido =>
  tarjeta(
    'lo-que-queda',
    'queda',
    [NOMBRES + 5.9, SUELO, CENTRO_EN_Z],
    {
      renglones: sin === undefined ? ['mov dword ptr', '[rdi + 32], 32'] : [],
      cuerpo: 1.2,
      ancho: 12,
      fondo: 3.6,
      grosor: sin !== undefined ? HUELLA : van >= QUEDA ? 1.4 : FICHA,
      material: sin === undefined ? 'resina' : 'carton',
    },
    { luz: mira === 'queda' ? 1 : 0 },
  );

/* Los hilos ---------------------------------------------------------------------------------------- */

const RADIO = 0.12;
const DESDE_QUIEN_LLAMA = [encimaDe(QUIEN_LLAMA) + 0.1, zDe(QUIEN_LLAMA) + 0.95] as const;
/** Una parada: encima de la ficha de su grada, o en el borde de lo de dentro. */
const parada = (x: number, donde: Capa | 'dentro', falta = false): V3 =>
  donde === 'dentro'
    ? [x, SUELO + CELDA + 0.1, CENTRO_EN_Z - 1.1]
    : [x, encimaDe(gradaDe(donde), falta) + FICHA + 0.1, zDe(gradaDe(donde)) - 0.5];

const HASTA_DONDE: Readonly<Record<number, Capa | 'dentro'>> = {
  [LLEGA]: 'variadica',
  [CUENTA]: 'variadica',
  [PREGUNTA]: 'requisito',
  [REENVIA]: 'reenvio',
  [INVOCA]: 'invoke',
};

/** El que baja, desde lo que se pasa hasta la última capa a la que llega. */
function elQueBaja({ van, sin, mira }: Estado): readonly Solido[] {
  if (van >= QUEDA) return [];
  const llega = sin === undefined ? (HASTA_DONDE[van] ?? 'dentro') : SIN[sin].llega;
  return flecha(
    'baja',
    sin === undefined ? 'llega' : `capas/${sin}`,
    [BAJA_EN, ...DESDE_QUIEN_LLAMA],
    parada(BAJA_EN, llega, llega === sin),
    { tendida: van > LLEGA, arco: 0.7, radio: RADIO },
    // En el papel no brilla ninguno, y cuando la llamada ya vuelve, brilla el otro.
    { luz: mira === undefined || (sin === undefined && van >= VUELVE) ? 0 : 1 },
  );
}

/** El que sube, desde lo de dentro. Si falta una de las capas por las que sale, no pasa de ahí. */
function elQueSube({ van, sin, mira }: Estado): readonly Solido[] {
  if (van >= QUEDA || (sin !== undefined && SIN[sin].llega !== 'dentro')) return [];
  const hasta: V3 =
    sin === undefined
      ? [SUBE_EN, ...DESDE_QUIEN_LLAMA]
      : [SUBE_EN, encimaDe(gradaDe(sin), true) + FICHA / 2, zDe(gradaDe(sin)) + FONDO_DE_FICHA / 2 + RADIO];
  return flecha(
    'sube',
    `capas/${sin ?? 'vuelta'}`,
    parada(SUBE_EN, 'dentro'),
    hasta,
    { tendida: van >= VUELVE, arco: sin === 'vuelta' ? 0.3 : 0.7, radio: RADIO },
    { luz: van >= VUELVE && mira !== undefined ? 1 : 0 },
  );
}

/** Optimizada, va de quien llama a la instrucción sin pasar por nadie. */
const elQueQueda = ({ van }: Estado): readonly Solido[] =>
  van < QUEDA
    ? []
    : flecha(
        'queda-hilo',
        'queda',
        [BAJA_EN, ...DESDE_QUIEN_LLAMA],
        [NOMBRES + 10.5, SUELO + 1.5, CENTRO_EN_Z - 1.4],
        { arco: 1.5, radio: RADIO },
      );

/* Todo junto --------------------------------------------------------------------------------------- */

const EL_CENTRO = caja(
  'centro',
  'capas',
  [0, 0, CENTRO_EN_Z],
  [2 * (mitadDe(GRADAS - 1) - BRAZO) - JUNTA, SUELO, FONDO_DEL_CENTRO - JUNTA],
  'carton',
);

const todo = (estado: Estado): readonly Solido[] => [
  ...LAS_GRADAS,
  EL_CENTRO,
  ...quienLlama(estado),
  ...loQueContesta(estado),
  ...lasCapas(estado),
  ...losArgumentos(estado),
  ...lasFichas(estado),
  ...enSuSitio(estado),
  ...loDeDentro(estado),
  loQueQueda(estado),
  ...elQueBaja(estado),
  ...elQueSube(estado),
  ...elQueQueda(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -8, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
