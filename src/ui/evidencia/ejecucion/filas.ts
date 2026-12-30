/**
 * La memoria a escala: reparte los datos de una zona en filas de ocho bytes, cada uno en su columna.
 *
 * Es lo que hace un volcado hexadecimal, con nombres. Las direcciones crecen hacia abajo y hacia la
 * derecha; un `int` ocupa media fila y un puntero, la fila entera. Los bytes que no son de nadie se ven.
 */
import type { DatoEnMemoria, TramoDeMemoria } from '#dominio/evidencia/evidencia.ts';
import { estaVacio, esTexto } from './memoria.ts';

export const PALABRA = 8;

/** Lo que un dato ocupa de una fila. Un dato largo tiene una pieza en cada una de sus filas. */
export interface PiezaDeFila {
  readonly dato: DatoEnMemoria;
  /** El nombre dentro de su compuesto: `[2]`, `x`, `[0].x`. */
  readonly nombre: string;
  /** El primer byte del dato que hay en esta fila. */
  readonly byte: number;
  /** Columna, de 0 a 7, y cuántas ocupa. */
  readonly x: number;
  readonly ancho: number;
}

export interface FilaDeDatos {
  readonly clase: 'datos';
  readonly desplazamiento: number;
  readonly piezas: readonly PiezaDeFila[];
  /** Bytes entre dos datos que no son de ninguno. */
  readonly rellenos: readonly { readonly x: number; readonly ancho: number }[];
  /** Los compuestos y los textos que empiezan en esta fila, con la columna de su nombre. */
  readonly rotulos: readonly { readonly dato: DatoEnMemoria; readonly x: number }[];
}

/** Dónde caen los elementos que no se enseñan: delante de los que se ven, entre dos de ellos o detrás. */
export type LugarDelResto = 'antes' | 'entre' | 'despues';

export type Fila =
  | FilaDeDatos
  /** Bytes seguidos en los que no hay ningún dato con nombre. */
  | { readonly clase: 'hueco'; readonly desplazamiento: number; readonly bytes: number }
  /** Elementos que no se enseñan para que quepa lo demás. */
  | {
      readonly clase: 'resto';
      readonly de: DatoEnMemoria;
      readonly cuantos: number;
      readonly lugar: LugarDelResto;
      /** Delante de qué fila del compuesto está: en uno largo puede haber varios. */
      readonly fila: number;
    }
  /** Datos seguidos que no se tocan: la hoja va doblada por ahí y solo se ve cómo se llaman. */
  | { readonly clase: 'doblez'; readonly de: readonly DatoEnMemoria[] };

export interface OpcionesDeFilas {
  /** Lo que ocupa la zona entera. Por omisión, del primer dato al último. */
  readonly tramo?: TramoDeMemoria | undefined;
  /** El compuesto que ocupa la zona entera y cuyo nombre ya se dice en otra parte. */
  readonly sinRotulo?: string | undefined;
  /** Cuántas filas seguidas puede ocupar un mismo compuesto. */
  readonly maximo: number;
  /** El dato que hay que enseñar aunque caiga en lo que se recorta. */
  readonly interes?: string | null | undefined;
  /** Los que se acaban de escribir a la vez. Un intercambio toca dos, y pueden estar lejos uno de otro. */
  readonly recien?: ReadonlySet<string> | undefined;
  /** Los datos que hay que enseñar cuando no cabe todo: lo que no está aquí se dobla. */
  readonly aLaVista?: ReadonlySet<string> | undefined;
}

interface Hoja {
  readonly dato: DatoEnMemoria;
  readonly nombre: string;
  /** El dato suelto del que sale: él mismo, si no es parte de otro. */
  readonly raiz: DatoEnMemoria;
}

function hojasDe(dato: DatoEnMemoria, raiz: DatoEnMemoria, prefijo: string): readonly Hoja[] {
  if (dato.partes.length === 0) return [{ dato, raiz, nombre: prefijo === '' ? dato.nombre : prefijo }];
  return dato.partes.flatMap((parte) => {
    const union = prefijo === '' || parte.nombre.startsWith('[') ? '' : '.';
    return hojasDe(parte, raiz, `${prefijo}${union}${parte.nombre}`);
  });
}

const palabraDe = (desplazamiento: number): number => Math.floor(desplazamiento / PALABRA) * PALABRA;

/** Tiene un nombre que no cabe en sus casillas: va encima, como el título de una columna. */
const llevaRotulo = (dato: DatoEnMemoria): boolean => dato.partes.length > 0 || esTexto(dato);

/** El que se sabe dónde está y cuánto ocupa. En Python y en Java el lenguaje no lo dice, y de esos no hay escala. */
type Medida = Hoja & {
  readonly dato: DatoEnMemoria & { readonly desplazamiento: number; readonly bytes: number };
};
const tieneSitio = (hoja: Hoja): hoja is Medida =>
  hoja.dato.desplazamiento !== null && hoja.dato.bytes !== null;

function rellenosDe(piezas: readonly PiezaDeFila[]): readonly { x: number; ancho: number }[] {
  const libres: { x: number; ancho: number }[] = [];
  let x = 0;
  for (const pieza of piezas) {
    if (pieza.x > x) libres.push({ x, ancho: pieza.x - x });
    x = Math.max(x, pieza.x + pieza.ancho);
  }
  if (x < PALABRA) libres.push({ x, ancho: PALABRA - x });
  return libres;
}

/** Cuántos elementos (o caracteres, en un texto) enseñan unas filas. */
function cuantosHay(filas: readonly FilaDeDatos[], raiz: DatoEnMemoria): number {
  return filas.reduce(
    (suma, { piezas }) =>
      suma + (esTexto(raiz) ? piezas.reduce((bytes, { ancho }) => bytes + ancho, 0) : piezas.length),
    0,
  );
}

/** Los elementos de un array largo que el depurador no llegó a grabar. */
function sinGrabar(raiz: DatoEnMemoria): number {
  const [primera] = raiz.partes;
  // En un texto, en una estructura, o si no se sabe lo que ocupa cada parte, están todos.
  if (esTexto(raiz) || primera?.nombre !== '[0]' || raiz.bytes === null) return 0;
  if (primera.bytes === null || primera.bytes === 0) return 0;
  const todos = Math.round(raiz.bytes / primera.bytes) * hojasDe(primera, primera, '').length;
  return Math.max(0, todos - hojasDe(raiz, raiz, '').length);
}

/**
 * Si un compuesto es largo, solo las filas que rodean lo que interesa, y cuánto queda a cada lado. Son sus filas y
 * de nadie más: si empieza en la de otro dato, lo que hay en ella ya se ve.
 */
function recortar(
  filas: readonly FilaDeDatos[],
  raiz: DatoEnMemoria,
  { maximo, interes, recien = new Set() }: OpcionesDeFilas,
): readonly Fila[] {
  const visibles = Math.min(filas.length, maximo);
  const lugar = filas.findIndex(({ piezas }) => piezas.some(({ dato }) => dato.id === interes));
  // Detrás de la que interesa se ve otra, si caben dos.
  const ultima = Math.max(visibles, Math.min(filas.length, lugar + Math.min(2, visibles)));
  const seguidas = Array.from({ length: visibles }, (_, i) => ultima - visibles + i);
  const escritas = [...filas.keys()].filter((i) => filas[i]?.piezas.some(({ dato }) => recien.has(dato.id)));
  // Lo escrito va primero, si cabe todo. Con el sitio que quede, lo que hay alrededor de lo que interesa.
  const porVer = new Set([...(escritas.length > visibles ? [] : escritas), ...seguidas]);
  const aLaVista = [...porVer].slice(0, visibles).sort((a, b) => a - b);
  const [titulo] = filas;
  const resto = (desde: number, hasta: number, lugar: LugarDelResto): readonly Fila[] => {
    const cuantos = cuantosHay(filas.slice(desde, hasta), raiz) + (lugar === 'despues' ? sinGrabar(raiz) : 0);
    return cuantos > 0 ? [{ clase: 'resto', de: raiz, cuantos, lugar, fila: hasta }] : [];
  };
  return [
    ...aLaVista.flatMap((lugarDeFila, i) => {
      const fila = filas[lugarDeFila];
      const anterior = aLaVista[i - 1] ?? -1;
      if (fila === undefined) return [];
      return [
        ...resto(anterior + 1, lugarDeFila, i === 0 ? 'antes' : 'entre'),
        // El nombre del compuesto va siempre en la primera fila que se ve.
        i === 0 && lugarDeFila > 0 ? { ...fila, rotulos: titulo?.rotulos ?? [] } : fila,
      ];
    }),
    ...resto((aLaVista.at(-1) ?? -1) + 1, filas.length, 'despues'),
  ];
}

/**
 * Dobla lo que no se toca. Un compuesto se abre o se dobla entero, y una variable suelta entre dos que se ven se
 * queda como está: doblarla no ahorra casi nada y esconde su valor.
 */
function doblar(
  filas: readonly Fila[],
  raices: ReadonlyMap<string, DatoEnMemoria>,
  aLaVista: ReadonlySet<string>,
): readonly Fila[] {
  const abiertas = new Set([...aLaVista].map((id) => raices.get(id)?.id ?? id));
  const dobladas: Fila[] = [];
  let seguidas: Fila[] = [];
  const cerrar = (): void => {
    const duenyos = seguidas.flatMap((fila) =>
      fila.clase === 'datos' ? fila.piezas.map(({ dato }) => raices.get(dato.id) ?? dato) : [],
    );
    const de = [...new Map(duenyos.map((dato) => [dato.id, dato])).values()];
    const compensa = de.length > 1 || de.some(llevaRotulo);
    if (compensa) dobladas.push({ clase: 'doblez', de });
    else dobladas.push(...seguidas);
    seguidas = [];
  };
  for (const fila of filas) {
    const seVe =
      fila.clase === 'datos'
        ? fila.piezas.some(({ dato }) => abiertas.has(raices.get(dato.id)?.id ?? dato.id))
        : fila.clase === 'resto' && abiertas.has(fila.de.id);
    if (seVe) {
      cerrar();
      dobladas.push(fila);
    } else seguidas.push(fila);
  }
  cerrar();
  return dobladas;
}

/**
 * Un dato por fila, sin escala: lo que se puede hacer si el lenguaje no dice qué ocupa cada cosa. Las filas van en el
 * orden en que se leen, que no es el de la memoria.
 */
function sinEscala(hojas: readonly Hoja[], opciones: OpcionesDeFilas): readonly Fila[] {
  const porRaiz = Map.groupBy(
    hojas.filter(({ dato }) => !estaVacio(dato)),
    ({ raiz }) => raiz,
  );
  let lugar = 0;
  return [...porRaiz].flatMap(([raiz, suyas]) => {
    const filas = suyas.map(({ dato, nombre }, i): FilaDeDatos => ({
      clase: 'datos',
      desplazamiento: lugar++ * PALABRA,
      // El nombre de la zona ya está en su pestaña.
      piezas: [{ dato, nombre: dato.id === opciones.sinRotulo ? '' : nombre, byte: 0, x: 0, ancho: PALABRA }],
      rellenos: [],
      rotulos: i === 0 && llevaRotulo(raiz) && raiz.id !== opciones.sinRotulo ? [{ dato: raiz, x: 0 }] : [],
    }));
    return raiz.partes.length === 0 ? filas : recortar(filas, raiz, opciones);
  });
}

export function filasDe(datos: readonly DatoEnMemoria[], opciones: OpcionesDeFilas): readonly Fila[] {
  const hojas = datos.flatMap((dato) => hojasDe(dato, dato, ''));
  // Uno de cero bytes no ocupa ninguna fila. Del que no se sabe lo que ocupa hay que enseñar lo que vale igual.
  const medidas = hojas.filter(tieneSitio).filter(({ dato }) => dato.bytes > 0);
  const sinSitio = hojas.filter((hoja) => !tieneSitio(hoja));
  const raices = new Map(hojas.map(({ dato, raiz }) => [dato.id, raiz]));
  const dobladas = (filas: readonly Fila[]): readonly Fila[] =>
    opciones.aLaVista === undefined ? filas : doblar(filas, raices, opciones.aLaVista);
  if (medidas.length === 0 && hojas.length > 0) return dobladas(sinEscala(hojas, opciones));
  if (medidas.length === 0 && opciones.tramo === undefined) return [];

  const inicio = palabraDe(
    opciones.tramo?.desde ?? Math.min(...medidas.map(({ dato }) => dato.desplazamiento)),
  );
  const fin =
    opciones.tramo?.hasta ?? Math.max(...medidas.map(({ dato }) => dato.desplazamiento + dato.bytes));

  // Cada hoja, partida por palabras. Lo que comparte bytes con otra (una unión) va en una fila aparte.
  const capas = new Map<number, PiezaDeFila[][]>();
  for (const { dato, nombre } of medidas) {
    const final = dato.desplazamiento + dato.bytes;
    for (let palabra = palabraDe(dato.desplazamiento); palabra < final; palabra += PALABRA) {
      const desde = Math.max(palabra, dato.desplazamiento);
      const ancho = Math.min(palabra + PALABRA, final) - desde;
      const pieza = { dato, nombre, byte: desde - dato.desplazamiento, x: desde - palabra, ancho };
      const deEsta = capas.get(palabra) ?? [];
      capas.set(palabra, deEsta);
      const libre = deEsta.find((capa) =>
        capa.every((otra) => pieza.x >= otra.x + otra.ancho || otra.x >= pieza.x + pieza.ancho),
      );
      if (libre === undefined) deEsta.push([pieza]);
      else libre.push(pieza);
    }
  }

  const rotulosDe = (piezas: readonly PiezaDeFila[]): FilaDeDatos['rotulos'] =>
    piezas.flatMap(({ dato, x, byte }) => {
      const raiz = raices.get(dato.id) ?? dato;
      const empieza = byte === 0 && raiz.desplazamiento === dato.desplazamiento;
      return empieza && llevaRotulo(raiz) && raiz.id !== opciones.sinRotulo ? [{ dato: raiz, x }] : [];
    });

  const filas: Fila[] = [];
  let seguidas: FilaDeDatos[] = [];
  let compuesto: DatoEnMemoria | null = null;
  let hueco = 0;
  const cerrar = (): void => {
    filas.push(...(compuesto === null ? seguidas : recortar(seguidas, compuesto, opciones)));
    seguidas = [];
    compuesto = null;
  };
  const cerrarHueco = (palabra: number): void => {
    if (hueco > 0) filas.push({ clase: 'hueco', desplazamiento: palabra - hueco, bytes: hueco });
    hueco = 0;
  };
  for (let palabra = inicio; palabra < fin; palabra += PALABRA) {
    const deEsta = capas.get(palabra);
    if (deEsta === undefined) {
      cerrar();
      hueco += PALABRA;
      continue;
    }
    cerrarHueco(palabra);
    for (const [capa, sueltas] of deEsta.entries()) {
      const piezas = sueltas.toSorted((a, b) => a.x - b.x);
      const duenyos = new Set(piezas.map(({ dato }) => raices.get(dato.id) ?? dato));
      const [duenyo = null] = duenyos;
      const suyo: DatoEnMemoria | null =
        duenyos.size === 1 && duenyo !== null && llevaRotulo(duenyo) ? duenyo : null;
      if (suyo !== compuesto) cerrar();
      compuesto = suyo;
      seguidas.push({
        clase: 'datos',
        desplazamiento: palabra,
        piezas,
        rellenos: capa === 0 ? rellenosDe(piezas) : [],
        rotulos: rotulosDe(piezas),
      });
    }
  }
  cerrar();
  cerrarHueco(palabraDe(fin + PALABRA - 1));
  filas.push(...sinEscala(sinSitio, opciones));
  return dobladas(filas);
}
