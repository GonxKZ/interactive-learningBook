// La forma SSA escrita con parámetros en los bloques, sin phi.
import { escribirInstruccion, type Funcion } from './ir.ts';

// region: parametros
export function conParametros({
  nombre,
  parametros,
  bloques,
}: Funcion): string {
  const phisDe = (a: string) =>
    bloques
      .find((b) => b.nombre === a)
      ?.instrucciones.filter((i) => i.operacion === 'phi') ?? [];
  const lista = (partes: string[]): string =>
    partes.length === 0 ? '' : `(${partes.join(', ')})`;

  const lineas = [`${nombre}(${parametros.join(', ')})`];
  for (const bloque of bloques) {
    const recibe = phisDe(bloque.nombre).map((phi) => phi.destino ?? '');
    lineas.push(`${bloque.nombre}${lista(recibe)}:`);
    for (const i of bloque.instrucciones)
      if (i.operacion !== 'phi')
        lineas.push(`  ${escribirInstruccion(i)}`);
    // Cada salto lleva lo que las phi leían al venir de este bloque.
    const va = (a: string): string =>
      a +
      lista(
        phisDe(a).map(
          (p) => p.operandos[p.vienen.indexOf(bloque.nombre)] ?? '',
        ),
      );
    const { final } = bloque;
    if (final.clase === 'devuelve')
      lineas.push(`  devuelve ${final.valor}`);
    if (final.clase === 'salta') lineas.push(`  salta ${va(final.a)}`);
    if (final.clase === 'si')
      lineas.push(
        `  si ${final.condicion}, ${va(final.cierto)}, ${va(final.falso)}`,
      );
  }
  return lineas.join('\n');
}
// endregion
