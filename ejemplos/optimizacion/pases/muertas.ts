// Quitar lo que no hace falta para nada que se note.
import { operandosDe, puedeFallar } from './comun.ts';
import type { Funcion, Instruccion } from './ir.ts';

// region: nota
const seNota = (i: Instruccion): boolean =>
  i.operacion === 'gasta' || puedeFallar(i);
// endregion

/** Quita lo que no usa nadie, y vuelve a mirar mientras quite algo. */
export function sinUso(funcion: Funcion): Funcion {
  const usados = new Set(
    funcion.bloques.flatMap(({ instrucciones, final }) => [
      ...instrucciones.flatMap((i) => i.operandos),
      ...operandosDe(final),
    ]),
  );
  let quita = false;
  const bloques = funcion.bloques.map((bloque) => {
    const instrucciones = bloque.instrucciones.filter(
      (i) => seNota(i) || usados.has(i.destino ?? ''),
    );
    if (instrucciones.length < bloque.instrucciones.length) quita = true;
    return { ...bloque, instrucciones };
  });
  return quita ? sinUso({ ...funcion, bloques }) : funcion;
}

export function muertas(funcion: Funcion): Funcion {
  const { bloques } = funcion;
  const todas = bloques.flatMap((b) => b.instrucciones);
  // region: vivas
  const quienDa = new Map(todas.map((i) => [i.destino, i]));
  const vivas = new Set(todas.filter(seNota));
  const usados = [
    ...bloques.flatMap((b) => operandosDe(b.final)),
    ...[...vivas].flatMap((i) => i.operandos),
  ];
  for (const nombre of usados) {
    const i = quienDa.get(nombre);
    if (i === undefined || vivas.has(i)) continue;
    vivas.add(i);
    usados.push(...i.operandos);
  }
  // endregion
  return {
    ...funcion,
    bloques: bloques.map((bloque) => ({
      ...bloque,
      instrucciones: bloque.instrucciones.filter((i) => vivas.has(i)),
    })),
  };
}
