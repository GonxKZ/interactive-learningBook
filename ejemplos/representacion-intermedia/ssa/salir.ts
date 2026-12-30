// Cambiar las phi por copias.
import { sucesores } from './grafo.ts';
import type { Bloque, Final, Funcion, Instruccion } from './ir.ts';

const esPhi = ({ operacion }: Instruccion): boolean =>
  operacion === 'phi';
const copia = (destino: string, operando: string): Instruccion => ({
  destino,
  operacion: 'copia',
  operandos: [operando],
  vienen: [],
});

/** Las copias que hacen falta al ir de un bloque a otro. */
function enElCamino(de: Bloque, a: Bloque | undefined): Instruccion[] {
  const phis = a?.instrucciones.filter(esPhi) ?? [];
  return phis
    .map(({ destino, operandos, vienen }) =>
      copia(destino ?? '', operandos[vienen.indexOf(de.nombre)] ?? ''),
    )
    .filter((c) => c.operandos[0] !== 'indefinido');
}

// region: deprisa
/** Las copias, tal cual, al final de cada bloque anterior. */
export function quitarDeprisa({ bloques, ...resto }: Funcion): Funcion {
  const busca = (nombre: string) =>
    bloques.find((b) => b.nombre === nombre);
  return {
    ...resto,
    bloques: bloques.map((bloque) => ({
      ...bloque,
      instrucciones: [
        ...bloque.instrucciones.filter((i) => !esPhi(i)),
        ...sucesores(bloque.final).flatMap((a) =>
          enElCamino(bloque, busca(a)),
        ),
      ],
    })),
  };
}
// endregion

// region: fila
/** Pone en fila unas copias que tendrían que hacerse a la vez. */
export function enFila(copias: Instruccion[]): Instruccion[] {
  const fila: Instruccion[] = [];
  let quedan = copias.filter((c) => c.destino !== c.operandos[0]);
  while (quedan.length > 0) {
    const leidas = quedan.map((c) => c.operandos[0]);
    const libre = quedan.find((c) => !leidas.includes(c.destino ?? ''));
    if (libre !== undefined) {
      fila.push(libre);
      quedan = quedan.filter((c) => c !== libre);
      continue;
    }
    // Todas pisan algo que otra tiene que leer: se guarda uno aparte.
    const pisada = quedan[0]?.destino ?? '';
    fila.push(copia('%aparte', pisada));
    quedan = quedan.map((c) =>
      c.operandos[0] === pisada ? copia(c.destino ?? '', '%aparte') : c,
    );
  }
  return fila;
}
// endregion

function llevarA(final: Final, de: string, a: string): Final {
  if (final.clase !== 'si') return final;
  return {
    ...final,
    cierto: final.cierto === de ? a : final.cierto,
    falso: final.falso === de ? a : final.falso,
  };
}

// region: bien
export function quitarPhis({ bloques, ...resto }: Funcion): Funcion {
  const salida: Bloque[] = [];
  for (const bloque of bloques) {
    const instrucciones = bloque.instrucciones.filter((i) => !esPhi(i));
    const nuevo = { ...bloque, instrucciones };
    const enMedio: Bloque[] = [];
    const siguen = sucesores(bloque.final);
    for (const a of siguen) {
      const destino = bloques.find((b) => b.nombre === a);
      const copias = enFila(enElCamino(bloque, destino));
      if (siguen.length === 1) instrucciones.push(...copias);
      else if (copias.length > 0) {
        // Esas copias solo valen yendo por aquí: bloque propio.
        const nombre = `${bloque.nombre}.a.${a}`;
        enMedio.push({
          nombre,
          instrucciones: copias,
          final: { clase: 'salta', a },
        });
        nuevo.final = llevarA(nuevo.final, a, nombre);
      }
    }
    salida.push(nuevo, ...enMedio);
  }
  return { ...resto, bloques: salida };
}
// endregion
