// Dos maneras de resolver las ecuaciones de un análisis.
import { de, ordenar, sucesores } from './grafo.ts';
import { anterioresDe, evaluador } from './marco.ts';
import type { Analisis, Solucion } from './marco.ts';
import type { Funcion } from './ir.ts';

/** El orden que conviene: el del grafo hacia delante, o al revés. */
export function buenOrden(
  { bloques }: Funcion,
  hacia: 'delante' | 'atras',
): string[] {
  const orden = ordenar(bloques);
  return hacia === 'delante' ? orden : orden.toReversed();
}

export function porVueltas<Hecho>(
  funcion: Funcion,
  analisis: Analisis<Hecho>,
  orden = buenOrden(funcion, analisis.hacia),
  alAcabar: (hasta: Solucion<Hecho>) => void = () => undefined,
): Solucion<Hecho> {
  const { evalua, hasta } = evaluador(funcion, analisis);
  // region: vueltas
  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const bloque of orden) if (evalua(bloque)) cambia = true;
    alAcabar(hasta);
  }
  // endregion
  return hasta;
}

export function conLista<Hecho>(
  funcion: Funcion,
  analisis: Analisis<Hecho>,
  orden = buenOrden(funcion, analisis.hacia),
  alEvaluar: (hasta: Solucion<Hecho>, lista: string[]) => void = () =>
    undefined,
): Solucion<Hecho> {
  const { evalua, hasta } = evaluador(funcion, analisis);
  const contrario = analisis.hacia === 'delante' ? 'atras' : 'delante';
  const dependen = anterioresDe(funcion.bloques, contrario);
  // region: lista
  const lista = [...orden];
  for (;;) {
    const bloque = lista.shift();
    if (bloque === undefined) break;
    if (evalua(bloque))
      for (const otro of de(dependen, bloque))
        if (!lista.includes(otro)) lista.push(otro);
    alEvaluar(hasta, lista);
  }
  // endregion
  return hasta;
}

/** Los bloques a los que se puede llegar. Los demás no cuentan. */
export function alcanzables(funcion: Funcion): Funcion {
  const vistos = new Set(ordenar(funcion.bloques));
  const bloques = funcion.bloques.filter((b) => vistos.has(b.nombre));
  if (bloques.some((b) => sucesores(b.final).some((a) => !vistos.has(a))))
    throw new Error('un salto a un bloque que no está');
  return { ...funcion, bloques };
}
