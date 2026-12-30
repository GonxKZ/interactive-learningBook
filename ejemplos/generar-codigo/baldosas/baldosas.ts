// Lo que sabe hacer cada instrucción de x86-64, de la más grande a la más
// pequeña.
import { leer, type Arbol } from './arbol.ts';

export type Baldosa = {
  patron: Arbol;
  /** Diez por cada ciclo de espera y uno por cada instrucción. */
  coste: number;
  instruccion: string;
};
/** Lo que queda sin cubrir debajo de una baldosa, o el número que lleva. */
export type Pendientes = Map<string, Arbol>;

export const baldosa = (
  patron: string,
  coste: number,
  instruccion: string,
): Baldosa => ({ patron: leer(patron), coste, instruccion });

// region: tabla
/** `tres` es lo que cuesta una `leaq` de tres sumandos. */
export const baldosasDe = (tres: number): Baldosa[] => [
  baldosa(
    'carga(suma(suma(R1, mul(R2, E)), N))',
    51,
    'movq N(R1,R2,E), D',
  ),
  baldosa('suma(suma(R1, mul(R2, E)), N)', tres, 'leaq N(R1,R2,E), D'),
  baldosa('carga(suma(R1, mul(R2, E)))', 51, 'movq (R1,R2,E), D'),
  baldosa('carga(suma(R1, N))', 51, 'movq N(R1), D'),
  baldosa('suma(R1, mul(R2, E))', 11, 'leaq (R1,R2,E), D'),
  baldosa('mul(R1, N)', 31, 'imulq $N, R1, D'),
  baldosa('suma(R1, N)', 11, 'addq $N, R1 → D'),
  baldosa('carga(R1)', 51, 'movq (R1), D'),
  baldosa('mul(R1, R2)', 31, 'imulq R2, R1 → D'),
  baldosa('suma(R1, R2)', 11, 'addq R2, R1 → D'),
  baldosa('N', 11, 'movq $N, D'),
];
// endregion

const esNumero = ({ nombre }: Arbol): boolean => /^-?\d+$/.test(nombre);
const cabeEn: Record<string, (hoja: Arbol) => boolean> = {
  N: esNumero,
  E: ({ nombre }) => ['1', '2', '4', '8'].includes(nombre),
};

// region: encaja
/** Pone el patrón encima del árbol. Da lo que queda debajo, o `null` si no encaja. */
export function encaja(patron: Arbol, arbol: Arbol): Pendientes | null {
  const { nombre, hijos } = patron;
  if (nombre.startsWith('R')) return new Map([[nombre, arbol]]);
  const cabe = cabeEn[nombre];
  if (cabe !== undefined)
    return cabe(arbol) ? new Map([[nombre, arbol]]) : null;
  if (nombre !== arbol.nombre) return null;
  const pendientes: Pendientes = new Map();
  for (const [lugar, hijo] of hijos.entries()) {
    const debajo = arbol.hijos[lugar];
    const suyos = debajo === undefined ? null : encaja(hijo, debajo);
    if (suyos === null) return null;
    for (const [cual, resto] of suyos) pendientes.set(cual, resto);
  }
  return pendientes;
}
// endregion
