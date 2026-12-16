/**
 * Avisos sobre lo que todavía parece mal escrito en los textos que verá el lector.
 *
 * No deciden nada: señalan dónde mirar. Un diccionario no distingue «esta» de «está», así que aquí
 * solo hay reglas que casi nunca se equivocan en este grafo:
 *
 * - una palabra terminada en «-cion» o «-sion», que en español siempre llevan tilde (las inglesas
 *   suelen acabar en «-tion» o «-ssion»);
 * - la misma palabra escrita con tildes en un sitio y sin ellas en otro, salvo las parejas que de
 *   verdad cambian de sentido o de idioma con la tilde («el» y «él», «cache-oblivious» y «caché»);
 * - una interrogación o una exclamación sin su signo de apertura;
 * - «por que», que casi siempre es «por qué» o «porque».
 */
import { type Textos } from './grafo.ts';
import { esqueleto } from '../../src/domain/hipergrafo/ortografia.ts';

/** Palabras (sin tildes) que se escriben de las dos maneras según el sentido o el idioma. */
const PAREJAS_LEGITIMAS = new Set([
  'aumento', // aumento (nombre) y aumentó (verbo)
  'aun',
  'cache', // cache-oblivious, KV-Cache (inglés) y caché (español)
  'caches',
  'como',
  'cual',
  'cuales',
  'cuando',
  'cuanto',
  'de',
  'donde',
  'el',
  'elision', // heap elision (inglés) y elisión (español)
  'esta',
  'estas',
  'este',
  'fijo', // fijo (adjetivo) y fijó (verbo)
  'hacia',
  'mas',
  'mi',
  'que',
  'quien',
  'se',
  'si',
  'te',
  'tu',
  'via', // Provenance Not Via Integers (inglés) y vía (español)
]);

/** Palabras inglesas del grafo que acaban como una española en -ción o -sión. */
const INGLESAS_EN_CION_O_SION = new Set(['elision']);

/** Letras, cifras y guiones seguidos: una palabra, un compuesto como «cache-oblivious» o un identificador. */
const FRAGMENTO = /[\p{L}\p{M}\p{N}_-]+/gu;
/** Un fragmento con cifras o guiones bajos es código o un identificador (x86-64, 08_tipado_estatico). */
const CODIGO = /[\p{N}_]/u;
const EXCLAMACION = /[\p{L}\p{N}]!(?![=\p{L}\p{N}])/gu;
const POR_QUE = /(?<![\p{L}])por que(?![\p{L}])/iu;

interface Aparicion {
  veces: number;
  readonly primera: string;
}

export function avisosDeOrtografia(textos: Textos): readonly string[] {
  const avisos: string[] = [];
  const familias = new Map<string, Map<string, Aparicion>>();

  for (const [id, campos] of textos) {
    for (const [campo, texto] of campos) {
      const donde = `${id} · ${campo}`;
      for (const palabra of palabras(texto)) {
        const forma = palabra.toLowerCase();
        const terminacion = terminacionSinTilde(forma);
        if (terminacion !== null) {
          avisos.push(`${donde}: «${palabra}» va sin tilde; en español se escribe «${terminacion}».`);
        }
        const familia = familias.get(esqueleto(forma)) ?? new Map<string, Aparicion>();
        familias.set(esqueleto(forma), familia);
        const aparicion = familia.get(forma);
        if (aparicion === undefined) familia.set(forma, { veces: 1, primera: donde });
        else aparicion.veces += 1;
      }
      if (cuenta(texto, /\?/gu) > cuenta(texto, /¿/gu)) {
        avisos.push(`${donde}: hay una interrogación sin su «¿».`);
      }
      if (cuenta(texto, EXCLAMACION) > cuenta(texto, /¡/gu)) {
        avisos.push(`${donde}: hay una exclamación sin su «¡».`);
      }
      if (POR_QUE.test(texto)) {
        avisos.push(`${donde}: «por que» casi siempre es «por qué» o «porque».`);
      }
    }
  }

  for (const [clave, formas] of familias) {
    if (formas.size < 2 || PAREJAS_LEGITIMAS.has(clave)) continue;
    const descripcion = [...formas]
      .sort(([, a], [, b]) => a.veces - b.veces)
      .map(([forma, { veces, primera }]) => `«${forma}» (${vecesEnTexto(veces)}, la primera en ${primera})`)
      .join(' y ');
    avisos.push(`La misma palabra aparece de dos maneras: ${descripcion}.`);
  }
  return avisos;
}

function terminacionSinTilde(forma: string): string | null {
  if (INGLESAS_EN_CION_O_SION.has(forma)) return null;
  if (forma.endsWith('cion')) return '-ción';
  if (forma.endsWith('sion') && !forma.endsWith('ssion')) return '-sión';
  return null;
}

function palabras(texto: string): readonly string[] {
  return [...texto.matchAll(FRAGMENTO)]
    .map(([fragmento]) => fragmento)
    .filter((fragmento) => !CODIGO.test(fragmento))
    .flatMap((fragmento) => fragmento.split('-'));
}

function cuenta(texto: string, patron: RegExp): number {
  return texto.match(patron)?.length ?? 0;
}

function vecesEnTexto(veces: number): string {
  return veces === 1 ? '1 vez' : `${String(veces)} veces`;
}
