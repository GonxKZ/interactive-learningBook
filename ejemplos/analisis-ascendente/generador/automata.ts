// Los estados de un analizador LR y los pasos de uno a otro.
import { Conjuntos, FIN } from './conjuntos.ts';
import type { Gramatica, Regla } from './gramatica.ts';

// region: elemento
/** Una regla, hasta dónde se ha leído y qué ficha tiene que venir después
 *  de acabarla. En LR(0) no se apunta ninguna. */
export type Elemento = { regla: Regla; punto: number; mira: string };
export type Estado = {
  elementos: Map<string, Elemento>;
  pasos: Map<string, number>; // con qué símbolo, a qué estado
};
// endregion
export type Automata = {
  gramatica: Gramatica;
  conjuntos: Conjuntos;
  estados: Estado[];
};
type Elementos = Estado['elementos'];

const clave = ({ regla, punto, mira }: Elemento) =>
  `${regla.numero}.${punto}.${mira}`;
export const trasElPunto = ({ regla, punto }: Elemento) =>
  regla.partes[punto];

export function construye(gramatica: Gramatica, k: 0 | 1): Automata {
  const conjuntos = new Conjuntos(gramatica);
  const reglasDe = Map.groupBy(gramatica.reglas, (r) => r.de);

  // region: cierre
  /** Si detrás del punto hay un nombre, puede empezar cualquiera de sus
   *  reglas. Y si alguna empieza por otro nombre, las de ese también. */
  function cierre(elementos: Elemento[]): Elementos {
    const todos: Elementos = new Map();
    const pendientes = [...elementos];
    for (const elemento of pendientes) {
      if (todos.has(clave(elemento))) continue;
      todos.set(clave(elemento), elemento);
      const nombre = trasElPunto(elemento) ?? '';
      for (const regla of reglasDe.get(nombre) ?? [])
        for (const mira of k === 0 ? [''] : tras(elemento))
          pendientes.push({ regla, punto: 0, mira });
    }
    return todos;
  }
  // endregion

  // region: tras
  /** Qué ficha puede ir detrás del nombre que hay tras el punto. */
  function tras({ regla, punto, mira }: Elemento): Set<string> {
    const [fichas, puedeFaltar] = conjuntos.first(
      regla.partes.slice(punto + 1),
    );
    return puedeFaltar ? fichas.add(mira) : fichas;
  }
  // endregion

  // region: estados
  const [inicio] = gramatica.reglas;
  if (!inicio) throw new Error('la gramática no tiene reglas');
  const estados: Estado[] = [];
  const numeros = new Map<string, number>();
  function numeroDe(elementos: Elementos): number {
    const quien = [...elementos.keys()].sort().join(' ');
    const numero = numeros.get(quien) ?? estados.length;
    if (numero === estados.length) {
      numeros.set(quien, numero);
      estados.push({ elementos, pasos: new Map() });
    }
    return numero;
  }
  numeroDe(
    cierre([{ regla: inicio, punto: 0, mira: k === 0 ? '' : FIN }]),
  );
  // `estados` crece mientras se recorre, y se acaba cuando no hay nuevos
  for (const { elementos, pasos } of estados) {
    const porSimbolo = Map.groupBy(elementos.values(), trasElPunto);
    for (const [simbolo, suyos] of porSimbolo)
      if (simbolo !== undefined) {
        const pasados = suyos.map((e) => ({ ...e, punto: e.punto + 1 }));
        pasos.set(simbolo, numeroDe(cierre(pasados)));
      }
  }
  // endregion
  return { gramatica, conjuntos, estados };
}

// region: junta
/** De LR(1) a LALR(1): junta los estados que tienen las mismas reglas con
 *  el punto en el mismo sitio, miren a la ficha que miren. */
export function junta({ estados, ...resto }: Automata): Automata {
  const sinMirar = ({ elementos }: Estado) =>
    [
      ...new Set(
        [...elementos.values()].map((e) => clave({ ...e, mira: '' })),
      ),
    ]
      .sort()
      .join(' ');
  const grupos = [...Map.groupBy(estados, sinMirar).values()];
  const nuevo = new Map(grupos.flatMap((g, n) => g.map((e) => [e, n])));
  const numeroDe = (viejo: number) => {
    const estado = estados[viejo];
    return (estado && nuevo.get(estado)) ?? -1;
  };
  return {
    ...resto,
    estados: grupos.map((grupo) => ({
      elementos: new Map(grupo.flatMap((e) => [...e.elementos])),
      pasos: new Map(
        grupo.flatMap((e) =>
          [...e.pasos].map(([simbolo, a]) => [simbolo, numeroDe(a)]),
        ),
      ),
    })),
  };
}
// endregion
