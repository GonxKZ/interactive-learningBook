/** Las respuestas que hay sobre la mesa: las que todavía pueden salir, las descartadas y lo que da cada compilador. */
import type { Estado } from '#dominio/instrumentos/ins-ordenes-posibles/estado.ts';
import { MEDIDO } from '#dominio/instrumentos/ins-ordenes-posibles/medido.ts';
import type { Compilador } from '#dominio/instrumentos/ins-ordenes-posibles/medido.ts';
import {
  choques,
  resultadosDe,
  resultadosDesde,
  salidaDe,
} from '#dominio/instrumentos/ins-ordenes-posibles/ordenes.ts';

export interface Respuesta {
  readonly texto: string;
  /**
   * `fuera`: la da un compilador y la norma no la permite. `indefinido`: no es una respuesta, es que puede pasar
   * cualquier cosa.
   */
  readonly como: 'puede' | 'ya-no' | 'sale' | 'fuera' | 'indefinido';
  readonly compiladores: readonly string[];
}

const NOMBRES: readonly (readonly [Compilador, string])[] = [
  ['gcc', 'GCC'],
  ['clang', 'Clang'],
];

export function respuestasDe(estado: Estado): readonly Respuesta[] {
  const medido = MEDIDO[estado.expresion][estado.edicion];
  const quienesDan = (salida: string): readonly string[] =>
    NOMBRES.flatMap(([cual, nombre]) => (medido[cual] === salida ? [nombre] : []));
  const permitidas = resultadosDe(estado).map(({ salida }) => salida);
  const quedan = new Set(resultadosDesde(estado).map(({ salida }) => salida));
  const ya = salidaDe(estado);
  const deFuera = [...new Set([medido.gcc, medido.clang])].filter((salida) => !permitidas.includes(salida));
  return [
    ...permitidas.map((texto): Respuesta => ({
      texto,
      como: texto === ya ? 'sale' : quedan.has(texto) ? 'puede' : 'ya-no',
      compiladores: quienesDan(texto),
    })),
    ...deFuera.map((texto): Respuesta => ({ texto, como: 'fuera', compiladores: quienesDan(texto) })),
    ...(choques(estado).length === 0
      ? []
      : [{ texto: 'cualquier otra', como: 'indefinido', compiladores: [] } as const]),
  ];
}
