/**
 * El lector de `niveles.peg`, la gramática del capítulo, contando cada regla que acaba. Las tres primeras tienen dos formas
 * que empiezan igual. Si detrás de la primera lectura no está la palabra que esperan, la tiran y vuelven a leer lo mismo.
 */
export const REGLAS = ['disyuncion', 'conjuncion', 'comparacion', 'suma', 'atomo'] as const;
export type Regla = (typeof REGLAS)[number];

/** Una regla que empieza en una letra. */
export interface Llamada {
  readonly regla: Regla;
  readonly letra: number;
}

/** Una regla que acaba, o una que ya estaba apuntada. */
export interface Vuelta extends Llamada {
  /** En qué letra se queda la lectura, o `null` si no encaja. */
  readonly fin: number | null;
  /** Esa letra ya no existe: la lectura ha llegado al final del texto. */
  readonly alFinal: boolean;
  readonly apuntada: boolean;
  /** Las que han empezado desde la vuelta de antes, de fuera adentro. Si acaba, ella es la última. */
  readonly empiezan: readonly Llamada[];
  /** Las que siguen esperando, de fuera adentro. */
  readonly esperan: readonly Llamada[];
  /** Quien la pidió no encuentra detrás lo que buscaba. Tira lo leído y lo vuelve a pedir. */
  readonly seTira: { readonly quien: Regla; readonly falta: string } | null;
}

/** Las que tienen dos formas: a quién llaman, y qué tiene que haber detrás para que valga la primera. */
const DE_DOS_FORMAS = {
  disyuncion: ['conjuncion', 'or'],
  conjuncion: ['comparacion', 'and'],
  comparacion: ['suma', '<'],
} as const satisfies Partial<Record<Regla, readonly [Regla, string]>>;

export interface Lectura {
  readonly vueltas: readonly Vuelta[];
  /** Cuántas veces se ha empezado una regla. */
  readonly llamadas: number;
  /** Hasta dónde llega la primera. */
  readonly fin: number | null;
}

/** Con `tope`, se para al pasar de esas llamadas. */
export function leer(texto: string, conApuntes: boolean, tope = Infinity): Lectura {
  const vueltas: Vuelta[] = [];
  const apuntes = new Map<string, number | null>();
  const pila: Llamada[] = [];
  let empiezan: Llamada[] = [];
  let llamadas = 0;

  const vuelve = (llamada: Llamada, fin: number | null, apuntada: boolean): void => {
    const alFinal = fin === texto.length;
    vueltas.push({ ...llamada, fin, alFinal, apuntada, empiezan, esperan: [...pila], seTira: null });
    empiezan = [];
  };

  function pide(regla: Regla, letra: number): number | null {
    const [llamada, clave] = [{ regla, letra }, `${regla} ${letra}`];
    const sabido = apuntes.get(clave);
    if (sabido !== undefined) {
      vuelve(llamada, sabido, true);
      return sabido;
    }
    if (llamadas >= tope) return null;
    llamadas += 1;
    empiezan.push(llamada);
    pila.push(llamada);
    const fin = haz(regla, letra);
    pila.pop();
    if (conApuntes) apuntes.set(clave, fin);
    vuelve(llamada, fin, false);
    return fin;
  }

  /** Lo mismo una o más veces, con algo en medio. */
  function sigue(regla: Regla, enMedio: string, desde: number): readonly [fin: number, veces: number] {
    let [fin, veces] = [desde, 0];
    while (texto.startsWith(enMedio, fin)) {
      const otro = pide(regla, fin + enMedio.length);
      if (otro === null) break;
      [fin, veces] = [otro, veces + 1];
    }
    return [fin, veces];
  }

  function haz(regla: Regla, letra: number): number | null {
    if (regla === 'atomo') {
      const cifras = /^\d+/u.exec(texto.slice(letra))?.[0] ?? '';
      if (cifras !== '') return letra + cifras.length;
      const dentro = texto[letra] === '(' ? pide('disyuncion', letra + 1) : null;
      return dentro !== null && texto[dentro] === ')' ? dentro + 1 : null;
    }
    if (regla === 'suma') {
      const primero = pide('atomo', letra);
      return primero === null ? null : sigue('atomo', '+', primero)[0];
    }
    const [dentro, falta] = DE_DOS_FORMAS[regla];
    const primero = pide(dentro, letra);
    if (primero !== null) {
      const [fin, veces] = sigue(dentro, falta, primero);
      if (veces > 0) return fin;
    }
    const ultima = vueltas.at(-1);
    if (ultima !== undefined) vueltas[vueltas.length - 1] = { ...ultima, seTira: { quien: regla, falta } };
    return pide(dentro, letra);
  }

  const fin = pide('disyuncion', 0);
  return { vueltas, llamadas, fin };
}
