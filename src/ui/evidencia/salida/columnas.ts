/**
 * Las columnas de lo que escribe un programa: qué líneas van en una tabla, qué blancos sobran entre ellas y por dónde
 * se puede doblar la hoja sin partir ninguna.
 *
 * Aquí no se quita nada del texto. Se dice cuánto mide cada blanco, y la hoja de estilos lo encoge a la vista.
 */

/** Un terminal salta de ocho en ocho con cada tabulador. */
const TABULADOR = 8;
/** Lo que se deja entre dos columnas cuando hay que juntarlas. */
const ENTRE_COLUMNAS = 2;
/** Con tantas filas, un espacio debajo de otro en todas ya no es casualidad. */
const FILAS_DE_SOBRA = 4;
/** Qué parte de las filas basta para doblar por ahí. */
const CASI_TODAS = 0.85;
/** Una hoja doblada por antes no enseñaría nada: el número de línea, un signo. */
const LO_QUE_SE_VE = 8;

const SEPARADA = /\S(?: {2,}|\t)\S/u;
const BLANCO = /[ \t]/u;

/** Una raya de adorno, como la que abre los informes de los sanitizadores. */
export const RAYA = /^\s*([=\-~*#_])\1{7,}\s*$/u;

/** Un trozo de línea: letras, o un blanco del que se sabe cuántas columnas ocupa y cuántas le sobran. */
export type Pieza =
  | { readonly clase: 'letras'; readonly texto: string }
  | { readonly clase: 'blanco'; readonly texto: string; readonly fijas: number; readonly sobran: number };

/** Columnas en blanco en todas las filas, desde una hasta otra sin contarla. */
interface Blancos {
  readonly desde: number;
  readonly hasta: number;
}

export interface Hueco extends Blancos {
  /** Las que se quedan al juntar la tabla. */
  readonly deja: number;
}

export interface Tabla {
  /** Qué líneas van en la tabla, por su número. */
  readonly filas: ReadonlySet<number>;
  /** Las que se juntan: las de la tabla y las cortas de alrededor, que tienen que seguir alineadas con ellas. */
  readonly seJuntan: ReadonlySet<number>;
  /** Lo que mide de ancho con las columnas juntas. */
  readonly letras: number;
  /** Lo que se gana al juntarlas. */
  readonly sobran: number;
  /** Por dónde se puede doblar con las columnas juntas: detrás de la primera, de la segunda… */
  readonly dobleces: readonly number[];
  readonly huecos: readonly Hueco[];
}

interface Tramo {
  readonly texto: string;
  readonly blanco: boolean;
  readonly desde: number;
  readonly hasta: number;
}

/** Letras y blancos seguidos, con la columna en la que empieza y acaba cada uno en un terminal. */
function* tramos(texto: string, primera = 0): Generator<Tramo> {
  let columna = primera;
  for (const [tramo] of texto.matchAll(/[ \t]+|[^ \t]+/gu)) {
    const desde = columna;
    for (const letra of tramo) columna += letra === '\t' ? TABULADOR - (columna % TABULADOR) : 1;
    yield { texto: tramo, blanco: BLANCO.test(tramo.charAt(0)), desde, hasta: columna };
  }
}

/** Las columnas que ocupa lo escrito, sin los blancos del final. */
const anchoDe = (texto: string): number => columnaTras(texto.trimEnd());

/** Los blancos comunes a todas esas líneas, entre lo primero y lo último que hay escrito. */
function huecosDe(lineas: readonly string[]): readonly Blancos[] {
  const escritas: boolean[] = [];
  for (const linea of lineas) {
    for (const { blanco, desde, hasta } of tramos(linea)) {
      if (!blanco) for (let columna = desde; columna < hasta; columna++) escritas[columna] = true;
    }
  }
  const huecos: { desde: number; hasta: number }[] = [];
  for (let columna = 0; columna < escritas.length; columna++) {
    if (escritas[columna] === true) continue;
    const ultimo = huecos.at(-1);
    if (ultimo?.hasta === columna) ultimo.hasta += 1;
    else huecos.push({ desde: columna, hasta: columna + 1 });
  }
  return huecos;
}

/** Tiene un blanco en cada hueco al que llega, y llega al menos a uno: es una fila más, aunque separe con un espacio. */
function encaja(linea: string, huecos: readonly Blancos[]): boolean {
  const ancho = anchoDe(linea);
  const suyos = huecos.filter(({ desde, hasta }) => desde > 0 && hasta < ancho);
  const blancos = [...tramos(linea)].filter(({ blanco }) => blanco);
  return (
    suyos.length > 0 &&
    suyos.every((hueco) => blancos.some(({ desde, hasta }) => desde < hueco.hasta && hasta > hueco.desde))
  );
}

/** Las líneas de cada párrafo, que acaba donde hay una vacía. */
function parrafos(lineas: readonly string[]): readonly (readonly number[])[] {
  const todos: number[][] = [[]];
  for (const [numero, linea] of lineas.entries()) {
    if (linea.trim() === '') todos.push([]);
    else todos.at(-1)?.push(numero);
  }
  return todos.filter((uno) => uno.length > 0);
}

/**
 * La tabla que hay en lo que escribió un programa, o `null` si no la hay. `esTexto` dice qué líneas pueden entrar: el
 * código que cita un compilador no.
 */
export function tablaDe(
  lineas: readonly string[],
  esTexto: (numero: number) => boolean = () => true,
): Tabla | null {
  const puede = (numero: number): boolean => esTexto(numero) && !RAYA.test(lineas[numero] ?? '');
  const texto = (numeros: Iterable<number>): readonly string[] => [...numeros].map((n) => lineas[n] ?? '');
  const separadas = lineas.flatMap((linea, numero) =>
    puede(numero) && SEPARADA.test(linea) ? [numero] : [],
  );
  // Una sola línea no tiene nada debajo con lo que ir en columna.
  if (separadas.length < 2) return null;

  const filas = new Set(separadas);
  const comunes = huecosDe(texto(separadas));
  for (const parrafo of parrafos(lineas)) {
    const suyas = parrafo.filter((numero) => filas.has(numero));
    const [primera = Infinity, ultima = -Infinity] = [suyas[0], suyas.at(-1)];
    for (const numero of parrafo) {
      const dentro = numero > primera && numero < ultima;
      if (puede(numero) && suyas.length > 0 && (dentro || encaja(lineas[numero] ?? '', comunes)))
        filas.add(numero);
    }
  }
  // Un renglón vacío entre dos filas es de la tabla: si no, el doblez saldría a trozos.
  for (const [numero, linea] of lineas.entries()) {
    if (linea.trim() === '' && filas.has(numero - 1) && [...filas].some((fila) => fila > numero))
      filas.add(numero);
  }

  const ancho = Math.max(...texto(filas).map(anchoDe));
  const seJuntan = new Set(
    lineas.flatMap((linea, numero) =>
      puede(numero) && (filas.has(numero) || anchoDe(linea) <= ancho) ? [numero] : [],
    ),
  );
  const huecos = huecosDe(texto(seJuntan)).map((hueco) => ({
    ...hueco,
    deja: hueco.desde === 0 ? 0 : Math.min(ENTRE_COLUMNAS, hueco.hasta - hueco.desde),
  }));
  const sobran = huecos.reduce((suma, hueco) => suma + sobranEn(hueco), 0);
  return {
    filas,
    seJuntan,
    letras: ancho - sobran,
    sobran,
    huecos,
    dobleces: doblecesDe(texto(filas), huecos),
  };
}

const sobranEn = ({ desde, hasta, deja }: Hueco): number => hasta - desde - deja;

/**
 * Si un hueco separa dos columnas, y no un número de su unidad ni dos palabras que caen debajo de otras dos. Con un solo
 * espacio en común hay que fijarse en las filas: o casi todas dejan más, o ninguna, y lo que viene detrás cambia.
 */
function separa({ desde, hasta }: Blancos, filas: readonly (readonly Tramo[])[]): boolean {
  if (hasta - desde > 1) return true;
  const holgadas = filas.filter((fila) =>
    fila.some((t) => t.blanco && t.desde <= desde && t.hasta >= hasta && t.hasta - t.desde > 1),
  ).length;
  if (holgadas > 0) return 2 * holgadas > filas.length;
  const detras = new Set(filas.map((fila) => fila.find((t) => !t.blanco && t.desde >= hasta)?.texto));
  return filas.length >= FILAS_DE_SOBRA && detras.size > 1;
}

/**
 * Donde casi todas las filas que llegan tienen un blanco. Una sola más larga, como la última de un mapa de memoria, no
 * puede esconder las columnas de las demás: se doblaría por mitad de un número, y se leería otro.
 */
function casiHuecos(filas: readonly (readonly Tramo[])[], huecos: readonly Hueco[]): readonly Blancos[] {
  const anchos = filas.map((fila) => fila.findLast((t) => !t.blanco)?.hasta ?? 0);
  const casi: { desde: number; hasta: number }[] = [];
  for (let columna = 1; columna < Math.max(...anchos); columna++) {
    const llegan = filas.filter((_, i) => (anchos[i] ?? 0) > columna);
    const blancas = llegan.filter((fila) =>
      fila.some((t) => t.blanco && t.desde <= columna && t.hasta > columna),
    );
    const vale =
      llegan.length > FILAS_DE_SOBRA &&
      2 * llegan.length > filas.length &&
      blancas.length >= CASI_TODAS * llegan.length &&
      !huecos.some(({ desde, hasta }) => desde <= columna && hasta > columna);
    if (!vale) continue;
    const ultimo = casi.at(-1);
    if (ultimo?.hasta === columna) ultimo.hasta += 1;
    else casi.push({ desde: columna, hasta: columna + 1 });
  }
  return casi;
}

/**
 * Por dónde se puede doblar: detrás de la última letra de cada columna, con un blanco para que no quede pegada. Si entre
 * un doblez y el anterior solo hay letras en unas pocas filas, no es una columna. O es lo que sigue de la anterior
 * («0.1 + 0.2» debajo de «0.1»), o una palabra de la cabecera de la siguiente, que se vería sin su número.
 */
function doblecesDe(filas: readonly string[], huecos: readonly Hueco[]): readonly number[] {
  const escritas = filas.filter((linea) => linea.trim() !== '').map((linea) => [...tramos(linea)]);
  const quitadasAntesDe = (columna: number): number =>
    huecos.filter(({ hasta }) => hasta <= columna).reduce((suma, hueco) => suma + sobranEn(hueco), 0);
  const candidatos = [...huecos.filter((hueco) => separa(hueco, escritas)), ...casiHuecos(escritas, huecos)]
    .map(({ desde }) => desde)
    .sort((a, b) => a - b);
  const cortes: number[] = [];
  for (const corte of candidatos) {
    const anterior = cortes.at(-1) ?? 0;
    const llenas = escritas.filter((fila) =>
      fila.some((tramo) => !tramo.blanco && tramo.desde < corte && tramo.hasta > anterior),
    );
    if (2 * llenas.length > escritas.length) {
      cortes.push(corte);
      continue;
    }
    const sigueDeLaAnterior = llenas.every((fila) =>
      fila.some((t) => t.blanco && t.desde === anterior && t.hasta === anterior + 1),
    );
    if (sigueDeLaAnterior && cortes.length > 0) cortes.splice(-1, 1, corte);
  }
  return cortes.map((corte) => corte - quitadasAntesDe(corte) + 1).filter((aqui) => aqui > LO_QUE_SE_VE);
}

/**
 * Un trozo de línea en piezas, que unidas dan lo mismo que escribió el programa. `columna` es la del terminal en la que
 * empieza el trozo.
 */
export function piezasDe(texto: string, huecos: readonly Hueco[] = [], columna = 0): readonly Pieza[] {
  const piezas: Pieza[] = [];
  let letras = '';
  for (const tramo of tramos(texto, columna)) {
    const sobran = tramo.blanco
      ? huecos
          .filter(({ desde, hasta }) => desde >= tramo.desde && hasta <= tramo.hasta)
          .reduce((suma, hueco) => suma + sobranEn(hueco), 0)
      : 0;
    if (sobran === 0 && !tramo.texto.includes('\t')) {
      letras += tramo.texto;
      continue;
    }
    if (letras !== '') piezas.push({ clase: 'letras', texto: letras });
    letras = '';
    piezas.push({ clase: 'blanco', texto: tramo.texto, fijas: tramo.hasta - tramo.desde - sobran, sobran });
  }
  if (letras !== '') piezas.push({ clase: 'letras', texto: letras });
  return piezas;
}

/** Cuántas columnas de un terminal hay hasta ahí. */
export const columnaTras = (texto: string): number => [...tramos(texto)].at(-1)?.hasta ?? 0;
