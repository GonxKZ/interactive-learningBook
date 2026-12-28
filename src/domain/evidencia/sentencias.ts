/**
 * Del punto que apunta nvcc al trozo de código que nombra, sin árbol: no hay ninguna herramienta que lo dé para CUDA.
 *
 * nvcc sitúa sentencias, y no expresiones. Apunta dónde empieza cada una y, si una ocupa varias líneas, dónde empieza
 * lo de cada línea. Con varias en la misma línea solo apunta la primera, y las instrucciones de las demás llevan ese
 * mismo sitio. Por eso un punto vale por la sentencia y por lo que la siga en su línea.
 *
 * De una función apunta la línea, con la columna 0. Si el cuerpo está en esa misma línea, la columna que da es la que
 * tenía el texto con las macros ya cambiadas, y no la del archivo: entonces el origen es el cuerpo.
 */
import type { Tramo } from './evidencia.ts';
import { posicionesPorByte } from './origenes.ts';
import type { PuntoDeDepuracion } from './origenes.ts';

export interface Sentencias {
  /** `otros` son los demás puntos del archivo: si uno cae en la misma línea, más allá, el trozo llega hasta él. */
  readonly delPunto: (punto: PuntoDeDepuracion, otros?: readonly PuntoDeDepuracion[]) => Tramo | null;
  /** Dónde se declara una variable, o la clase a la que pertenece una tabla virtual. */
  readonly delSimbolo: (simbolo: string) => Tramo | null;
}

/** De dónde a dónde va algo, en posiciones del código. El final no se incluye. */
type Franja = readonly [desde: number, hasta: number];

/** Lo que hay que leer de una vez para no confundirlo. En un número, una comilla puede separar los miles. */
const DE_UNA_VEZ =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|\b\d(?:'?[\w.])*|'(?:[^'\\\n]|\\.)+'|^[ \t]*#(?:[^\n\\]|\\[\s\S])*/gmu;
/** El mismo código con espacios donde hay comentarios, directivas y lo que va entre comillas. */
const soloCodigo = (codigo: string): string =>
  codigo.replaceAll(DE_UNA_VEZ, (trozo) => {
    if (/^\d/u.test(trozo)) return trozo;
    const tapado = trozo.replaceAll(/[^\n]/gu, ' ');
    // Las comillas se quedan: son código, aunque lo de dentro no lo sea.
    return /^["']/u.test(trozo) ? `${trozo.charAt(0)}${tapado.slice(2)}${trozo.charAt(0)}` : tapado;
  });

/** Las que gobiernan lo que viene detrás. Las de la primera línea llevan una condición entre paréntesis. */
const CON_CONDICION = /(?:if|for|while|switch|catch)$/u;
const GOBIERNA = /^(?:(?:if|for|while|switch|catch)\b|(?:else|do|try)\b)/u;
const PALABRA = /[\p{L}\p{N}_]/u;
/** Lo que puede ir entre los paréntesis de una función y su llave. */
const TRAS_LOS_PARENTESIS = /(?:\b(?:const|noexcept|override|final|mutable)\s*|->[^(){};]*)+$/u;

const ABRE = new Set(['(', '[', '{']);
const CIERRA = new Set([')', ']', '}']);

export function sentenciasDe(codigo: string): Sentencias {
  const limpio = soloCodigo(codigo);
  const comienzos = [0, ...[...codigo.matchAll(/\n/gu)].map(({ index }) => index + 1)];
  const finDe = (linea: number): number => (comienzos[linea] ?? codigo.length + 1) - 1;
  const lineaDe = (posicion: number): number =>
    comienzos.findLastIndex((comienzo) => comienzo <= posicion) + 1;
  const enElMapa = (posicion: number): readonly [linea: number, columna: number] => {
    const linea = lineaDe(posicion);
    return [linea, posicion - (comienzos[linea - 1] ?? 0) + 1];
  };

  /** Sin los espacios de los lados, ni el punto y coma del final, ni una llave que solo se abre. */
  function tramoDe([desde, hasta]: Franja): Tramo | null {
    const texto = limpio.slice(desde, hasta);
    const inicio = desde + texto.length - texto.trimStart().length;
    const largo = texto.trim().replace(/(?:[;\s]|\{\s*$)+$/u, '').length;
    if (largo === 0) return null;
    const [linea, columna] = enElMapa(inicio);
    const [lineaFinal, columnaFinal] = enElMapa(inicio + largo);
    return { linea, columna, lineaFinal, columnaFinal };
  }

  /** Dónde se cierra lo que se abre en esa posición. */
  function dondeCierra(abre: number): number {
    let abiertos = 0;
    for (let lugar = abre; lugar < limpio.length; lugar += 1) {
      const letra = limpio.charAt(lugar);
      if (ABRE.has(letra)) abiertos += 1;
      if (CIERRA.has(letra)) abiertos -= 1;
      if (abiertos === 0) return lugar;
    }
    return limpio.length;
  }

  /** Dónde se abre lo que se cierra en esa posición. */
  function dondeAbre(cierra: number): number {
    let abiertos = 0;
    for (let lugar = cierra; lugar >= 0; lugar -= 1) {
      const letra = limpio.charAt(lugar);
      if (CIERRA.has(letra)) abiertos += 1;
      if (ABRE.has(letra)) abiertos -= 1;
      if (abiertos === 0) return lugar;
    }
    return -1;
  }

  /**
   * Desde un punto hasta el final de la sentencia: su punto y coma, o el cierre de algo que se abrió antes. De lo que
   * gobierna otras líneas, solo la cabecera.
   */
  function finDeLaSentencia(desde: number): number {
    const manda = GOBIERNA.exec(limpio.slice(desde, desde + 8))?.[0];
    if (manda !== undefined) {
      const tras = desde + manda.length;
      if (!CON_CONDICION.test(manda)) return tras;
      const abre = limpio.indexOf('(', tras);
      return abre === -1 ? tras : dondeCierra(abre) + 1;
    }
    return finDeLoSeguido(desde, limpio.length, true);
  }

  /** Hasta el cierre de algo que se abrió antes, hasta `tope` o, si `una`, hasta el primer punto y coma. */
  function finDeLoSeguido(desde: number, tope: number, una: boolean): number {
    let abiertos = 0;
    for (let lugar = desde; lugar < tope; lugar += 1) {
      const letra = limpio.charAt(lugar);
      if (ABRE.has(letra)) abiertos += 1;
      if (CIERRA.has(letra)) abiertos -= 1;
      if (abiertos < 0 || (una && letra === ';' && abiertos === 0)) return lugar;
    }
    return tope;
  }

  /** La función cuyo cuerpo empieza en esa llave: dónde se abren sus paréntesis. `null` si la llave es de otra cosa. */
  function funcionDe(llave: number): number | null {
    let detras = llave;
    for (;;) {
      const antes = limpio.slice(0, detras).trimEnd().replace(TRAS_LOS_PARENTESIS, '').trimEnd();
      if (!antes.endsWith(')')) return null;
      const abre = dondeAbre(antes.length - 1);
      const nombre = limpio.slice(0, abre).trimEnd();
      if (nombre.endsWith(']')) return abre;
      const palabra = /[\p{L}\p{N}_]+$/u.exec(nombre)?.[0] ?? '';
      if (palabra === '' || CON_CONDICION.test(palabra)) return null;
      const previo = nombre.slice(0, nombre.length - palabra.length).trimEnd();
      // «: lado(l), alto(a) {»: lo que un constructor da a sus campos. La función está más atrás.
      if (!/(?:^|[^:]):$|,$/u.test(previo)) return abre;
      detras = previo.length - 1;
    }
  }

  /** Si en esa línea empieza el cuerpo de una función y sigue en ella, la función. */
  function funcionEnLaLinea(linea: number): { readonly parentesis: number; readonly llave: number } | null {
    const [desde, hasta] = [comienzos[linea - 1] ?? 0, finDe(linea)];
    for (let llave = limpio.indexOf('{', desde); llave !== -1 && llave < hasta;) {
      const parentesis = funcionDe(llave);
      if (parentesis !== null) return { parentesis, llave };
      llave = limpio.indexOf('{', llave + 1);
    }
    return null;
  }

  const lineaEntera = (linea: number): Tramo | null => tramoDe([comienzos[linea - 1] ?? 0, finDe(linea)]);

  const delPunto: Sentencias['delPunto'] = ({ linea, columna }, otros = []) => {
    const comienzo = comienzos[linea - 1];
    if (linea < 1 || comienzo === undefined) return null;
    const fin = finDe(linea);
    const funcion = funcionEnLaLinea(linea);
    if (columna === 0) {
      const abre = limpio.indexOf('{', comienzo);
      return abre === -1 ? lineaEntera(linea) : tramoDe([comienzo, funcion?.llave ?? abre]);
    }
    const enLaLinea = posicionesPorByte(codigo.slice(comienzo, fin))[columna - 1];
    const posicion = comienzo + (enLaLinea ?? fin - comienzo);
    if (funcion !== null) {
      // Una función pequeña dentro de otra, `[&](int k) { … }`: lo que hay delante de ella es de la sentencia.
      const esLaDeFuera = limpio.slice(0, funcion.parentesis).trimEnd().endsWith(']');
      if (!esLaDeFuera || posicion >= funcion.parentesis) {
        const cuerpo = tramoDe([funcion.llave + 1, Math.min(fin, dondeCierra(funcion.llave))]);
        return cuerpo ?? tramoDe([comienzo, funcion.llave]);
      }
    }
    const desde = posicion + (/\S/u.exec(limpio.slice(posicion, fin))?.index ?? fin - posicion);
    if (desde >= fin) return null;
    // La llave que cierra una función, donde acaba, es ella sola.
    if (limpio.charAt(desde) === '}') {
      const [suya, lugar] = enElMapa(desde);
      return { linea: suya, columna: lugar, lineaFinal: suya, columnaFinal: lugar + 1 };
    }
    const cortaUnaPalabra =
      PALABRA.test(limpio.charAt(posicion)) &&
      PALABRA.test(limpio.charAt(posicion - 1)) &&
      posicion > comienzo;
    if (cortaUnaPalabra) return lineaEntera(linea);
    const acaba = finDeLaSentencia(desde);
    const sigue = acaba < fin ? finDeLoSeguido(desde, fin, false) : acaba;
    const siguiente = otros
      .filter((otro) => otro.linea === linea && otro.columna > columna)
      .map((otro) => comienzo + (posicionesPorByte(codigo.slice(comienzo, fin))[otro.columna - 1] ?? 0))
      .sort((uno, otro) => uno - otro)[0];
    return tramoDe([desde, Math.min(Math.max(acaba, sigue), siguiente ?? limpio.length)]);
  };

  /** La sentencia que declara ese nombre: de lo que haya detrás del último punto y coma o llave, hasta el suyo. */
  function declaracionDe(nombre: string, enUnaFuncion: boolean): Tramo | null {
    const suyos = limpio.matchAll(
      new RegExp(`(?<![\\p{L}\\p{N}_.>])${nombre}(?=\\s*(?:\\[|=|;|,|\\{|\\())`, 'gu'),
    );
    for (const { index } of suyos) {
      const desde = Math.max(...[';', '{', '}'].map((corte) => limpio.lastIndexOf(corte, index - 1))) + 1;
      const delante = limpio.slice(desde, index);
      // Delante de lo que se declara va un tipo. Si no hay nada, es una asignación.
      if (delante.trim() === '' || /[=+\-/?]/u.test(delante)) continue;
      const estaDentro = limpio.slice(0, index).split('{').length > limpio.slice(0, index).split('}').length;
      if (estaDentro === enUnaFuncion) return tramoDe([desde, finDeLoSeguido(desde, limpio.length, true)]);
    }
    return null;
  }

  const delSimbolo = (simbolo: string): Tramo | null => {
    if (simbolo.startsWith('_ZTV')) {
      const clase = ultimoNombre(simbolo);
      const empieza = new RegExp(`\\b(?:struct|class)\\s+${clase}\\b[^;{]*\\{`, 'u').exec(limpio);
      return empieza === null ? null : tramoDe([empieza.index, empieza.index + empieza[0].length - 1]);
    }
    if (simbolo.startsWith('_ZZ')) return declaracionDe(ultimoNombre(simbolo), true);
    const nombre = simbolo.startsWith('_ZN') ? ultimoNombre(simbolo) : simbolo;
    return /^[\p{L}_][\p{L}\p{N}_]*$/u.test(nombre) ? declaracionDe(nombre, false) : null;
  };

  return { delPunto, delSimbolo };
}

/** El último nombre de un símbolo de C++, que lleva delante cuántas letras tiene: «s» en «_ZZ3leePfE1s_0». */
function ultimoNombre(simbolo: string): string {
  let ultimo = '';
  for (let lugar = 0; lugar < simbolo.length;) {
    const cifras = /^\d+/u.exec(simbolo.slice(lugar))?.[0];
    if (cifras === undefined) {
      lugar += 1;
      continue;
    }
    const desde = lugar + cifras.length;
    const nombre = simbolo.slice(desde, desde + Number(cifras));
    if (nombre.length === Number(cifras) && /^[\p{L}_]/u.test(nombre)) {
      ultimo = nombre;
      lugar = desde + nombre.length;
    } else lugar = desde;
  }
  return ultimo;
}
