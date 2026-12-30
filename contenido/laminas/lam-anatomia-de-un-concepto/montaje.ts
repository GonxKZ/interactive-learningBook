/**
 * La plantilla es una carretera. A la entrada pone lo que pide, y encima lleva un control, el concepto, con una barrera
 * detrás de cada línea. Pasado el control tuerce hacia delante, donde están la firma y el cuerpo. El tipo es una ficha que
 * la recorre. Si una barrera no se abre, se queda en un apartadero y no llega al cuerpo.
 *
 * Detrás está la llamada. El cartel del error se planta en la línea a la que culpa, que puede ser esa o una del cuerpo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import {
  caja,
  conCamara,
  dePie,
  enCuesta,
  flecha,
  flechaConCodos,
  letra,
  pasosDe,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { comoAcaba, DEL_CAPITULO, noSeCumple, SITUACIONES } from './situaciones.ts';
import type { Cual, Pide, Situacion, Tipo } from './situaciones.ts';

/** Cada línea del concepto, con su sitio en el control. `verdad` es la única que lleva uno que es `true`. */
type Linea = 'objetos' | 'suma' | 'resultado' | 'crear' | 'verdad';
type Sitio = 'deduce' | 'condicion' | Linea | 'si' | 'cuerpo' | 'no' | 'otra';

export interface Estado extends Situacion {
  /** Dónde está la ficha. Hasta que se sabe el tipo no hay ninguna. */
  readonly ficha: Sitio | null;
  /** Si ya se ve cómo acaba, con lo que escribe el programa o con el cartel del error. */
  readonly acaba: boolean;
  readonly mira: string | null;
}

export const REPOSO: Estado = {
  ...SITUACIONES['preguntar-por-compra'],
  ficha: 'no',
  acaba: true,
  mira: null,
};

type Paso = readonly [mira: string, ficha: Sitio | null, acaba?: true];
const pasos = (cual: Cual, ...suyos: readonly Paso[]): readonly Estado[] =>
  suyos.map(([mira, ficha, acaba = false]) => ({ ...SITUACIONES[cual], ficha, acaba, mira }));

const NO_HAY_FUNCION: readonly Paso[] = [
  ['no', 'no'],
  ['error', 'no', true],
];
const FALLA_DENTRO: readonly Paso[] = [
  ['plantilla/cuerpo', 'cuerpo'],
  ['error', 'cuerpo', true],
];

export const estadoDelPaso = pasosDe<Estado>({
  'preguntar-por-compra': pasos(
    'preguntar-por-compra',
    ['llamada', null],
    ['deduce', 'deduce'],
    ['plantilla/condicion', 'condicion'],
    ['concepto/objetos', 'objetos'],
    ['concepto/suma', 'suma'],
    ...NO_HAY_FUNCION,
  ),
  'preguntar-por-int': pasos(
    'preguntar-por-int',
    ['deduce', 'deduce'],
    ['plantilla/condicion', 'condicion'],
    ['concepto/suma', 'suma'],
    ['concepto/resultado', 'resultado'],
    ['si', 'si'],
    ['plantilla/cuerpo', 'cuerpo'],
    ['plantilla/cuerpo', 'cuerpo', true],
  ),
  'dos-nombres': pasos(
    'dos-nombres',
    ['llamada', null],
    ['concepto/suma', 'suma'],
    ['concepto/resultado', 'resultado'],
    ['plantilla/cuerpo', 'cuerpo', true],
  ),
  'dos-punteros': pasos('dos-punteros', ['llamada', null], ['concepto/suma', 'suma'], ...NO_HAY_FUNCION),
  'un-short': pasos(
    'un-short',
    ['llamada', null],
    ['concepto/suma', 'suma'],
    ['concepto/resultado', 'resultado'],
    ...NO_HAY_FUNCION,
  ),
  'con-convertible': pasos(
    'con-convertible',
    ['concepto/resultado', 'suma'],
    ['concepto/resultado', 'resultado'],
    ['si', 'si'],
    ['plantilla/cuerpo', 'cuerpo', true],
  ),
  'sin-concepto': pasos('sin-concepto', ['plantilla/condicion', 'condicion'], ...FALLA_DENTRO),
  'no-pide-nada': pasos('no-pide-nada', ['concepto', 'verdad'], ['si', 'si'], ...FALLA_DENTRO),
  'hay-otra': pasos(
    'hay-otra',
    ['concepto/suma', 'suma'],
    ['no', 'no'],
    ['no', 'otra'],
    ['no', 'otra', true],
  ),
  'no-se-puede-crear': pasos(
    'no-se-puede-crear',
    ['llamada', null],
    ['concepto/suma', 'suma'],
    ['concepto/resultado', 'resultado'],
    ['si', 'si'],
    ...FALLA_DENTRO,
  ),
  'pedir-que-se-cree': pasos(
    'pedir-que-se-cree',
    ['concepto/crear', 'resultado'],
    ['concepto/crear', 'crear'],
    ...NO_HAY_FUNCION,
  ),
  'hay-que-cambiarlos': pasos(
    'hay-que-cambiarlos',
    ['llamada', null],
    ['concepto/objetos', 'objetos'],
    ['concepto/suma', 'suma'],
    ['si', 'si'],
    ...FALLA_DENTRO,
  ),
  'como-el-cuerpo': pasos(
    'como-el-cuerpo',
    ['concepto/objetos', 'objetos'],
    ['concepto/suma', 'suma'],
    ...NO_HAY_FUNCION,
  ),
  'no-se-puede-guardar': pasos(
    'no-se-puede-guardar',
    ['llamada', null],
    ['concepto/crear', 'crear'],
    ['si', 'si'],
    ...FALLA_DENTRO,
  ),
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const GROSOR = 0.4;
/** La altura de la carretera, y la del control que lleva encima. */
const PISO = { carretera: SUELO, control: 2 * SUELO } as const;
/** De atrás adelante: la llamada, el primer tramo con el control encima, el apartadero y el cuerpo. */
const DETRAS = -7.6;
const TRAMO = { detras: -4.4, delante: 4.4 } as const;
const CONTROL = { detras: -4.1, delante: 4.1 } as const;
const Z = { rotulo: -3.2, tarjeta: -0.6, ficha: 2.4 } as const;
const APARTADERO = 6.15;
const CUERPO = { ancho: 19, detras: 7.7, delante: 14.2, firma: 8.6, lineas: 12 } as const;
const LINEAS_DEL_CUERPO = [
  { linea: 'crear', z: 10.6 },
  { linea: 'suma', z: 12.7 },
] as const;
/** El hueco de la otra función, delante del apartadero y a la izquierda del cuerpo. */
const OTRA = { ancho: 19.6, z: 11.1 } as const;
const DE_DOS_RENGLONES = 3.3;
const CURVA = 6.6;
const FICHA: V3 = [5.6, 0.9, 1.9];

interface Renglon {
  readonly dice: string;
  readonly letra: NonNullable<Impreso['letra']>;
}
const codigo = (dice: string): Renglon => ({ dice, letra: 'codigo' });
const palabras = (dice: string): Renglon => ({ dice, letra: 'interfaz' });
const NO_SE_PUEDE = palabras('no se puede');
const TODAVIA_NADA = palabras('');
/** Lo que mide un renglón con la letra de uno. La de las palabras es más estrecha que la del código. */
const loQueMide = ({ dice, letra: cual }: Renglon): number =>
  anchoDeLetra(dice, 1) * (cual === 'interfaz' ? 0.87 : 1);

/** El aire que se le deja a la letra a los lados, y lo menos que mide para que se lea también en el papel. */
const AIRE = 0.6;
const SE_LEE = 1.32;
const anchoPara = (renglones: readonly Renglon[], menor: number, cuerpo = SE_LEE): number =>
  Math.max(menor, ...renglones.map((uno) => loQueMide(uno) * cuerpo + AIRE));
/** Los valores del vector están al fondo, y su letra es algo mayor para que se vea igual. */
const LA_DE_LOS_VALORES = 1.5;

interface Cartulina {
  readonly mide: readonly [ancho: number, fondo: number];
  /** De atrás adelante, cada uno con la letra tan grande como quepa, y como mucho como `tope`. */
  readonly renglones: readonly Renglon[];
  readonly tope?: number;
  readonly grosor?: number;
  readonly material?: Material;
}
const cartulina = (
  id: string,
  pieza: string,
  en: V3,
  { mide: [ancho, fondo], renglones, tope = SE_LEE, grosor = GROSOR, material = 'papel' }: Cartulina,
  mas: Mas = {},
): Solido =>
  caja(id, pieza, en, [ancho, grosor, fondo], material, {
    impresos: renglones.flatMap((uno, i) =>
      uno.dice === ''
        ? []
        : [
            letra(
              uno.dice,
              Math.min(tope, (ancho - AIRE) / loQueMide(uno)),
              [0, (i - (renglones.length - 1) / 2) * 1.3 * tope],
              { letra: uno.letra },
            ),
          ],
    ),
    ...mas,
  });

const lineasDe = (pide: Pide): readonly Linea[] => {
  if (typeof pide === 'string') return pide === 'true' ? ['verdad'] : [];
  return ['objetos', 'suma', 'resultado', ...(pide.crear ? (['crear'] as const) : [])];
};
/** El camino entero de la ficha. En cada situación se recorre hasta donde se pueda. */
const caminoDe = (pide: Pide): readonly Sitio[] => ['deduce', 'condicion', ...lineasDe(pide), 'si', 'cuerpo'];
/** Si una línea llega a mirarse. Después de la que no se cumple no se mira ninguna. */
function seMira(linea: Linea, tipo: Tipo, pide: Pide): boolean {
  const seParaEn = noSeCumple(tipo, pide);
  const todas = lineasDe(pide);
  return seParaEn === null || todas.indexOf(linea) <= todas.indexOf(seParaEn);
}

/** Lo que pone en cada línea del concepto, antes de llegar a ella y después. */
function loQuePone(linea: Linea, tipo: Tipo, pide: Pide, mirada: boolean): readonly Renglon[] {
  const { nombre, suma } = tipo;
  const { objetos, resultado } = typeof pide === 'string' ? DEL_CAPITULO : pide;
  const seCumple = noSeCumple(tipo, pide) !== linea;
  switch (linea) {
    case 'objetos':
      return objetos.map((uno) => codigo(mirada ? uno.replace('T', nombre) : uno));
    case 'suma':
      return [
        codigo('a + b'),
        mirada ? (seCumple ? codigo(`sale ${suma ?? ''}`) : NO_SE_PUEDE) : TODAVIA_NADA,
      ];
    case 'resultado':
      return [codigo(resultado), codigo(mirada ? `<${suma ?? ''}, ${nombre}>` : '<T>')];
    case 'crear':
      return [
        codigo(mirada ? `${nombre}{}` : 'T{}'),
        mirada ? (seCumple ? palabras('se puede') : NO_SE_PUEDE) : TODAVIA_NADA,
      ];
    case 'verdad':
      return [codigo('true')];
  }
}

interface Puesto {
  readonly x: number;
  readonly ancho: number;
}
interface EnSuSitio extends Puesto {
  readonly linea: Linea;
  /** Dónde acaba, contando la barrera si la lleva. */
  readonly acaba: number;
}
const LLEVA_BARRERA = new Set<Linea>(['suma', 'resultado', 'crear']);

/** Las líneas, una detrás de otra, cada una tan ancha como lo que vaya a llevar escrito. */
function repartir(tipo: Tipo, pide: Pide, empieza: number): readonly EnSuSitio[] {
  return lineasDe(pide).reduce<readonly EnSuSitio[]>((antes, linea) => {
    const desde = antes.at(-1)?.acaba ?? empieza;
    const escrito = [false, seMira(linea, tipo, pide)].flatMap((mirada) =>
      loQuePone(linea, tipo, pide, mirada),
    );
    const ancho = anchoPara(escrito, 6.6);
    return [
      ...antes,
      { linea, ancho, x: desde + ancho / 2, acaba: desde + ancho + (LLEVA_BARRERA.has(linea) ? 1.6 : 0.4) },
    ];
  }, []);
}

/** Dónde cae cada cosa de izquierda a derecha, contando desde donde empieza la carretera. */
interface Planta {
  readonly llamada: Puesto;
  readonly valores: readonly Puesto[];
  readonly deduce: Puesto;
  readonly condicion: Puesto;
  readonly control: Puesto;
  readonly lineas: readonly EnSuSitio[];
  /** Dónde tuerce, y dónde acaba por la derecha. */
  readonly curva: number;
  readonly derecha: number;
  /** La otra función, cuando la hay. */
  readonly otra: number;
}
const loQuePide = (tipo: Tipo, pide: Pide, mirada: boolean): readonly Renglon[] => {
  if (pide === 'typename')
    return [codigo('<typename T>'), mirada ? palabras('cualquier tipo') : TODAVIA_NADA];
  return [codigo('<Sumable T>'), mirada ? codigo(`Sumable<${tipo.nombre}>`) : TODAVIA_NADA];
};
function plantaDe(tipo: Tipo, pide: Pide): Planta {
  const entrada = anchoPara(loQuePide(tipo, pide, true), 9);
  const control = 0.4 + entrada + 0.5;
  // Sin concepto, y con uno que es `true`, la carretera mide lo mismo que con el del capítulo.
  const lineas = repartir(tipo, typeof pide === 'string' ? DEL_CAPITULO : pide, control + 0.5);
  const curva = (lineas.at(-1)?.acaba ?? control) + 0.1;
  const cadaValor = anchoPara(tipo.dentro.map(codigo), 2.6, LA_DE_LOS_VALORES);
  const LLAMADA = 13.6;
  const valores = tipo.dentro.map((_, i): Puesto => ({
    ancho: cadaValor,
    x: LLAMADA + 0.55 + cadaValor / 2 + i * (cadaValor + 0.25),
  }));
  const deduce = LLAMADA + 0.55 + valores.length * (cadaValor + 0.25) + 1.5;
  return {
    llamada: { x: 0.3 + LLAMADA / 2, ancho: LLAMADA },
    valores,
    deduce: { x: deduce + 5.5, ancho: 11 },
    condicion: { x: 0.4 + entrada / 2, ancho: entrada },
    control: { x: (control + curva) / 2, ancho: curva - control },
    lineas:
      pide === 'true'
        ? [{ linea: 'verdad', x: (control + curva) / 2, ancho: curva - control - 1, acaba: curva - 0.1 }]
        : pide === 'typename'
          ? []
          : lineas,
    curva,
    derecha: curva + CURVA,
    otra: curva + CURVA - CUERPO.ancho - 0.5 - OTRA.ancho / 2,
  };
}

/** Al separar las piezas, el control se levanta entero con lo que lleva encima, y debajo queda la carretera. */
const DEL_CONTROL: Mas = { aparte: [0, 3, 0], turno: 0.5 };
const DE_DETRAS: Mas = { aparte: [0, 0, -2.4], turno: 0.2 };
const DEL_APARTADERO: Mas = { aparte: [0, 0.6, 1], turno: 0.3 };
const DEL_CUERPO: Mas = { aparte: [0, 0.8, 2.6], turno: 0.2 };
const DE_LA_CURVA: Mas = { aparte: [1.6, 0.8, 0], turno: 0.3 };
const DE_LA_ENTRADA: Mas = { aparte: [-1, 1.2, 0], turno: 0.35 };

/** Un brazo a rayas en el borde de delante. Cerrado cruza el camino, y abierto se pliega contra el borde. */
function barrera(linea: Linea, pieza: string, x: number, abierta: boolean, luz: number): readonly Solido[] {
  const [alto, z] = [PISO.control + 0.7, CONTROL.delante - 0.4];
  const TROZO = 0.75;
  return [
    caja(`barrera-${linea}/poste`, pieza, [x, PISO.control, z], [0.8, 1.5, 0.8], 'resina', DEL_CONTROL),
    ...[0, 1, 2].map((i): Solido => {
      const lejos = 0.4 + (i + 0.5) * TROZO;
      return caja(
        `barrera-${linea}/brazo-${String(i)}`,
        pieza,
        abierta ? [x - lejos, alto, z] : [x, alto, z - lejos],
        [0.45, 0.4, TROZO],
        i % 2 === 0 ? 'cobre' : 'papel',
        { ...DEL_CONTROL, giro: [0, abierta ? 90 : 0, 0], luz },
      );
    }),
  ];
}

const PIEZA_DE: Readonly<Record<Linea, string>> = {
  objetos: 'concepto/objetos',
  suma: 'concepto/suma',
  resultado: 'concepto/resultado',
  crear: 'concepto/crear',
  verdad: 'concepto',
};

/** Lo que necesitan saber las partes del dibujo para dibujarse. */
interface Escena extends Estado {
  readonly planta: Planta;
  readonly luz: (pieza: string) => number;
  /** Si la ficha ya ha llegado a ese sitio, o ha pasado por él. */
  readonly pasa: (sitio: Sitio) => boolean;
  /** Delante de qué línea se aparta la ficha. */
  readonly seAparta: number;
}

/** La llamada, lo que lleva dentro el vector y el tipo que se averigua. */
function elPrincipio({ tipo, ficha, luz, pasa, planta }: Escena): readonly Solido[] {
  const { nombre, vector, dentro } = tipo;
  const { llamada, valores, deduce, condicion } = planta;
  const encima = SUELO + GROSOR;
  const ultimo = valores.at(-1) ?? llamada;
  const acaba = ultimo.x + ultimo.ancho / 2;
  return [
    caja(
      'llamada/suelo',
      'llamada',
      [(acaba + 0.3) / 2, 0, DETRAS],
      [acaba + 0.3, SUELO, 2.8],
      'carton',
      DE_DETRAS,
    ),
    cartulina(
      'llamada/linea',
      'llamada',
      [llamada.x, SUELO, DETRAS],
      { mide: [llamada.ancho, 2.2], renglones: [codigo(`total(${vector})`)], tope: 1.5 },
      { luz: luz('llamada'), ...DE_DETRAS },
    ),
    ...valores.map(({ x, ancho }, i) =>
      cartulina(
        `llamada/valor-${String(i)}`,
        'llamada',
        [x, SUELO, DETRAS],
        { mide: [ancho, 2], renglones: [codigo(dentro[i] ?? '')], tope: LA_DE_LOS_VALORES, grosor: 0.7 },
        { tono: -0.12, luz: luz('llamada'), ...DE_DETRAS },
      ),
    ),
    caja(
      'deduce/suelo',
      'deduce',
      [deduce.x, 0, DETRAS],
      [deduce.ancho + 0.6, SUELO, 2.8],
      'carton',
      DE_DETRAS,
    ),
    cartulina(
      'deduce/tarjeta',
      'deduce',
      [deduce.x, SUELO, DETRAS],
      {
        mide: [deduce.ancho, 2.2],
        renglones: [codigo(pasa('deduce') ? `T = ${nombre}` : 'T = ?')],
        tope: 1.5,
      },
      {
        luz: luz('deduce'),
        // Mientras la ficha está encima, el nombre lo lleva ella.
        ...(ficha === 'deduce' && { impresos: [letra('T =', 1.5, [-3.6, 0])] }),
        ...DE_DETRAS,
      },
    ),
    ...flecha(
      'va-deduce',
      'llamada',
      [acaba - 0.4, encima + 0.3, DETRAS],
      [deduce.x - deduce.ancho / 2 + 0.3, encima, DETRAS],
      { tendida: pasa('deduce') },
      { luz: luz('deduce'), ...DE_DETRAS },
    ),
    ...flechaConCodos(
      'va-condicion',
      // De ninguna pieza: recogida espera junto a la condición, y el tipo parecería estar en los dos sitios.
      null,
      [
        [deduce.x, 0.6, DETRAS + 1.5],
        [deduce.x, 0.6, -5.3],
        [condicion.x, 0.6, -5.3],
        [condicion.x, SUELO + GROSOR + 0.1, Z.tarjeta - DE_DOS_RENGLONES / 2 + 0.2],
      ],
      { tendida: pasa('condicion') },
      { luz: luz('plantilla/condicion'), aparte: [0, 0, -1.2], turno: 0.2 },
    ),
  ];
}

/** La carretera, que tuerce pasado el control, con lo que pide a la entrada y la firma en el segundo tramo. */
function laCarretera({ tipo, pide, luz, pasa, planta }: Escena): readonly Solido[] {
  const { curva, derecha, condicion } = planta;
  const suelo = (cual: string, [de, a]: readonly [number, number], [z0, z1]: readonly [number, number]) =>
    caja(
      `carretera/${cual}`,
      'plantilla',
      [(de + a) / 2, 0, (z0 + z1) / 2],
      [a - de, SUELO, z1 - z0],
      'carton',
      {
        luz: luz('plantilla') * 0.7,
      },
    );
  return [
    suelo('primero', [0, derecha], [TRAMO.detras, TRAMO.delante]),
    suelo('curva', [curva, derecha], [TRAMO.delante, CUERPO.detras]),
    suelo('segundo', [derecha - CUERPO.ancho, derecha], [CUERPO.detras, CUERPO.delante]),
    cartulina(
      'firma',
      'plantilla',
      [derecha - CUERPO.ancho / 2, SUELO, CUERPO.firma],
      {
        mide: [CUERPO.ancho - 0.6, 1.4],
        renglones: [codigo('T total(vector<T> const& v)')],
        tope: 1.1,
        grosor: 0.12,
        material: 'carton',
      },
      { luz: luz('plantilla') * 0.7, tono: 0.12, ...DEL_CUERPO },
    ),
    cartulina(
      'condicion',
      'plantilla/condicion',
      [condicion.x, PISO.carretera, Z.tarjeta],
      {
        mide: [condicion.ancho, DE_DOS_RENGLONES],
        renglones: loQuePide(tipo, pide, pasa('condicion')),
      },
      { luz: luz('plantilla/condicion'), ...DE_LA_ENTRADA },
    ),
  ];
}

function elControl({ pide, tipo, luz, pasa, planta }: Escena): readonly Solido[] {
  if (pide === 'typename') return [];
  const { control, lineas } = planta;
  return [
    caja(
      'control',
      'concepto',
      [control.x, PISO.carretera, (CONTROL.detras + CONTROL.delante) / 2],
      [control.ancho, SUELO, CONTROL.delante - CONTROL.detras],
      'aluminio',
      { ...DEL_CONTROL, luz: luz('concepto') * 0.6 },
    ),
    cartulina(
      'control/rotulo',
      'concepto',
      [control.x, PISO.control, Z.rotulo],
      {
        mide: [control.ancho - 0.6, 1.6],
        renglones: [codigo('concept Sumable')],
        tope: 1.45,
        material: 'resina',
      },
      DEL_CONTROL,
    ),
    ...lineas.flatMap(({ linea, x, ancho, acaba }): readonly Solido[] => {
      const pieza = PIEZA_DE[linea];
      const abierta = pasa(linea) && noSeCumple(tipo, pide) !== linea;
      return [
        cartulina(
          `control/${linea}`,
          pieza,
          [x, PISO.control, Z.tarjeta],
          { mide: [ancho, DE_DOS_RENGLONES], renglones: loQuePone(linea, tipo, pide, pasa(linea)) },
          { ...DEL_CONTROL, luz: luz(pieza) },
        ),
        ...(LLEVA_BARRERA.has(linea) ? barrera(linea, pieza, acaba - 0.6, abierta, luz(pieza)) : []),
      ];
    }),
  ];
}

/** El cuerpo, línea por línea, y lo que sale de él. La línea que falla se levanta. */
function elCuerpo(escena: Escena): readonly Solido[] {
  const { tipo, luz, pasa, acaba, ficha, planta } = escena;
  const T = pasa('cuerpo') ? tipo.nombre : 'T';
  const final = comoAcaba(escena);
  const falla = 'falla' in final ? final.falla : null;
  const dice = { crear: `${T} suma{};`, suma: 'suma = suma + uno;' } as const;
  return [
    ...LINEAS_DEL_CUERPO.map(({ linea, z }) => {
      const culpa = pasa('cuerpo') && falla === linea;
      return cartulina(
        `cuerpo/${linea}`,
        'plantilla/cuerpo',
        [planta.derecha - CUERPO.ancho + 0.3 + CUERPO.lineas / 2, PISO.carretera + (culpa ? 0.25 : 0), z],
        { mide: [CUERPO.lineas, 1.9], renglones: [codigo(dice[linea])] },
        { luz: luz('plantilla/cuerpo'), ...(culpa && { giro: [8, 0, 0] satisfies V3 }), ...DEL_CUERPO },
      );
    }),
    ...(acaba && ficha === 'cuerpo' && 'escribe' in final
      ? [
          cartulina(
            'cuerpo/total',
            'plantilla/cuerpo',
            [planta.derecha - 3.35, PISO.carretera, 13],
            {
              mide: [6.1, 1.9],
              renglones: [codigo(final.escribe)],
              tope: 1.3,
              grosor: 0.9,
              material: 'dato',
            },
            { luz: 0, ...DEL_CUERPO },
          ),
        ]
      : []),
  ];
}

/** Lo que hay detrás de las barreras: el cartel de la que sigue, en la curva, y el apartadero de la que se retira. */
function lasSalidas(escena: Escena): readonly Solido[] {
  const { luz, acaba, seAparta: x, otra, ficha, planta } = escena;
  const final = comoAcaba(escena);
  return [
    enCuesta(
      cartulina(
        'si',
        'si',
        [planta.curva + CURVA / 2, SUELO, Z.rotulo],
        { mide: [6, 2], renglones: [palabras('se cumple')], tope: 1.25, grosor: 0.25 },
        { luz: luz('si'), ...DE_LA_CURVA },
      ),
      30,
    ),
    caja('no/suelo', 'no', [x - 3.75, 0, APARTADERO], [13.7, SUELO, 2.7], 'carton', {
      ...DEL_APARTADERO,
      tono: -0.2,
      luz: luz('no') * 0.5,
    }),
    cartulina(
      'no/tarjeta',
      'no',
      [x - 6.7, SUELO, APARTADERO],
      { mide: [7.3, 2.1], renglones: [palabras('se retira')], tope: 1.35 },
      { luz: ficha === 'otra' ? 0 : luz('no'), ...DEL_APARTADERO },
    ),
    ...(otra
      ? [
          caja('no/otra', 'no', [planta.otra, 0, OTRA.z], [OTRA.ancho, SUELO, 6.2], 'carton', DEL_CUERPO),
          cartulina(
            'no/otra/tarjeta',
            'no',
            [planta.otra - 4.8, SUELO, OTRA.z - 1.2],
            { mide: [9.4, DE_DOS_RENGLONES], renglones: [codigo('<typename T>'), codigo('void total(v)')] },
            { luz: luz('no'), ...DEL_CUERPO },
          ),
          ...(acaba && ficha === 'otra' && 'escribe' in final
            ? [
                cartulina(
                  'no/otra/escribe',
                  'no',
                  [planta.otra + 4.9, SUELO, OTRA.z - 1.2],
                  {
                    mide: [8.8, DE_DOS_RENGLONES],
                    renglones: [codigo('2 cosas que'), codigo('no se suman')],
                    material: 'dato',
                  },
                  { luz: 0, ...DEL_CUERPO },
                ),
              ]
            : []),
        ]
      : []),
  ];
}

/** El cartel, detrás de la línea a la que culpa. */
function elCartel(escena: Escena): readonly Solido[] {
  const { acaba, luz, planta } = escena;
  const final = comoAcaba(escena);
  if (!acaba || !('falla' in final)) return [];
  const enLaLlamada = final.falla === 'la llamada';
  const ancho = 14.6;
  return [
    dePie(
      'error',
      'error',
      enLaLlamada
        ? [ancho / 2 + 0.3, 0, DETRAS - 1.75]
        : [planta.derecha - CUERPO.ancho + 7, 0, CUERPO.detras - 0.1],
      [ancho, 1.45 * final.dice.length + 0.6, 0.35],
      'resina',
      {
        renglones: final.dice,
        cuerpo: Math.min(1.1, ...final.dice.map((uno) => (ancho - 0.8) / anchoDeLetra(uno, 1))),
        echada: 28,
        luz: luz('error'),
        aparte: [0, 0, enLaLlamada ? -3.2 : 1],
        turno: 0.1,
      },
    ),
  ];
}

/** Dónde se para la ficha en cada sitio, y con quién se va al separar las piezas. */
function dondeEsta(sitio: Sitio, { planta, seAparta }: Escena): readonly [en: V3, seVaCon: Mas] {
  switch (sitio) {
    case 'deduce':
      return [[planta.deduce.x + 2, SUELO + GROSOR, DETRAS], DE_DETRAS];
    case 'condicion':
      return [[planta.condicion.x, PISO.carretera, Z.ficha], DE_LA_ENTRADA];
    case 'si':
      return [[planta.curva + CURVA / 2, PISO.carretera, 0.6], DE_LA_CURVA];
    case 'cuerpo':
      return [[planta.derecha - 3.35, PISO.carretera, 10.9], DEL_CUERPO];
    case 'no':
      return [[seAparta, SUELO, APARTADERO], DEL_APARTADERO];
    case 'otra':
      return [[planta.otra - 4.8, SUELO, OTRA.z + 1.8], DEL_CUERPO];
    case 'crear':
    case 'objetos':
    case 'resultado':
    case 'suma':
    case 'verdad':
      return [
        [planta.lineas.find(({ linea }) => linea === sitio)?.x ?? 0, PISO.control, Z.ficha],
        DEL_CONTROL,
      ];
  }
}

function laFicha(escena: Escena): readonly Solido[] {
  const { ficha, tipo, luz } = escena;
  if (ficha === null) return [];
  const [en, seVaCon] = dondeEsta(ficha, escena);
  return [
    caja('ficha', 'deduce', en, FICHA, 'oro', {
      luz: luz('deduce'),
      impresos: [letra(tipo.nombre, 1.2)],
      ...seVaCon,
    }),
  ];
}

function solidos(estado: Estado): readonly Solido[] {
  const { tipo, pide, ficha, mira } = estado;
  const planta = plantaDe(tipo, pide);
  const seParaEn = noSeCumple(tipo, pide);
  const camino = caminoDe(pide);
  const hasta = ficha === 'no' || ficha === 'otra' ? seParaEn : ficha;
  const escena: Escena = {
    ...estado,
    planta,
    luz: (pieza) => (mira === pieza ? 1 : 0),
    pasa: (sitio) =>
      hasta !== null && camino.includes(sitio) && camino.indexOf(sitio) <= camino.indexOf(hasta),
    seAparta: planta.lineas.find(({ linea }) => linea === (seParaEn ?? 'suma'))?.x ?? planta.control.x,
  };
  return [
    ...elPrincipio(escena),
    ...laCarretera(escena),
    ...elControl(escena),
    ...elCuerpo(escena),
    ...lasSalidas(escena),
    ...elCartel(escena),
    ...laFicha(escena),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -10, altura: 57 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
