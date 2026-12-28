/**
 * La mesa en la que un punto de código se reparte entre los huecos de sus bytes, en papel.
 *
 * Los bits del número están en una tira. Delante hay una bandeja por byte, con sus marcas ya pegadas y los huecos
 * vacíos. Al guardar, cada bit baja a su hueco: es la misma tarjeta, con el mismo nombre en los dos sitios. Al leer hace
 * el viaje de vuelta, y los bytes llegan de uno en uno.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Hoja, Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  bytesDe,
  comoPunto,
  deCaracter,
  esValido,
  marcaDe,
  plantillaDe,
  PLANTILLAS,
  reparto,
} from './reparto.ts';
import type { Bit, EnSuSitio, EstadoDelReparto } from './reparto.ts';

export { estadoDelPaso } from './casos.ts';

/* ---- Medidas. Una unidad, un centímetro de papel ---- */

const PASO = 1.05;
const ENTRE_BYTES = 9.4;
const ENTRE_GRUPOS = 0.6;
const MESA = 0.2;
const BANDEJA = 0.22;
const TARJETA = { ancho: 0.92, alto: 0.12, fondo: 1.1 } as const;
const VALOR = { ancho: 2, fondo: 1 } as const;
/** El de las cifras. Con menos no se leerían en un teléfono las veintiuna de un carácter de cuatro bytes. */
const CUERPO = 1;
const Z = { tira: -1.6, bandeja: 2.6, valor: 4.35, archivo: 5.4, borde: 6.4 } as const;
const TURNOS = { caracter: 0, bits: 0.35, marcas: 0.7, bandejas: 1 } as const;
const DE_LA_BANDEJA = { aparte: [0, 0.35, 0.4], turno: TURNOS.bandejas } as const;

/** Los tres papeles del fondo: la letra, su número y la regla. */
const FONDO = { caracter: -8.35, punto: -4.3, regla: 4.25, delante: -2.7 } as const;
const REGLA = { ancho: 11, fondo: 5.5, cuerpo: 1.06, renglon: 1.3, margen: 0.28 } as const;
/** Cuánto crecen, y dónde quedan sus centros. */
interface Fondo {
  readonly veces: number;
  readonly z: number;
}
/** Con tres y con cuatro bytes la mesa se mira desde más lejos, y sin crecer con ella no se leerían en un teléfono. */
function fondoDe({ bytes }: EstadoDelReparto): Fondo {
  const veces = bytes > 2 ? 1.32 : 1;
  return { veces, z: FONDO.delante - (REGLA.fondo * veces) / 2 };
}

const desdeElCentro = (byte: number, bytes: number): number => byte - (bytes - 1) / 2;
const xDeLaCasilla = (bytes: number, byte: number, casilla: number): number =>
  desdeElCentro(byte, bytes) * ENTRE_BYTES + (casilla - 3.5) * PASO;

/** Dónde va un bit en la tira. Seguidos hasta que se hacen los grupos, y entonces con un hueco entre uno y otro. */
function xEnLaTira({ peso, byte }: Bit, { codigo, bytes, cifras }: EstadoDelReparto): number {
  const cuantas = cifras === 'las-suyas' ? codigo.toString(2).length : plantillaDe(bytes).huecos;
  const seguido = ((cuantas - 1) / 2 - peso) * PASO;
  return cifras === 'en-grupos' ? seguido + desdeElCentro(byte, bytes) * ENTRE_GRUPOS : seguido;
}

const letrero = (texto: string, cuerpo = CUERPO): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];
const enHexadecimal = (valor: number): string => valor.toString(16).padStart(2, '0');

const sitioDe = ({ sitios }: EstadoDelReparto, byte: number): EnSuSitio => sitios[byte] ?? 'nada';
/** El byte está y es suyo, tenga o no sus bits dentro. */
const haLlegado = (sitio: EnSuSitio): boolean => sitio === 'entero' || sitio === 'vaciado';

/** Dónde está la tarjeta de un bit, si está en alguna parte. */
function dondeEsta({ byte, sobra }: Bit, estado: EstadoDelReparto): 'tira' | 'hueco' | null {
  const { cifras, leyendo } = estado;
  const sitio = sitioDe(estado, byte);
  if (sitio === 'entero') return 'hueco';
  if (leyendo) return sitio === 'vaciado' ? 'tira' : null;
  const soloLasSuyas = cifras === 'las-suyas' || cifras === 'a-la-derecha';
  return cifras === 'ninguna' || (sobra && soloLasSuyas) ? null : 'tira';
}

/** Con un solo byte no se reparte nada: los siete bits son los del número y ya está. */
function piezaDelGrupo(bytes: number, byte: number): string {
  if (bytes === 1) return 'bits';
  return byte === 0 ? 'los-de-arriba' : 'grupo-de-seis';
}

/** Las cifras de un byte que ha venido en el sitio de otro. Ninguna es una marca: son ocho iguales. */
const cifrasSueltas = (bytes: number, byte: number, valor: number): readonly Solido[] =>
  Array.from(valor.toString(2).padStart(8, '0'), (cifra, i) => ({
    id: `ajeno-${byte}-${i}`,
    pieza: 'byte-que-sigue',
    forma: 'caja',
    en: [xDeLaCasilla(bytes, byte, i), MESA + BANDEJA, Z.bandeja],
    mide: [TARJETA.ancho, TARJETA.alto, TARJETA.fondo],
    material: 'papel',
    tono: 0.3,
    aparte: [0, 1.1, 0.4],
    turno: TURNOS.marcas,
    impresos: letrero(cifra),
  }));

/** La marca de un byte y los huecos que deja. Para quien no sabe que es una marca, son cifras como las demás. */
function marcaYHuecos({ bytes, sinMarcas }: EstadoDelReparto, byte: number): readonly Solido[] {
  const marca = marcaDe(bytes, byte);
  return [
    ...Array.from(marca, (cifra, i): Solido => ({
      id: `marca-${byte}-${i}`,
      pieza: byte === 0 ? 'marca-de-cuantos' : 'marca-de-seguir',
      forma: 'caja',
      en: [xDeLaCasilla(bytes, byte, i), MESA + BANDEJA, Z.bandeja],
      mide: [TARJETA.ancho, TARJETA.alto, TARJETA.fondo],
      material: 'papel',
      tono: sinMarcas ? 0.3 : -0.45,
      luz: sinMarcas ? (cifra === '1' ? 1 : 0.12) : 0,
      aparte: [0, 1.1, 0.4],
      turno: TURNOS.marcas,
      impresos: letrero(cifra),
    })),
    {
      id: `huecos-${byte}`,
      pieza: byte === 0 ? 'hueco-de-arriba' : 'hueco-de-seis',
      forma: 'caja',
      en: [xDeLaCasilla(bytes, byte, marca.length), MESA + BANDEJA, Z.bandeja],
      mide: [TARJETA.ancho, 0.02, TARJETA.fondo],
      material: 'carton',
      tono: -0.6,
      copias: { cuantas: [8 - marca.length, 1, 1], paso: [PASO, 1, 1] },
      ...DE_LA_BANDEJA,
    },
  ];
}

/** El sitio de un byte que no ha llegado. */
const ochoHuecos = (bytes: number, byte: number): Solido => ({
  id: `falta-${byte}`,
  pieza: byte === 0 ? 'primer-byte' : 'byte-que-sigue',
  forma: 'caja',
  en: [xDeLaCasilla(bytes, byte, 0), MESA + BANDEJA, Z.bandeja],
  mide: [TARJETA.ancho, 0.02, TARJETA.fondo],
  material: 'carton',
  tono: -0.6,
  copias: { cuantas: [8, 1, 1], paso: [PASO, 1, 1] },
  ...DE_LA_BANDEJA,
});

/** Un byte: la bandeja, lo que hay en ella y, delante, lo que vale en hexadecimal. */
function bandeja(estado: EstadoDelReparto, byte: number, valor: number): readonly Solido[] {
  const { bytes, leyendo, enElArchivo } = estado;
  const sitio = sitioDe(estado, byte);
  if (sitio === 'nada') return [];
  const pieza = byte === 0 ? 'primer-byte' : 'byte-que-sigue';
  const centro = desdeElCentro(byte, bytes) * ENTRE_BYTES;
  const ajeno = typeof sitio === 'object' ? sitio.ajeno : null;
  // Quien lee sabe lo que vale un byte en cuanto llega. Quien guarda, cuando le ha puesto sus bits.
  const vale = ajeno ?? (sitio === 'entero' || (leyendo && sitio === 'vaciado') ? valor : null);
  return [
    {
      id: `bandeja-${byte}`,
      pieza,
      forma: 'caja',
      en: [centro, MESA, Z.bandeja],
      mide: [8 * PASO + 0.3, BANDEJA, 1.6],
      material: 'carton',
      ...DE_LA_BANDEJA,
    },
    ...(ajeno === null ? [] : cifrasSueltas(bytes, byte, ajeno)),
    ...(haLlegado(sitio) ? marcaYHuecos(estado, byte) : []),
    ...(sitio === 'falta' ? [ochoHuecos(bytes, byte)] : []),
    {
      id: `valor-${byte}`,
      pieza,
      forma: 'caja',
      en: enElArchivo
        ? [desdeElCentro(byte, bytes) * (VALOR.ancho + 0.05), MESA + 0.05, Z.archivo]
        : [centro, MESA, Z.valor],
      mide: [VALOR.ancho, 0.06, VALOR.fondo],
      material: 'papel',
      tono: 0.3,
      luz: vale !== null && ajeno === null ? 1 : 0,
      ...DE_LA_BANDEJA,
      impresos: letrero(vale === null ? '··' : enHexadecimal(vale)),
    },
  ];
}

/** La hoja en la que quedan los bytes, uno pegado al otro. */
const hojaDelArchivo = (bytes: number): Solido => ({
  id: 'archivo',
  pieza: 'primer-byte',
  forma: 'caja',
  en: [0, MESA, Z.archivo],
  mide: [bytes * (VALOR.ancho + 0.05) + 1.2, 0.05, VALOR.fondo + 0.5],
  material: 'papel',
  tono: -0.2,
  ...DE_LA_BANDEJA,
});

/** La tarjeta de un bit, en la tira o en su hueco. */
function tarjetaDelBit(bit: Bit, estado: EstadoDelReparto): readonly Solido[] {
  const { bytes, sinMarcas } = estado;
  const donde = dondeEsta(bit, estado);
  if (donde === null) return [];
  const en: V3 =
    donde === 'hueco'
      ? [xDeLaCasilla(bytes, bit.byte, bit.casilla), MESA + BANDEJA + 0.02, Z.bandeja]
      : [xEnLaTira(bit, estado), MESA + 0.1, Z.tira];
  return [
    {
      id: `bit-${bit.peso}`,
      pieza: bit.sobra ? 'ceros-de-delante' : piezaDelGrupo(bytes, bit.byte),
      forma: 'caja',
      en,
      mide: [TARJETA.ancho, TARJETA.alto, TARJETA.fondo],
      material: 'papel',
      tono: bit.sobra && !sinMarcas ? -0.1 : 0.3,
      luz: bit.valor === 1 ? 1 : 0.12,
      aparte: donde === 'hueco' ? [0, 1.9, 0.4] : [0, 1.75, 0],
      turno: TURNOS.bits,
      impresos: letrero(String(bit.valor)),
    },
  ];
}

/** Un hilo por grupo que ya ha viajado, de su sitio en la tira a su byte. Dice de dónde ha salido lo que ya no está. */
function hilos(estado: EstadoDelReparto): readonly Solido[] {
  const { bytes, leyendo } = estado;
  const bits = reparto(estado);
  return Array.from({ length: bytes }, (_, byte): Solido => {
    const haViajado = sitioDe(estado, byte) === (leyendo ? 'vaciado' : 'entero');
    const suyos = bits.filter((bit) => bit.byte === byte);
    const medio = (x: (bit: Bit) => number): number =>
      suyos.reduce((total, bit) => total + x(bit), 0) / Math.max(1, suyos.length);
    const de: V3 = [medio((bit) => xEnLaTira(bit, estado)), MESA + 0.12, Z.tira + 0.7];
    return {
      id: `hilo-${byte}`,
      pieza: piezaDelGrupo(bytes, byte),
      forma: 'hilo',
      en: de,
      hasta: haViajado
        ? [medio((bit) => xDeLaCasilla(bytes, bit.byte, bit.casilla)), MESA + BANDEJA, Z.bandeja - 0.8]
        : [de[0], de[1] + 0.01, de[2]],
      radio: haViajado ? 0.05 : 0.001,
      arco: haViajado ? 0.5 : 0,
      material: 'papel',
      luz: haViajado ? 0.7 : 0,
    };
  });
}

/** Al guardar, donde había una tarjeta que ya ha bajado queda escrito lo que decía. */
const escritoEnLaTira = (estado: EstadoDelReparto): readonly Impreso[] =>
  estado.leyendo
    ? []
    : reparto(estado)
        .filter((bit) => dondeEsta(bit, estado) === 'hueco')
        .map((bit) => ({
          texto: String(bit.valor),
          en: [xEnLaTira(bit, estado), 0],
          cuerpo: CUERPO,
          letra: 'codigo',
        }));

/** Al leer, el sitio de cada bit que falta, en cuanto el primer byte ha dicho cuántos van a ser. */
function porSaber(estado: EstadoDelReparto): readonly Solido[] {
  const { leyendo, sitios } = estado;
  const seSabeCuantos = haLlegado(sitioDe(estado, 0)) && !sitios.includes('nada');
  if (!leyendo || !seSabeCuantos) return [];
  return reparto(estado)
    .filter((bit) => dondeEsta(bit, estado) !== 'tira')
    .map((bit) => ({
      id: `falta-bit-${bit.peso}`,
      pieza: 'bits',
      forma: 'caja',
      en: [xEnLaTira(bit, estado), MESA + 0.1, Z.tira],
      mide: [0.34, 0.02, 0.34],
      material: 'carton',
      tono: -0.6,
      aparte: [0, 0.35, 0],
      turno: TURNOS.bandejas,
    }));
}

const enLaFila = (i: number, veces: number): number => (i - 1.5) * REGLA.renglon * veces;

/** Las cuatro plantillas. */
const reglaDelTamano = ({ veces, z }: Fondo): Solido => ({
  id: 'regla',
  pieza: 'tamano',
  forma: 'caja',
  en: [FONDO.regla * veces, MESA, z],
  mide: [REGLA.ancho * veces, 0.06, REGLA.fondo * veces],
  material: 'papel',
  tono: -0.15,
  aparte: [0, 1.6, 0],
  turno: TURNOS.caracter,
  impresos: PLANTILLAS.map(({ bytes, hasta }, i): Impreso => {
    const texto = `${bytes} hasta ${comoPunto(hasta)}`;
    const izquierda = REGLA.margen - REGLA.ancho / 2;
    return {
      texto,
      en: [(izquierda + anchoDeLetra(texto, REGLA.cuerpo) / 2) * veces, enLaFila(i, veces)],
      cuerpo: REGLA.cuerpo * veces,
      letra: 'codigo',
    };
  }),
});
/** La que se ha elegido. Se apaga cuando se usan más bytes de los que tocan: ahí la regla dice que no. */
const pestana = (talla: number, vale: boolean, { veces, z }: Fondo): Solido => ({
  id: 'pestana-del-tamano',
  pieza: 'tamano',
  forma: 'caja',
  en: [(FONDO.regla - REGLA.ancho / 2 - 0.1) * veces, MESA + 0.06, z + enLaFila(talla - 1, veces)],
  mide: [0.6 * veces, 0.12, 0.6 * veces],
  material: 'papel',
  luz: vale ? 1 : 0,
  tono: vale ? 0 : -0.8,
  aparte: [0, 1.6, 0],
  turno: TURNOS.caracter,
});

const CARA = '😀';
/** La boca abierta de la cara: recta por arriba y redonda por abajo. */
const boca = (veces: number): Hoja => ({
  contorno: Array.from({ length: 13 }, (_, i) => {
    const giro = (Math.PI * i) / 12;
    return [0.72 * veces * Math.cos(giro), 0.6 * veces * Math.sin(giro)] as const;
  }),
});
/**
 * La cara sonriente va recortada en papel: impresa en un solo color sería un disco negro. Mientras quien lee no sabe
 * que es ella, está metida en la mesa, debajo de su papel.
 */
function caraDePapel(seSabe: boolean, { veces, z }: Fondo): readonly Solido[] {
  const medio = FONDO.caracter * veces;
  const comun = {
    pieza: 'caracter',
    aparte: [0, seSabe ? 1.6 : 0, 0],
    turno: TURNOS.caracter,
  } as const;
  const ojo = (id: string, x: number): Solido => ({
    ...comun,
    id,
    forma: 'cilindro',
    en: [medio + x * veces, seSabe ? MESA + 0.1 : 0, z - 0.35 * veces],
    mide: [0.26 * veces, 0.2, 0.42 * veces],
    material: 'carton',
    tono: -1,
  });
  return [
    {
      ...comun,
      id: 'cara',
      forma: 'cilindro',
      en: [medio, seSabe ? MESA + 0.1 : 0, z],
      mide: [2.2 * veces, 0.14, 2.2 * veces],
      material: 'papel',
      tono: -0.25,
    },
    ojo('ojo-izquierdo', -0.42),
    ojo('ojo-derecho', 0.42),
    {
      ...comun,
      id: 'boca',
      forma: 'hoja',
      hoja: boca(veces),
      grosor: 0.05,
      en: [medio, seSabe ? MESA + 0.25 : 0.05, z + 0.12 * veces],
      material: 'carton',
      tono: -1,
    },
  ];
}

/** Hasta tres letras van en una fila, más pequeñas cuantas más hay. Cuatro, en dos filas. */
function dibujoDe({ letra }: EstadoDelReparto, { veces }: Fondo): readonly Impreso[] {
  if (letra === '' || letra === CARA) return [];
  // Una «e» y su acento suelto son dos puntos de código y un solo dibujo.
  const dibujos = Array.from(letra.normalize('NFC'));
  if (dibujos.length > 3)
    return [dibujos.slice(0, 2), dibujos.slice(2)].map((fila, i) => ({
      texto: fila.join(''),
      en: [0, (i === 0 ? -0.75 : 0.75) * veces],
      cuerpo: 1.2 * veces,
    }));
  const cuerpo = [2, 1.45, 1.15][dibujos.length - 1] ?? 2;
  return [{ texto: dibujos.join(''), en: [0, 0], cuerpo: cuerpo * veces }];
}

/** En el papel, la eñe del capítulo, todavía sin repartir. */
export const REPOSO: EstadoDelReparto = deCaracter('ñ');

export function montaje(estado: EstadoDelReparto = REPOSO): Montaje {
  const { codigo, bytes, letra, numero, talla, enElArchivo } = estado;
  const ancho = Math.max(bytes * ENTRE_BYTES, 19.6) + 0.3;
  const fondo = fondoDe(estado);
  const { veces, z } = fondo;
  const atras = z - (REGLA.fondo * veces) / 2 - 0.3;
  const medio = (Z.borde + atras) / 2;
  const arriba = { material: 'papel', aparte: [0, 1.6, 0], turno: TURNOS.caracter } as const;
  return {
    metros: 1e-2,
    pose: {
      mira: [0, 0.4, medio],
      // La justa para que la mesa quepa en un marco de 4 a 3 con uno, dos, tres y cuatro bytes.
      distancia: 4.4 * veces + ancho * 1.68,
      grados: 0,
      altura: 56,
    },
    solidos: [
      {
        id: 'mesa',
        forma: 'caja',
        en: [0, 0, medio],
        mide: [ancho, MESA, Z.borde - atras],
        material: 'carton',
      },
      {
        id: 'caracter',
        pieza: 'caracter',
        forma: 'caja',
        en: [FONDO.caracter * veces, MESA, z],
        mide: [2.8 * veces, 0.1, 3.6 * veces],
        ...arriba,
        tono: 0.4,
        luz: letra === '' ? 0 : 0.5,
        impresos: dibujoDe(estado, fondo),
      },
      ...(codigo === CARA.codePointAt(0) ? caraDePapel(letra === CARA, fondo) : []),
      {
        id: 'punto',
        pieza: 'punto',
        forma: 'caja',
        en: [FONDO.punto * veces, MESA, z],
        mide: [4.8 * veces, 0.1, 1.5 * veces],
        ...arriba,
        tono: 0.2,
        luz: numero === '' ? 0 : 1,
        impresos: letrero(numero === '' ? 'U+····' : numero, veces),
      },
      reglaDelTamano(fondo),
      ...(talla === null ? [] : [pestana(talla, esValido(estado), fondo)]),
      {
        id: 'tira',
        pieza: 'bits',
        forma: 'caja',
        en: [0, MESA, Z.tira],
        mide: [plantillaDe(bytes).huecos * PASO + bytes * ENTRE_GRUPOS + 0.3, 0.1, 1.5],
        material: 'papel',
        tono: -0.3,
        aparte: [0, 0.35, 0],
        turno: TURNOS.bandejas,
        impresos: escritoEnLaTira(estado),
      },
      ...porSaber(estado),
      ...reparto(estado).flatMap((bit) => tarjetaDelBit(bit, estado)),
      ...hilos(estado),
      ...bytesDe(estado).flatMap((valor, byte) => bandeja(estado, byte, valor)),
      ...(enElArchivo ? [hojaDelArchivo(bytes)] : []),
    ],
  };
}
