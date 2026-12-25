/**
 * Lo que se escribe arriba, y debajo en qué se convierte. Cada línea de la clase es del material de lo que queda de ella:
 * de cobre los miembros y sus bytes, de aluminio las funciones y de oro el contador. Las de papel no dejan nada.
 *
 * Los dieciséis bytes van en fila, cada uno debajo de la línea que lo pide. Los valores son los de `racion.cpp`, tal como
 * quedan en la memoria de un x86-64, con el byte que menos pesa delante.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántos miembros tienen ya su valor: la fracción, los gramos y `servida_`. */
  readonly nacidos: 0 | 1 | 2 | 3;
  readonly servida?: boolean;
  /** Hasta dónde ha ido la dirección: está en `rdi`, o ya se le han sumado los 12. */
  readonly direccion?: 'rdi' | 'suma';
  /** El constructor está mirando los gramos. */
  readonly comprueba?: boolean;
  readonly creadas: 0 | 1;
  /** Se ha puesto al lado la función de C. */
  readonly enC?: boolean;
  readonly mira?: string;
}

const HECHA = { nacidos: 3, creadas: 1, enC: true } as const;
const SERVIDA = { ...HECHA, servida: true, direccion: 'suma' } as const;
export const REPOSO: Estado = SERVIDA;
export const estadoDelPaso = pasosDe<Estado>({
  servir: [
    { ...HECHA, mira: 'clase/funciones' },
    { ...HECHA, direccion: 'rdi', mira: 'programa/rdi' },
    { ...HECHA, direccion: 'suma', mira: 'programa/servir' },
    { ...SERVIDA, mira: 'objeto/servida' },
  ],
  nacer: [
    { nacidos: 0, creadas: 0, mira: 'objeto' },
    { nacidos: 1, creadas: 0, mira: 'objeto/parte' },
    { nacidos: 2, creadas: 0, mira: 'objeto/gramos' },
    { nacidos: 3, creadas: 0, mira: 'objeto/servida' },
    { nacidos: 3, creadas: 0, comprueba: true, mira: 'clase/constructor' },
    { nacidos: 3, creadas: 1, mira: 'programa/creadas' },
  ],
  'en-c': [
    { ...SERVIDA, enC: false, mira: 'programa/servir' },
    { ...SERVIDA, mira: 'en-c' },
    { ...SERVIDA, mira: 'clase/invariante' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.2;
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

/** Los miembros, por orden, con lo que hay en cada uno de sus bytes y cuándo les toca nacer. */
const MIEMBROS = [
  { id: 'num', pieza: 'objeto/parte/num', bytes: ['03', '00', '00', '00'], nace: 1 },
  { id: 'den', pieza: 'objeto/parte/den', bytes: ['04', '00', '00', '00'], nace: 1 },
  { id: 'gramos', pieza: 'objeto/gramos', bytes: ['fa', '00', '00', '00'], nace: 2 },
  { id: 'servida', pieza: 'objeto/servida', bytes: ['00'], nace: 3 },
  { id: 'relleno', pieza: 'objeto/relleno', bytes: ['', '', ''], nace: 4 },
] as const;

const BYTES = MIEMBROS.flatMap(({ id, pieza, bytes, nace }, cual) =>
  bytes.map((texto) => ({ miembro: id, pieza, texto, nace, cual })),
).map((byte, i) => ({ ...byte, i, desde: PRIMERO + i * BYTE.paso + byte.cual * JUNTA }));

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
  nombre: { z: -12.9, cuerpo: 1.45 },
  publico: { z: -10.4, cuerpo: 1.42 },
  privado: { z: -7.9, cuerpo: 1.35 },
  miembros: { z: -5.45, cuerpo: 1.3 },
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
  publico: { pieza: 'clase', linea: 'publico', tramo: [-23.6, -16.2], texto: 'public:', material: 'resina' },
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
  privado: { pieza: 'clase', linea: 'privado', tramo: [-23.6, -16.2], texto: 'private:', material: 'resina' },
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

function laClase({ mira, comprueba = false }: Estado): readonly Solido[] {
  const { z, cuerpo } = LINEAS.publico;
  return [
    ...Object.entries(TROZOS).map(([id, { pieza, linea, tramo, texto, material = 'papel', corrido = 0 }]) => {
      const luz = mira === pieza ? 1 : 0;
      return caja(
        `linea-${id}`,
        pieza,
        [enMedio(tramo), SUELO, LINEAS[linea].z],
        [anchoDe(tramo), ALTO + 0.4 * luz, 2.3],
        material,
        { impresos: [letra(texto, LINEAS[linea].cuerpo, [corrido, 0])], luz, ...DE_LA_CLASE },
      );
    }),
    // El constructor mira los gramos, y el número se va hasta su línea.
    caja(
      'mirado',
      'clase/constructor',
      comprueba ? [-3.7, SUELO + ALTO + 0.4, z] : [enMedio(tramoDe('gramos')), SUELO, Z_DEL_OBJETO.bytes],
      comprueba ? [7, 0.35, 1.9] : [3.6, HUELLA / 2, 1],
      'cobre',
      {
        impresos: comprueba ? [letra('250 > 0', cuerpo)] : [],
        luz: comprueba ? 0.8 : 0,
        // Mientras no lo mira nadie, está debajo de sus bytes y sube con ellos.
        ...(comprueba ? DE_LA_CLASE : DEL_OBJETO),
      },
    ),
  ];
}

/* Una ración -------------------------------------------------------------------------------------- */

function unaRacion({ nacidos, servida = false, mira }: Estado): readonly Solido[] {
  const mirado = (pieza: string): boolean =>
    mira === pieza || (mira === 'objeto/parte' && pieza.startsWith('objeto/parte/'));
  const letrero = (
    id: string,
    pieza: string,
    tramo: Tramo,
    texto: string,
    cual: Impreso['letra'] = 'codigo',
  ): Solido =>
    caja(
      `letrero-${id}`,
      pieza,
      [enMedio(tramo), SUELO, Z_DEL_OBJETO.letreros],
      [anchoDe(tramo), 0.12, 2.1],
      'papel',
      { impresos: [letra(texto, CUERPO, [0, 0], { letra: cual })], luz: mirado(pieza) ? 0.6 : 0 },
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
      { tono: -0.4, luz: mira === 'objeto/parte' ? 1 : 0 },
    ),
    ...BYTES.flatMap(({ i, desde, miembro, pieza, texto, nace }) => {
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
            impresos: nacido ? [letra(miembro === 'servida' && servida ? '01' : texto, 1.3)] : [],
            ...DEL_OBJETO,
          },
        ),
        caja(`cota-${String(i)}`, pieza, [x, base, Z_DEL_OBJETO.cotas], [BYTE.ancho, 0.05, 1.4], 'carton', {
          impresos: [letra(String(i), i > 9 ? 1.32 : 1.18, [0, 0], { letra: 'interfaz' })],
        }),
      ];
    }),
    letrero('num', 'objeto/parte/num', tramoDe('num'), nacidos >= 1 ? 'num_ 3' : 'num_'),
    letrero('den', 'objeto/parte/den', tramoDe('den'), nacidos >= 1 ? 'den_ 4' : 'den_'),
    letrero(
      'gramos',
      'objeto/gramos',
      [tramoDe('gramos')[0], izquierda - 1.15],
      nacidos >= 2 ? 'gramos_ 250' : 'gramos_',
    ),
    letrero(
      'servida',
      'objeto/servida',
      [izquierda - 1, derecha + 1],
      nacidos < 3 ? '…' : servida ? 'true' : 'false',
    ),
    letrero('relleno', 'objeto/relleno', [derecha + 1.15, tramoDe('relleno')[1]], 'relleno', 'interfaz'),
  ];
}

const X_DEL_NOMBRE = -20.4;
const nombreDelObjeto = ({ mira }: Estado): Solido =>
  tarjeta(
    'comida',
    'objeto',
    [X_DEL_NOMBRE, SUELO, Z_DEL_OBJETO.letreros],
    { renglones: ['comida'], cuerpo: CUERPO, ancho: 6.6, fondo: 2.1, grosor: 0.12 },
    { luz: mira === 'objeto' ? 1 : 0 },
  );

/** La dirección va de `rdi` al primer byte, y de ahí doce más allá. */
function laDireccion({ direccion, mira }: Estado): readonly Solido[] {
  const alto = SUELO + 1.15;
  const detras = Z_DEL_OBJETO.bytes - 1;
  const [primero, doce] = [PRIMERO + 0.5, enMedio(tramoDe('servida'))];
  return [
    tarjeta(
      'rdi',
      'programa/rdi',
      [X_DEL_NOMBRE, SUELO, Z_DEL_OBJETO.bytes + 0.45],
      {
        renglones: ['rdi', direccion === undefined ? '…' : '&comida'],
        cuerpo: CUERPO,
        ancho: 6.65,
        fondo: 3.7,
        grosor: mira === 'programa/rdi' ? 1.3 : 0.9,
        material: 'estaño',
      },
      { luz: mira === 'programa/rdi' ? 1 : 0, ...DEL_OBJETO },
    ),
    ...flecha(
      'de-rdi-al-primero',
      'programa/rdi',
      [X_DEL_NOMBRE + 3.1, SUELO + 0.9, detras],
      [primero, alto, detras],
      { arco: 0.7, radio: 0.11, tendida: direccion !== undefined },
      { ...DEL_OBJETO, luz: mira === 'programa/rdi' ? 1 : 0 },
    ),
    ...flecha(
      'mas-doce',
      'programa/servir',
      [primero, alto, detras],
      [doce, alto - 0.25, detras],
      { arco: 1.1, radio: 0.11, tendida: direccion === 'suma' },
      { ...DEL_OBJETO, luz: mira === 'programa/servir' ? 1 : 0 },
    ),
  ];
}

/* Lo que hay una sola vez --------------------------------------------------------------------------- */

const Z_DEL_PROGRAMA = { funciones: 6.1, delante: 10.95 } as const;
const DEL_PROGRAMA: Mas = { aparte: [0, 0.9, 0], turno: 0.8 };
/** La de C va delante, y si subiera lo mismo taparía el nombre de la otra. */
const DE_C: Mas = { ...DEL_PROGRAMA, aparte: [0, 0.6, 0] };

interface Funcion {
  readonly id: string;
  readonly pieza: string;
  readonly nombre: string;
  readonly instruccion: string;
  readonly x: number;
  readonly z: number;
  readonly material: Material;
}
const SERVIR: Funcion = {
  id: 'servir',
  pieza: 'programa/servir',
  nombre: '_ZN6Racion6servirEv',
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
  instruccion: 'movzbl 0xc(%rdi),%eax',
  x: -11.9,
};
const LA_DE_C: Funcion = {
  ...SERVIR,
  id: 'en-c',
  pieza: 'en-c',
  nombre: 'racion_servir, en C',
  z: Z_DEL_PROGRAMA.delante,
  material: 'carton',
};

/** Una función compilada: sus dos instrucciones y, en el borde de delante, su nombre en el ejecutable. */
function funcion(
  { id, pieza, nombre, instruccion, x, z, material }: Funcion,
  {
    mira,
    escrita = true,
    mas = DEL_PROGRAMA,
  }: { readonly mira: string | undefined; readonly escrita?: boolean; readonly mas?: Mas },
): readonly Solido[] {
  const luz = mira === pieza ? 1 : 0;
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
      impresos: [letra(nombre, 1.15, [-3.6, 1.2])],
    }),
    pone('una', instruccion, izquierda + larga / 2, larga),
    pone('otra', 'retq', izquierda + larga + 0.3 + corta / 2, corta),
  ];
}

const lasFunciones = ({ mira }: Estado): readonly Solido[] => [
  ...funcion(LA_QUE_LEE, { mira }),
  ...funcion(SERVIR, { mira }),
];

function elContador({ mira, creadas }: Estado): readonly Solido[] {
  const luz = mira === 'programa/creadas' ? 1 : 0;
  const comun = { cuerpo: CUERPO, fondo: 3.7 } as const;
  const z = Z_DEL_PROGRAMA.delante;
  return [
    tarjeta(
      'contador',
      'programa/creadas',
      [-17.9, SUELO, z],
      { ...comun, renglones: ['creadas_', 'en .bss'], ancho: 11.4, grosor: ALTO, material: 'oro' },
      { luz, ...DEL_PROGRAMA },
    ),
    tarjeta(
      'cuenta',
      'programa/creadas',
      [-10.05, SUELO, z],
      { ...comun, renglones: [String(creadas)], ancho: 3.9, grosor: 1.1, material: 'oro' },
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
function laDeC({ mira, enC = false }: Estado): readonly Solido[] {
  const hilo = (cual: string, x: number): readonly Solido[] =>
    flecha(
      `igual-${cual}`,
      'en-c',
      [x, SUELO + 1.1, SERVIR.z + 0.1],
      [x, SUELO + 1.1, LA_DE_C.z - 1.6],
      { arco: 0.8, radio: 0.11, tendida: enC },
      { ...DE_C, luz: mira === 'en-c' ? 1 : 0 },
    );
  return [
    ...funcion(LA_DE_C, { mira, escrita: enC, mas: DE_C }),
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
  bandeja('suelo-del-objeto', 'objeto', enReposo.objeto, BORDE),
  bandeja('suelo-del-nombre', 'objeto', enReposo.nombre, { ...BORDE, margen: 0.25 }),
  bandeja('suelo-de-rdi', 'programa/rdi', enReposo.direccion.slice(0, 1), { ...BORDE, margen: 0.25 }),
  bandeja('suelo-de-las-funciones', 'programa', enReposo.funciones, { ...BORDE, material: 'resina' }),
  bandeja('suelo-del-contador', 'programa', enReposo.contador, { ...BORDE, material: 'resina' }),
  bandeja('suelo-de-c', 'en-c', enReposo.enC.slice(0, 1), BORDE),
];

const todo = (estado: Estado): readonly Solido[] => [...SUELOS, ...Object.values(partes(estado)).flat()];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
