/**
 * Lo que se escribe arriba, y debajo en qué se convierte. Cada línea de la clase es del material de lo que queda de ella:
 * de cobre los miembros y sus bytes, de aluminio las funciones y de oro el contador. Las de papel no dejan nada.
 *
 * Los dieciséis bytes van en fila, cada uno debajo de la línea que lo pide. En reposo, los valores son los de `racion.cpp`,
 * tal como quedan en la memoria de un x86-64, con el byte que menos pesa delante.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  conCamara,
  enCuesta,
  flecha,
  letra,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

interface UnaRacion {
  readonly nombre: string;
  readonly num: number;
  readonly den: number;
  readonly gramos: number;
}
/** Las raciones que se enseñan. En la mesa solo cabe una, y los bytes son siempre los suyos. */
const RACIONES = {
  comida: { nombre: 'comida', num: 3, den: 4, gramos: 250 },
  cena: { nombre: 'cena', num: 1, den: 2, gramos: 400 },
  copia: { nombre: 'otra', num: 3, den: 4, gramos: 250 },
  vacia: { nombre: 'comida', num: 3, den: 4, gramos: 0 },
  borrada: { nombre: 'comida', num: 0, den: 0, gramos: 0 },
} as const satisfies Readonly<Record<string, UnaRacion>>;

export interface Estado {
  readonly cual: keyof typeof RACIONES;
  /** Cuántos miembros tienen ya su valor: la fracción, los gramos y `servida_`. */
  readonly nacidos: 0 | 1 | 2 | 3;
  readonly servida?: boolean;
  /** Lo que hay en `rdi`. Con la dirección puesta, se llega al primer byte, y con la suma, doce más allá. */
  readonly direccion?: 'rdi' | 'suma' | 'nula';
  /** Dónde va a escribir `servir` si no le han dado la dirección de ninguna ración. */
  readonly escribeEn?: string;
  /** Lo que el constructor está mirando. */
  readonly comprueba?: string;
  readonly creadas: 0 | 1 | 2;
  /** Lo que ha contestado `servida()`. */
  readonly contesta?: string;
  /** Se ha puesto al lado la función de C. */
  readonly enC?: boolean;
  /** Los nombres de las funciones, leídos como en C++. */
  readonly traducidos?: boolean;
  /** En qué byte empezaría la ración siguiente. */
  readonly siguiente?: 13 | 16;
  /** Lo que dice la invariante con los números de ahora, si no se cumple. */
  readonly incumple?: string;
  /** Las líneas de la clase que se señalan. Si no se dice, las de la pieza que se mira. */
  readonly lineas?: readonly string[];
  readonly mira: readonly string[];
}

const HECHA = { cual: 'comida', nacidos: 3, creadas: 1, enC: true } as const;
const NACIENDO = { cual: 'comida', creadas: 0, enC: true } as const;
const SIN_GRAMOS = { ...NACIENDO, cual: 'vacia' } as const;
const SERVIDA = { ...HECHA, servida: true, direccion: 'suma' } as const;
export const REPOSO: Estado = { ...SERVIDA, mira: [] };
const CENA = { ...HECHA, cual: 'cena', creadas: 2 } as const;
const BORRADA = { ...HECHA, cual: 'borrada', incumple: '// 0 > 0 y 0 != 0' } as const;

export const estadoDelPaso = pasosDe<Estado>({
  'que-queda': [
    { ...HECHA, lineas: ['la-parte', 'los-gramos', 'la-servida'], mira: ['objeto'] },
    { ...HECHA, lineas: ['servir', 'servida'], mira: ['programa/servir', 'programa/servida'] },
    { ...HECHA, lineas: ['estatico'], mira: ['clase/estatico'] },
    { ...HECHA, lineas: ['estatico'], mira: ['programa/creadas'] },
    { ...HECHA, lineas: ['publico', 'privado', 'invariante'], mira: ['clase/acceso'] },
  ],
  nacer: [
    { ...NACIENDO, nacidos: 0, mira: ['objeto'] },
    { ...NACIENDO, nacidos: 1, mira: ['objeto/parte'] },
    { ...NACIENDO, nacidos: 2, mira: ['objeto/gramos'] },
    { ...NACIENDO, nacidos: 3, mira: ['objeto/servida'] },
    { ...NACIENDO, nacidos: 3, comprueba: '250 > 0', mira: ['clase/constructor'] },
    { ...HECHA, mira: ['programa/creadas'] },
  ],
  'sin-gramos': [
    { ...SIN_GRAMOS, nacidos: 2, mira: ['objeto/gramos'] },
    {
      ...SIN_GRAMOS,
      nacidos: 3,
      comprueba: '0 > 0, no',
      incumple: '// 0 > 0',
      mira: ['clase/constructor'],
    },
    { ...SIN_GRAMOS, nacidos: 0, mira: ['objeto'] },
    { ...SIN_GRAMOS, nacidos: 0, lineas: ['estatico'], mira: ['programa/creadas'] },
  ],
  servir: [
    { ...HECHA, mira: ['clase/funciones'] },
    { ...HECHA, direccion: 'rdi', mira: ['programa/rdi'] },
    { ...HECHA, direccion: 'suma', mira: ['programa/servir'] },
    { ...SERVIDA, mira: ['objeto/servida'] },
  ],
  preguntar: [
    { ...HECHA, servida: true, direccion: 'rdi', mira: ['programa/rdi'] },
    { ...SERVIDA, mira: ['objeto/servida'] },
    { ...SERVIDA, contesta: 'eax 1', mira: ['programa/servida'] },
  ],
  'otra-racion': [
    { ...CENA, mira: ['objeto'] },
    { ...CENA, direccion: 'rdi', mira: ['programa/rdi'] },
    { ...CENA, direccion: 'suma', servida: true, mira: ['programa/servir', 'objeto/servida'] },
    { ...HECHA, creadas: 2, mira: ['objeto/servida'] },
  ],
  'una-copia': [
    { ...HECHA, cual: 'copia', mira: ['objeto'] },
    { ...HECHA, cual: 'copia', lineas: ['estatico'], mira: ['programa/creadas'] },
  ],
  'por-detras': [
    { ...HECHA, lineas: ['privado', 'los-gramos'], mira: ['clase/acceso'] },
    { ...BORRADA, incumple: '// gramos_ > 0 y den_ != 0', mira: ['objeto'] },
    { ...BORRADA, mira: ['clase/invariante'] },
  ],
  'la-siguiente': [
    { ...HECHA, siguiente: 13, mira: ['objeto/relleno'] },
    { ...HECHA, siguiente: 16, mira: ['objeto/relleno'] },
  ],
  'los-nombres': [
    { ...HECHA, mira: ['programa/servir'] },
    { ...HECHA, traducidos: true, mira: ['programa/servir'] },
    { ...HECHA, traducidos: true, mira: ['programa/servida'] },
  ],
  'con-un-nulo': [
    { ...HECHA, direccion: 'nula', mira: ['programa/rdi'] },
    { ...HECHA, direccion: 'nula', escribeEn: '0 + 12', mira: ['programa/servir'] },
  ],
  'en-c': [
    { ...SERVIDA, enC: false, mira: ['programa/servir'] },
    { ...SERVIDA, mira: ['en-c'] },
    { ...SERVIDA, mira: ['clase/invariante'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Se mira esa pieza, o la que la lleva dentro. */
const seMira = ({ mira }: Estado, pieza: string): boolean =>
  mira.some((una) => una === pieza || pieza.startsWith(`${una}/`));

const SUELO = 0.4;
const CUERPO = 1.29;
/** Lo que queda en la mesa de lo que todavía no está. */
const HUELLA = 0.08;
const ALTO = 0.7;
const BORDE = { margen: 0.35, grosor: SUELO } as const;
type Tramo = readonly [desde: number, hasta: number];

/* Los bytes, que son los que mandan ---------------------------------------------------------------- */

const BYTE = { ancho: 2.25, paso: 2.35, fondo: 2.4 } as const;
const PRIMERO = -15.5;
/** Lo que hay de más entre un miembro y el siguiente. */
const JUNTA = 0.4;
const Z_DEL_OBJETO = { bytes: -2, cotas: 0, letreros: 1.9 } as const;
const DEL_OBJETO: Mas = { aparte: [0, 1.6, 0], turno: 0.5 };

/** Los miembros, por orden, con los bytes que ocupan y cuándo les toca nacer. */
const MIEMBROS = [
  { id: 'num', pieza: 'objeto/parte/num', ocupa: 4, nace: 1 },
  { id: 'den', pieza: 'objeto/parte/den', ocupa: 4, nace: 1 },
  { id: 'gramos', pieza: 'objeto/gramos', ocupa: 4, nace: 2 },
  { id: 'servida', pieza: 'objeto/servida', ocupa: 1, nace: 3 },
  { id: 'relleno', pieza: 'objeto/relleno', ocupa: 3, nace: 4 },
] as const;

const BYTES = MIEMBROS.flatMap(({ id, pieza, ocupa, nace }, cual) =>
  Array.from({ length: ocupa }, (_, lugar) => ({ miembro: id, pieza, lugar, nace, cual })),
).map((byte, i) => ({ ...byte, i, desde: PRIMERO + i * BYTE.paso + byte.cual * JUNTA }));

/** Lo que hay en un byte de un `int`, en hexadecimal. El que menos pesa va delante. */
const enHexadecimal = (numero: number, lugar: number): string =>
  (Math.floor(numero / 256 ** lugar) % 256).toString(16).padStart(2, '0');

function loQueHay({ cual, servida = false }: Estado, miembro: string, lugar: number): string {
  switch (miembro) {
    case 'num':
    case 'den':
    case 'gramos':
      return enHexadecimal(RACIONES[cual][miembro], lugar);
    case 'servida':
      return servida ? '01' : '00';
    default:
      return '';
  }
}

/** De dónde a dónde llegan los bytes de unos miembros. */
function tramoDe(...cuales: readonly (typeof MIEMBROS)[number]['id'][]): Tramo {
  const suyos = BYTES.filter(({ miembro }) => cuales.includes(miembro)).map(({ desde }) => desde);
  return [Math.min(...suyos), Math.max(...suyos) + BYTE.ancho];
}
const enMedio = ([desde, hasta]: Tramo): number => (desde + hasta) / 2;
const anchoDe = ([desde, hasta]: Tramo): number => hasta - desde;

/* La clase ---------------------------------------------------------------------------------------- */

/** Las cuatro líneas, de atrás adelante. Cuanto más lejos, más grande la letra. */
const LINEAS = {
  nombre: { z: -12.9, cuerpo: 1.5 },
  publico: { z: -10.4, cuerpo: 1.46 },
  privado: { z: -7.9, cuerpo: 1.35 },
  miembros: { z: -5.45, cuerpo: 1.335 },
} as const;
const DE_LA_CLASE: Mas = { aparte: [0, 2.4, 0], turno: 0.1 };

interface Trozo {
  readonly pieza: string;
  readonly linea: keyof typeof LINEAS;
  readonly tramo: Tramo;
  readonly texto: string;
  readonly material?: Material;
  /** Cuánto se aparta el texto del centro, si se le deja sitio a algo. */
  readonly corrido?: number;
}

/** Las palabras de la clase. Las del mismo renglón van seguidas. */
const TROZOS: Readonly<Record<string, Trozo>> = {
  nombre: {
    pieza: 'clase',
    linea: 'nombre',
    tramo: [-23.6, -9.8],
    texto: 'class Racion {',
    material: 'resina',
  },
  invariante: {
    pieza: 'clase/invariante',
    linea: 'nombre',
    tramo: [-9.6, 15.6],
    texto: '// gramos_ > 0 y den_ != 0',
  },
  publico: {
    pieza: 'clase/acceso',
    linea: 'publico',
    tramo: [-23.6, -16.2],
    texto: 'public:',
    material: 'resina',
  },
  // A la derecha queda libre el sitio para el número que mira.
  'el-constructor': {
    pieza: 'clase/constructor',
    linea: 'publico',
    tramo: [-16, 0.1],
    texto: 'Racion(…)',
    corrido: -3.95,
  },
  servir: {
    pieza: 'clase/funciones',
    linea: 'publico',
    tramo: [0.3, 8.6],
    texto: 'servir()',
    material: 'aluminio',
  },
  servida: {
    pieza: 'clase/funciones',
    linea: 'publico',
    tramo: [8.8, 23.6],
    texto: 'servida() const',
    material: 'aluminio',
  },
  privado: {
    pieza: 'clase/acceso',
    linea: 'privado',
    tramo: [-23.6, -16.2],
    texto: 'private:',
    material: 'resina',
  },
  estatico: {
    pieza: 'clase/estatico',
    linea: 'privado',
    tramo: [-16, 7],
    texto: 'static inline int creadas_',
    material: 'oro',
  },
  // Cada miembro, justo encima de sus bytes.
  'la-parte': {
    pieza: 'clase',
    linea: 'miembros',
    tramo: tramoDe('num', 'den'),
    texto: 'Fraccion parte_',
    material: 'cobre',
  },
  'los-gramos': {
    pieza: 'clase',
    linea: 'miembros',
    tramo: tramoDe('gramos'),
    texto: 'int gramos_',
    material: 'cobre',
  },
  'la-servida': {
    pieza: 'clase',
    linea: 'miembros',
    tramo: [13.6, 24],
    texto: 'bool servida_',
    material: 'cobre',
  },
};

function laClase(estado: Estado): readonly Solido[] {
  const { mira, lineas, comprueba, incumple } = estado;
  const { z } = LINEAS.publico;
  const senalada = (id: string, pieza: string): boolean => lineas?.includes(id) ?? mira.includes(pieza);
  return [
    ...Object.entries(TROZOS).map(([id, { pieza, linea, tramo, texto, material = 'papel', corrido = 0 }]) => {
      const luz = senalada(id, pieza) ? 1 : 0;
      const dice = id === 'invariante' ? (incumple ?? texto) : texto;
      return caja(
        `linea-${id}`,
        pieza,
        [enMedio(tramo), SUELO, LINEAS[linea].z],
        [anchoDe(tramo), ALTO + 0.4 * luz, 2.3],
        material,
        { impresos: [letra(dice, LINEAS[linea].cuerpo, [corrido, 0])], luz, ...DE_LA_CLASE },
      );
    }),
    // El constructor mira los gramos, y el número se va hasta su línea.
    caja(
      'mirado',
      'clase/constructor',
      comprueba === undefined
        ? [enMedio(tramoDe('gramos')), SUELO, Z_DEL_OBJETO.bytes]
        : [-3.7, SUELO + ALTO + 0.4, z],
      comprueba === undefined ? [3.6, HUELLA / 2, 1] : [7.6, 0.35, 1.9],
      'cobre',
      {
        impresos: comprueba === undefined ? [] : [letra(comprueba, 1.36)],
        luz: comprueba === undefined ? 0 : 0.8,
        // Mientras no lo mira nadie, está debajo de sus bytes y sube con ellos.
        ...(comprueba === undefined ? DEL_OBJETO : DE_LA_CLASE),
      },
    ),
  ];
}

/* Una ración -------------------------------------------------------------------------------------- */

function unaRacion(estado: Estado): readonly Solido[] {
  const { cual, nacidos, servida = false, siguiente, mira } = estado;
  const { num, den, gramos } = RACIONES[cual];
  const mirado = (pieza: string): boolean => seMira(estado, pieza);
  const letrero = (
    id: string,
    pieza: string,
    tramo: Tramo,
    texto: string,
    { cuerpo = CUERPO, letra: cual = 'codigo' }: Pick<Impreso, 'letra'> & { readonly cuerpo?: number } = {},
  ): Solido =>
    caja(
      `letrero-${id}`,
      pieza,
      [enMedio(tramo), SUELO, Z_DEL_OBJETO.letreros],
      [anchoDe(tramo), 0.12, 2.1],
      'papel',
      { impresos: [letra(texto, cuerpo, [0, 0], { letra: cual })], luz: mirado(pieza) ? 0.6 : 0 },
    );
  const [izquierda, derecha] = tramoDe('servida');
  const laParte = tramoDe('num', 'den');
  return [
    caja(
      'fraccion',
      'objeto/parte',
      [enMedio(laParte), SUELO, (Z_DEL_OBJETO.bytes + Z_DEL_OBJETO.cotas) / 2 - 0.3],
      [anchoDe(laParte) + 0.3, 0.25, 4.2],
      'cobre',
      { tono: -0.4, luz: mira.includes('objeto/parte') ? 1 : 0 },
    ),
    ...BYTES.flatMap(({ i, desde, miembro, pieza, lugar, nace }) => {
      const x = desde + BYTE.ancho / 2;
      const nacido = nacidos >= nace;
      const base = SUELO + (pieza.startsWith('objeto/parte/') ? 0.25 : 0);
      return [
        caja(
          `byte-${String(i)}`,
          pieza,
          [x, base, Z_DEL_OBJETO.bytes],
          [BYTE.ancho, nacido ? (mirado(pieza) ? 1.3 : 0.9) : HUELLA, BYTE.fondo],
          nacido ? 'cobre' : 'carton',
          {
            tono: miembro === 'den' ? -0.15 : 0,
            luz: mirado(pieza) ? 1 : 0,
            impresos: nacido ? [letra(loQueHay(estado, miembro, lugar), 1.36)] : [],
            ...DEL_OBJETO,
          },
        ),
        caja(`cota-${String(i)}`, pieza, [x, base, Z_DEL_OBJETO.cotas], [BYTE.ancho, 0.05, 1.4], 'carton', {
          impresos: [letra(String(i), 1.29, [0, 0], { letra: 'interfaz' })],
        }),
      ];
    }),
    letrero('num', 'objeto/parte/num', tramoDe('num'), nacidos >= 1 ? `num_ ${String(num)}` : 'num_'),
    letrero('den', 'objeto/parte/den', tramoDe('den'), nacidos >= 1 ? `den_ ${String(den)}` : 'den_'),
    letrero(
      'gramos',
      'objeto/gramos',
      [tramoDe('gramos')[0], izquierda - 1.15],
      nacidos >= 2 ? `gramos_ ${String(gramos)}` : 'gramos_',
      { cuerpo: 1.22 },
    ),
    letrero(
      'servida',
      'objeto/servida',
      [izquierda - 1, derecha + 1],
      nacidos < 3 ? '…' : servida ? 'true' : 'false',
      { cuerpo: 1.22 },
    ),
    letrero('relleno', 'objeto/relleno', [derecha + 1.15, tramoDe('relleno')[1]], 'relleno', {
      cuerpo: 1.22,
      letra: 'interfaz',
    }),
    laSiguiente(siguiente),
  ];
}

/** La ración siguiente, puesta donde empezaría. Mientras no hace falta, está tumbada detrás del relleno. */
function laSiguiente(donde: Estado['siguiente']): Solido {
  const [izquierda, derecha] = tramoDe('relleno');
  if (donde === undefined) {
    const detras = Z_DEL_OBJETO.bytes - BYTE.fondo / 2 - 0.15;
    return caja(
      'siguiente',
      'objeto/relleno',
      [enMedio([izquierda, derecha]), SUELO, detras],
      [5, HUELLA, 0.2],
      'laca',
    );
  }
  const x = donde === 13 ? izquierda : derecha + BYTE.paso - BYTE.ancho;
  const ancho = 8.8;
  return enCuesta(
    tarjeta(
      'siguiente',
      'objeto/relleno',
      [x + 0.5 + ancho / 2, SUELO + HUELLA, Z_DEL_OBJETO.bytes + BYTE.fondo / 2],
      {
        renglones: [`empieza en ${String(donde)}`],
        cuerpo: 1.25,
        ancho,
        fondo: BYTE.fondo,
        grosor: 0.25,
        material: 'laca',
        letra: 'interfaz',
        tinta: 'claro',
      },
      DEL_OBJETO,
    ),
    25,
  );
}

const X_DEL_NOMBRE = -20.4;
const nombreDelObjeto = ({ cual, mira }: Estado): Solido =>
  tarjeta(
    'comida',
    'objeto',
    [X_DEL_NOMBRE, SUELO, Z_DEL_OBJETO.letreros],
    { renglones: [RACIONES[cual].nombre], cuerpo: CUERPO, ancho: 6.6, fondo: 2.1, grosor: 0.12 },
    { luz: mira.includes('objeto') ? 1 : 0 },
  );

/** La dirección va de `rdi` al primer byte, y de ahí doce más allá. */
function laDireccion({ cual, direccion, mira }: Estado): readonly Solido[] {
  const enRdi = {
    rdi: `&${RACIONES[cual].nombre}`,
    suma: `&${RACIONES[cual].nombre}`,
    nula: '0',
  } as const;
  const alto = SUELO + 1.15;
  const detras = Z_DEL_OBJETO.bytes - 1;
  const [primero, doce] = [PRIMERO + 0.5, enMedio(tramoDe('servida'))];
  return [
    tarjeta(
      'rdi',
      'programa/rdi',
      [X_DEL_NOMBRE, SUELO, Z_DEL_OBJETO.bytes + 0.45],
      {
        renglones: ['rdi', direccion === undefined ? '…' : enRdi[direccion]],
        cuerpo: CUERPO,
        ancho: 6.65,
        fondo: 3.7,
        grosor: mira.includes('programa/rdi') ? 1.3 : 0.9,
        material: 'estaño',
      },
      { luz: mira.includes('programa/rdi') ? 1 : 0, ...DEL_OBJETO },
    ),
    ...flecha(
      'de-rdi-al-primero',
      'programa/rdi',
      [X_DEL_NOMBRE + 3.1, SUELO + 0.9, detras],
      [primero, alto, detras],
      { arco: 0.7, radio: 0.11, tendida: direccion === 'rdi' || direccion === 'suma' },
      { ...DEL_OBJETO, luz: mira.includes('programa/rdi') ? 1 : 0 },
    ),
    ...flecha(
      'mas-doce',
      'programa/servir',
      [primero, alto, detras],
      [doce, alto - 0.25, detras],
      { arco: 1.1, radio: 0.11, tendida: direccion === 'suma' },
      { ...DEL_OBJETO, luz: mira.includes('programa/servir') ? 1 : 0 },
    ),
  ];
}

/* Lo que hay una sola vez --------------------------------------------------------------------------- */

const Z_DEL_PROGRAMA = { funciones: 6.1, delante: 10.95 } as const;
/** Sube poco, porque detrás está la ración con sus letreros. */
const DEL_PROGRAMA: Mas = { aparte: [0, 0.5, 0], turno: 0.8 };
/** La de C va delante, y si subiera lo mismo taparía el nombre de la otra. */
const DE_C: Mas = { ...DEL_PROGRAMA, aparte: [0, 0.3, 0] };

interface Funcion {
  readonly id: string;
  readonly pieza: string;
  readonly nombre: string;
  /** Lo mismo, como se escribe en C++. */
  readonly traducido: string;
  readonly instruccion: string;
  readonly x: number;
  readonly z: number;
  readonly material: Material;
}
const SERVIR: Funcion = {
  id: 'servir',
  pieza: 'programa/servir',
  nombre: '_ZN6Racion6servirEv',
  traducido: 'Racion::servir()',
  instruccion: 'movb $0x1,0xc(%rdi)',
  x: 11.9,
  z: Z_DEL_PROGRAMA.funciones,
  material: 'aluminio',
};
const LA_QUE_LEE: Funcion = {
  ...SERVIR,
  id: 'servida',
  pieza: 'programa/servida',
  nombre: '_ZNK6Racion7servidaEv',
  traducido: 'Racion::servida() const',
  instruccion: 'movzbl 0xc(%rdi),%eax',
  x: -11.9,
};
const LA_DE_C: Funcion = {
  ...SERVIR,
  id: 'en-c',
  pieza: 'en-c',
  nombre: 'racion_servir, en C',
  traducido: 'racion_servir, en C',
  z: Z_DEL_PROGRAMA.delante,
  material: 'carton',
};

/** Una función compilada: sus dos instrucciones y, en el borde de delante, su nombre en el ejecutable. */
function funcion(
  { id, pieza, nombre, traducido, instruccion, x, z, material }: Funcion,
  { mira, traducidos = false }: Estado,
  { escrita = true, mas = DEL_PROGRAMA }: { readonly escrita?: boolean; readonly mas?: Mas } = {},
): readonly Solido[] {
  const luz = mira.includes(pieza) ? 1 : 0;
  const [ancho, larga, corta] = [23.4, 17.4, 4.9];
  const izquierda = x - ancho / 2 + 0.4;
  const pone = (cual: string, texto: string, en: number, mide: number): Solido =>
    caja(
      `${id}-${cual}`,
      pieza,
      [en, SUELO + 0.3, z - 0.75],
      [mide, escrita ? 0.8 + 0.3 * luz : HUELLA, 2.2],
      'papel',
      { luz, impresos: escrita ? [letra(texto, 1.25)] : [], ...mas },
    );
  return [
    caja(id, pieza, [x, SUELO, z], [ancho, 0.3, 4.1], material, {
      luz: luz * 0.6,
      impresos: [letra(traducidos ? traducido : nombre, 1.16, [-3.5, 1.2])],
    }),
    pone('una', instruccion, izquierda + larga / 2, larga),
    pone('otra', 'retq', izquierda + larga + 0.3 + corta / 2, corta),
  ];
}

const hueco = (id: string, { pieza, x, z }: Funcion, material: Material, pone: string | undefined): Solido =>
  caja(
    id,
    pieza,
    [x + 7.8, SUELO + 0.3, z + 1.2],
    [6.8, pone === undefined ? HUELLA : 0.7, 1.6],
    pone === undefined ? 'estaño' : material,
    {
      ...DEL_PROGRAMA,
      luz: pone === undefined ? 0 : 1,
      impresos: pone === undefined ? [] : [letra(pone, CUERPO)],
    },
  );

const lasFunciones = (estado: Estado): readonly Solido[] => [
  ...funcion(LA_QUE_LEE, estado),
  ...funcion(SERVIR, estado),
  // Delante de cada una, un hueco: el registro de la respuesta, y dónde se escribe si no había ninguna ración.
  hueco('respuesta', LA_QUE_LEE, 'estaño', estado.contesta),
  hueco('destino', SERVIR, 'laca', estado.escribeEn),
];

function elContador({ mira, creadas }: Estado): readonly Solido[] {
  const luz = mira.includes('programa/creadas') ? 1 : 0;
  const comun = { cuerpo: CUERPO, fondo: 3.7 } as const;
  const z = Z_DEL_PROGRAMA.delante;
  return [
    tarjeta(
      'contador',
      'programa/creadas',
      [-17.9, SUELO, z],
      {
        ...comun,
        renglones: ['creadas_', 'en .bss'],
        ancho: 11.4,
        grosor: ALTO + 0.4 * luz,
        material: 'oro',
      },
      { luz, ...DEL_PROGRAMA },
    ),
    tarjeta(
      'cuenta',
      'programa/creadas',
      [-10.05, SUELO, z],
      { ...comun, renglones: [String(creadas)], ancho: 3.9, grosor: 1.1 + 0.4 * luz, material: 'oro' },
      { luz, ...DEL_PROGRAMA },
    ),
    tarjeta('una-vez', 'programa', [-4.2, SUELO, z], {
      ...comun,
      renglones: ['una sola', 'vez'],
      ancho: 7.4,
      grosor: 0.12,
      letra: 'interfaz',
    }),
  ];
}

/** La de C, con un hilo de cada instrucción a su igual. */
function laDeC(estado: Estado): readonly Solido[] {
  const { mira, enC = false } = estado;
  const hilo = (cual: string, x: number): readonly Solido[] =>
    flecha(
      `igual-${cual}`,
      'en-c',
      [x, SUELO + 1.1, SERVIR.z + 0.1],
      [x, SUELO + 1.1, LA_DE_C.z - 1.6],
      { arco: 0.8, radio: 0.11, tendida: enC },
      { ...DE_C, luz: mira.includes('en-c') ? 1 : 0 },
    );
  return [
    ...funcion(LA_DE_C, estado, { escrita: enC, mas: DE_C }),
    ...hilo('una', 16.9),
    ...hilo('otra', 22.2),
  ];
}

const partes = (estado: Estado) => ({
  clase: laClase(estado),
  objeto: unaRacion(estado),
  nombre: [nombreDelObjeto(estado)],
  direccion: laDireccion(estado),
  funciones: lasFunciones(estado),
  contador: elContador(estado),
  enC: laDeC(estado),
});

/** Los suelos se miden en reposo, y así no cambian en ningún paso. */
const enReposo = partes(REPOSO);
const SUELOS = [
  bandeja(
    'suelo-de-la-clase',
    'clase',
    enReposo.clase.filter(({ id }) => id !== 'mirado'),
    BORDE,
  ),
  bandeja(
    'suelo-del-objeto',
    'objeto',
    enReposo.objeto.filter(({ id }) => id !== 'siguiente'),
    BORDE,
  ),
  bandeja('suelo-del-nombre', 'objeto', enReposo.nombre, { ...BORDE, margen: 0.25 }),
  bandeja('suelo-de-rdi', 'programa/rdi', enReposo.direccion.slice(0, 1), { ...BORDE, margen: 0.25 }),
  bandeja(
    'suelo-de-las-funciones',
    'programa',
    enReposo.funciones.filter(({ id }) => id !== 'respuesta'),
    { ...BORDE, material: 'resina' },
  ),
  bandeja('suelo-del-contador', 'programa', enReposo.contador, { ...BORDE, material: 'resina' }),
  bandeja('suelo-de-c', 'en-c', enReposo.enC.slice(0, 1), BORDE),
];

const todo = (estado: Estado): readonly Solido[] => [...SUELOS, ...Object.values(partes(estado)).flat()];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
