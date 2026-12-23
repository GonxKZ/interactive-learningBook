/** Lo justo de la sintaxis de Rust para saber qué funciones hay en un archivo y dónde acaba cada cabecera. */
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

export interface Trozo {
  readonly desde: number;
  readonly hasta: number;
}

export interface FuncionDeRust extends Trozo {
  readonly nombre: string;
  /** Dónde acaba lo que va delante de su cuerpo. */
  readonly cabecera: number;
}

export interface CodigoDeRust {
  readonly funciones: readonly FuncionDeRust[];
  /** De un sitio que cuenta letras o bytes desde 1, la posición. */
  readonly posicion: (linea: number, columna: number, cuenta: 'letras' | 'bytes') => number | null;
  readonly tramo: (trozo: Trozo) => Tramo;
  /** De una función, de un «for» o de un «match», lo que va delante de las llaves; de lo demás, todo. */
  readonly sinBloque: (trozo: Trozo) => Trozo | null;
  /** Si detrás hay un «&&» o un «||», hasta el final de la condición. */
  readonly conSuCondicion: (trozo: Trozo) => Trozo;
  /** La macro que se llama en una posición, hasta que se cierra: «println!("{n}")». */
  readonly macroEn: (posicion: number) => Trozo | null;
  readonly dentroDe: (posicion: number) => FuncionDeRust | null;
  /** La función a la que pertenece una línea; `null` si en ella hay varias. */
  readonly deLaLinea: (linea: number) => FuncionDeRust | null;
}

interface Ficha extends Trozo {
  readonly texto: string;
}

/** Comentarios, textos y letras, que pueden llevar llaves sueltas; las palabras, y los demás signos uno a uno. */
const FICHA =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|[bc]?r(#*)"[\s\S]*?"\1|[bc]?"(?:[^"\\]|\\[\s\S])*"|b?'(?:[^'\\\n]|\\[^\n][^'\n]*)'|'?[\p{ID_Start}_][\p{ID_Continue}]*|\S/gu;
const ABRE: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}' };
const CIERRA: ReadonlySet<string> = new Set(Object.values(ABRE));
const CON_BLOQUE: ReadonlySet<string> = new Set(['for', 'while', 'loop', 'if', 'match', 'unsafe']);
/** Lo que puede ir delante de «fn»: «pub(crate) unsafe extern "C" fn». */
const ANTES_DE_FN = /^(?:pub|const|async|unsafe|extern|safe|default|".*")$/u;

export function leerCodigoDeRust(codigo: string): CodigoDeRust {
  const fichas: readonly Ficha[] = [...codigo.matchAll(FICHA)].flatMap(({ 0: texto, index }) =>
    /^\/[/*]/u.test(texto) ? [] : [{ texto, desde: index, hasta: index + texto.length }],
  );
  const comienzos = [0, ...[...codigo.matchAll(/\n/gu)].map(({ index }) => index + 1)];

  /** Desde una ficha, la primera que cumple algo sin estar dentro de unos paréntesis que se abran después. */
  const alMismoNivel = (desde: number, vale: (texto: string) => boolean): number => {
    let dentro = 0;
    for (let indice = desde; indice < fichas.length; indice += 1) {
      const { texto = '' } = fichas[indice] ?? {};
      if (dentro === 0 && vale(texto)) return indice;
      if (texto in ABRE) dentro += 1;
      else if (CIERRA.has(texto)) dentro -= 1;
    }
    return -1;
  };
  const cierreDe = (abre: number): number => {
    const { texto = '' } = fichas[abre] ?? {};
    return texto in ABRE ? alMismoNivel(abre + 1, (otro) => otro === ABRE[texto]) : -1;
  };
  const finDe = (indice: number): number => fichas[indice]?.hasta ?? codigo.length;

  const funciones = fichas.flatMap(({ texto }, indice): readonly FuncionDeRust[] => {
    const nombre = fichas[indice + 1]?.texto;
    if (texto !== 'fn' || nombre === undefined || !/^[\p{ID_Start}_]/u.test(nombre)) return [];
    let empieza = indice;
    for (;;) {
      const antes = fichas[empieza - 1]?.texto ?? '';
      if (ANTES_DE_FN.test(antes)) empieza -= 1;
      // «pub(crate)»
      else if (antes === ')' && fichas[empieza - 4]?.texto === 'pub') empieza -= 4;
      else break;
    }
    const cuerpo = alMismoNivel(indice, (otro) => otro === '{' || otro === ';');
    if (cuerpo === -1) return [];
    const acaba = fichas[cuerpo]?.texto === '{' ? cierreDe(cuerpo) : cuerpo;
    return [
      {
        nombre,
        desde: fichas[empieza]?.desde ?? 0,
        cabecera: finDe(cuerpo - 1),
        hasta: acaba === -1 ? codigo.length : finDe(acaba),
      },
    ];
  });

  const enElMapa = (posicion: number): readonly [linea: number, columna: number] => {
    const linea = comienzos.findLastIndex((comienzo) => comienzo <= posicion);
    return [linea + 1, posicion - (comienzos[linea] ?? 0) + 1];
  };
  return {
    funciones,
    posicion: (linea, columna, cuenta) => {
      const [comienzo, siguiente = codigo.length + 1] = [comienzos[linea - 1], comienzos[linea]];
      if (comienzo === undefined || columna < 1) return null;
      let [posicion, llevamos] = [comienzo, 1];
      for (const letra of codigo.slice(comienzo, siguiente - 1)) {
        if (llevamos >= columna) break;
        llevamos += cuenta === 'letras' ? 1 : Buffer.byteLength(letra);
        posicion += letra.length;
      }
      return llevamos === columna ? posicion : null;
    },
    tramo: ({ desde, hasta }) => {
      const [linea, columna] = enElMapa(desde);
      const [lineaFinal, columnaFinal] = enElMapa(hasta);
      return { linea, columna, lineaFinal, columnaFinal };
    },
    sinBloque: (trozo) => {
      const entera = funciones.find(({ desde, hasta }) => desde === trozo.desde && hasta === trozo.hasta);
      if (entera !== undefined) return { desde: entera.desde, hasta: entera.cabecera };
      // rustc señala a veces la última letra de algo para decir «cuando acaba», y eso no es ningún sitio. La llave en la
      // que acaba un bloque sí: ahí se destruye lo que era suyo.
      if (/^[)\]"';]$/u.test(codigo.slice(trozo.desde, trozo.hasta))) return null;
      const partida = fichas.find(({ desde, hasta }) => desde < trozo.desde && trozo.desde < hasta);
      if (partida !== undefined && /^[\p{ID_Start}_]/u.test(partida.texto) && !partida.texto.includes('"'))
        return null;
      const primera = fichas.findIndex(({ desde }) => desde === trozo.desde);
      const { texto = '' } = fichas[primera] ?? {};
      if (texto === '{' && codigo.slice(trozo.desde, trozo.hasta).includes('\n')) return null;
      // «'fuera: for x in v { … }»
      const conNombre = texto.startsWith("'") && fichas[primera + 1]?.texto === ':';
      if (!CON_BLOQUE.has(conNombre ? (fichas[primera + 2]?.texto ?? '') : texto)) return trozo;
      const bloque = alMismoNivel(primera, (otro) => otro === '{');
      const hasta = finDe(bloque - 1);
      return bloque === -1 || hasta > trozo.hasta ? trozo : { desde: trozo.desde, hasta };
    },
    conSuCondicion: (trozo) => {
      const detras = fichas.findIndex(({ desde }) => desde >= trozo.hasta);
      const [uno = '', otro = ''] = [fichas[detras]?.texto, fichas[detras + 1]?.texto];
      if (`${uno}${otro}` !== '&&' && `${uno}${otro}` !== '||') return trozo;
      const acaba = alMismoNivel(detras, (texto) => /^[{};,)\]=?]$/u.test(texto));
      return acaba === -1 ? trozo : { desde: trozo.desde, hasta: finDe(acaba - 1) };
    },
    macroEn: (posicion) => {
      let indice = fichas.findIndex(({ desde }) => desde === posicion);
      if (indice === -1) return null;
      // «std::println!»
      while (fichas[indice + 1]?.texto === ':' && fichas[indice + 2]?.texto === ':') indice += 3;
      const cierre = fichas[indice + 1]?.texto === '!' ? cierreDe(indice + 2) : -1;
      return cierre === -1 ? null : { desde: posicion, hasta: finDe(cierre) };
    },
    dentroDe: (posicion) =>
      funciones.findLast(({ desde, hasta }) => desde <= posicion && posicion < hasta) ?? null,
    deLaLinea: (linea) => {
      const suyas = funciones.filter(
        ({ desde, hasta }) => enElMapa(desde)[0] <= linea && linea <= enElMapa(hasta)[0],
      );
      const empiezanEnElla = suyas.filter(({ desde }) => enElMapa(desde)[0] === linea);
      return empiezanEnElla.length > 1 ? null : (suyas.at(-1) ?? null);
    },
  };
}
