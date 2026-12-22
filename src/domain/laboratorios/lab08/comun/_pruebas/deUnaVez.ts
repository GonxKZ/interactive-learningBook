/**
 * Pruebas de una mesa cuando el lector termina las operaciones de una vez, sin ver sus pasos.
 *
 * Lo que un paso cambia, otro lo puede dejar como estaba, y entonces no se le puede señalar al lector.
 * Los fallos de este tipo solo salen con ciertas claves, así que además de las operaciones de cada escena
 * se piden otras.
 */
import { describe, expect, it } from 'vitest';
import { historiasDe } from '#aplicacion/laboratorio/recorrido.ts';
import { explicar } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { revisarRecorrido } from '#aplicacion/laboratorio/revision.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion } from '../marcha.ts';

export function probarDeUnaVez<Configuracion, Estado, Operacion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion<Operacion>, Suceso>,
  otras: readonly NoInfer<Operacion>[],
): void {
  const seguir = (acciones: readonly Accion<Operacion>[], historia: number): string =>
    explicar(
      revisarRecorrido(
        mesa,
        historia,
        acciones.map((accion) => ({ tipo: 'propia', accion })),
      ),
    );
  const { motor } = mesa;
  /** Cuántas veces hay que terminar la operación en curso hasta que no queda ninguna. */
  const operacionesDe = (configuracion: Configuracion): number => {
    let estado = motor.iniciar(configuracion);
    let hechas = 0;
    for (; motor.siguiente(estado) !== null; hechas += 1)
      ({ estado } = motor.reducir(estado, { tipo: 'terminar' }));
    return hechas;
  };
  const historias = mesa.escenarios
    .flatMap((escena) => historiasDe(escena))
    .map(({ escenario }, orden) => [orden, operacionesDe(escenario.configuracion)] as const);

  describe('las operaciones hechas de una vez', () => {
    it.each(historias)('las de la historia %i, que son %i, se cuentan bien', (historia, cuantas) => {
      const todas = Array.from({ length: cuantas }, () => ({ tipo: 'terminar' }) as const);
      expect(seguir(todas, historia)).toBe('');
    });

    it.each(historias)('y otras que se piden en la historia %i, también', (historia) => {
      const pedidas = otras.flatMap((operacion) => [
        { tipo: 'pedir', operacion } as const,
        { tipo: 'terminar' } as const,
      ]);
      expect(seguir(pedidas, historia)).toBe('');
    });
  });
}
