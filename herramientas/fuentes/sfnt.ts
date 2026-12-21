/**
 * Lo justo del formato SFNT (TrueType y OpenType) para preparar la letra del libro: abrir una fuente,
 * cambiarle el nombre, medirla y volver a escribirla con sus sumas de control.
 *
 * La especificación es la de OpenType 1.9: https://learn.microsoft.com/typography/opentype/spec/
 */
import { inflateSync } from 'node:zlib';

export interface Sfnt {
  /** 0x00010000 en TrueType, «OTTO» en OpenType con contornos CFF. */
  readonly version: number;
  readonly tablas: ReadonlyMap<string, Uint8Array>;
}

const vistaDe = (bytes: Uint8Array): DataView =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const etiquetaEn = (bytes: Uint8Array, desde: number): string =>
  String.fromCharCode(...bytes.subarray(desde, desde + 4));

function exigir(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new RangeError(mensaje);
}

/** Lo que le falta a una longitud para ser múltiplo de cuatro: las tablas van alineadas así. */
const relleno = (longitud: number): number => (4 - (longitud % 4)) % 4;

/** Suma de los enteros de 32 bits del bloque, en módulo 2³², como define la especificación. */
export function sumaDeControl(bytes: Uint8Array): number {
  const completos = new Uint8Array(bytes.length + relleno(bytes.length));
  completos.set(bytes);
  const vista = vistaDe(completos);
  let suma = 0;
  for (let i = 0; i < completos.length; i += 4) suma = (suma + vista.getUint32(i)) >>> 0;
  return suma;
}

function tramo(bytes: Uint8Array, desde: number, longitud: number, que: string): Uint8Array {
  exigir(desde + longitud <= bytes.length, `La fuente viene cortada: falta ${que}`);
  return bytes.subarray(desde, desde + longitud);
}

function abrirTablasSfnt(bytes: Uint8Array): Sfnt {
  exigir(bytes.length >= 12, 'La fuente viene cortada: falta la cabecera');
  const vista = vistaDe(bytes);
  const cuantas = vista.getUint16(4);
  exigir(bytes.length >= 12 + cuantas * 16, 'La fuente viene cortada: falta el directorio de tablas');
  const tablas = new Map<string, Uint8Array>();
  for (let i = 0; i < cuantas; i++) {
    const registro = 12 + i * 16;
    const etiqueta = etiquetaEn(bytes, registro);
    tablas.set(
      etiqueta,
      tramo(bytes, vista.getUint32(registro + 8), vista.getUint32(registro + 12), `la tabla ${etiqueta}`),
    );
  }
  return { version: vista.getUint32(0), tablas };
}

/** WOFF 1.0: cada tabla va comprimida con zlib por separado, si así ocupa menos. */
function abrirTablasWoff(bytes: Uint8Array): Sfnt {
  exigir(bytes.length >= 44, 'La fuente viene cortada: falta la cabecera WOFF');
  const vista = vistaDe(bytes);
  const cuantas = vista.getUint16(12);
  exigir(bytes.length >= 44 + cuantas * 20, 'La fuente viene cortada: falta el directorio de tablas');
  const tablas = new Map<string, Uint8Array>();
  for (let i = 0; i < cuantas; i++) {
    const registro = 44 + i * 20;
    const etiqueta = etiquetaEn(bytes, registro);
    const comprimida = tramo(
      bytes,
      vista.getUint32(registro + 4),
      vista.getUint32(registro + 8),
      `la tabla ${etiqueta}`,
    );
    const original = vista.getUint32(registro + 12);
    const tabla = comprimida.length < original ? new Uint8Array(inflateSync(comprimida)) : comprimida;
    exigir(tabla.length === original, `La tabla ${etiqueta} no ocupa lo que dice su directorio`);
    tablas.set(etiqueta, tabla);
  }
  return { version: vista.getUint32(4), tablas };
}

/** Acepta SFNT y WOFF. WOFF2 necesita Brotli y transformaciones de tablas: se convierte antes con subset-font. */
export function abrirSfnt(bytes: Uint8Array): Sfnt {
  exigir(bytes.length >= 4, 'La fuente viene cortada: falta la cabecera');
  const firma = etiquetaEn(bytes, 0);
  if (firma === 'wOFF') return abrirTablasWoff(bytes);
  if (firma === 'wOF2') throw new RangeError('Es un WOFF2: conviértelo antes a SFNT con subset-font');
  if (firma === 'true' || firma === 'OTTO' || vistaDe(bytes).getUint32(0) === 0x00010000) {
    return abrirTablasSfnt(bytes);
  }
  throw new RangeError(`Esto no es una fuente: empieza por «${firma}»`);
}

/** Escribe la fuente con las tablas ordenadas, alineadas y con todas sus sumas de control. */
export function escribirSfnt({ version, tablas }: Sfnt): Uint8Array {
  const etiquetas = [...tablas.keys()].sort();
  const cuantas = etiquetas.length;
  const potencia = 2 ** Math.floor(Math.log2(Math.max(1, cuantas)));
  const directorio = 12 + cuantas * 16;
  const total = etiquetas.reduce((suma, etiqueta) => {
    const longitud = tablas.get(etiqueta)?.length ?? 0;
    return suma + longitud + relleno(longitud);
  }, directorio);

  const bytes = new Uint8Array(total);
  const vista = vistaDe(bytes);
  vista.setUint32(0, version);
  vista.setUint16(4, cuantas);
  vista.setUint16(6, potencia * 16);
  vista.setUint16(8, Math.log2(potencia));
  vista.setUint16(10, cuantas * 16 - potencia * 16);

  let posicion = directorio;
  let cabecera = -1;
  etiquetas.forEach((etiqueta, i) => {
    const tabla = new Uint8Array(tablas.get(etiqueta) ?? []);
    if (etiqueta === 'head') {
      tabla.fill(0, 8, 12);
      cabecera = posicion;
    }
    const registro = 12 + i * 16;
    for (let j = 0; j < 4; j++) bytes[registro + j] = etiqueta.charCodeAt(j);
    vista.setUint32(registro + 4, sumaDeControl(tabla));
    vista.setUint32(registro + 8, posicion);
    vista.setUint32(registro + 12, tabla.length);
    bytes.set(tabla, posicion);
    posicion += tabla.length + relleno(tabla.length);
  });
  if (cabecera >= 0) vista.setUint32(cabecera + 8, (0xb1b0afba - sumaDeControl(bytes)) >>> 0);
  return bytes;
}

function tabla(fuente: Sfnt, etiqueta: string): DataView {
  const bytes = fuente.tablas.get(etiqueta);
  if (bytes === undefined) throw new RangeError(`A la fuente le falta la tabla ${etiqueta}`);
  return vistaDe(bytes);
}

export interface RegistroDeNombre {
  readonly plataforma: number;
  readonly codificacion: number;
  readonly idioma: number;
  readonly id: number;
  readonly texto: string;
}

const PLATAFORMA_MAC = 1;
const PLATAFORMA_WINDOWS = 3;

const decodificador = (plataforma: number): TextDecoder =>
  new TextDecoder(plataforma === PLATAFORMA_MAC ? 'macintosh' : 'utf-16be');

/** Todos los registros de la tabla `name`, con su texto descodificado. */
export function leerNombres(fuente: Sfnt): readonly RegistroDeNombre[] {
  const vista = tabla(fuente, 'name');
  const formato = vista.getUint16(0);
  exigir(formato === 0 || formato === 1, `Formato de tabla name desconocido: ${formato}`);
  const cuantos = vista.getUint16(2);
  const textos = vista.getUint16(4);
  return Array.from({ length: cuantos }, (_, i) => {
    const registro = 6 + i * 12;
    const plataforma = vista.getUint16(registro);
    const longitud = vista.getUint16(registro + 8);
    const desde = textos + vista.getUint16(registro + 10);
    exigir(desde + longitud <= vista.byteLength, 'La tabla name viene cortada');
    return {
      plataforma,
      codificacion: vista.getUint16(registro + 2),
      idioma: vista.getUint16(registro + 4),
      id: vista.getUint16(registro + 6),
      texto: decodificador(plataforma).decode(
        new Uint8Array(vista.buffer, vista.byteOffset + desde, longitud),
      ),
    };
  });
}

function utf16be(texto: string): Uint8Array {
  const bytes = new Uint8Array(texto.length * 2);
  const vista = vistaDe(bytes);
  for (let i = 0; i < texto.length; i++) vista.setUint16(i * 2, texto.charCodeAt(i));
  return bytes;
}

/** Mac Roman es una tabla de 256 caracteres: se invierte la que trae el propio descodificador. */
const BYTE_MAC_ROMAN = new Map(
  Array.from({ length: 256 }, (_, byte) => [
    decodificador(PLATAFORMA_MAC).decode(new Uint8Array([byte])),
    byte,
  ]),
);

function macRoman(texto: string): Uint8Array {
  return Uint8Array.from(texto, (caracter) => {
    const byte = BYTE_MAC_ROMAN.get(caracter);
    if (byte === undefined) throw new RangeError(`«${caracter}» no puede escribirse en Mac Roman`);
    return byte;
  });
}

function codificarNombres(registros: readonly RegistroDeNombre[]): Uint8Array {
  const textos = registros.map(({ plataforma, texto }) =>
    plataforma === PLATAFORMA_MAC ? macRoman(texto) : utf16be(texto),
  );
  const cabecera = 6 + registros.length * 12;
  const bytes = new Uint8Array(cabecera + textos.reduce((suma, texto) => suma + texto.length, 0));
  const vista = vistaDe(bytes);
  vista.setUint16(2, registros.length);
  vista.setUint16(4, cabecera);
  let desplazamiento = 0;
  registros.forEach((registro, i) => {
    const texto = textos[i] ?? new Uint8Array();
    const posicion = 6 + i * 12;
    vista.setUint16(posicion, registro.plataforma);
    vista.setUint16(posicion + 2, registro.codificacion);
    vista.setUint16(posicion + 4, registro.idioma);
    vista.setUint16(posicion + 6, registro.id);
    vista.setUint16(posicion + 8, texto.length);
    vista.setUint16(posicion + 10, desplazamiento);
    bytes.set(texto, cabecera + desplazamiento);
    desplazamiento += texto.length;
  });
  return bytes;
}

const ordenDeRegistros = (a: RegistroDeNombre, b: RegistroDeNombre): number =>
  a.plataforma - b.plataforma || a.codificacion - b.codificacion || a.idioma - b.idioma || a.id - b.id;

/**
 * La misma fuente con otros nombres. Cambia el texto de cada identificador en todos sus registros Unicode
 * y de Windows, y añade uno de Windows en inglés si no existía; `null` quita el identificador entero.
 * Los registros antiguos de Mac de esos identificadores se quitan: ningún sistema actual los necesita y
 * no siempre pueden escribirse en Mac Roman.
 */
export function conNombres(fuente: Sfnt, nombres: ReadonlyMap<number, string | null>): Sfnt {
  const anteriores = leerNombres(fuente);
  const conservados = anteriores
    .filter(({ plataforma, id }) => !(plataforma === PLATAFORMA_MAC && nombres.has(id)))
    .filter(({ id }) => nombres.get(id) !== null)
    .map((registro) => {
      const nuevo = nombres.get(registro.id);
      return nuevo === undefined || nuevo === null ? registro : { ...registro, texto: nuevo };
    });
  const nuevos = [...nombres]
    .filter(
      ([id]) => !conservados.some((registro) => registro.id === id && registro.plataforma !== PLATAFORMA_MAC),
    )
    .flatMap(([id, texto]) =>
      texto === null ? [] : [{ plataforma: PLATAFORMA_WINDOWS, codificacion: 1, idioma: 0x409, id, texto }],
    );
  const tablas = new Map(fuente.tablas);
  tablas.set('name', codificarNombres([...conservados, ...nuevos].sort(ordenDeRegistros)));
  return { version: fuente.version, tablas };
}

export interface Medidas {
  readonly unidadesPorEm: number;
  /** Por encima de la línea base, en unidades de la fuente. */
  readonly ascendente: number;
  /** Por debajo de la línea base, en positivo. */
  readonly descendente: number;
  /** Espacio que la fuente pide entre líneas, además de las dos anteriores. */
  readonly separacion: number;
  readonly alturaX: number;
  readonly alturaMayusculas: number;
  /** Avance horizontal del carácter, o `undefined` si la fuente no lo tiene. */
  readonly ancho: (puntoDeCodigo: number) => number | undefined;
}

/** Tabla de caracteres: formatos 4 (plano básico) y 12 (todo Unicode), los únicos que usan estas fuentes. */
function leerCaracteres(fuente: Sfnt): ReadonlyMap<number, number> {
  const vista = tabla(fuente, 'cmap');
  const cuantas = vista.getUint16(2);
  const glifos = new Map<number, number>();
  const subtablas = Array.from({ length: cuantas }, (_, i) => ({
    plataforma: vista.getUint16(4 + i * 8),
    codificacion: vista.getUint16(6 + i * 8),
    desplazamiento: vista.getUint32(8 + i * 8),
  }));
  // Se leen primero las de 16 bits y después las de 32, que mandan si las dos dicen algo.
  const unicode = subtablas
    .filter(
      ({ plataforma, codificacion }) =>
        plataforma === 0 ||
        (plataforma === PLATAFORMA_WINDOWS && (codificacion === 1 || codificacion === 10)),
    )
    .map(({ desplazamiento }) => desplazamiento)
    .sort((a, b) => vista.getUint16(a) - vista.getUint16(b));
  for (const inicio of unicode) {
    const formato = vista.getUint16(inicio);
    if (formato === 4) {
      const segmentos = vista.getUint16(inicio + 6) / 2;
      const finales = inicio + 14;
      const iniciales = finales + segmentos * 2 + 2;
      const deltas = iniciales + segmentos * 2;
      const rangos = deltas + segmentos * 2;
      for (let s = 0; s < segmentos; s++) {
        const fin = vista.getUint16(finales + s * 2);
        const desde = vista.getUint16(iniciales + s * 2);
        const delta = vista.getInt16(deltas + s * 2);
        const rango = vista.getUint16(rangos + s * 2);
        for (let c = desde; c <= fin && c !== 0xffff; c++) {
          const glifo =
            rango === 0
              ? (c + delta) & 0xffff
              : ((g) => (g === 0 ? 0 : (g + delta) & 0xffff))(
                  vista.getUint16(rangos + s * 2 + rango + (c - desde) * 2),
                );
          if (glifo !== 0) glifos.set(c, glifo);
        }
      }
    } else if (formato === 12) {
      const grupos = vista.getUint32(inicio + 12);
      for (let g = 0; g < grupos; g++) {
        const grupo = inicio + 16 + g * 12;
        const primero = vista.getUint32(grupo);
        const ultimo = vista.getUint32(grupo + 4);
        const glifo = vista.getUint32(grupo + 8);
        for (let c = primero; c <= ultimo; c++) glifos.set(c, glifo + (c - primero));
      }
    }
  }
  return glifos;
}

/** Métricas que el navegador usa para colocar el texto, tal como las elegiría con USE_TYPO_METRICS. */
export function medir(fuente: Sfnt): Medidas {
  const cabecera = tabla(fuente, 'head');
  const horizontal = tabla(fuente, 'hhea');
  const os2 = tabla(fuente, 'OS/2');
  const metricas = tabla(fuente, 'hmtx');
  const usarTipograficas = (os2.getUint16(62) & (1 << 7)) !== 0;
  const conAvance = horizontal.getUint16(34);
  const avance = (glifo: number): number => metricas.getUint16(Math.min(glifo, conAvance - 1) * 4);
  const glifos = leerCaracteres(fuente);
  return {
    unidadesPorEm: cabecera.getUint16(18),
    ascendente: usarTipograficas ? os2.getInt16(68) : horizontal.getInt16(4),
    descendente: -(usarTipograficas ? os2.getInt16(70) : horizontal.getInt16(6)),
    separacion: usarTipograficas ? os2.getInt16(72) : horizontal.getInt16(8),
    alturaX: os2.getUint16(0) >= 2 ? os2.getInt16(86) : 0,
    alturaMayusculas: os2.getUint16(0) >= 2 ? os2.getInt16(88) : 0,
    ancho: (puntoDeCodigo) => {
      const glifo = glifos.get(puntoDeCodigo);
      return glifo === undefined ? undefined : avance(glifo);
    },
  };
}

/** Los caracteres que la fuente sabe dibujar. */
export function caracteres(fuente: Sfnt): ReadonlySet<number> {
  return new Set(leerCaracteres(fuente).keys());
}

export interface Eje {
  readonly etiqueta: string;
  readonly minimo: number;
  readonly defecto: number;
  readonly maximo: number;
}

/** Ejes de variación de la tabla `fvar`; ninguno si la fuente es estática. */
export function ejes(fuente: Sfnt): readonly Eje[] {
  const bytes = fuente.tablas.get('fvar');
  if (bytes === undefined) return [];
  const vista = vistaDe(bytes);
  const inicio = vista.getUint16(4);
  const cuantos = vista.getUint16(8);
  const tamano = vista.getUint16(10);
  const fijo = (desde: number): number => vista.getInt32(desde) / 0x10000;
  return Array.from({ length: cuantos }, (_, i) => {
    const eje = inicio + i * tamano;
    return {
      etiqueta: etiquetaEn(bytes, eje),
      minimo: fijo(eje + 4),
      defecto: fijo(eje + 8),
      maximo: fijo(eje + 12),
    };
  });
}
