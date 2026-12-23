// Quién está vivo en cada línea y quién interfiere con quién.
import { esVariable, type Funcion, type Instruccion } from './ir.ts';

export type Linea = {
  bloque: string;
  instruccion: Instruccion;
  /** Lo que hace falta guardar justo antes y justo después. */
  antes: Set<string>;
  despues: Set<string>;
};
export type Grafo = Map<string, Set<string>>;

/** Lo que hace falta antes de una instrucción, sabiendo lo de después. */
function atras(i: Instruccion, despues: Set<string>): Set<string> {
  const antes = new Set(despues);
  if (i.destino !== null) antes.delete(i.destino);
  for (const usado of i.operandos)
    if (esVariable(usado)) antes.add(usado);
  return antes;
}

export function lineasDe({ bloques }: Funcion): Linea[] {
  const alEntrar = new Map<string, Set<string>>();
  for (;;) {
    const lineas: Linea[] = [];
    let cambia = false;
    for (const { nombre, instrucciones } of bloques.toReversed()) {
      const sigue = instrucciones.at(-1)?.sigue ?? [];
      let vivos = new Set(
        sigue.flatMap((b) => [...(alEntrar.get(b) ?? [])]),
      );
      for (const instruccion of instrucciones.toReversed()) {
        const antes = atras(instruccion, vivos);
        lineas.unshift({
          bloque: nombre,
          instruccion,
          antes,
          despues: vivos,
        });
        vivos = antes;
      }
      if (vivos.size !== alEntrar.get(nombre)?.size) cambia = true;
      alEntrar.set(nombre, vivos);
    }
    if (!cambia) return lineas;
  }
}

// region: grafo
/** Una arista entre cada valor que nace y los que siguen vivos entonces. */
export function interferencias(funcion: Funcion): Grafo {
  const grafo: Grafo = new Map();
  const une = (a: string, b: string): void => {
    for (const nombre of [a, b])
      if (!grafo.has(nombre)) grafo.set(nombre, new Set());
    if (a === b) return;
    grafo.get(a)?.add(b);
    grafo.get(b)?.add(a);
  };
  const lineas = lineasDe(funcion);
  const alEmpezar = lineas[0]?.antes ?? new Set();
  for (const a of funcion.parametros)
    for (const b of [a, ...alEmpezar]) une(a, b);
  for (const { instruccion, despues } of lineas) {
    const { destino, operacion, operandos } = instruccion;
    if (destino === null) continue;
    for (const vivo of [destino, ...despues])
      if (operacion !== 'copia' || vivo !== operandos[0])
        une(destino, vivo);
  }
  return grafo;
}
// endregion
