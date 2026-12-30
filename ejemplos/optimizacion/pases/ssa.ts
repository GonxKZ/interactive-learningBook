// La forma SSA con el método de Cytron y otros.
import { de, dominadores, fronteras, ordenar } from './grafo.ts';
import { predecesores, sucesores } from './grafo.ts';
import { esVariable, variablesDe } from './ir.ts';
import type { Bloque, Funcion, Instruccion } from './ir.ts';

/** Las variables que llegan vivas al principio de cada bloque. */
// region: vivas
export function vivas(bloques: Bloque[]): Map<string, Set<string>> {
  const alEntrar = new Map(
    bloques.map((b) => [b.nombre, new Set<string>()]),
  );
  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const { nombre, instrucciones, final } of bloques.toReversed()) {
      const hacenFalta = new Set<string>();
      for (const a of sucesores(final))
        for (const v of de(alEntrar, a)) hacenFalta.add(v);
      if (final.clase === 'si') hacenFalta.add(final.condicion);
      if (final.clase === 'devuelve') hacenFalta.add(final.valor);
      for (const { destino, operandos } of instrucciones.toReversed()) {
        if (destino !== null) hacenFalta.delete(destino);
        for (const o of operandos) if (esVariable(o)) hacenFalta.add(o);
      }
      if (hacenFalta.size > de(alEntrar, nombre).size) cambia = true;
      alEntrar.set(nombre, hacenFalta);
    }
  }
  return alEntrar;
}
// endregion

// region: coloca
/** En qué bloques hace falta una phi para una variable. */
export function dondeVan(
  variable: string,
  bloques: Bloque[],
  frontera: Map<string, Set<string>>,
): Set<string> {
  const conPhi = new Set<string>();
  const pendientes = bloques
    .filter((b) => b.instrucciones.some((i) => i.destino === variable))
    .map((b) => b.nombre);
  for (const bloque of pendientes)
    for (const union of de(frontera, bloque)) {
      if (conPhi.has(union)) continue;
      conPhi.add(union);
      pendientes.push(union); // la phi también es una asignación
    }
  return conPhi;
}
// endregion

export type Forma = 'minima' | 'podada';

export function enSsa(funcion: Funcion, forma: Forma): Funcion {
  const alcanzables = ordenar(funcion.bloques);
  const bloques = funcion.bloques
    .filter((b) => alcanzables.includes(b.nombre))
    .map((b) => structuredClone(b));
  const llegan = predecesores(bloques);
  const inmediato = dominadores(alcanzables, llegan);
  const frontera = fronteras(alcanzables, llegan, inmediato);
  const alEntrar = vivas(bloques);
  const variables = variablesDe({ ...funcion, bloques });

  // La variable de la que es cada phi, mientras no tiene su nombre.
  const suya = new Map<Instruccion, string>();
  for (const variable of [...variables].toReversed())
    for (const { nombre, instrucciones } of bloques) {
      if (!dondeVan(variable, bloques, frontera).has(nombre)) continue;
      if (forma === 'podada' && !de(alEntrar, nombre).has(variable))
        continue;
      const phi: Instruccion = {
        destino: variable,
        operacion: 'phi',
        operandos: de(llegan, nombre).map(() => 'indefinido'),
        vienen: de(llegan, nombre),
        falla: null,
      };
      suya.set(phi, variable);
      instrucciones.unshift(phi);
    }

  const cuantas = new Map<string, number>();
  function nuevoNombre(variable: string): string {
    const cual = (cuantas.get(variable) ?? 0) + 1;
    cuantas.set(variable, cual);
    return `${variable}.${cual}`;
  }

  // region: renombra
  function renombra(bloque: Bloque, alLlegar: Map<string, string>): void {
    const ahora = new Map(alLlegar);
    const lee = (o: string): string =>
      variables.has(o) ? (ahora.get(o) ?? 'indefinido') : o;
    for (const i of bloque.instrucciones) {
      if (!suya.has(i)) i.operandos = i.operandos.map(lee);
      if (i.destino === null || !variables.has(i.destino)) continue;
      const nuevo = nuevoNombre(i.destino);
      ahora.set(i.destino, nuevo);
      i.destino = nuevo;
    }
    const { final } = bloque;
    if (final.clase === 'si') final.condicion = lee(final.condicion);
    if (final.clase === 'devuelve') final.valor = lee(final.valor);
    // endregion

    // region: hereda
    // Las phi de los bloques siguientes leen lo que hay al salir de este.
    for (const { nombre, instrucciones } of bloques) {
      if (!sucesores(final).includes(nombre)) continue;
      for (const [phi, variable] of suya)
        if (instrucciones.includes(phi))
          phi.operandos[phi.vienen.indexOf(bloque.nombre)] = lee(variable);
    }
    // Los que cuelgan de este en el árbol empiezan con sus nombres.
    for (const hijo of bloques)
      if (hijo !== bloque && inmediato.get(hijo.nombre) === bloque.nombre)
        renombra(hijo, ahora);
  }
  // endregion

  const alEmpezar = new Map<string, string>();
  const parametros = funcion.parametros.map((parametro) => {
    alEmpezar.set(parametro, nuevoNombre(parametro));
    return de(alEmpezar, parametro);
  });
  const [entrada] = bloques;
  if (entrada !== undefined) renombra(entrada, alEmpezar);
  return { ...funcion, parametros, bloques };
}
