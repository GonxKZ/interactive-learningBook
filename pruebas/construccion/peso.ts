/** Cuánto pide una página al abrirse: sus guiones, con todo lo que importan, y las hojas de estilo que enlaza. */
import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { gzipSync } from 'node:zlib';

const GUIONES =
  /<script\b[^>]*\ssrc="([^"?]+\.m?js)"|<link\b[^>]*\brel="modulepreload"[^>]*\bhref="([^"]+)"/gu;
/** Los que no son datos: un `type` que acaba en `json` no lo ejecuta nadie. */
const ESCRITOS_DENTRO = /<script\b(?![^>]*\ssrc=)(?![^>]*json)[^>]*>([\s\S]*?)<\/script>/gu;
/** `import('./otro.js')` queda fuera: llega cuando hace falta, y es de lo que se trata. */
const IMPORTA = /(?:^|[;}\s])(?:import|export)\s*(?:[^'"()]*?from\s*)?["'](\.{0,2}\/[^"']+)["']/gu;

const HOJAS = /<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"?]+)"/gu;

export interface Pesada {
  readonly bytes: number;
  /** De mayor a menor. */
  readonly partes: readonly (readonly [string, number])[];
}

const comprimido = (texto: string | Buffer): number => gzipSync(texto).length;

/** La balanza de un sitio construido. Lo que ya ha pesado no lo vuelve a leer, y se para si falta algo que pide la página. */
export function balanza(dist: string): (html: string) => Pesada {
  const leidos = new Map<string, { readonly bytes: number; readonly pide: readonly string[] }>();
  const leer = (ruta: string) => {
    const antes = leidos.get(ruta);
    if (antes !== undefined) return antes;
    const texto = readFileSync(join(dist, ruta));
    const pide = [...texto.toString().matchAll(IMPORTA)].map(([, cual = '']) =>
      posix.resolve(posix.dirname(ruta), cual),
    );
    const leido = { bytes: comprimido(texto), pide };
    leidos.set(ruta, leido);
    return leido;
  };
  return (html) => {
    const partes = new Map<string, number>();
    const faltan = [...html.matchAll(GUIONES)].map(([, guion, adelantado]) => guion ?? adelantado ?? '');
    for (let ruta = faltan.pop(); ruta !== undefined; ruta = faltan.pop()) {
      if (partes.has(ruta)) continue;
      const { bytes, pide } = leer(ruta);
      partes.set(ruta, bytes);
      faltan.push(...pide);
    }
    const dentro = [...html.matchAll(ESCRITOS_DENTRO)].map(([, suyo = '']) => suyo).join('\n');
    if (dentro !== '') partes.set('en la propia página', comprimido(dentro));
    return {
      bytes: [...partes.values()].reduce((suma, bytes) => suma + bytes, 0),
      partes: [...partes].toSorted(([, uno], [, otro]) => otro - uno),
    };
  };
}

/** Lo que pesan las hojas de estilo que enlaza. Hasta que no llegan todas no se pinta nada. */
export function balanzaDeHojas(dist: string): (html: string) => number {
  const pesadas = new Map<string, number>();
  return (html) =>
    [...new Set([...html.matchAll(HOJAS)].map(([, ruta = '']) => ruta))].reduce((suma, ruta) => {
      const bytes = pesadas.get(ruta) ?? comprimido(readFileSync(join(dist, ruta)));
      pesadas.set(ruta, bytes);
      return suma + bytes;
    }, 0);
}
