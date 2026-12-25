/**
 * Qué dibujos miran en Chrome `vistas.navegador.ts` y `sitio-de-tu-historia.navegador.ts`. En un PR, la CI les pasa los
 * que usan algo de lo que cambia (`herramientas/calidad/dibujos-afectados.ts`). En `main`, y si nadie dice nada, los
 * miran todos.
 *
 *   DIBUJOS=ins-turno,lab02/cache pnpm navegador vistas.navegador
 */
export interface Reparto<Id extends string> {
  readonly mirados: readonly Id[];
  readonly sinMirar: readonly Id[];
  /** Cuántos se miran, cuáles y por qué. Sale con los resultados. */
  readonly resumen: string;
}

const enlazar = (ids: readonly string[]): string =>
  ids.length < 2 ? ids.join('') : `${ids.slice(0, -1).join(', ')} y ${ids.at(-1) ?? ''}`;

/**
 * Los mismos, alternados. La CI corta la lista en trozos seguidos, uno por máquina, y los laboratorios, que son los que
 * más tardan, van todos al final: sin esto le tocaban a la última, que tardaba el triple que las demás.
 */
export const alternados = <Uno>(lista: readonly Uno[], maquinas = 6): readonly Uno[] =>
  Array.from({ length: maquinas }, (_, cual) => lista.filter((_uno, i) => i % maquinas === cual)).flat();

export function repartirDibujos<Id extends string>(
  dibujados: readonly Id[],
  { DIBUJOS: cuales = '', DIBUJOS_PORQUE: dicho = '' }: Readonly<Record<string, string | undefined>>,
): Reparto<Id> {
  const pedidos = cuales.split(',').map((id) => id.trim());
  const todos = cuales === '' || cuales === 'todos';
  const deMas = pedidos.filter((id) => !dibujados.some((uno) => uno === id));
  if (!todos && cuales !== 'ninguno' && deMas.length > 0) {
    throw new Error(
      `DIBUJOS pide ${enlazar(deMas)}, que no tiene dibujo. Los que hay: ${dibujados.join(', ')}`,
    );
  }
  const mirados = todos ? dibujados : dibujados.filter((id) => pedidos.includes(id));
  const cuantos = `${mirados.length} de ${dibujados.length}`;
  const suyos = todos || mirados.length === 0 ? '' : ` (${enlazar(mirados)})`;
  const porque = dicho === '' ? '' : `, porque ${dicho}`;
  return {
    mirados,
    sinMirar: dibujados.filter((id) => !mirados.includes(id)),
    resumen: `dibujos mirados: ${cuantos}${suyos}${porque}`,
  };
}
