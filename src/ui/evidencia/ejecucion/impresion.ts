/**
 * Qué parte de lo que ha salido por pantalla es cada dato.
 *
 * No basta con buscar el número en el texto: en «Paso 1: 1» hay dos unos. Se rehace lo que tenía que escribir
 * la línea, hueco a hueco, y se casa con lo que salió de verdad. Si casa de dos maneras distintas, o no casa,
 * no se dice nada.
 */
import type { DatoEnMemoria } from '#dominio/evidencia/evidencia.ts';
import { deCamino } from './expresiones.ts';
import type { Fuente, Simbolo, Valor } from './expresiones.ts';
import { INOCENTES } from './linea.ts';
import type { Evaluada, Linea } from './linea.ts';
import { destinoDe, esTexto } from './memoria.ts';
import { porComas } from './reparto.ts';
import type { Tramo } from './reparto.ts';

export interface DatoImpreso {
  /** De dónde sale: un dato si se escribe tal cual, varios si es una cuenta. */
  readonly fuentes: readonly Fuente[];
  readonly texto: string;
  /** En qué posición de lo nuevo ha quedado. */
  readonly lugar: number;
}

/** Un trozo de lo que escribe la línea. `null` es algo que no se puede rehacer. */
export type Pieza = { readonly texto: string; readonly fuentes: readonly Fuente[] } | null;
/** Lo que se escribe de una vez: un `printf` entero o un hueco de `cout`. */
type Unidad = readonly Pieza[];

/** Con qué se lee cada argumento. */
export type Lector = Pick<Linea, 'simbolos' | 'evaluar' | 'intacto'>;

const ESCAPES: Readonly<Record<string, string>> = {
  n: '\n',
  t: '\t',
  r: '\r',
  a: '\u0007',
  b: '\b',
  f: '\f',
  v: '\v',
  e: '\u001B',
  '\\': '\\',
  '"': '"',
  "'": "'",
  '?': '?',
};

/** El texto que representan unas comillas de C, o `null` si lleva algo que aquí no se traduce. */
export function textoDeLiteral(literal: string): string | null {
  let texto = '';
  for (const [trozo, codigo] of literal.slice(1, -1).matchAll(/\\([0-7]{1,3}|x[\da-fA-F]+|.)|[^\\]+/gu)) {
    const traducido = codigo === undefined ? trozo : traducir(codigo);
    if (traducido === null) return null;
    texto += traducido;
  }
  return texto;
}

function traducir(codigo: string): string | null {
  const base = /^[0-7]/u.test(codigo) ? 8 : /^x./u.test(codigo) ? 16 : null;
  if (base === null) return ESCAPES[codigo] ?? null;
  const numero = Number.parseInt(codigo.replace('x', ''), base);
  return numero > 0 && numero < 128 ? String.fromCodePoint(numero) : null;
}

function textoDeLiterales(simbolos: readonly Simbolo[]): string | null {
  // "a" "b" es un solo texto.
  if (simbolos.length === 0 || simbolos.some(({ clase }) => clase !== 'texto')) return null;
  const textos = simbolos.map(({ texto }) => textoDeLiteral(texto));
  return textos.includes(null) ? null : textos.join('');
}

/** Lo que hay en un texto de la memoria desde un byte hasta el cero que lo acaba. */
function contenidoDe({ representacion, valor }: DatoEnMemoria, desde: number): string | null {
  if (representacion === null) {
    return desde === 0 && /^"[^"\\]*"$/u.test(valor) ? valor.slice(1, -1) : null;
  }
  const bytes: number[] = [];
  for (let lugar = desde * 2; lugar < representacion.length; lugar += 2) {
    const byte = Number.parseInt(representacion.slice(lugar, lugar + 2), 16);
    if (Number.isNaN(byte)) return null;
    if (byte === 0) {
      try {
        return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes));
      } catch {
        return null;
      }
    }
    bytes.push(byte);
  }
  return null;
}

/** Un puntero a un texto se escribe como ese texto, y de ahí es de donde sale. */
function textoApuntado(lector: Lector, { resultado, memoria }: Evaluada): Pieza {
  const { valor, fuentes } = resultado;
  const destino =
    valor.clase === 'puntero' && valor.apuntaA !== null ? destinoDe(memoria, valor.apuntaA) : null;
  const dato = destino === null ? undefined : memoria.fichas.get(destino.id)?.dato;
  if (destino === null || dato === undefined || !esTexto(dato) || !lector.intacto(dato.id)) return null;
  const texto = contenidoDe(dato, destino.byte);
  const id = destino.byte === 0 ? dato.id : `${dato.id}[${destino.byte}]`;
  return texto === null
    ? null
    : { texto, fuentes: [...deCamino(fuentes), { clase: 'dato', id, camino: false }] };
}

const caracter = (numero: number): string | null =>
  Number.isInteger(numero) && numero > 0 && numero < 128 ? String.fromCodePoint(numero) : null;

const CONVERSION = /%([-+ 0#]*)(\*|\d*)(?:\.(\*|\d*))?(?:hh|h|ll|l|z|j|t|L)?([a-zA-Z%])/gu;

/** Un número escrito como lo haría `printf`, sin el relleno, o `null` si no se sabe hacer aquí. */
function conFormato(letra: string, precision: string | undefined, valor: Valor): string | null {
  if (valor.clase !== 'numero') return null;
  const { numero, real } = valor;
  if (letra === 'f') return numero.toFixed(precision === undefined ? 6 : Number(precision));
  if (precision !== undefined || real === true) return null;
  if (letra === 'd' || letra === 'i') return String(numero);
  if (letra === 'c') return caracter(numero);
  if (numero < 0) return null;
  if (letra === 'u') return String(numero);
  if (letra === 'x') return numero.toString(16);
  return letra === 'X' ? numero.toString(16).toUpperCase() : null;
}

function rellenar(texto: string, banderas: string, ancho: string): string {
  const signo = /^[-+ ]/u.exec(texto)?.[0] ?? '';
  const cuanto = Number(ancho);
  if (banderas.includes('-')) return texto.padEnd(cuanto);
  if (!banderas.includes('0')) return texto.padStart(cuanto);
  return signo + texto.slice(signo.length).padStart(cuanto - signo.length, '0');
}

/** Un `printf` entero, o una sola pieza que no se sabe si algo no se entiende. */
function conPlantilla(lector: Lector, plantilla: Tramo, argumentos: readonly Tramo[]): Unidad {
  const formato = textoDeLiterales(lector.simbolos.slice(plantilla.desde, plantilla.hasta));
  if (formato === null) return [null];
  const piezas: Pieza[] = [];
  const pendientes = [...argumentos];
  let desde = 0;
  for (const casado of formato.matchAll(CONVERSION)) {
    const [entero, banderas = '', ancho = '', precision, letra = ''] = casado;
    piezas.push({ texto: formato.slice(desde, casado.index), fuentes: [] });
    desde = casado.index + entero.length;
    if (letra === '%') {
      piezas.push({ texto: '%', fuentes: [] });
      continue;
    }
    const argumento = pendientes.shift();
    // Con `*`, el ancho es otro argumento más.
    if (argumento === undefined || ancho === '*' || precision === '*') return [null];
    const evaluada = lector.evaluar(argumento);
    if (evaluada === null) {
      piezas.push(null);
      continue;
    }
    const pieza =
      letra === 's' && precision === undefined
        ? textoApuntado(lector, evaluada)
        : aPieza(conFormato(letra, precision, evaluada.resultado.valor), evaluada.resultado.fuentes);
    const conSigno = pieza !== null && letra !== 's' && /[+ #]/u.test(banderas);
    piezas.push(
      pieza === null || conSigno ? null : { ...pieza, texto: rellenar(pieza.texto, banderas, ancho) },
    );
  }
  // Un `%` que no se ha reconocido descoloca todo lo que venga detrás.
  const resto = formato.slice(desde);
  return resto.includes('%') ? [null] : [...piezas, { texto: resto, fuentes: [] }];
}

function aPieza(texto: string | null, fuentes: readonly Fuente[]): Pieza {
  return texto === null ? null : { texto, fuentes };
}

/** Lo que cambia el resultado si está suelto en un hueco de `cout`: se hace después que el `<<`. */
const MENOS_QUE_ENTRAR = new Set([
  '?',
  ':',
  '&&',
  '||',
  '==',
  '!=',
  '<',
  '>',
  '<=',
  '>=',
  '&',
  '|',
  '^',
  '=',
  '>>',
]);

/** Un hueco de `std::cout << … << …`. */
export function deFlujo(lector: Lector, tramo: Tramo): Pieza {
  const simbolos = lector.simbolos.slice(tramo.desde, tramo.hasta);
  const [primero] = simbolos;
  const sinEspacio =
    simbolos[0]?.texto === 'std' && simbolos[1]?.texto === '::' ? simbolos.slice(2) : simbolos;
  if (sinEspacio.length === 1 && sinEspacio[0]?.texto === 'endl') return { texto: '\n', fuentes: [] };
  if (sinEspacio.length === 1 && sinEspacio[0]?.texto === 'flush') return { texto: '', fuentes: [] };
  if (primero?.clase === 'texto') return aPieza(textoDeLiterales(simbolos), []);
  if (primero?.clase === 'caracter' && simbolos.length === 1)
    return aPieza(textoDeLiteral(primero.texto), []);
  const evaluada = lector.evaluar(tramo);
  if (evaluada === null) return null;
  const { valor, fuentes } = evaluada.resultado;
  if (valor.clase === 'puntero') return textoApuntado(lector, evaluada);
  // Un `char` se escribe como letra; en una cuenta ya es un número.
  const directas = fuentes.filter((fuente) => fuente.clase !== 'dato' || !fuente.camino);
  const deLetra = fuentes.some((fuente) => {
    const destino = fuente.clase === 'dato' ? destinoDe(evaluada.memoria, fuente.id) : null;
    const tipo = destino === null ? '' : (evaluada.memoria.fichas.get(destino.id)?.dato.tipo ?? '');
    return fuente.clase !== 'devuelto' && /\bchar\b|\bu?int8_t\b/u.test(tipo);
  });
  if (deLetra) return directas.length === 1 ? aPieza(caracter(valor.numero), fuentes) : null;
  if (valor.real !== true) return { texto: String(valor.numero), fuentes };
  const corto = String(Number(valor.numero.toPrecision(6)));
  return aPieza(/^-?\d{1,6}(?:\.\d+)?$/u.test(corto) ? corto : null, fuentes);
}

export function huecosDeFlujo(simbolos: readonly Simbolo[], desde: number): readonly Tramo[] | null {
  const huecos: Tramo[] = [];
  let abiertos = 0;
  let inicio = desde;
  for (let lugar = desde; lugar < simbolos.length; lugar++) {
    const { clase, texto } = simbolos[lugar] ?? { clase: 'signo', texto: '' };
    if (clase !== 'signo') continue;
    if (['(', '[', '{'].includes(texto)) abiertos++;
    const acaba = [')', ']', '}'].includes(texto) && --abiertos < 0;
    if (abiertos > 0) continue;
    if (acaba || texto === ';' || texto === ',') return [...huecos, { desde: inicio, hasta: lugar }];
    if (MENOS_QUE_ENTRAR.has(texto)) return null;
    if (texto !== '<<') continue;
    huecos.push({ desde: inicio, hasta: lugar });
    inicio = lugar + 1;
  }
  return null;
}

/** Las que escriben en la pantalla. */
export const DE_LIBRERIA = new Set(['printf', 'fprintf', 'puts', 'putchar', 'fputs', 'fputc', 'putc']);

/** Salen por la misma pantalla que `stdout`, pero sin esperar al salto de línea. */
const FLUJOS = new Set(['cerr', 'clog', 'stderr']);

/** La línea escribe en otro sitio que no es la pantalla, o en los dos: no se sabe cuál llega antes. */
export function vaAOtroSitio(linea: Linea): boolean {
  return (
    linea.simbolos.some(({ clase, texto }) => clase === 'nombre' && FLUJOS.has(texto)) ||
    linea.llamadas().some(({ funcion, argumentos }) => {
      const flujo =
        funcion === 'fprintf'
          ? argumentos[0]
          : ['fputs', 'fputc', 'putc'].includes(funcion)
            ? argumentos[1]
            : null;
      return flujo !== null && linea.simbolos[flujo?.desde ?? -1]?.texto !== 'stdout';
    })
  );
}

/** La línea puede escribir algo en la pantalla sin salir de ella. */
export function puedeEscribir(linea: Linea): boolean {
  return (
    linea.simbolos.some(({ clase, texto }) => clase === 'nombre' && texto === 'cout') ||
    linea
      .llamadas()
      .some(
        ({ funcion }) => DE_LIBRERIA.has(funcion) || (!INOCENTES.has(funcion) && !linea.esPropia(funcion)),
      )
  );
}

/** Lo último que escribe la línea es un salto: en un terminal, todo lo suyo se ha visto ya. */
export function acabaEnSalto(linea: Linea): boolean {
  if (vaAOtroSitio(linea)) return false;
  if (!linea.seguida) return siempreAcabaEnSalto(linea);
  const ultima = unidadesDe(linea)?.flat().at(-1);
  return ultima?.texto.endsWith('\n') === true;
}

/** Lo que escribe una línea que no acaba en un salto, si se sabe entero. `null` si no escribe nada o no se sabe. */
export function loQueEspera(linea: Linea): string | null {
  if (!linea.seguida || vaAOtroSitio(linea)) return null;
  const piezas = unidadesDe(linea)?.flat() ?? [];
  const texto = piezas.map((pieza) => pieza?.texto).join('');
  return piezas.includes(null) || texto === '' || texto.includes('\n') ? null : texto;
}

/** Con bucles o condiciones no se sabe qué es lo último que se escribe, pero sí que todo acaba en un salto. */
function siempreAcabaEnSalto({ simbolos }: Linea): boolean {
  const finales = simbolos.flatMap(({ clase, texto }, lugar): readonly boolean[] => {
    if (clase !== 'nombre') return [];
    if (texto === 'cout') {
      const ultimo = huecosDeFlujo(simbolos, lugar + 2)?.at(-1);
      return [ultimo !== undefined && acabaElHuecoEnSalto(simbolos.slice(ultimo.desde, ultimo.hasta))];
    }
    if (!DE_LIBRERIA.has(texto) || simbolos[lugar + 1]?.texto !== '(') return [];
    if (texto === 'puts') return [true];
    const [formato] = porComas(simbolos, lugar + 1);
    return [
      texto === 'printf' &&
        formato !== undefined &&
        textoDeLiterales(simbolos.slice(formato.desde, formato.hasta))?.endsWith('\n') === true,
    ];
  });
  return finales.length > 0 && finales.every((acaba) => acaba);
}

function acabaElHuecoEnSalto(simbolos: readonly Simbolo[]): boolean {
  if (simbolos.at(-1)?.texto === 'endl' || simbolos[0]?.texto === String.raw`'\n'`) return true;
  return textoDeLiterales(simbolos)?.endsWith('\n') === true;
}

/** Todo lo que la línea manda a la pantalla, por orden, o `null` si hay algo que no se sabe ordenar. */
function unidadesDe(lector: Lector): readonly Unidad[] | null {
  const { simbolos } = lector;
  const unidades: Unidad[] = [];
  let ocupado = 0;
  for (const [lugar, { clase, texto }] of simbolos.entries()) {
    if (clase !== 'nombre') continue;
    const abre = simbolos[lugar + 1]?.texto;
    if (texto === 'cout' && abre === '<<') {
      const huecos = huecosDeFlujo(simbolos, lugar + 2);
      if (huecos === null || lugar < ocupado) return null;
      unidades.push(...huecos.map((hueco) => [deFlujo(lector, hueco)]));
      ocupado = huecos.at(-1)?.hasta ?? lugar;
      continue;
    }
    if (!DE_LIBRERIA.has(texto) || abre !== '(') continue;
    // Uno dentro de otro, o el `printf` de un objeto.
    if (lugar < ocupado || ['.', '->'].includes(simbolos[lugar - 1]?.texto ?? '')) return null;
    const argumentos = porComas(simbolos, lugar + 1);
    ocupado = (argumentos.at(-1)?.hasta ?? lugar) + 1;
    unidades.push(...deLibreria(lector, texto, argumentos));
  }
  return unidades;
}

export function deLibreria(lector: Lector, funcion: string, argumentos: readonly Tramo[]): readonly Unidad[] {
  const [primero, segundo] = argumentos;
  if (primero === undefined) return [[null]];
  if (funcion === 'printf') return [conPlantilla(lector, primero, argumentos.slice(1))];
  if (funcion === 'fprintf')
    return segundo === undefined ? [[null]] : [conPlantilla(lector, segundo, argumentos.slice(2))];
  const evaluada = lector.evaluar(primero);
  const literal = textoDeLiterales(lector.simbolos.slice(primero.desde, primero.hasta));
  const pieza =
    literal !== null
      ? { texto: literal, fuentes: [] }
      : evaluada === null
        ? null
        : evaluada.resultado.valor.clase === 'puntero'
          ? textoApuntado(lector, evaluada)
          : aPieza(caracter(evaluada.resultado.valor.numero), evaluada.resultado.fuentes);
  return [funcion === 'puts' ? [pieza, { texto: '\n', fuentes: [] }] : [pieza]];
}

/** Dónde queda cada dato si estas piezas son exactamente ese texto, o `null` si no casan de una sola manera. */
export function casar(piezas: readonly Pieza[], texto: string): readonly DatoImpreso[] | null {
  // Lo conocido va en tandas; entre dos tandas hay algo que no se sabe cuánto ocupa.
  const tandas: { texto: string; readonly datos: DatoImpreso[] }[] = [{ texto: '', datos: [] }];
  for (const pieza of piezas) {
    const tanda = tandas.at(-1);
    if (pieza === null) tandas.push({ texto: '', datos: [] });
    else if (tanda !== undefined) {
      if (pieza.fuentes.length > 0) tanda.datos.push({ ...pieza, lugar: tanda.texto.length });
      tanda.texto += pieza.texto;
    }
  }
  const [primera, ...resto] = tandas;
  const ultima = resto.pop();
  if (primera === undefined) return null;
  if (ultima === undefined) return primera.texto === texto ? primera.datos : null;
  const [desde, hasta] = [primera.texto.length, texto.length - ultima.texto.length];
  if (!texto.startsWith(primera.texto) || !texto.endsWith(ultima.texto) || desde > hasta) return null;
  const pronto: number[] = [];
  let cursor = desde;
  for (const tanda of resto) {
    const lugar = texto.indexOf(tanda.texto, cursor);
    if (lugar < 0) return null;
    pronto.push(lugar);
    cursor = lugar + tanda.texto.length;
  }
  if (cursor > hasta) return null;
  const tarde: number[] = [];
  let limite = hasta;
  for (const tanda of resto.toReversed()) {
    const lugar =
      limite < tanda.texto.length ? -1 : texto.lastIndexOf(tanda.texto, limite - tanda.texto.length);
    if (lugar < 0) return null;
    tarde.unshift(lugar);
    limite = lugar;
  }
  const mover = (datos: readonly DatoImpreso[], cuanto: number): readonly DatoImpreso[] =>
    datos.map((dato) => ({ ...dato, lugar: dato.lugar + cuanto }));
  return [
    ...primera.datos,
    // Una tanda que podría estar en dos sitios no se coloca en ninguno.
    ...resto.flatMap(({ datos }, k) => (pronto[k] === tarde[k] ? mover(datos, pronto[k] ?? 0) : [])),
    ...mover(ultima.datos, hasta),
  ];
}

export interface Situacion {
  /** El paso empieza donde empieza la línea, y no al volver de una función. */
  readonly desdeElPrincipio: boolean;
  /** Y acaba donde acaba, sin haber entrado en otra. */
  readonly hastaElFinal: boolean;
  /** Puede salir ahora algo que escribió una línea anterior y no se había visto. */
  readonly pendiente: boolean;
}

/**
 * Los datos que hay en lo que se acaba de imprimir. Si el paso empieza o acaba a mitad de la línea, o puede
 * saltarse una parte, se prueba con todos los trozos seguidos de lo que escribe, y tienen que coincidir.
 */
export function datosImpresos(
  linea: Linea,
  texto: string,
  { desdeElPrincipio, hastaElFinal, pendiente }: Situacion,
): readonly DatoImpreso[] {
  // Al otro lado de un `else` podría escribir algo que no se ve desde aquí.
  const hayOtro = linea.simbolos.some(({ texto: signo }) => signo === 'else' || signo === '?');
  const ajena = linea.llamadas().some(({ funcion }) => !DE_LIBRERIA.has(funcion) && !linea.esPropia(funcion));
  if ((hayOtro && ajena) || vaAOtroSitio(linea)) return [];
  const [completaPorDelante, completaPorDetras] = [
    linea.seguida && desdeElPrincipio,
    linea.seguida && hastaElFinal,
  ];
  const anterior: Unidad = pendiente ? [null] : [];
  const casadas = new Map<string, readonly DatoImpreso[]>();
  const unidades = unidadesDe(linea);
  if (unidades === null) return [];
  for (let desde = 0; desde < (completaPorDelante ? 1 : unidades.length); desde++) {
    for (let hasta = completaPorDetras ? unidades.length : desde + 1; hasta <= unidades.length; hasta++) {
      const datos = casar([...anterior, ...unidades.slice(desde, hasta).flat()], texto);
      if (datos !== null) casadas.set(JSON.stringify(datos), datos);
    }
  }
  const [unica] = casadas.values();
  if (casadas.size !== 1 || unica === undefined) return [];
  // Un número escrito en la línea no viene de la memoria.
  return unica.filter(({ fuentes }) => fuentes.some(({ clase }) => clase !== 'literal'));
}
