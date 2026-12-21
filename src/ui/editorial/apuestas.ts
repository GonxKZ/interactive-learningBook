/**
 * Las piezas de una predicción. `<Opcion>` y `<Respuesta>` no dibujan nada por su cuenta: dejan una marca
 * en su sitio y guardan lo que llevan dentro. `<Predice>` recoge las marcas de su contenido, en orden, y
 * dibuja con ellas la pregunta entera. Así sabe cuántas opciones hay, cuál acierta y dónde va cada cosa,
 * sin depender del orden en que Astro ejecuta los componentes.
 */
import { cumple } from '#dominio/evidencia/evidencia.ts';

export type Pieza =
  | {
      readonly clase: 'opcion';
      readonly contenido: string;
      readonly correcta?: boolean | undefined;
      readonly salida?: string | undefined;
    }
  | { readonly clase: 'respuesta'; readonly contenido: string };

/** Lo que nunca escribe un autor: así una marca no se confunde con el texto. */
const MARCA = /⁣pieza-(\d+)⁣/gu;

const piezasPorPagina = new WeakMap<object, Map<number, Pieza>>();

/** Guarda una pieza para la página y devuelve la marca que la sustituye en el HTML. */
export function dejarPieza(pagina: object, pieza: Pieza): string {
  const piezas = piezasPorPagina.get(pagina) ?? new Map<number, Pieza>();
  piezasPorPagina.set(pagina, piezas);
  const numero = piezas.size + 1;
  piezas.set(numero, pieza);
  return `⁣pieza-${numero}⁣`;
}

/**
 * Las piezas cuyas marcas hay en este HTML, en orden, y lo que queda al quitarlas: etiquetas aparte, lo que
 * sobra es texto escrito fuera de una `<Opcion>` o una `<Respuesta>`.
 */
export function recogerPiezas(pagina: object, html: string): { piezas: readonly Pieza[]; sobra: string } {
  const guardadas = piezasPorPagina.get(pagina);
  const piezas: Pieza[] = [];
  for (const [, numero] of html.matchAll(MARCA)) {
    const pieza = guardadas?.get(Number(numero));
    if (pieza !== undefined) piezas.push(pieza);
  }
  const sobra = html
    .replace(MARCA, ' ')
    .replace(/<[^>]*>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  return { piezas, sobra };
}

/** ¿Aparece este texto entero en la salida? «intentos 2» no aparece en «intentos 29». */
function aparece(texto: string, salida: string): boolean {
  // La regla es la de la evidencia: la misma que decide si un ejemplo hizo lo que se esperaba.
  const paso = { id: '', orden: '', codigoDeSalida: 0, senal: null, salida, errores: '' };
  return cumple({ clase: 'exito', salida: { contiene: texto } }, paso);
}

/**
 * Qué opciones aciertan. Las que llevan `correcta`, y las que llevan una `salida` que aparece entera en lo
 * que escribió el programa. Si alguna depende de la salida y no se tiene, `null`: no se sabe.
 */
export function aciertos(
  opciones: readonly { readonly correcta?: boolean | undefined; readonly salida?: string | undefined }[],
  salida: string | null,
): readonly boolean[] | null {
  if (salida === null && opciones.some((opcion) => opcion.salida !== undefined)) return null;
  return opciones.map(
    (opcion) =>
      opcion.correcta === true ||
      (opcion.salida !== undefined && salida !== null && aparece(opcion.salida, salida)),
  );
}
