/** Lo que contesta una pieza, en renglones, para compararlo entero en las pruebas. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export function enRenglones(pieza: PiezaViva | null): string {
  if (pieza === null) return 'no existe';
  const { id, padre, nombre, ingles, termino, categoria, capitulo, valor, explicacion } = pieza;
  const { cifras = [], partes, relaciones } = pieza;
  return [
    `${id}, dentro de ${padre ?? 'nada'}`,
    [categoria, capitulo, ingles ?? 'sin inglés', termino ?? 'sin término'].join(' | '),
    `${nombre}: ${valor}`,
    explicacion,
    ...cifras.map((cifra) => `# ${cifra.nombre}: ${cifra.valor} | ${cifra.matiz ?? ''} | ${cifra.categoria}`),
    ...partes.map((parte) => `+ ${parte}`),
    ...relaciones.map(({ tipo, hacia, explicacion: porque }) => `-> ${tipo} ${hacia}: ${porque}`),
  ].join('\n');
}
