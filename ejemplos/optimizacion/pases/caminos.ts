// Quitar los bloques a los que no se llega y juntar los que van seguidos.
import { sustituye } from './comun.ts';
import { ordenar, predecesores } from './grafo.ts';
import { esVariable, type Final, type Funcion } from './ir.ts';

/** Un «si» que ya se sabe por dónde va es un salto. */
function decidido(final: Final): Final {
  if (final.clase !== 'si') return final;
  const { condicion, cierto, falso } = final;
  if (cierto === falso) return { clase: 'salta', a: cierto };
  if (esVariable(condicion)) return final;
  return { clase: 'salta', a: condicion === '1' ? cierto : falso };
}

export function caminos(funcion: Funcion, juntando = true): Funcion {
  let bloques = funcion.bloques.map((b) => ({
    ...b,
    final: decidido(b.final),
  }));
  const quedan = ordenar(bloques);
  bloques = bloques.filter((b) => quedan.includes(b.nombre));
  const llegan = predecesores(bloques);
  for (const { nombre, instrucciones } of bloques)
    for (const i of instrucciones) {
      if (i.operacion !== 'phi') continue;
      const vale = i.vienen.map((v) => llegan.get(nombre)?.includes(v));
      i.operandos = i.operandos.filter((_, cual) => vale[cual]);
      i.vienen = i.vienen.filter((_, cual) => vale[cual]);
    }
  return juntando
    ? junta({ ...funcion, bloques })
    : { ...funcion, bloques };
}

function junta(funcion: Funcion): Funcion {
  const llegan = predecesores(funcion.bloques);
  for (const bloque of funcion.bloques) {
    const { final, nombre } = bloque;
    if (final.clase !== 'salta' || final.a === nombre) continue;
    const otro = funcion.bloques.find((b) => b.nombre === final.a);
    if (otro === undefined || otro === funcion.bloques[0]) continue;
    if (llegan.get(otro.nombre)?.length !== 1) continue;
    // Una phi a la que solo se llega por un sitio es una copia.
    const suyas = otro.instrucciones.map((i) =>
      i.operacion === 'phi' ? { ...i, operacion: 'copia', vienen: [] } : i,
    );
    const junto = {
      nombre,
      instrucciones: [...bloque.instrucciones, ...suyas],
      final: otro.final,
    };
    const bloques = funcion.bloques
      .filter((b) => b !== otro)
      .map((b) => (b === bloque ? junto : b));
    for (const { instrucciones } of bloques)
      for (const i of instrucciones)
        i.vienen = i.vienen.map((v) => (v === otro.nombre ? nombre : v));
    return junta({ ...funcion, bloques });
  }
  return sustituye(funcion, (o) => o);
}
