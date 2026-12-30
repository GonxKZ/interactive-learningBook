// El analizador: una pila de estados y la tabla. No sabe nada de la
// gramática.
import type { Regla } from './gramatica.ts';
import type { Accion, Tabla } from './tabla.ts';

export type Paso = {
  estados: number[];
  simbolos: string[];
  quedan: string[];
  accion: Accion | undefined;
};

// region: analiza
export function analiza(
  { acciones, automata }: Tabla,
  entrada: string[],
  alPasar: (paso: Paso) => void = () => {},
): Regla[] | null {
  const quedan = [...entrada, '$'];
  const estados = [0];
  const simbolos: string[] = []; // solo para enseñarlos
  const reducidas: Regla[] = [];
  for (;;) {
    const accion = acciones[estados.at(-1) ?? 0]?.get(quedan[0] ?? '$');
    alPasar({ estados, simbolos, quedan, accion });
    if (accion?.clase === 'desplaza') {
      simbolos.push(quedan.shift() ?? '');
      estados.push(accion.a);
    } else if (accion?.clase === 'reduce') {
      const { de, partes } = accion.regla;
      for (const _ of partes) {
        simbolos.pop();
        estados.pop();
      }
      const debajo = automata.estados[estados.at(-1) ?? 0];
      simbolos.push(de);
      estados.push(debajo?.pasos.get(de) ?? -1);
      reducidas.push(accion.regla);
    } else return accion ? reducidas : null;
  }
}
// endregion
