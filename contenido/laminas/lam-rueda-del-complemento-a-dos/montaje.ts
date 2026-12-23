/**
 * La rueda de los enteros de cuatro bits, en papel.
 *
 * En medio van los dieciséis patrones, en círculo y en el sentido de las agujas del reloj. Alrededor hay un aro con
 * lo que valen sin signo y dentro, otro con lo que valen con él. Cada aro está cortado donde sus números saltan: el
 * de fuera, entre el 15 y el 0; el de dentro, entre el 7 y el −8. Sumar avanza la aguja, y las dos banderas se
 * levantan o no según la cuenta de verdad, no según el dibujo. Doblada por el eje del 0, cada marca de la izquierda
 * cae debajo de su opuesta, en un renglón con sus dos números.
 */
import type { Hoja, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface EstadoDeLaRueda {
  /** Marcas que lleva recorridas la aguja. No se reduce a 0…15: así, al pasar de 15 a 16 sigue hacia delante. */
  readonly avance: number;
  /** Lo último que se ha sumado, de 0 a 15. */
  readonly suma: number;
  readonly doblada: boolean;
}

export const MARCAS = 16;

export const en = (valor: number): EstadoDeLaRueda => ({ avance: valor, suma: 0, doblada: false });
export const sumar = (estado: EstadoDeLaRueda, cuanto: number): EstadoDeLaRueda => ({
  ...estado,
  avance: estado.avance + cuanto,
  suma: cuanto,
});

/** El patrón sobre el que está la aguja, leído sin signo. */
export const sinSigno = (avance: number): number => ((avance % MARCAS) + MARCAS) % MARCAS;
/** El mismo patrón, con el primer bit pesando −8. */
export const conSigno = (avance: number): number => {
  const valor = sinSigno(avance);
  return valor < MARCAS / 2 ? valor : valor - MARCAS;
};

/** De la última suma ha salido un 1 por la izquierda. */
export const hayAcarreo = ({ avance, suma }: EstadoDeLaRueda): boolean =>
  sinSigno(avance - suma) + suma >= MARCAS;
/** El resultado exacto, con los dos sumandos leídos con signo, no cabe entre −8 y 7. */
export const hayDesbordamiento = ({ avance, suma }: EstadoDeLaRueda): boolean => {
  const exacto = conSigno(avance - suma) + conSigno(suma);
  return exacto < -MARCAS / 2 || exacto >= MARCAS / 2;
};

const repetido = <T>(uno: T, veces: number): readonly T[] => Array.from({ length: veces }, () => uno);

/* ---- Medidas. Una unidad, un centímetro de papel ---- */

const MESA = 0.25;
const ARO = { grosor: 0.05 } as const;
const FUERA = { de: 5.42, a: 6.54, letra: 5.98 } as const;
const MEDIO = { de: 3.95, a: 5.25, letra: 4.6 } as const;
const DENTRO = { de: 2.73, a: 3.83, letra: 3.28 } as const;
/** Como una tarta: lo de dentro sube más y nada tapa a lo que tiene detrás. */
const TURNOS = { aguja: 0, dentro: 0.33, patrones: 0.66, fuera: 1 } as const;
/** Cuántos lados tiene un aro. Muchos, para que se vea redondo. */
const LADOS = 96;

/** El 0 arriba y hacia la derecha, como en un reloj. */
const anguloDe = (marca: number): number => (marca / MARCAS) * 2 * Math.PI;
const enElCirculo = (radio: number, marca: number): readonly [x: number, z: number] => [
  Math.sin(anguloDe(marca)) * radio,
  -Math.cos(anguloDe(marca)) * radio,
];

const conMenos = (numero: number): string => String(numero).replace('-', '−');

/** Un aro de papel con un corte entre dos marcas. Los números van encima, sueltos, para que puedan saltar. */
function aro({ de, a }: typeof FUERA | typeof DENTRO, corte: number): Hoja {
  const rendija = 0.05;
  const puntos = Array.from(
    { length: LADOS + 1 },
    (_, i) => corte + rendija + (i / LADOS) * (MARCAS - 2 * rendija),
  );
  return {
    contorno: [
      ...puntos.map((marca) => enElCirculo(a, marca)),
      ...puntos.toReversed().map((marca) => enElCirculo(de, marca)),
    ],
  };
}

/** Una vuelta entera, para lo que no lleva corte. */
const PUNTOS = Array.from({ length: LADOS }, (_, i) => (i / LADOS) * MARCAS);
const TODAS = Array.from({ length: MARCAS }, (_, marca) => marca);
const HOJA_SIN_SIGNO = aro(FUERA, MARCAS - 0.5);
const HOJA_CON_SIGNO = aro(DENTRO, MARCAS / 2 - 0.5);
/** Sale del centro y apunta al 0. La aguja solo gira: su sitio no cambia. */
const HOJA_DE_LA_AGUJA: Hoja = {
  contorno: [
    [-0.14, 0.9],
    [-0.14, -1.9],
    [-0.34, -1.9],
    [0, -2.6],
    [0.34, -1.9],
    [0.14, -1.9],
    [0.14, 0.9],
  ],
};

const FIJOS: readonly Solido[] = [
  {
    id: 'mesa',
    forma: 'hoja',
    en: [0, 0, 0],
    hoja: { contorno: PUNTOS.map((marca) => enElCirculo(8.2, marca)) },
    grosor: MESA,
    material: 'carton',
  },
  {
    id: 'pliegue',
    pieza: 'pliegue',
    forma: 'caja',
    en: [0, MESA, 0],
    mide: [0.07, 0.02, 15],
    material: 'papel',
    tono: -0.7,
  },
  {
    id: 'eje',
    pieza: 'aguja',
    forma: 'cilindro',
    en: [0, MESA, 0],
    mide: [0.5, 0.42, 0.5],
    material: 'carton',
    tono: -0.3,
  },
  {
    id: 'aro-sin-signo',
    pieza: 'sin-signo',
    forma: 'hoja',
    en: [0, MESA, 0],
    hoja: HOJA_SIN_SIGNO,
    grosor: ARO.grosor,
    material: 'papel',
    tono: -0.15,
    aparte: [0, 0.35, 0],
    turno: TURNOS.fuera,
  },
  {
    id: 'aro-con-signo',
    pieza: 'con-signo',
    forma: 'hoja',
    en: [0, MESA, 0],
    hoja: HOJA_CON_SIGNO,
    grosor: ARO.grosor,
    material: 'papel',
    tono: 0.25,
    aparte: [0, 1.15, 0],
    turno: TURNOS.dentro,
  },
];

/** Una lengüeta de papel metida en el corte de un aro. Se enciende cuando la última suma ha pasado por ella. */
function costura(
  id: string,
  { de, a }: typeof FUERA | typeof DENTRO,
  marca: number,
  cruzada: boolean,
  salida: { readonly aparte: V3; readonly turno: number },
): Solido {
  const [x, z] = enElCirculo((de + a) / 2, marca);
  return {
    id,
    pieza: id,
    forma: 'caja',
    en: [x, MESA, z],
    mide: [0.1, 0.75, a - de + 0.1],
    giro: [0, (-anguloDe(marca) * 180) / Math.PI, 0],
    material: 'papel',
    tono: -0.6,
    luz: cruzada ? 1 : 0,
    ...salida,
  };
}

/** Pasar de `desde` a `desde + suma` pisa el corte que hay justo antes de `marca`. */
const cruza = (desde: number, suma: number, marca: number): boolean =>
  suma > 0 && (((marca - sinSigno(desde)) % MARCAS) + MARCAS - 1) % MARCAS < suma;

/**
 * La rueda doblada. Cada número y su opuesto ocupan dos renglones seguidos, el positivo arriba, y en cada renglón van
 * lo que vale con signo, el patrón y lo que vale sin él. Las parejas siguen la curva del aro.
 */
const DOBLADA = {
  /** Dónde cae el patrón de cada pareja, de la del 1 a la del 7. */
  parejas: [2.65, 3.45, 4.25, 4.55, 4.25, 3.45, 2.65],
  entreParejas: 1.6,
  entreRenglones: 0.74,
  /** Del patrón a cada uno de sus dos números. */
  alNumero: 1.32,
  /** Al separar las piezas, el renglón sube entero, por encima de los aros. */
  aparte: 1.25,
} as const;

/** El centro de lo que va en una marca. Al doblar, las siete de la izquierda saltan por encima del eje. */
function sitioDe(marca: number, que: 'con-signo' | 'patron' | 'sin-signo', doblada: boolean): V3 {
  const mitad = MARCAS / 2;
  if (!doblada || marca % mitad === 0) {
    const [x, z] = enElCirculo({ 'con-signo': DENTRO, patron: MEDIO, 'sin-signo': FUERA }[que].letra, marca);
    return [x, MESA, z];
  }
  const negativo = marca > mitad;
  const pareja = negativo ? MARCAS - marca : marca;
  const { parejas, entreParejas, entreRenglones, alNumero } = DOBLADA;
  const lado = { 'con-signo': -1, patron: 0, 'sin-signo': 1 }[que];
  return [
    (parejas[pareja - 1] ?? 0) + lado * alNumero,
    MESA,
    (pareja - mitad / 2) * entreParejas + (negativo ? 0.5 : -0.5) * entreRenglones,
  ];
}

/** Una marca: su tira, el bit que pesa ±8, los otros tres y lo que vale con signo y sin él. */
function marcaDeLaRueda(marca: number, { avance, doblada }: EstadoDeLaRueda): readonly Solido[] {
  const [x, y, z] = sitioDe(marca, 'patron', doblada);
  const senalada = marca === sinSigno(avance);
  const bits = marca.toString(2).padStart(4, '0');
  const sube = (suelta: number): number => (doblada && marca % (MARCAS / 2) !== 0 ? DOBLADA.aparte : suelta);
  const suya = {
    pieza: marca === MARCAS / 2 ? 'menos-ocho' : 'patron',
    forma: 'caja',
    material: 'papel',
    aparte: [0, sube(0.5), 0],
    turno: TURNOS.patrones,
  } as const;
  const luz = senalada ? 1 : 0.1;
  const numero = {
    forma: 'caja',
    material: 'papel',
    tono: 0.35,
    luz: senalada ? 1 : 0,
  } as const;
  const negativo = marca >= MARCAS / 2;
  return [
    { ...suya, id: `tira-${bits}`, en: [x, y, z], mide: [1.56, 0.06, 0.72], tono: -0.2 },
    {
      ...suya,
      id: `signo-${bits}`,
      pieza: 'bit-del-signo',
      en: [x - 0.53, y + 0.06, z],
      mide: [0.4, 0.1, 0.62],
      tono: negativo ? 0.6 : 0.1,
      luz: negativo ? luz : 0,
      aparte: [-0.06, sube(0.5) + 0.35, 0],
      impresos: [{ texto: bits.slice(0, 1), en: [0, 0], cuerpo: 0.52, letra: 'codigo' }],
    },
    {
      ...suya,
      id: `resto-${bits}`,
      pieza: 'los-otros-bits',
      en: [x + 0.23, y + 0.06, z],
      mide: [1, 0.06, 0.62],
      tono: 0.2,
      luz,
      aparte: [0, sube(0.5) + 0.18, 0],
      impresos: [{ texto: bits.slice(1), en: [0, 0], cuerpo: 0.52, letra: 'codigo' }],
    },
    {
      ...numero,
      id: `vale-${bits}`,
      pieza: 'con-signo',
      en: sitioDe(marca, 'con-signo', doblada),
      mide: [0.84, 0.09, 0.66],
      aparte: [0, sube(1.15), 0],
      turno: TURNOS.dentro,
      impresos: [{ texto: conMenos(conSigno(marca)), en: [0, 0], cuerpo: 0.55, letra: 'codigo' }],
    },
    {
      ...numero,
      id: `cuenta-${bits}`,
      pieza: 'sin-signo',
      en: sitioDe(marca, 'sin-signo', doblada),
      mide: [0.94, 0.09, 0.72],
      aparte: [0, sube(0.35), 0],
      turno: TURNOS.fuera,
      impresos: [{ texto: String(marca), en: [0, 0], cuerpo: 0.635, letra: 'codigo' }],
    },
  ];
}

/** Un mástil en el borde de la mesa y su bandera, caída o en alto. */
function bandera(id: string, letras: string, marca: number, izada: boolean): readonly Solido[] {
  const [x, z] = enElCirculo(7.35, marca);
  return [
    {
      id: `${id}-mastil`,
      pieza: id,
      forma: 'cilindro',
      en: [x, MESA, z],
      mide: [0.12, 2.2, 0.12],
      material: 'carton',
    },
    {
      id,
      pieza: id,
      forma: 'caja',
      en: izada ? [x + 0.72, MESA + 1.7, z] : [x + 0.72, MESA, z + 0.1],
      mide: [1.3, 0.05, 0.8],
      giro: [izada ? 70 : 0, 0, 0],
      material: 'papel',
      luz: izada ? 1 : 0,
      impresos: [{ texto: letras, en: [0, 0], cuerpo: 0.5, letra: 'codigo' }],
    },
  ];
}

/** En el papel, la rueda abierta y la aguja en el 0. */
export const REPOSO: EstadoDeLaRueda = en(0);

export function montaje(estado: EstadoDeLaRueda = REPOSO): Montaje {
  const { avance, suma } = estado;
  const antes = avance - suma;
  return {
    metros: 1e-2,
    pose: { mira: [0, 0.4, 0.3], distancia: 33, grados: 0, altura: 58 },
    solidos: [
      ...FIJOS,
      ...TODAS.flatMap((marca) => marcaDeLaRueda(marca, estado)),
      costura('costura-sin-signo', FUERA, MARCAS - 0.5, cruza(antes, suma, 0), {
        aparte: [0, 0.35, 0],
        turno: TURNOS.fuera,
      }),
      costura('costura-con-signo', DENTRO, MARCAS / 2 - 0.5, cruza(antes, suma, MARCAS / 2), {
        aparte: [0, 1.15, 0],
        turno: TURNOS.dentro,
      }),
      {
        id: 'aguja',
        pieza: 'aguja',
        forma: 'hoja',
        en: [0, MESA + 0.3, 0],
        giro: [0, (-avance * 360) / MARCAS, 0],
        hoja: HOJA_DE_LA_AGUJA,
        grosor: 0.06,
        material: 'papel',
        luz: 1,
        aparte: [0, 1.6, 0],
        turno: TURNOS.aguja,
      },
      ...bandera('bandera-de-acarreo', 'CF', MARCAS - 0.5, hayAcarreo(estado)),
      ...bandera('bandera-de-desbordamiento', 'OF', MARCAS / 2 - 0.5, hayDesbordamiento(estado)),
    ],
  };
}

/** Un estado por paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly EstadoDeLaRueda[]>> = {
  'quince-mas-uno': [en(15), ...repetido(sumar(en(15), 1), 6)],
  'siete-mas-uno': [en(7), ...repetido(sumar(en(7), 1), 6)],
  'restar-es-avanzar': [en(5), en(5), ...repetido(sumar(en(5), 13), 4)],
  // El primer paso enseña por dónde va el doblez, con la rueda todavía abierta.
  'cambiar-de-signo': [REPOSO, ...repetido({ ...REPOSO, doblada: true }, 4)],
};

export function estadoDelPaso(recorrido: string, paso: number): EstadoDeLaRueda {
  const suyo = PASOS[recorrido]?.[paso];
  if (suyo === undefined) throw new RangeError(`No hay un paso ${paso + 1} en «${recorrido}»`);
  return suyo;
}
