/**
 * Un `double` abierto bit a bit.
 *
 * A la izquierda están los 64 bits, un taco por cada uno, alto y encendido si vale 1. Van en cuatro renglones de
 * dieciséis, con cuatro cifras hexadecimales debajo de cada uno, porque en una sola fila no se leerían en un teléfono.
 * Cada campo tiene al lado lo que quiere decir: detrás, el signo y la placa del exponente con su pesa de 1023; delante,
 * la fracción con el bit que no está guardado, en papel blanco. A la derecha, la ventana, que es una regla de una
 * potencia de dos a la siguiente con una bola donde cae el número. Todo lo que se lee lo calculan las funciones de
 * `src/domain/numeros`, las mismas de los instrumentos del capítulo.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  binary64,
  bitsDe,
  exponenteMenor,
  ordenInfinito,
  sesgoDe,
  valorDeOrden,
} from '#dominio/numeros/formato.ts';
import { enSuperindice, escribir, negar, potenciaDeDos } from '#dominio/numeros/racional.ts';

/** Hasta dónde se ha leído. Cada paso enseña algo que antes estaba recogido. */
export const LECTURA = {
  nada: 0,
  signo: 1,
  exponente: 2,
  sesgo: 3,
  ventana: 4,
  oculto: 5,
  fraccion: 6,
  /** La bola, puesta en la regla. */
  sitio: 7,
  todo: 8,
} as const;

export interface Estado {
  /** Los 64 bits, leídos como un entero sin signo. */
  readonly bits: bigint;
  readonly leido: number;
}

const estado = (bits: bigint, leido: number = LECTURA.todo): Estado => ({ bits, leido });
const [UNO_Y_MEDIO, UN_DECIMO, EL_MENOR] = [0x3ff8000000000000n, 0x3fb999999999999an, 1n];

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'uno-y-medio': [0, 1, 2, 3, 4, 5, 7, 8].map((leido) => estado(UNO_Y_MEDIO, leido)),
  'un-decimo': [0, 2, 3, 5, 6, 7, 8].map((leido) => estado(UN_DECIMO, leido)),
  'el-menor': [0, 2, 4, 5, 7, 8].map((leido) => estado(EL_MENOR, leido)),
  'los-reservados': [
    estado(0x7ff0000000000000n, LECTURA.exponente),
    estado(0x7ff0000000000000n),
    estado(0x7ff8000000000000n),
    estado(0x8000000000000000n),
  ],
};
export const REPOSO = estado(UNO_Y_MEDIO);

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)] ?? [], paso)) satisfies EstadoDelPaso<Estado>;

/** Lo que hace el lector al tocar un taco. */
export const alternar = ({ bits, leido }: Estado, bit: number): Estado => ({
  bits: BigInt.asUintN(64, bits ^ (1n << BigInt(bit))),
  leido,
});

export interface Leido {
  readonly signo: '+' | '−';
  readonly campo: number;
  /** El exponente ya sin el sesgo, o `null` si el campo es el de los que no son números. */
  readonly exponente: number | null;
  readonly oculto: '0' | '1' | '?';
  /** Los dos extremos de la ventana. */
  readonly ventana: readonly [string, string] | null;
  /** De 0 a 1, qué parte de la ventana se ha andado. */
  readonly parte: number;
  readonly valor: string;
}

const SIGNO = 1n << 63n;
const CIFRAS_QUE_CABEN = 24;

function escrito(negativo: boolean, orden: bigint): string {
  const infinito = ordenInfinito(binary64);
  if (orden > infinito) return 'NaN';
  const magnitud = valorDeOrden(binary64, orden);
  if (magnitud === null) return negativo ? '−∞' : '∞';
  if (magnitud.n === 0n) return negativo ? '−0' : '0';
  const valor = negativo ? negar(magnitud) : magnitud;
  const entero = escribir(valor, 20);
  return entero.length <= CIFRAS_QUE_CABEN ? entero : escribir(valor, 12);
}

export function leer(bits: bigint): Leido {
  const negativo = (bits & SIGNO) !== 0n;
  const orden = bits & ~SIGNO;
  const campos = bitsDe(binary64, negativo, orden);
  const campo = Number.parseInt(campos.exponente, 2);
  const comun = {
    signo: negativo ? '−' : '+',
    campo,
    valor: escrito(negativo, orden),
    parte: Number(BigInt(`0b${campos.fraccion}`)) / 2 ** binary64.fraccion,
  } as const;
  if (orden >= ordenInfinito(binary64)) return { ...comun, exponente: null, oculto: '?', ventana: null };
  if (campo === 0) {
    const menor = exponenteMenor(binary64);
    return { ...comun, exponente: menor, oculto: '0', ventana: ['0', `2${enSuperindice(menor)}`] };
  }
  const exponente = campo - sesgoDe(binary64);
  return {
    ...comun,
    exponente,
    oculto: '1',
    ventana: [`2${enSuperindice(exponente)}`, `2${enSuperindice(exponente + 1)}`],
  };
}

/** Lo que valen en decimal los extremos, cuando se pueden escribir sin cortarlos. */
function enDecimal(exponente: number): string {
  const texto = escribir(potenciaDeDos(exponente), 9);
  return texto.includes('…') || texto.length > 9 ? '' : texto;
}

/* ---- Medidas, en centímetros de papel ---- */

const TACO = { ancho: 0.8, fondo: 1.25, uno: 0.6, cero: 0.2 } as const;
const POR_RENGLON = 16;
/** Cada cuatro bits hay un respiro. */
const RESPIRO = 0.3;
// Entre un renglón y el siguiente cabe la cifra de delante sin que la tapen los tacos altos.
const RENGLON = { primero: -13.8, paso: 3.1, hexadecimal: 1.3 } as const;
const TABLA = 0.16;
const BANDEJA = 0.18;
const Z = { mandos: -17.8, cifras: 0.1, ventana: -10.6, valor: -2 } as const;
const X_PRIMERO = -17;

const CAMPOS = [
  { pieza: 'signo', desde: 63, hasta: 63, material: 'laca', sube: 3.4, turno: 0 },
  { pieza: 'exponente', desde: 62, hasta: 52, material: 'cobre', sube: 2.6, turno: 0.12 },
  { pieza: 'fraccion', desde: 51, hasta: 0, material: 'carton', sube: 1.8, turno: 0.24 },
] as const;
type Campo = (typeof CAMPOS)[number]['pieza'];

export const xDelBit = (bit: number): number => {
  const lugar = (63 - bit) % POR_RENGLON;
  return X_PRIMERO + lugar + Math.floor(lugar / 4) * RESPIRO;
};
export const zDelBit = (bit: number): number =>
  RENGLON.primero + Math.floor((63 - bit) / POR_RENGLON) * RENGLON.paso;
const [IZQUIERDA, DERECHA] = [xDelBit(63) - TACO.ancho / 2, xDelBit(0) + TACO.ancho / 2];
const MEDIO = (IZQUIERDA + DERECHA) / 2;

const impreso = (texto: string, cuerpo: number, mas: Partial<Impreso> = {}): Impreso => ({
  texto,
  en: [0, 0],
  cuerpo,
  letra: 'codigo',
  ...mas,
});

const BASE: Solido = {
  id: 'tabla',
  pieza: 'palabra',
  forma: 'caja',
  en: [MEDIO, 0, (zDelBit(63) + zDelBit(0) + RENGLON.hexadecimal) / 2],
  mide: [DERECHA - IZQUIERDA + 1, TABLA, 3 * RENGLON.paso + 3.6],
  material: 'carton',
  tono: -0.3,
};

/** Una bandeja por campo y renglón. La fracción ocupa parte del primero y los otros tres. */
const BANDEJAS: readonly Solido[] = CAMPOS.flatMap(({ pieza, desde, hasta, material, sube, turno }) =>
  [0, 1, 2, 3].flatMap((renglon): readonly Solido[] => {
    const [primero, ultimo] = [63 - renglon * POR_RENGLON, 48 - renglon * POR_RENGLON];
    const [mayor, menor] = [Math.min(desde, primero), Math.max(hasta, ultimo)];
    if (mayor < menor) return [];
    return [
      {
        id: `bandeja-${pieza}-${String(renglon)}`,
        pieza,
        forma: 'caja',
        en: [(xDelBit(mayor) + xDelBit(menor)) / 2, TABLA, zDelBit(mayor)],
        mide: [xDelBit(menor) - xDelBit(mayor) + TACO.ancho + 0.16, BANDEJA, TACO.fondo + 0.25],
        material,
        aparte: [0, sube, 0],
        turno,
      },
    ];
  }),
);

const campoDe = (bit: number): (typeof CAMPOS)[number] =>
  CAMPOS.find(({ desde, hasta }) => bit <= desde && bit >= hasta) ?? CAMPOS[2];

const tacos = (bits: bigint): readonly Solido[] =>
  Array.from({ length: 64 }, (_, lugar): Solido => {
    const bit = 63 - lugar;
    const vale = Number((bits >> BigInt(bit)) & 1n);
    const { pieza, sube, turno } = campoDe(bit);
    return {
      id: `bit-${String(bit)}`,
      pieza: bit === 0 ? 'ultimo-bit' : pieza,
      forma: 'caja',
      en: [xDelBit(bit), TABLA + BANDEJA, zDelBit(bit)],
      mide: [TACO.ancho, vale === 1 ? TACO.uno : TACO.cero, TACO.fondo],
      material: 'papel',
      luz: vale,
      aparte: [0, sube + (bit === 0 ? 1.2 : 0.7), 0],
      turno: turno + 0.001 * lugar,
      impresos: [impreso(String(vale), 1.05)],
    };
  });

const hexadecimal = (bits: bigint): readonly Solido[] =>
  Array.from(bits.toString(16).padStart(16, '0'), (cifra, cual): Solido => ({
    id: `hexadecimal-${String(cual)}`,
    pieza: 'palabra',
    forma: 'caja',
    en: [
      (xDelBit(63 - 4 * cual) + xDelBit(60 - 4 * cual)) / 2,
      TABLA,
      zDelBit(63 - 4 * cual) + RENGLON.hexadecimal,
    ],
    mide: [3.6, 0.08, 1.05],
    material: 'papel',
    impresos: [impreso(cifra, 1)],
  }));

type Acabado = Pick<Solido, 'aparte' | 'turno'> & { readonly material?: Material; readonly luz?: number };
const placa = (id: string, pieza: string, en: V3, mide: V3, texto: string, acabado: Acabado): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide,
  material: 'papel',
  // Cada letra de código ocupa seis décimas de su cuerpo.
  impresos:
    texto === ''
      ? []
      : [impreso(texto, Math.min(1.1, mide[2] * 0.6, (0.94 * mide[0]) / (0.6 * texto.length)))],
  ...acabado,
});

const hilo = (id: string, pieza: string, en: V3, hasta: V3, encendido: boolean, arco = 1.2): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.07,
  arco,
  material: 'cobre',
  luz: encendido ? 1 : 0,
  // Al despiezar sube como las fichas que une.
  aparte: [0, 1.2, 0],
});

const centroDe = (campo: Exclude<Campo, 'fraccion'>): number => {
  const { desde, hasta } = CAMPOS.find(({ pieza }) => pieza === campo) ?? CAMPOS[0];
  return (xDelBit(desde) + xDelBit(hasta)) / 2;
};

const X_EXPONENTE = centroDe('exponente');
const X_PESA = X_EXPONENTE + 5;
/** Encima de la regla, a la que lleva. */
const X_RESULTADO = 5.8;
const DETRAS_DE_LA_TABLA = zDelBit(63) - 0.9;

/** El signo y la resta del sesgo, que es una pesa que se posa en su plato. */
function mandos({ signo, campo, exponente }: Leido, leido: number): readonly Solido[] {
  const conSigno = leido >= LECTURA.signo;
  const conCampo = leido >= LECTURA.exponente;
  const conSesgo = leido >= LECTURA.sesgo;
  // Con el campo a ceros o todo a unos no hay nada que restar, y la pesa se queda arriba.
  const seResta = conSesgo && campo > 0 && exponente !== null;
  const resultado = exponente === null ? 'reservado' : String(exponente).replace('-', '−');
  return [
    placa('placa-signo', 'signo', [xDelBit(63), 0, Z.mandos], [1.9, 0.24, 1.9], conSigno ? signo : '', {
      material: 'laca',
      luz: conSigno && signo === '−' ? 1 : 0,
      aparte: [0, 1.2, 0],
      turno: 0.4,
    }),
    placa(
      'placa-exponente',
      'exponente',
      [X_EXPONENTE, 0, Z.mandos],
      [4.2, 0.24, 1.9],
      conCampo ? String(campo) : '',
      {
        material: 'cobre',
        luz: conCampo ? 0.5 : 0,
        aparte: [0, 1.6, 0],
        turno: 0.44,
      },
    ),
    {
      id: 'pesa',
      pieza: 'sesgo',
      forma: 'cilindro',
      en: [X_PESA, seResta ? 0.24 : 1.2, Z.mandos],
      mide: [2.9, 1, 2.9],
      material: 'tungsteno',
      aparte: [0, 1.6, 1.4],
      turno: 0.5,
      impresos: [impreso('−1023', 0.7, { tinta: 'claro' })],
    },
    placa('plato', 'sesgo', [X_PESA, 0, Z.mandos], [3.4, 0.24, 3.4], '', {
      material: 'aluminio',
      aparte: [0, 1, 0],
      turno: 0.54,
    }),
    placa(
      'placa-resultado',
      'ventana',
      [X_RESULTADO, 0, Z.mandos],
      [exponente === null ? 5.8 : 4.6, 0.24, 1.9],
      conSesgo ? resultado : '',
      { luz: conSesgo && exponente !== null ? 0.5 : 0, aparte: [0, 1.6, 0], turno: 0.58 },
    ),
    hilo(
      'hilo-del-exponente',
      'exponente',
      [X_EXPONENTE, TABLA, DETRAS_DE_LA_TABLA],
      [X_EXPONENTE, 0.24, Z.mandos + 0.95],
      conCampo,
      0.6,
    ),
  ];
}

/** Debajo de los renglones de la fracción. */
const X_COMA = -14.7;
const X_FRACCION = X_COMA + 7.2;
const VISIBLES = 24;

/** El significando: el bit que no está guardado, la coma y lo que empieza la fracción. */
function cifras({ oculto }: Leido, bits: bigint, leido: number): readonly Solido[] {
  const { fraccion } = bitsDe(binary64, false, bits & ~SIGNO);
  const [conOculto, conFraccion] = [leido >= LECTURA.oculto, leido >= LECTURA.fraccion];
  return [
    {
      id: 'bit-oculto',
      pieza: 'oculto',
      forma: 'caja',
      en: [X_COMA - 1.6, conOculto ? 0 : 1.4, Z.cifras],
      mide: [1.5, 1.5, 1.8],
      // Sin luz, porque los que van encendidos son los que sí están guardados.
      material: 'papel',
      tono: 0.4,
      aparte: [-1.4, 1.8, 0],
      turno: 0.66,
      impresos: conOculto ? [impreso(oculto, 1.1)] : [],
    },
    placa('coma', 'oculto', [X_COMA - 0.4, 0, Z.cifras], [0.6, 0.24, 1.8], ',', {
      aparte: [-0.7, 1.2, 0],
      turno: 0.68,
    }),
    placa(
      'cifras-de-la-fraccion',
      'fraccion',
      [X_FRACCION, 0, Z.cifras],
      [13.8, 0.24, 1.8],
      conFraccion ? `${fraccion.slice(0, VISIBLES)}…` : '',
      { material: 'carton', aparte: [0, 1.2, 0], turno: 0.7 },
    ),
    hilo(
      'hilo-de-la-fraccion',
      'fraccion',
      [X_FRACCION, TABLA, zDelBit(0) + RENGLON.hexadecimal + 0.6],
      [X_FRACCION, 0.24, Z.cifras - 0.9],
      conFraccion,
      0.6,
    ),
  ];
}

const REGLA = { medio: 10.8, largo: 14, alto: 0.3 } as const;
const MARCAS = 16;

/** La regla de una potencia de dos a la siguiente, y la bola en el sitio del número. */
function ventana({ ventana: extremos, parte, valor, exponente }: Leido, leido: number): readonly Solido[] {
  const [abierta, puesto] = [leido >= LECTURA.ventana, leido >= LECTURA.sitio];
  const conValor = leido >= LECTURA.todo;
  const largo = abierta && extremos !== null ? REGLA.largo : 5;
  const [inicio, fin] = [REGLA.medio - largo / 2, REGLA.medio + largo / 2];
  const x = extremos === null ? fin + 2.4 : inicio + (puesto ? parte : 0) * largo;
  const decimal =
    exponente === null || extremos === null
      ? ['', '']
      : [
          extremos[0] === '0' ? '' : enDecimal(exponente),
          extremos[0] === '0' ? '' : enDecimal(exponente + 1),
        ];
  const extremo = (lado: 0 | 1): Solido => ({
    id: `extremo-${lado === 0 ? 'de-abajo' : 'de-arriba'}`,
    pieza: 'ventana',
    forma: 'caja',
    en: [lado === 0 ? inicio : fin, 0, Z.ventana + 2.8],
    mide: [4.6, 0.24, 3],
    material: 'papel',
    aparte: [0, 0.8, 1],
    turno: 0.82,
    impresos:
      abierta && extremos !== null
        ? [
            impreso(extremos[lado], 1.15, { en: [0, -0.6] }),
            ...(decimal[lado] === undefined || decimal[lado] === ''
              ? []
              : [impreso(decimal[lado], 1, { en: [0, 0.8] })]),
          ]
        : [],
  });
  return [
    {
      id: 'regla',
      pieza: 'ventana',
      forma: 'caja',
      en: [REGLA.medio, 0, Z.ventana],
      mide: [largo + 0.4, REGLA.alto, 1.6],
      material: 'aluminio',
      aparte: [0, 0.6, 0],
      turno: 0.8,
    },
    {
      id: 'marcas',
      pieza: 'ventana',
      forma: 'caja',
      en: [inicio, REGLA.alto, Z.ventana + 0.45],
      mide: [0.07, 0.05, 0.5],
      material: 'tungsteno',
      copias: { cuantas: [MARCAS + 1, 1, 1], paso: [largo / MARCAS, 0, 0] },
      aparte: [0, 0.6, 0],
      turno: 0.8,
    },
    extremo(0),
    extremo(1),
    {
      id: 'bola',
      pieza: 'valor',
      forma: 'esfera',
      en: [x, extremos === null ? 0 : REGLA.alto + 0.05, Z.ventana - 0.2],
      mide: [0.9, 0.9, 0.9],
      material: 'dato',
      luz: puesto ? 1 : 0,
      aparte: [0, 2.6, 0],
      turno: 0.9,
    },
    placa('placa-valor', 'valor', [REGLA.medio, 0, Z.valor], [17, 0.24, 2.2], conValor ? valor : '', {
      luz: conValor ? 0.6 : 0,
      aparte: [0, 1.2, 1.4],
      turno: 0.95,
    }),
    // Sin ventana a la que ir, se queda recogido dentro de la placa.
    extremos === null
      ? hilo(
          'hilo-de-la-ventana',
          'ventana',
          [X_RESULTADO, 0.1, Z.mandos],
          [X_RESULTADO + 0.1, 0.1, Z.mandos],
          false,
          0,
        )
      : hilo(
          'hilo-de-la-ventana',
          'ventana',
          [X_RESULTADO, 0.24, Z.mandos + 0.95],
          [inicio, REGLA.alto, Z.ventana - 0.6],
          abierta,
        ),
  ];
}

export function montaje({ bits, leido }: Estado = REPOSO): Montaje {
  const lectura = leer(bits);
  return {
    metros: 0.01,
    pose: { mira: [0.8, 0, -8.5], distancia: 70, grados: -8, altura: 52 },
    solidos: [
      BASE,
      ...BANDEJAS,
      ...tacos(bits),
      ...hexadecimal(bits),
      ...mandos(lectura, leido),
      ...cifras(lectura, bits, leido),
      ...ventana(lectura, leido),
    ],
  };
}
