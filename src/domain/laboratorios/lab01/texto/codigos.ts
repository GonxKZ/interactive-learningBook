/**
 * Pasar de puntos de código a bytes y de bytes a puntos de código, en UTF-8, UTF-16 y Latin-1.
 *
 * Leer se hace con autómatas que reciben de uno en uno los bytes y solo recuerdan lo que llevan a medias.
 * El de UTF-8 acepta la gramática de la RFC 3629 (§4) y ninguna otra cosa. Cuando algo está mal, la parte
 * que se da por perdida es la más larga que todavía podía ser el principio de una letra. Es lo que hacen
 * CPython y los navegadores, y por eso los tres ponen la marca de error en el mismo sitio.
 */

export const CODIFICACIONES = ['utf-8', 'utf-16-le', 'latin-1'] as const;
export type Codificacion = (typeof CODIFICACIONES)[number];

/** El mayor punto de código que hay. */
export const MAYOR = 0x10_ffff;

/** Los 2048 que UTF-16 usa a pares para escribir los que no le caben. No son letras de nadie. */
export const esSustituto = (punto: number): boolean => punto >= 0xd800 && punto <= 0xdfff;

export const existe = (punto: number): boolean =>
  Number.isInteger(punto) && punto >= 0 && punto <= MAYOR && !esSustituto(punto);

/* Escribir ---------------------------------------------------------------------------------------- */

/** Cuántos bits del punto lleva el primer byte y cuántos bytes hacen falta, según lo grande que sea. */
function plantillaDe(punto: number): { readonly bytes: 1 | 2 | 3 | 4; readonly marca: number } {
  if (punto < 0x80) return { bytes: 1, marca: 0 };
  if (punto < 0x800) return { bytes: 2, marca: 0b1100_0000 };
  if (punto < 0x1_0000) return { bytes: 3, marca: 0b1110_0000 };
  return { bytes: 4, marca: 0b1111_0000 };
}

function enUtf8(punto: number): readonly number[] {
  const { bytes, marca } = plantillaDe(punto);
  return Array.from({ length: bytes }, (_, lugar) => {
    const carga = punto >> (6 * (bytes - 1 - lugar));
    return lugar === 0 ? marca | carga : 0b1000_0000 | (carga & 0b11_1111);
  });
}

/** Las unidades de 16 bits de un punto: una, o dos sustitutos si pasa de 0xFFFF. */
export function unidadesDe(punto: number): readonly number[] {
  if (punto < 0x1_0000) return [punto];
  const resto = punto - 0x1_0000;
  return [0xd800 | (resto >> 10), 0xdc00 | (resto & 0x3ff)];
}

/** Los bytes de un punto, o `null` si esa codificación no puede escribirlo. */
export function codificar(punto: number, codificacion: Codificacion): readonly number[] | null {
  if (!existe(punto)) return null;
  switch (codificacion) {
    case 'utf-8':
      return enUtf8(punto);
    case 'utf-16-le':
      return unidadesDe(punto).flatMap((unidad) => [unidad & 0xff, unidad >> 8]);
    case 'latin-1':
      return punto <= 0xff ? [punto] : null;
  }
}

/* Leer -------------------------------------------------------------------------------------------- */

export type Motivo =
  /** Un `10xxxxxx` cuando no se esperaba ninguno. */
  | 'continuacion-suelta'
  /** Un byte que no puede empezar ninguna letra: 0xC0, 0xC1 y de 0xF5 a 0xFF. */
  | 'primero-imposible'
  /** Faltan bytes y ha llegado uno que no es `10xxxxxx`. */
  | 'falta-continuacion'
  /** Con este segundo byte, el punto cabría en menos bytes. */
  | 'sobrelarga'
  /** Con este segundo byte, el punto sería un sustituto de UTF-16. */
  | 'sustituto'
  /** Con este segundo byte, el punto pasaría de U+10FFFF. */
  | 'fuera-de-rango'
  /** Se han acabado los bytes a mitad de letra. */
  | 'cortada'
  /** En UTF-16, medio par sin su otra mitad. */
  | 'sustituto-suelto'
  /** Quien no comprueba ha seguido leyendo más allá del final. */
  | 'mas-alla-del-final';

/** Lo que se saca de unos bytes seguidos: un punto de código o la noticia de que no lo hay. */
export interface Leido {
  /** `null` si lo que hay ahí no es una letra. */
  readonly punto: number | null;
  readonly motivo: Motivo | null;
  /** Los bytes que ocupa: desde `desde` hasta el anterior a `hasta`. */
  readonly desde: number;
  readonly hasta: number;
}

/** Lo que recuerda quien lee entre un byte y el siguiente. */
export interface Lector {
  /** Bytes que faltan para acabar la letra. Con 0, el siguiente byte empieza una. */
  readonly faltan: number;
  /** Los bits que ya han llegado, juntos. */
  readonly llevo: number;
  /** Entre qué valores tiene que estar el siguiente byte. */
  readonly minimo: number;
  readonly maximo: number;
  /** Dónde empezó la letra que está a medias. */
  readonly desde: number;
}

export const EN_REPOSO: Lector = { faltan: 0, llevo: 0, minimo: 0x00, maximo: 0xff, desde: 0 };

export interface Recibido {
  readonly lector: Lector;
  readonly sale: Leido | null;
  /** El byte no era de la letra que estaba a medias: hay que mirarlo otra vez como si empezara una. */
  readonly repite: boolean;
}

const letra = (punto: number, desde: number, hasta: number): Leido => ({ punto, motivo: null, desde, hasta });
const fallo = (motivo: Motivo, desde: number, hasta: number): Leido => ({
  punto: null,
  motivo,
  desde,
  hasta,
});

const esContinuacion = (byte: number): boolean => byte >= 0x80 && byte <= 0xbf;

/**
 * El primer byte de una letra dice cuántos quedan. Con cuatro de ellos, el segundo no puede ser cualquiera:
 * el punto cabría en menos bytes (0xE0 y 0xF0), sería un sustituto (0xED) o pasaría del mayor (0xF4).
 */
function empezar(byte: number, posicion: number): Recibido {
  if (byte < 0x80)
    return { lector: EN_REPOSO, sale: letra(byte, posicion, posicion + 1), repite: false };
  if (byte < 0xc2 || byte > 0xf4)
    return {
      lector: EN_REPOSO,
      sale: fallo(
        esContinuacion(byte) ? 'continuacion-suelta' : 'primero-imposible',
        posicion,
        posicion + 1,
      ),
      repite: false,
    };
  const faltan = byte < 0xe0 ? 1 : byte < 0xf0 ? 2 : 3;
  return {
    lector: {
      faltan,
      llevo: byte & (0b11_1111 >> faltan),
      minimo: byte === 0xe0 ? 0xa0 : byte === 0xf0 ? 0x90 : 0x80,
      maximo: byte === 0xed ? 0x9f : byte === 0xf4 ? 0x8f : 0xbf,
      desde: posicion,
    },
    sale: null,
    repite: false,
  };
}

/** Por qué el byte que ha llegado no puede seguir la letra que estaba a medias. */
function motivoDe({ minimo, maximo }: Lector, byte: number): Motivo {
  if (!esContinuacion(byte)) return 'falta-continuacion';
  if (byte < minimo) return 'sobrelarga';
  return maximo === 0x9f ? 'sustituto' : 'fuera-de-rango';
}

export function recibirUtf8(lector: Lector, byte: number, posicion: number): Recibido {
  if (lector.faltan === 0) return empezar(byte, posicion);
  if (byte < lector.minimo || byte > lector.maximo)
    return {
      lector: EN_REPOSO,
      sale: fallo(motivoDe(lector, byte), lector.desde, posicion),
      repite: true,
    };
  const [faltan, llevo] = [lector.faltan - 1, (lector.llevo << 6) | (byte & 0b11_1111)];
  if (faltan === 0)
    return { lector: EN_REPOSO, sale: letra(llevo, lector.desde, posicion + 1), repite: false };
  return {
    lector: { ...lector, faltan, llevo, minimo: 0x80, maximo: 0xbf },
    sale: null,
    repite: false,
  };
}

/** Si se acaban los bytes con una letra a medias, esa parte no se puede leer. */
export const acabarUtf8 = ({ faltan, desde }: Lector, posicion: number): Leido | null =>
  faltan === 0 ? null : fallo('cortada', desde, posicion);

/**
 * El lector que mucha gente escribe la primera vez: cuenta los unos del primer byte y se fía de lo demás.
 * Es el de `sin_mirar.c`, en el contraste de la mesa.
 */
export function recibirSinMirar(lector: Lector, byte: number, posicion: number): Recibido {
  if (lector.faltan > 0) {
    const [faltan, llevo] = [lector.faltan - 1, (lector.llevo << 6) | (byte & 0b11_1111)];
    return faltan === 0
      ? { lector: EN_REPOSO, sale: letra(llevo, lector.desde, posicion + 1), repite: false }
      : { lector: { ...lector, faltan, llevo }, sale: null, repite: false };
  }
  if (byte < 0xc0) return { lector: EN_REPOSO, sale: letra(byte, posicion, posicion + 1), repite: false };
  const faltan = byte < 0xe0 ? 1 : byte < 0xf0 ? 2 : 3;
  return {
    lector: { faltan, llevo: byte & (0b11_1111 >> faltan), minimo: 0x00, maximo: 0xff, desde: posicion },
    sale: null,
    repite: false,
  };
}

/** Sin comprobar nada, el que lee sigue en los bytes que haya detrás, que no son suyos. */
export const acabarSinMirar = ({ faltan, desde }: Lector, posicion: number): Leido | null =>
  faltan === 0 ? null : fallo('mas-alla-del-final', desde, posicion);

const esAlto = (unidad: number): boolean => unidad >= 0xd800 && unidad <= 0xdbff;
const esBajo = (unidad: number): boolean => unidad >= 0xdc00 && unidad <= 0xdfff;

/** UTF-16 va de unidad en unidad, dos bytes cada vez. `posicion` es la del primero de los dos. */
export function recibirUtf16(lector: Lector, unidad: number, posicion: number): Recibido {
  if (lector.faltan > 0) {
    if (!esBajo(unidad))
      return { lector: EN_REPOSO, sale: fallo('sustituto-suelto', lector.desde, posicion), repite: true };
    const punto = 0x1_0000 + ((lector.llevo & 0x3ff) << 10) + (unidad & 0x3ff);
    return { lector: EN_REPOSO, sale: letra(punto, lector.desde, posicion + 2), repite: false };
  }
  if (esAlto(unidad))
    return {
      lector: { faltan: 1, llevo: unidad, minimo: 0xdc, maximo: 0xdf, desde: posicion },
      sale: null,
      repite: false,
    };
  const sale = esBajo(unidad)
    ? fallo('sustituto-suelto', posicion, posicion + 2)
    : letra(unidad, posicion, posicion + 2);
  return { lector: EN_REPOSO, sale, repite: false };
}

/* De una vez -------------------------------------------------------------------------------------- */

export type Lectura = 'comprobando' | 'sin-mirar';

/** Todo lo que se lee en unos bytes, de principio a fin. */
export function leerTodo(
  bytes: readonly number[],
  codificacion: Codificacion,
  lectura: Lectura = 'comprobando',
): readonly Leido[] {
  const leidos: Leido[] = [];
  let lector = EN_REPOSO;
  let posicion = 0;
  const ancho = codificacion === 'utf-16-le' ? 2 : 1;
  while (posicion + ancho <= bytes.length) {
    const paso = recibir(lector, bytes, posicion, codificacion, lectura);
    lector = paso.lector;
    if (paso.sale !== null) leidos.push(paso.sale);
    if (!paso.repite) posicion += ancho;
  }
  const final = acabar(lector, bytes, posicion, codificacion, lectura);
  return final === null ? leidos : [...leidos, final];
}

/** Un paso de lectura en la posición que toca, sea cual sea la codificación. */
export function recibir(
  lector: Lector,
  bytes: readonly number[],
  posicion: number,
  codificacion: Codificacion,
  lectura: Lectura,
): Recibido {
  const byte = bytes[posicion] ?? 0;
  switch (codificacion) {
    case 'utf-8':
      return (lectura === 'comprobando' ? recibirUtf8 : recibirSinMirar)(lector, byte, posicion);
    case 'utf-16-le':
      return recibirUtf16(lector, byte | ((bytes[posicion + 1] ?? 0) << 8), posicion);
    case 'latin-1':
      return { lector: EN_REPOSO, sale: letra(byte, posicion, posicion + 1), repite: false };
  }
}

/** Lo que pasa cuando ya no quedan bytes. En UTF-16 puede sobrar uno, que se da por perdido. */
export function acabar(
  lector: Lector,
  bytes: readonly number[],
  posicion: number,
  codificacion: Codificacion,
  lectura: Lectura,
): Leido | null {
  if (codificacion === 'utf-8')
    return (lectura === 'comprobando' ? acabarUtf8 : acabarSinMirar)(lector, posicion);
  const empieza = lector.faltan > 0 ? lector.desde : posicion;
  return empieza < bytes.length ? fallo('cortada', empieza, bytes.length) : null;
}
