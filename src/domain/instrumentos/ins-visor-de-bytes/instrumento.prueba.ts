import { describe, expect, it } from 'vitest';
import type { EstadoDelVisor } from './estado.ts';
import { cafe, hola, instrumento, losDosOrdenes } from './instrumento.ts';
import { valorDe, leer } from './lecturas.ts';
import { motor } from './motor.ts';

/** Todos los estados de la escena, del primero al último. */
function pasosDe(estado: EstadoDelVisor): readonly EstadoDelVisor[] {
  const accion = motor.siguiente(estado);
  return accion === null ? [estado] : [estado, ...pasosDe(motor.reducir(estado, accion).estado)];
}

const loQueSeVe = (estado: EstadoDelVisor): string => valorDe(leer(estado, estado.como));

describe('las escenas del visor', () => {
  it('acaban justo en su horizonte y se imprimen el principio y el final', () => {
    expect(instrumento.escenarios.map(({ id }) => id)).toEqual(['hola', 'los-dos-ordenes', 'cafe']);
    for (const { configuracion, horizonte, fotogramas } of instrumento.escenarios) {
      expect(pasosDe(motor.iniciar(configuracion))).toHaveLength(horizonte + 1);
      expect(fotogramas[0]).toBe(0);
      expect(fotogramas.at(-1)).toBe(horizonte);
    }
  });

  it('«hola» pasa por las ocho lecturas', () => {
    const lecturas = pasosDe(motor.iniciar(hola.configuracion)).map(({ como }) => como);
    expect(new Set(lecturas).size).toBe(8);
  });

  it('el mismo entero, en los dos órdenes', () => {
    const [primero] = pasosDe(motor.iniciar(losDosOrdenes.configuracion));
    const [otro] = pasosDe(motor.iniciar(losDosOrdenes.comparar.configuracion));
    expect([primero, otro].map((estado) => (estado === undefined ? '' : loQueSeVe(estado)))).toEqual([
      '80',
      '1\u202F342\u202F177\u202F280',
    ]);
    expect(losDosOrdenes.comparar.configuracion).toEqual({ ...losDosOrdenes.configuracion, orden: 'big' });
  });

  it('el café se rompe dos veces y se arregla dos veces', () => {
    expect(pasosDe(motor.iniciar(cafe.configuracion)).map(loQueSeVe)).toEqual([
      '«café»',
      '«cafÃ©»',
      '«cafÃ‹83›Â©»',
      '«cafÃ‹83›Â‹83›Ã‹82›Â©»',
      '«cafÃ‹83›Â©»',
      '«cafÃ©»',
      '«café»',
    ]);
  });
});
