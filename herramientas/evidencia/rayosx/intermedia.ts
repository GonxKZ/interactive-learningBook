/**
 * El LLVM IR que escribe Clang: qué líneas se enseñan y de qué punto del código sale cada una.
 *
 * Con depuración, cada instrucción lleva un número (`!dbg !27`) y al final del archivo está la tabla que dice
 * qué línea y qué columna es, y desde dónde se integró si venía de otra función.
 */
import { DESTRUCTOR, type Operacion, type PuntoDeDepuracion } from '#dominio/evidencia/origenes.ts';

export interface PuntoDeUnArchivo extends PuntoDeDepuracion {
  readonly archivo: string;
}

export interface LineaIntermedia {
  /** Sin las referencias a tablas que no se enseñan. */
  readonly texto: string;
  /** Lo que se define aquí, sin el «@» ni el «%»: una función, una variable global o un tipo. */
  readonly simbolo: string | null;
  readonly hace: Operacion;
  /** Del más interior al más exterior: si la función se integró en otra, detrás va desde dónde. */
  readonly puntos: readonly PuntoDeUnArchivo[];
}

const TABLA = /^!(\d+) = (?:distinct )?!(\w+)\((.*)\)$/u;
const CAMPO = /(\w+): ("(?:[^"\\]|\\.)*"|!\d+|[^,]+)/gu;
const DE_CABECERA = /^(?:; ModuleID|source_filename|target |attributes |!|\s*#dbg_|; Function Attrs)/u;
const DEFINE =
  /^(?:define\b[^@]*@("[^"]*"|[\w.$]+)\(|declare\b[^@]*@("[^"]*"|[\w.$]+)\(|[@%]("[^"]*"|[\w.$]+) = )/u;
/** Calcular dónde está lo que se va a leer es parte de leerlo. */
const LEE = /^\s*%\S+ = (?:load|getelementptr)\b/u;
const LLAMA = /^\s*(?:%\S+ = )?(?:(?:tail|musttail|notail) )?(?:call|invoke)\b/u;

/** «invoke» y «switch» ocupan varias líneas, y su punto va en la última. */
const EMPIEZA = /^ {2}[^\s\]]/u;

const queHace = (linea: string): Operacion => {
  if (LLAMA.test(linea)) return DESTRUCTOR.test(linea) ? 'destruye' : 'llama';
  return LEE.test(linea) ? 'lee' : 'otra';
};

/** Aplica un cambio a lo que está fuera de las comillas: un texto del programa no se toca. */
const fueraDeComillas = (linea: string, cambiar: (trozo: string) => string): string =>
  linea
    .split(/("(?:[^"\\]|\\.)*")/u)
    .map((trozo, indice) => (indice % 2 === 0 ? cambiar(trozo) : trozo))
    .join('');

const ETIQUETA = /,? !(?<nombre>[A-Za-z][\w.]*) !(?:\d+|\{\})/gu;

const limpiar = (linea: string, fichas: readonly string[]): string =>
  fueraDeComillas(linea, (trozo) =>
    trozo
      .replaceAll(ETIQUETA, (entera, nombre: string) => (fichas.includes(nombre) ? entera : ''))
      .replaceAll(/ #\d+(?=\s|$)/gu, ''),
  ).trimEnd();

/** Los números de las fichas que nombra una línea, fuera de sus textos. */
const nombradas = (linea: string): readonly string[] =>
  linea
    .replaceAll(/"(?:[^"\\]|\\.)*"/gu, '')
    .match(/!\d+/gu)
    ?.map(String) ?? [];

/** Las fichas a las que llevan unas líneas, y las que hacen falta para leer esas, en el orden del archivo. */
function fichasDe(texto: string, lineas: readonly LineaIntermedia[]): readonly string[] {
  const escritas = new Map(
    texto.split('\n').flatMap((linea) => {
      const numero = /^(!\d+) = /u.exec(linea)?.[1];
      return numero === undefined ? [] : [[numero, linea]];
    }),
  );
  const pendientes = lineas.flatMap((linea) => nombradas(linea.texto));
  const alcanzadas = new Set<string>();
  for (let una = pendientes.pop(); una !== undefined; una = pendientes.pop()) {
    if (alcanzadas.has(una)) continue;
    alcanzadas.add(una);
    pendientes.push(...nombradas(escritas.get(una) ?? ''));
  }
  return [...escritas].filter(([numero]) => alcanzadas.has(numero)).map(([, linea]) => linea);
}

/** El mismo texto con las fichas numeradas por orden de aparición: con depuración hay más y llevan otro número. */
export function sinNumerarFichas(lineas: readonly LineaIntermedia[]): readonly string[] {
  const numeros = new Map<string, string>();
  const nuevo = (viejo: string): string => {
    const suyo = numeros.get(viejo) ?? `!${String(numeros.size)}`;
    numeros.set(viejo, suyo);
    return suyo;
  };
  return lineas.map(({ texto }) => fueraDeComillas(texto, (trozo) => trozo.replaceAll(/!\d+/gu, nuevo)));
}

type Campos = ReadonlyMap<string, string>;

function leerTablas(texto: string): (referencia: string | undefined) => Campos {
  const tablas = new Map<string, Campos>();
  for (const linea of texto.split('\n')) {
    const [, numero, , campos = ''] = TABLA.exec(linea) ?? [];
    if (numero === undefined) continue;
    tablas.set(
      `!${numero}`,
      new Map([...campos.matchAll(CAMPO)].map(([, nombre = '', valor = '']) => [nombre, valor])),
    );
  }
  return (referencia) => tablas.get(referencia ?? '') ?? new Map<string, string>();
}

function leerPuntos(texto: string): (referencia: string) => readonly PuntoDeUnArchivo[] {
  const buscar = leerTablas(texto);
  return (referencia) => {
    const puntos: PuntoDeUnArchivo[] = [];
    let sitio = buscar(referencia);
    while (sitio.size > 0) {
      const archivo = buscar(buscar(sitio.get('scope')).get('file')).get('filename') ?? '';
      puntos.push({
        archivo: archivo.replaceAll('"', ''),
        linea: Number(sitio.get('line') ?? 0),
        columna: Number(sitio.get('column') ?? 0),
      });
      sitio = buscar(sitio.get('inlinedAt'));
    }
    return puntos;
  };
}

const sinSitio = (texto: string): LineaIntermedia => ({ texto, simbolo: null, hace: 'otra', puntos: [] });

/** Las líneas que se enseñan. Las vacías se quedan una a una: separan las funciones. */
export function leerIntermedia(texto: string, fichas: readonly string[] = []): readonly LineaIntermedia[] {
  const puntosDe = leerPuntos(texto);
  const lineas: LineaIntermedia[] = [];
  for (const cruda of texto.split('\n')) {
    if (DE_CABECERA.test(cruda)) continue;
    const limpia = limpiar(cruda, fichas);
    if (limpia === '' && (lineas.at(-1)?.texto ?? '') === '') continue;
    const [, definida, declarada, global] = DEFINE.exec(limpia) ?? [];
    const simbolo = definida ?? declarada ?? global;
    const referencia = simbolo === undefined ? / !dbg (!\d+)/u.exec(cruda)?.[1] : undefined;
    lineas.push({
      texto: limpia,
      simbolo: simbolo?.replaceAll('"', '') ?? null,
      hace: queHace(limpia),
      puntos: referencia === undefined ? [] : puntosDe(referencia),
    });
    if (referencia === undefined || EMPIEZA.test(limpia)) continue;
    const primera = lineas.findLastIndex(({ texto: suya }) => EMPIEZA.test(suya));
    const { hace, puntos } = { hace: lineas[primera]?.hace ?? 'otra', puntos: lineas.at(-1)?.puntos ?? [] };
    lineas.push(...lineas.splice(primera).map((una) => ({ ...una, hace, puntos })));
  }
  while (lineas.at(-1)?.texto === '') lineas.pop();
  const suyas = fichasDe(texto, lineas);
  return [...lineas, ...(suyas.length > 0 ? ['', ...suyas] : []).map(sinSitio)];
}
