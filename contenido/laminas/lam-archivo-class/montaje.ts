/**
 * `Suma.class` entero, byte a byte, en filas de 32. Cada byte es una pieza más alta cuanto mayor es, así que las letras
 * forman mesetas y los ceros, llanos. En blanco van las letras de los nombres, en verde las seis constantes que hacen falta
 * para llegar de la llamada al método, y en negro, las instrucciones.
 *
 * Delante están esas seis constantes abiertas. Los hilos van de cada número a la constante que tiene ese número.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- El archivo ---- */

/** Lo que escribe `javac` 21 al compilar `Suma.java`. */
export const BYTES: readonly number[] = Array.from(
  `
  cafebabe0000004100200a000200030700040c000500060100106a6176612f6c616e672f4f626a6563740100063c696e69743e0100032829560900
  08000907000a0c000b000c0100106a6176612f6c616e672f53797374656d0100036f75740100154c6a6176612f696f2f5072696e7453747265616d
  3b0a000e000f0700100c0011001201000453756d6101000473756d6101000528494929490a001400150700160c001700180100136a6176612f696f
  2f5072696e7453747265616d0100077072696e746c6e01000428492956010004436f646501000f4c696e654e756d6265725461626c6501000d5374
  61636b4d61705461626c650100046d61696e010016285b4c6a6176612f6c616e672f537472696e673b295601000a536f7572636546696c65010009
  53756d612e6a6176610021000e0002000000000003000100050006000100190000001d00010001000000052ab70001b100000001001a0000000600
  0100000001000800110012000100190000003b000200030000000f1a1b603d1c100aa400068402f61cac00000002001a0000000e00030000000400
  040005000d0006001b000000060001fc000d010009001c001d000100190000002a000300010000000eb2000710071008b8000db60013b100000001
  001a0000000a00020000000b000d000c0001001e00000002001f`.matchAll(/[0-9a-f]{2}/gu),
  ([par]) => Number.parseInt(par, 16),
);
const byte = (en: number): number => BYTES[en] ?? 0;
/** Los números del formato llevan delante el byte más importante. */
const dos = (en: number): number => byte(en) * 256 + byte(en + 1);
const cuatro = (en: number): number => dos(en) * 65536 + dos(en + 2);

export interface Constante {
  readonly numero: number;
  readonly clase: 'Utf8' | 'Class' | 'Fieldref' | 'Methodref' | 'NameAndType';
  /** Las letras, o los números de otras constantes. */
  readonly datos: string | readonly number[];
  readonly desde: number;
  readonly hasta: number;
}
const CLASES = new Map<number, Constante['clase']>([
  [1, 'Utf8'],
  [7, 'Class'],
  [9, 'Fieldref'],
  [10, 'Methodref'],
  [12, 'NameAndType'],
]);
/** Detrás de la firma, la versión y los dos bytes que dicen cuántas hay. */
const DONDE_EMPIEZAN = 10;
function leerConstantes(): readonly Constante[] {
  const tabla: Constante[] = [];
  let desde = DONDE_EMPIEZAN;
  for (let numero = 1; numero < dos(8); numero += 1) {
    const clase = CLASES.get(byte(desde));
    if (clase === undefined)
      throw new RangeError(`La constante ${String(numero)} es de una clase desconocida`);
    const hasta = desde + (clase === 'Utf8' ? 3 + dos(desde + 1) : clase === 'Class' ? 3 : 5);
    const datos =
      clase === 'Utf8'
        ? String.fromCharCode(...BYTES.slice(desde + 3, hasta))
        : clase === 'Class'
          ? [dos(desde + 1)]
          : [dos(desde + 1), dos(desde + 3)];
    tabla.push({ numero, clase, datos, desde, hasta });
    desde = hasta;
  }
  return tabla;
}
export const CONSTANTES = leerConstantes();
const constante = (numero: number): Constante => {
  const suya = CONSTANTES[numero - 1];
  if (suya === undefined) throw new RangeError(`No hay constante ${String(numero)}`);
  return suya;
};
const textoDe = (numero: number): string => {
  const { datos } = constante(numero);
  return typeof datos === 'string' ? datos : '';
};

/** Las que se abren, con la pieza de cada una. */
const ABIERTAS = new Map<number, string>([
  [13, 'constantes/metodo'],
  [14, 'constantes/clase'],
  [15, 'constantes/nombre-y-tipo'],
  [16, 'constantes/textos'],
  [17, 'constantes/textos'],
  [18, 'constantes/textos'],
]);

type Que =
  | 'firma'
  | 'version'
  | 'numeros'
  | 'letras'
  | 'abierta'
  | 'identidad'
  | 'campos'
  | 'metodo'
  | 'instrucciones'
  | 'notas'
  | 'lineas'
  | 'atributos';
/** Unos bytes seguidos que son de la misma pieza y de la misma clase. */
interface Tramo {
  readonly pieza: string;
  readonly que: Que;
  readonly hasta: number;
}

const tramosDeConstantes: readonly Tramo[] = [
  { pieza: 'constantes', que: 'numeros', hasta: DONDE_EMPIEZAN },
  ...CONSTANTES.flatMap(({ numero, clase, desde, hasta }): readonly Tramo[] => {
    const pieza = ABIERTAS.get(numero);
    if (pieza !== undefined) return [{ pieza, que: 'abierta', hasta }];
    return clase === 'Utf8'
      ? [
          { pieza: 'constantes', que: 'numeros', hasta: desde + 3 },
          { pieza: 'constantes', que: 'letras', hasta },
        ]
      : [{ pieza: 'constantes', que: 'numeros', hasta }];
  }),
];

/** Dónde están las instrucciones de cada método, por su nombre. */
const instrucciones = new Map<string, readonly [desde: number, hasta: number]>();
/** Los métodos de esta clase llevan un solo atributo, `Code`, con otros dentro. */
function leerMetodos(donde: number): readonly Tramo[] {
  const tramos: Tramo[] = [{ pieza: 'metodos', que: 'metodo', hasta: donde + 2 }];
  let desde = donde + 2;
  for (let i = 0; i < dos(donde); i += 1) {
    const nombre = textoDe(dos(desde + 2));
    const deEste = (parte: string): string =>
      nombre === 'suma' ? `metodos/suma${parte}` : nombre === 'main' ? 'metodos/main' : 'metodos';
    // Permisos, nombre, tipo y cuántos atributos lleva.
    const codigo = desde + 8;
    // El nombre y el largo del atributo, la pila, las variables y cuántas instrucciones hay.
    const primera = codigo + 14;
    const detras = primera + cuatro(codigo + 10);
    instrucciones.set(nombre, [primera, detras]);
    tramos.push(
      { pieza: deEste(''), que: 'metodo', hasta: codigo },
      { pieza: deEste('/codigo'), que: 'metodo', hasta: primera },
      { pieza: deEste('/codigo'), que: 'instrucciones', hasta: detras },
      // La tabla de excepciones, vacía, y cuántos atributos hay dentro de este.
      { pieza: deEste('/codigo'), que: 'metodo', hasta: detras + 4 },
    );
    desde = detras + 4;
    for (let j = 0; j < dos(detras + 2); j += 1) {
      const notas = textoDe(dos(desde)) === 'StackMapTable';
      desde += 6 + cuatro(desde + 2);
      tramos.push({
        pieza: deEste(notas ? '/codigo/notas' : '/codigo/lineas'),
        que: notas ? 'notas' : 'lineas',
        hasta: desde,
      });
    }
  }
  return tramos;
}
const TRAS_LAS_CONSTANTES = CONSTANTES.at(-1)?.hasta ?? DONDE_EMPIEZAN;
const TRAMOS: readonly Tramo[] = [
  { pieza: 'cabecera/magia', que: 'firma', hasta: 4 },
  { pieza: 'cabecera/version', que: 'version', hasta: 8 },
  ...tramosDeConstantes,
  { pieza: 'identidad', que: 'identidad', hasta: TRAS_LAS_CONSTANTES + 8 },
  { pieza: 'campos', que: 'campos', hasta: TRAS_LAS_CONSTANTES + 10 },
  ...leerMetodos(TRAS_LAS_CONSTANTES + 10),
  { pieza: 'atributos', que: 'atributos', hasta: BYTES.length },
];
const DE_CADA_BYTE: readonly Tramo[] = TRAMOS.flatMap((tramo, i) =>
  Array.from({ length: tramo.hasta - (TRAMOS[i - 1]?.hasta ?? 0) }, () => tramo),
);
export const PIEZA_DEL_BYTE: readonly string[] = DE_CADA_BYTE.map(({ pieza }) => pieza);

/** `invokestatic`, con el número de la constante a la que llama. */
const LLAMADA = ((): number => {
  const [desde, hasta] = instrucciones.get('main') ?? [0, 0];
  const donde = BYTES.findIndex((b, i) => i >= desde && i < hasta && b === 0xb8 && dos(i + 1) === 13);
  if (donde === -1) throw new RangeError('`main` no llama a la 13');
  return donde;
})();
/** Dónde empieza el método al que se llama: el que tiene el mismo nombre y el mismo tipo. */
const DE_SUMA = PIEZA_DEL_BYTE.indexOf('metodos/suma');

/* ---- Los pasos ---- */

const CAMINO = [
  'metodos/main',
  'constantes/metodo',
  'constantes/clase',
  'constantes/nombre-y-tipo',
  'constantes/textos',
  'metodos/suma',
  'metodos/suma/codigo',
] as const;
const DE_SEGUIDO = ['cabecera', 'constantes', 'identidad', 'campos', 'metodos', 'atributos'] as const;
export interface Estado {
  /** Hasta qué paso del camino está abierto lo de delante. En el papel, todo. */
  readonly van: number;
  readonly toca: (typeof CAMINO)[number] | (typeof DE_SEGUIDO)[number] | null;
}
export const REPOSO: Estado = { van: CAMINO.length, toca: null };
export const estadoDelPaso = pasosDe<Estado>({
  'de-la-llamada-al-metodo': CAMINO.map((toca, i) => ({ van: i + 1, toca })),
  'de-principio-a-fin': DE_SEGUIDO.map((toca) => ({ ...REPOSO, toca })),
}) satisfies EstadoDelPaso<Estado>;
/** Se enciende la pieza de la que se habla, con sus partes. */
const luzDe = (pieza: string, { toca }: Estado): number =>
  toca !== null && (pieza === toca || pieza.startsWith(`${toca}/`)) ? 1 : 0;
const abierto = (paso: (typeof CAMINO)[number], { van }: Estado): boolean => van > CAMINO.indexOf(paso);

/* ---- El archivo, en filas ---- */

const POR_FILA = 32;
const FILAS = Math.ceil(BYTES.length / POR_FILA);
const ANCHO = 26;
const LADO = { x: 0.8, z: 0.6 } as const;
/** Cada fila está un poco más alta que la de delante, y así no se tapan. */
const SUBE = 0.25;
const PIE = 4.8;
const DETRAS = -10;
const alturaDe = (fila: number): number => PIE + (FILAS - 1 - fila) * SUBE;
function enElArchivo(i: number): V3 {
  const [fila, columna] = [Math.floor(i / POR_FILA), i % POR_FILA];
  return [(columna - (POR_FILA - 1) / 2) * LADO.x, alturaDe(fila), DETRAS + (fila + 0.5) * LADO.z];
}

const COMO_ES: Readonly<Record<Que, { readonly material: Material; readonly tono: number }>> = {
  firma: { material: 'cobre', tono: 0 },
  version: { material: 'cobre', tono: 0.4 },
  numeros: { material: 'carton', tono: -0.15 },
  letras: { material: 'papel', tono: 0 },
  abierta: { material: 'laca', tono: 0 },
  identidad: { material: 'oro', tono: 0 },
  campos: { material: 'tungsteno', tono: 0 },
  metodo: { material: 'aluminio', tono: 0 },
  instrucciones: { material: 'resina', tono: 0 },
  notas: { material: 'ceramica', tono: 0 },
  lineas: { material: 'electrodo', tono: 0 },
  atributos: { material: 'oxido', tono: 0 },
};
/** Al separar las piezas, cada parte sube a su altura. */
const ALZA: readonly (readonly [pieza: string, cuanto: number])[] = [
  ['metodos/suma/codigo', 1.5],
  ['metodos/suma', 1],
  ['metodos/main', 1],
  ['metodos', 0.5],
  ['cabecera', 1.2],
  ['identidad', 1],
  ['campos', 1.6],
  ['atributos', 1.6],
];
const separado = (pieza: string): Mas => ({
  aparte: [0, ALZA.find(([una]) => pieza.startsWith(una))?.[1] ?? 0, 0],
});

const losBytes = (estado: Estado): readonly Solido[] =>
  DE_CADA_BYTE.map(({ pieza, que }, i) =>
    caja(
      `byte/${String(i)}`,
      pieza,
      enElArchivo(i),
      [LADO.x - 0.05, 0.12 + (0.5 * byte(i)) / 255, LADO.z - 0.05],
      COMO_ES[que].material,
      { tono: COMO_ES[que].tono, luz: luzDe(pieza, estado), ...separado(pieza) },
    ),
  );
const lasFilas: readonly Solido[] = Array.from({ length: FILAS }, (_, fila) =>
  caja(
    `fila/${String(fila)}`,
    null,
    [0, 0, DETRAS + (fila + 0.5) * LADO.z],
    [ANCHO, alturaDe(fila), LADO.z],
    'plastico',
  ),
);

/* ---- Lo que se lee ---- */

const CUERPO = 1.25;
const ALTO = 1.55;
/** Lo de detrás queda más lejos, y va más grande para que en un móvil se lea igual. */
const DEL_FONDO = 1.2;
/** Lo que ocupa un texto con su margen. */
const paraLeer = (texto: string, veces = 1): number =>
  (Array.from(texto).length * 0.62 * CUERPO + 0.65) * veces;
interface Ficha extends Mas {
  readonly dice: string;
  readonly ancho?: number;
  readonly veces?: number;
  readonly material?: 'papel' | 'laca' | 'resina';
}
/** Una ficha en cuesta. `en` es el centro de su borde de delante. */
const ficha = (
  id: string,
  pieza: string | null,
  en: V3,
  { dice, veces = 1, ancho = paraLeer(dice, veces), material = 'papel', ...mas }: Ficha,
): Solido =>
  enCuesta(
    caja(id, pieza, en, [ancho, 0.25, ALTO * veces], material, {
      impresos: [letra(dice, CUERPO * veces, [0, 0], material === 'papel' ? {} : { tinta: 'claro' })],
      ...mas,
    }),
  );

/** Los rótulos del archivo: los de la cabecera, detrás, y los otros dos, donde no tapan nada de lo que se abre. */
function losRotulos(estado: Estado): readonly Solido[] {
  const izquierda = -ANCHO / 2 + 0.1;
  const ancho = (dice: string): number => paraLeer(dice, DEL_FONDO);
  const arriba = alturaDe(0) + 0.35;
  const [firma, version, titulo] = ['CAFEBABE', '65.0', 'Suma.class'];
  const encima = (dice: string, pieza: string, fila: number, x: number): Solido =>
    ficha(
      `rotulo/${pieza}`,
      pieza,
      [x, alturaDe(fila - 1) + 0.3, DETRAS + (fila + 1) * LADO.z],
      // Sube más que los bytes que tiene delante, que si no lo tapan.
      { dice, veces: DEL_FONDO, luz: luzDe(pieza, estado), aparte: [0, 1.6, 0] },
    );
  return [
    caja(
      'cabecera/repisa',
      'cabecera',
      [izquierda + (ancho(firma) + ancho(version) + 0.1) / 2, alturaDe(0), DETRAS - 0.65],
      [ancho(firma) + ancho(version) + 0.1, 0.35, 1.3],
      'plastico',
      { luz: luzDe('cabecera', estado), ...separado('cabecera') },
    ),
    ficha('rotulo/firma', 'cabecera/magia', [izquierda + ancho(firma) / 2, arriba, DETRAS - 0.1], {
      dice: firma,
      veces: DEL_FONDO,
      luz: luzDe('cabecera/magia', estado),
      ...separado('cabecera'),
    }),
    ficha(
      'rotulo/version',
      'cabecera/version',
      [izquierda + ancho(firma) + 0.1 + ancho(version) / 2, arriba, DETRAS - 0.1],
      { dice: version, veces: DEL_FONDO, luz: luzDe('cabecera/version', estado), ...separado('cabecera') },
    ),
    ficha('rotulo/titulo', null, [ANCHO / 2 - 0.1 - ancho(titulo) / 2, arriba, DETRAS - 0.1], {
      dice: titulo,
      veces: DEL_FONDO,
      material: 'resina',
    }),
    encima('constantes', 'constantes', 8, ANCHO / 2 - 0.1 - ancho('constantes') / 2),
    encima('métodos', 'metodos', 11, izquierda + ancho('métodos') / 2),
  ];
}

/* ---- Las seis constantes, abiertas ---- */

const ESCALON = { fondo: 1.8, baja: 0.85 } as const;
const DELANTE = DETRAS + FILAS * LADO.z;
/** El borde de delante de una ficha en uno de los cinco escalones que hay delante del archivo. */
const enElEscalon = (cual: number, x: number): V3 => [
  x,
  PIE - (cual + 1) * ESCALON.baja,
  DELANTE + (cual + 1) * ESCALON.fondo - 0.15,
];
const losEscalones: readonly Solido[] = [0, 1, 2, 3, 4].map((cual) =>
  caja(
    `escalon/${String(cual)}`,
    null,
    [0, 0, DELANTE + (cual + 0.5) * ESCALON.fondo],
    [ANCHO, PIE - (cual + 1) * ESCALON.baja, ESCALON.fondo],
    'carton',
  ),
);

const CASILLA = 2.1;
/** Lo que todavía no se ha abierto espera debajo de sus bytes. */
const guardada = (id: string, pieza: string, i: number, material: Material): Solido => {
  const [x, y, z] = enElArchivo(i);
  return caja(id, pieza, [x, y - 0.2, z], [0.4, 0.1, 0.4], material);
};

interface Puesta {
  readonly numero: number;
  readonly escalon: number;
  /** El borde izquierdo de su ficha verde. */
  readonly x: number;
}
const PUESTAS: readonly Puesta[] = [
  { numero: 13, escalon: 0, x: -6.2 },
  { numero: 14, escalon: 1, x: -7.15 },
  { numero: 15, escalon: 1, x: -0.05 },
  { numero: 16, escalon: 2, x: -5.9 },
  { numero: 17, escalon: 2, x: 0.1 },
  { numero: 18, escalon: 2, x: 6.1 },
];
const paso = (pieza: string): (typeof CAMINO)[number] =>
  CAMINO.find((una) => una === pieza) ?? 'metodos/main';

/** Una constante es su número, en verde, y lo que lleva: otros números o unas letras. */
function abrir({ numero, escalon, x }: Puesta, estado: Estado): readonly Solido[] {
  const { datos, desde } = constante(numero);
  const pieza = ABIERTAS.get(numero) ?? 'constantes';
  const luz = luzDe(pieza, estado);
  const lleva = typeof datos === 'string' ? [datos] : datos.map(String);
  const cartas: readonly { readonly id: string; readonly dice: string; readonly verde: boolean }[] = [
    { id: `numero/${String(numero)}`, dice: String(numero), verde: true },
    ...lleva.map((dice) => ({
      id: typeof datos === 'string' ? `letras/${String(numero)}` : `dice/${String(numero)}-${dice}`,
      dice,
      verde: false,
    })),
  ];
  let izquierda = x;
  return cartas.map(({ id, dice, verde }) => {
    const material = verde ? 'laca' : 'papel';
    if (!abierto(paso(pieza), estado)) return guardada(id, pieza, desde, material);
    const ancho = /^\d+$/u.test(dice) ? CASILLA : paraLeer(dice);
    izquierda += ancho;
    return ficha(id, pieza, enElEscalon(escalon, izquierda - ancho / 2), {
      dice,
      ancho: ancho - 0.06,
      material,
      luz,
    });
  });
}

const enHex = (valor: number): string => valor.toString(16).padStart(2, '0');
/** Los tres bytes de la llamada, los únicos que están fuera desde el principio. */
const DE_LA_LLAMADA = -12.9;
const POR_BYTE = 1.85;
const laLlamada = (estado: Estado): readonly Solido[] =>
  [0, 1, 2].map((i) =>
    ficha(`dice/llamada-${String(i)}`, 'metodos/main', enElEscalon(0, DE_LA_LLAMADA + (i + 0.5) * POR_BYTE), {
      dice: enHex(byte(LLAMADA + i)),
      ancho: POR_BYTE - 0.06,
      material: 'resina',
      luz: luzDe('metodos/main', estado),
    }),
  );

/** El método que se busca lleva los mismos dos números que la 15, y va justo debajo de ella. */
const DEL_METODO = { rotulo: 'método', x: 2.05 - paraLeer('método') } as const;
const enElMetodo = (i: number): V3 =>
  enElEscalon(3, DEL_METODO.x + paraLeer(DEL_METODO.rotulo) + (i + 0.5) * CASILLA);
function elMetodo(estado: Estado): readonly Solido[] {
  const pieza = 'metodos/suma';
  const luz = luzDe(pieza, estado);
  const dentro = !abierto(pieza, estado);
  return [
    dentro
      ? guardada('rotulo/metodo', pieza, DE_SUMA, 'papel')
      : ficha('rotulo/metodo', pieza, enElEscalon(3, DEL_METODO.x + paraLeer(DEL_METODO.rotulo) / 2), {
          dice: DEL_METODO.rotulo,
          luz,
        }),
    ...[dos(DE_SUMA + 2), dos(DE_SUMA + 4)].map((numero, i) =>
      dentro
        ? guardada(`dice/metodo-${String(numero)}`, pieza, DE_SUMA + 2 + 2 * i, 'papel')
        : ficha(`dice/metodo-${String(numero)}`, pieza, enElMetodo(i), {
            dice: String(numero),
            ancho: CASILLA - 0.06,
            luz,
          }),
    ),
  ];
}

const [PRIMERA, ULTIMA] = instrucciones.get('suma') ?? [0, 0];
const POR_INSTRUCCION = 1.72;
function lasInstrucciones(estado: Estado): readonly Solido[] {
  const pieza = 'metodos/suma/codigo';
  return BYTES.slice(PRIMERA, ULTIMA).map((valor, i, todas) =>
    abierto(pieza, estado)
      ? ficha(
          `instruccion/${String(i)}`,
          pieza,
          enElEscalon(4, (i - (todas.length - 1) / 2) * POR_INSTRUCCION),
          {
            dice: enHex(valor),
            ancho: POR_INSTRUCCION - 0.05,
            material: 'resina',
            luz: luzDe(pieza, estado),
          },
        )
      : guardada(`instruccion/${String(i)}`, pieza, PRIMERA + i, 'resina'),
  );
}

/* ---- Los hilos ---- */

/** Dónde está la ficha de una constante, y la casilla número `i` de las que lleva detrás. */
function enSuPuesto(numero: number, i = 0): V3 {
  const puesta = PUESTAS.find((una) => una.numero === numero);
  if (puesta === undefined) throw new RangeError(`La ${String(numero)} no está abierta`);
  return enElEscalon(puesta.escalon, puesta.x + (i + 0.5) * CASILLA);
}
/** El borde de arriba de una ficha en cuesta, visto desde el de abajo. */
const PENDIENTE = (35 * Math.PI) / 180;
const porArriba = ([x, y, z]: V3): V3 => [
  x,
  y + ALTO * Math.sin(PENDIENTE) + 0.12,
  z - ALTO * Math.cos(PENDIENTE) - 0.12,
];
/** Por el hueco que queda entre una fila de fichas y la siguiente, para no pisar ningún número. */
const porAbajo = ([x, y, z]: V3): V3 => [x, y + 0.12, z + 0.2];
const porElCanto = ([x, y, z]: V3): V3 => [
  x,
  y + (ALTO / 2) * Math.sin(PENDIENTE) + 0.3,
  z - (ALTO / 2) * Math.cos(PENDIENTE),
];

function losHilos(estado: Estado): readonly Solido[] {
  const deAbajoArriba = ([13, 14, 15] as const).flatMap((numero) => {
    const { datos } = constante(numero);
    return typeof datos === 'string'
      ? []
      : datos.map((otra, i) => ({
          id: `va/${String(numero)}-${String(otra)}`,
          pieza: ABIERTAS.get(numero) ?? 'constantes',
          de: porAbajo(enSuPuesto(numero, i + 1)),
          a: porArriba(enSuPuesto(otra)),
          cuando: ABIERTAS.get(otra) ?? 'constantes',
          arco: 0.1,
        }));
  });
  const todos = [
    {
      id: 'va/llamada-13',
      pieza: 'metodos/main',
      de: porElCanto(enElEscalon(0, DE_LA_LLAMADA + 3 * POR_BYTE - 0.1)),
      a: porElCanto(enElEscalon(0, (PUESTAS[0]?.x ?? 0) + 0.1)),
      cuando: 'constantes/metodo',
      arco: 0.5,
    },
    ...deAbajoArriba,
    ...[17, 18].map((numero, i) => ({
      id: `va/metodo-${String(numero)}`,
      pieza: 'metodos/suma',
      de: porArriba(enElMetodo(i)),
      a: porAbajo(enSuPuesto(numero)),
      cuando: 'metodos/suma',
      arco: 0.1,
    })),
  ];
  return todos.flatMap(({ id, pieza, de, a, cuando, arco }) =>
    flecha(
      id,
      pieza,
      de,
      a,
      { radio: 0.1, arco, tendida: abierto(paso(cuando), estado) },
      { luz: luzDe(pieza, estado) },
    ),
  );
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...lasFilas,
  ...losBytes(estado),
  ...losRotulos(estado),
  ...losEscalones,
  ...laLlamada(estado),
  ...PUESTAS.flatMap((puesta) => abrir(puesta, estado)),
  ...elMetodo(estado),
  ...lasInstrucciones(estado),
  ...losHilos(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 42 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
