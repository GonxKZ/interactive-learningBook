/**
 * Treinta y dos bytes en papel, cada uno en su casilla, y detrás de cada cosa una cartela con lo que vale.
 *
 * La memoria va en cuatro renglones de ocho, y así se ve de un vistazo dónde caen los múltiplos de 8 y de 4. Las
 * cartelas llevan el número escrito como lo escribimos nosotros, con lo que más pesa a la izquierda. Al abrir una,
 * sube y salen de ella los hilos que la unen a sus bytes: en big-endian bajan rectos y en little-endian se cruzan.
 * Los bytes se calculan, no están escritos a mano.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Orden = 'little' | 'big';
export const COSAS = ['entero', 'texto', 'decimal', 'medida'] as const;
export type Cosa = (typeof COSAS)[number];

export interface EstadoDeLaFila {
  readonly orden: Orden;
  /** La cartela que está levantada, con sus hilos. */
  readonly abierta: Cosa | null;
  /** Dirección desde la que se leen cuatro bytes como `uint32_t`. */
  readonly lectura: number | null;
}

export const REPOSO: EstadoDeLaFila = { orden: 'little', abierta: null, lectura: null };

export const PRIMERA = 1000;
const POR_RENGLON = 8;
const ENTERO = 0x12ab_34cd;

export interface Casilla {
  readonly id: string;
  readonly pieza: string;
  readonly direccion: number;
  readonly valor: number;
}

/** Los bytes de un número, del que menos pesa al que más. */
function bytesDe(cuantos: number, escribir: (vista: DataView) => void): readonly number[] {
  const vista = new DataView(new ArrayBuffer(cuantos));
  escribir(vista);
  return Array.from({ length: cuantos }, (_, i) => vista.getUint8(i));
}

/** Dónde queda el byte que pesa 256 elevado a `peso`. */
const direccionDe = (orden: Orden, desde: number, cuantos: number, peso: number): number =>
  desde + (orden === 'little' ? peso : cuantos - 1 - peso);

interface Numero {
  readonly cosa: Cosa;
  readonly id: string;
  readonly desde: number;
  readonly bytes: readonly number[];
  readonly piezaDelPeso: (peso: number) => string;
}

const PESOS = ['pesa-1', 'pesa-256', 'pesa-65536', 'pesa-mas'] as const;

const NUMEROS: readonly Numero[] = [
  {
    cosa: 'entero',
    id: 'entero',
    desde: 1000,
    bytes: bytesDe(4, (vista) => {
      vista.setUint32(0, ENTERO, true);
    }),
    piezaDelPeso: (peso) => PESOS[peso] ?? 'entero',
  },
  {
    cosa: 'decimal',
    id: 'decimal',
    desde: 1016,
    bytes: bytesDe(8, (vista) => {
      vista.setFloat64(0, 1, true);
    }),
    piezaDelPeso: (peso) => (peso < 6 ? 'cifras-del-decimal' : 'signo-y-exponente'),
  },
  {
    cosa: 'medida',
    id: 'valor',
    desde: 1028,
    bytes: bytesDe(4, (vista) => {
      vista.setInt32(0, 7, true);
    }),
    piezaDelPeso: () => 'valor',
  },
];

const LETRAS = Array.from('café', (letra) => ({ letra, bytes: [...new TextEncoder().encode(letra)] }));
const PIEZAS_DEL_TEXTO = ['letra-c', 'letra-a', 'letra-f', 'e-empieza', 'e-sigue'] as const;

const COSA_DE: Readonly<Record<string, Cosa>> = {
  ...Object.fromEntries(PESOS.map((pieza) => [pieza, 'entero'] as const)),
  ...Object.fromEntries(PIEZAS_DEL_TEXTO.map((pieza) => [pieza, 'texto'] as const)),
  'cifras-del-decimal': 'decimal',
  'signo-y-exponente': 'decimal',
  unidad: 'medida',
  relleno: 'medida',
  valor: 'medida',
};

const SUELTAS: readonly Casilla[] = [
  ...LETRAS.flatMap(({ bytes }) => bytes).map((valor, i) => ({
    id: `texto-${i}`,
    pieza: PIEZAS_DEL_TEXTO[i] ?? 'texto',
    direccion: 1004 + i,
    valor,
  })),
  { id: 'unidad', pieza: 'unidad', direccion: 1024, valor: 'm'.charCodeAt(0) },
  // `memset` los puso a ff y nadie ha vuelto a escribir en ellos.
  ...[1025, 1026, 1027].map((direccion) => ({
    id: `relleno-${direccion}`,
    pieza: 'relleno',
    direccion,
    valor: 0xff,
  })),
];

/** Los 25 bytes que son de alguien. En los otros siete no hay nada que un programa correcto pueda mirar. */
export function casillas(orden: Orden): readonly Casilla[] {
  return [
    ...NUMEROS.flatMap(({ id, desde, bytes, piezaDelPeso }) =>
      bytes.map((valor, peso) => ({
        id: `${id}-${peso}`,
        pieza: piezaDelPeso(peso),
        direccion: direccionDe(orden, desde, bytes.length, peso),
        valor,
      })),
    ),
    ...SUELTAS,
  ];
}

/** Lo que sale al leer cuatro bytes como `uint32_t`, o cuántos de los cuatro no son de nadie. */
export function leer(
  { orden }: Pick<EstadoDeLaFila, 'orden'>,
  desde: number,
): { readonly numero: number } | { readonly sinDueno: number } {
  const porDireccion = new Map(casillas(orden).map(({ direccion, valor }) => [direccion, valor]));
  const valores = Array.from({ length: 4 }, (_, i) => porDireccion.get(desde + i)).filter(
    (valor) => valor !== undefined,
  );
  if (valores.length < 4) return { sinDueno: 4 - valores.length };
  return { numero: new DataView(Uint8Array.from(valores).buffer).getUint32(0, orden === 'little') };
}

/** Lo que pone en el marco del tipo cuando se posa. */
export function rotuloDeLaLectura(estado: Pick<EstadoDeLaFila, 'orden'>, desde: number): string {
  const leido = leer(estado, desde);
  if ('numero' in leido) return conEspacios(leido.numero);
  return leido.sinDueno === 4 ? 'no son de nadie' : `${leido.sinDueno} sin dueño`;
}

/** Si se puede poner ahí el marco: cuatro casillas del mismo renglón. */
export const cabeElMarco = (desde: number): boolean =>
  desde >= PRIMERA && desde < PRIMERA + 32 && (desde - PRIMERA) % POR_RENGLON <= POR_RENGLON - 4;

/* ---- Medidas. Una unidad, un centímetro de papel ---- */

const PASO = 1.1;
const PASO_Z = 2.35;
const MESA = 0.3;
const TARJETA = { ancho: 0.98, alto: 0.12, fondo: 0.92 } as const;
const ALTO_DE_CARTELA = 0.62;
const TURNOS = { cartelas: 0, bytes: 0.5, mesa: 1 } as const;

const columnaDe = (direccion: number): number => (direccion - PRIMERA) % POR_RENGLON;
const xDe = (direccion: number): number => (columnaDe(direccion) - (POR_RENGLON - 1) / 2) * PASO;
const zDe = (direccion: number): number => (Math.floor((direccion - PRIMERA) / POR_RENGLON) - 1.5) * PASO_Z;

const enHexadecimal = (valor: number): string => valor.toString(16).padStart(2, '0');
const conEspacios = (numero: number): string => numero.toLocaleString('es-ES').replaceAll('.', '\u202F');

const DIRECCIONES = Array.from({ length: 32 }, (_, i) => PRIMERA + i);

const FIJOS: readonly Solido[] = [
  {
    id: 'mesa',
    pieza: 'direcciones',
    forma: 'caja',
    en: [0, 0, 0.15],
    mide: [POR_RENGLON * PASO + 0.5, MESA, 4 * PASO_Z + 0.3],
    material: 'carton',
    impresos: DIRECCIONES.map((direccion) => ({
      texto: String(direccion),
      en: [xDe(direccion), zDe(direccion) + 0.66 - 0.15],
      cuerpo: 0.26,
      letra: 'codigo',
    })),
  },
  {
    id: 'hueco',
    pieza: 'hueco',
    forma: 'caja',
    en: [xDe(1009), MESA, zDe(1009)],
    mide: [TARJETA.ancho, 0.02, TARJETA.fondo],
    material: 'carton',
    tono: -0.5,
    copias: { cuantas: [7, 1, 1], paso: [PASO, 1, 1] },
  },
];

interface Cartela {
  readonly cosa: Cosa;
  readonly id: string;
  readonly pieza: string;
  readonly desde: number;
  readonly casillas: number;
  readonly cuando: { readonly cerrada: string; readonly abierta: readonly string[] };
  /** De qué columna de la cartela a qué casilla va cada hilo. */
  readonly hilos: (orden: Orden) => readonly { readonly columna: number; readonly hacia: number }[];
}

const deNumero = ({ cosa, id, desde, bytes }: Numero, cerrada: string): Cartela => ({
  cosa,
  id,
  pieza: id,
  desde,
  casillas: bytes.length,
  cuando: { cerrada, abierta: bytes.map(enHexadecimal).toReversed() },
  hilos: (orden) =>
    bytes.map((_, columna) => ({
      columna,
      hacia: direccionDe(orden, desde, bytes.length, bytes.length - 1 - columna),
    })),
});

const CERRADAS: Readonly<Record<string, string>> = {
  entero: conEspacios(ENTERO),
  decimal: '1,0',
  valor: 'valor = 7',
};

const CARTELAS: readonly Cartela[] = [
  ...NUMEROS.map((numero) => deNumero(numero, CERRADAS[numero.id] ?? '')),
  {
    cosa: 'texto',
    id: 'texto',
    pieza: 'texto',
    desde: 1004,
    casillas: 4,
    cuando: { cerrada: 'café', abierta: LETRAS.map(({ letra }) => letra) },
    // Cuatro letras y cinco bytes: de la última salen dos hilos, y uno baja al renglón siguiente.
    hilos: () =>
      LETRAS.flatMap(({ bytes }, columna) => bytes.map(() => columna)).map((columna, i) => ({
        columna,
        hacia: 1004 + i,
      })),
  },
  {
    cosa: 'medida',
    id: 'medida',
    pieza: 'medida',
    desde: 1024,
    casillas: 4,
    cuando: { cerrada: 'struct medida', abierta: ["'m'", 'nada', 'nada', 'nada'] },
    hilos: () => [{ columna: 0, hacia: 1024 }],
  },
];

const INCLINADA = 58;
/** Cuánto sube una cartela al abrirse. Las de abajo, menos: detrás tienen otro renglón que se tiene que seguir viendo. */
const SUBE: Readonly<Record<Cosa, number>> = { entero: 2.5, texto: 2.5, decimal: 2.5, medida: 0.75 };

/** Una cartela apoyada detrás de sus bytes, o levantada y con los hilos fuera. */
function cartela(una: Cartela, { orden, abierta }: EstadoDeLaFila): readonly Solido[] {
  const { id, pieza, desde, casillas: cuantas, cuando } = una;
  const esta = abierta === una.cosa;
  const centro = xDe(desde) + ((cuantas - 1) * PASO) / 2;
  const base: V3 = [centro, MESA + 0.27 + (esta ? SUBE[una.cosa] : 0), zDe(desde) - 0.72];
  // Muy poco, para que ninguna cartela tape las direcciones del renglón de detrás.
  const apartada = { aparte: [0, 0.12, 0] as const, turno: TURNOS.cartelas };
  const letra = { cuerpo: 0.42, tinta: 'tinta', letra: 'codigo' } as const;
  const impresos: readonly Impreso[] = esta
    ? cuando.abierta.map((texto, i) => ({
        ...letra,
        texto,
        en: [(i - (cuantas - 1) / 2) * PASO, 0],
        // Una palabra no puede tocar a la de al lado.
        cuerpo: texto.length > 3 ? 0.32 : letra.cuerpo,
      }))
    : [{ ...letra, texto: cuando.cerrada, en: [0, 0] }];
  return [
    {
      id: `cartela-${id}`,
      pieza,
      forma: 'caja',
      en: base,
      mide: [cuantas * PASO - 0.16, 0.05, ALTO_DE_CARTELA],
      giro: [INCLINADA, 0, 0],
      material: 'papel',
      impresos,
      ...apartada,
    },
    ...una.hilos(orden).map(({ columna, hacia }, i): Solido => {
      const pie: V3 = [xDe(hacia), MESA + TARJETA.alto, zDe(hacia) - 0.3];
      return {
        id: `hilo-${id}-${i}`,
        pieza,
        forma: 'hilo',
        en: pie,
        // Cerrada, el hilo está recogido detrás de su byte.
        hasta: esta
          ? [centro + (columna - (cuantas - 1) / 2) * PASO, base[1] - 0.2, base[2] + 0.2]
          : [pie[0], pie[1] + 0.01, pie[2]],
        radio: esta ? 0.03 : 0.001,
        material: 'papel',
        luz: esta ? 1 : 0,
        ...apartada,
      };
    }),
  ];
}

const FUERA_X = (POR_RENGLON / 2) * PASO + 1.9;

/** El carril con los dos nombres, y la pestaña que dice cuál vale. */
const mandoDelOrden = (orden: Orden): readonly Solido[] => [
  {
    id: 'orden-carril',
    pieza: 'orden',
    forma: 'caja',
    en: [-FUERA_X, 0, zDe(1000) + 0.4],
    mide: [2.9, 0.1, 1.9],
    material: 'papel',
    tono: -0.2,
    impresos: [
      { texto: 'little-endian', en: [0.2, -0.45], cuerpo: 0.3, letra: 'codigo' },
      { texto: 'big-endian', en: [0.2, 0.45], cuerpo: 0.3, letra: 'codigo' },
    ],
  },
  {
    id: 'orden-pestana',
    pieza: 'orden',
    forma: 'caja',
    en: [-FUERA_X - 1.2, 0.1, zDe(1000) + 0.4 + (orden === 'little' ? -0.45 : 0.45)],
    mide: [0.3, 0.12, 0.5],
    material: 'papel',
    luz: 1,
  },
];

const MARCO = { ancho: 4 * PASO, fondo: 1, borde: 0.07, faldon: 0.6 } as const;

/** El marco del tipo: se posa sobre cuatro bytes y dice cuánto valen. Mientras no se usa, está fuera, delante. */
function marcoDelTipo(estado: EstadoDeLaFila): Solido {
  const { lectura } = estado;
  const [x, z] = [MARCO.ancho / 2 + MARCO.borde, MARCO.fondo / 2 + MARCO.borde];
  const [dx, dz] = [MARCO.ancho / 2, MARCO.fondo / 2];
  return {
    id: 'marco',
    pieza: 'lectura',
    forma: 'hoja',
    en:
      lectura === null
        ? [2 * PASO, 0, zDe(1024) + 2.2]
        : [xDe(lectura) + 1.5 * PASO, MESA + TARJETA.alto + 0.02, zDe(lectura)],
    grosor: 0.04,
    material: 'papel',
    luz: lectura === null ? 0 : 0.35,
    aparte: [0, 0.6, 0],
    turno: TURNOS.cartelas,
    hoja: {
      contorno: [
        [-x, -z],
        [x, -z],
        [x, z + MARCO.faldon],
        [-x, z + MARCO.faldon],
      ],
      huecos: [
        [
          [-dx, -dz],
          [dx, -dz],
          [dx, dz],
          [-dx, dz],
        ],
      ],
      impresos: [
        {
          texto: lectura === null ? 'uint32_t' : `uint32_t: ${rotuloDeLaLectura(estado, lectura)}`,
          en: [0, z + MARCO.faldon / 2 - 0.05],
          cuerpo: 0.32,
          letra: 'codigo',
        },
      ],
    },
  };
}

/** La tarjeta de un byte. Se encienden las que se están leyendo y las de la cosa que está abierta. */
function tarjeta({ id, pieza, direccion, valor }: Casilla, { lectura, abierta }: EstadoDeLaFila): Solido {
  const leida = lectura !== null && direccion >= lectura && direccion < lectura + 4;
  const suya = abierta !== null && COSA_DE[pieza] === abierta;
  return {
    id,
    pieza,
    forma: 'caja',
    en: [xDe(direccion), MESA, zDe(direccion)],
    mide: [TARJETA.ancho, TARJETA.alto, TARJETA.fondo],
    material: 'papel',
    tono: pieza === 'relleno' ? -0.4 : 0.2,
    luz: leida || suya ? 1 : 0.15,
    aparte: [0, 0.25, 0],
    turno: TURNOS.bytes,
    impresos: [{ texto: enHexadecimal(valor), en: [0, 0], cuerpo: 0.5, letra: 'codigo' }],
  };
}

export const montaje = (estado: EstadoDeLaFila = REPOSO): Montaje => ({
  metros: 1e-2,
  pose: { mira: [-0.9, 0.5, 0.5], distancia: 26, grados: -10, altura: 50 },
  solidos: [
    ...FIJOS,
    ...casillas(estado.orden).map((una) => tarjeta(una, estado)),
    ...CARTELAS.flatMap((una) => cartela(una, estado)),
    ...mandoDelOrden(estado.orden),
    marcoDelTipo(estado),
  ],
});

/** Un estado por paso de cada recorrido de la lámina. Lo que dice cada texto es lo que se ve. */
export const PASOS: Readonly<Record<string, readonly EstadoDeLaFila[]>> = {
  'los-dos-ordenes': [
    REPOSO,
    { ...REPOSO, abierta: 'entero' },
    { ...REPOSO, abierta: 'entero' },
    { ...REPOSO, abierta: 'entero' },
    // «Al cambiar de orden, a la 1001»: aquí se da la vuelta, y en el paso siguiente vuelve a estar como en un PC.
    { orden: 'big', abierta: 'entero', lectura: null },
    { ...REPOSO, abierta: 'entero' },
    { orden: 'big', abierta: 'texto', lectura: null },
  ],
  'donde-puede-empezar': [
    { ...REPOSO, abierta: 'entero' },
    { ...REPOSO, abierta: 'texto' },
    REPOSO,
    { ...REPOSO, abierta: 'decimal' },
    { ...REPOSO, abierta: 'medida' },
    { ...REPOSO, abierta: 'medida' },
    { ...REPOSO, abierta: 'medida' },
  ],
  // El marco se posa sobre «caf» y media «é».
  'leer-con-otro-tipo': [
    { ...REPOSO, abierta: 'texto' },
    { ...REPOSO, lectura: 1004 },
    { ...REPOSO, lectura: 1004 },
    { ...REPOSO, abierta: 'texto', lectura: 1004 },
  ],
};

export function estadoDelPaso(recorrido: string, paso: number): EstadoDeLaFila {
  const suyo = PASOS[recorrido]?.[paso];
  if (suyo === undefined) throw new RangeError(`No hay un paso ${paso + 1} en «${recorrido}»`);
  return suyo;
}
