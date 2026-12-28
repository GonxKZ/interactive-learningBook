import { describe, expect, it } from 'vitest';
import type { Candidato, Operacion, Tipo } from '#dominio/instrumentos/ins-sustitucion-de-liskov/bolsas.ts';
import { motor } from '#dominio/instrumentos/ins-sustitucion-de-liskov/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-sustitucion-de-liskov/motor.ts';
import { A_LA_VISTA, bolasDe, bocaDe, columnasDe, encargosDe } from './tubo.ts';

const mete = (numero: number): Operacion => ({ tipo: 'mete', numero });
const SACA: Operacion = { tipo: 'saca' };
const usar = (tipo: Tipo, candidato: Candidato, guion: readonly Operacion[]): Estado =>
  guion.reduce<Estado>(
    (estado) => motor.reducir(estado, { tipo: 'sigue' }).estado,
    motor.iniciar({ tipo, candidato, guion }),
  );
const donde = (estado: Estado) => bolasDe(estado).map(({ numero, columna, como }) => [numero, columna, como]);

describe('las bolas de un tubo', () => {
  it('se van poniendo desde el fondo, y la última que ha entrado se distingue', () => {
    expect(donde(usar('bolsa', 'pila', []))).toEqual([]);
    expect(donde(usar('bolsa', 'pila', [mete(4), mete(7)]))).toEqual([
      [4, 1, 'dentro'],
      [7, 2, 'entra'],
    ]);
  });

  it('de una pila salen por la boca, y de una cola, por el otro lado', () => {
    const guion = [mete(4), mete(7), SACA];
    const pila = usar('bolsa', 'pila', guion);
    expect(donde(pila)).toEqual([
      [4, 1, 'dentro'],
      [7, bocaDe(pila), 'sale'],
    ]);
    expect(donde(usar('bolsa', 'cola', guion))).toEqual([
      [7, 1, 'dentro'],
      [4, 0, 'sale'],
    ]);
  });

  it('quien esperaba una pila ve que la suya se ha quedado dentro', () => {
    expect(donde(usar('pila', 'cola', [mete(4), mete(7), SACA]))).toEqual([
      [7, 1, 'esperada'],
      [4, 0, 'sale'],
    ]);
  });

  it('en un conjunto la repetida no entra', () => {
    const conjunto = usar('bolsa', 'conjunto', [mete(4), mete(7), mete(7)]);
    expect(donde(conjunto)).toEqual([
      [4, 1, 'dentro'],
      [7, 2, 'dentro'],
      [7, bocaDe(conjunto), 'rebota'],
    ]);
  });

  it('al ensancharse se mueve la boca, y las bolas se quedan donde estaban', () => {
    const antes = usar('bolsa', 'creciente', [mete(4), mete(7)]);
    const despues = usar('bolsa', 'creciente', [mete(4), mete(7), mete(1)]);
    expect(bocaDe(despues)).toBeGreaterThan(bocaDe(antes));
    for (const uno of [antes, despues, usar('bolsa', 'pila', []), usar('pila', 'cola', [])])
      expect(bocaDe(uno)).toBeLessThan(columnasDe(uno));
    expect(donde(despues).slice(0, 2)).toEqual([
      [4, 1, 'dentro'],
      [7, 2, 'dentro'],
    ]);
  });
});

describe('lo que se le ha pedido', () => {
  const guion = [mete(4), mete(7), SACA, SACA];

  it('lleva lo hecho con su respuesta, y detrás lo que falta', () => {
    const estado = [0, 1, 2].reduce<Estado>(
      (uno) => motor.reducir(uno, { tipo: 'sigue' }).estado,
      motor.iniciar({ tipo: 'bolsa', candidato: 'cola', guion }),
    );
    expect(encargosDe(estado)).toEqual([
      { orden: 1, que: 'mete', numero: 4, como: 'hecho' },
      { orden: 2, que: 'mete', numero: 7, como: 'hecho' },
      { orden: 3, que: 'saca', numero: 4, como: 'ultimo' },
      { orden: 4, que: 'saca', numero: null, como: 'falta' },
    ]);
  });

  it('de una historia larga se ven unos cuantos, y siempre el último hecho', () => {
    let estado = motor.iniciar({ tipo: 'bolsa', candidato: 'pila', guion: [] });
    for (let i = 0; i < 9; i += 1) {
      const operacion = i % 2 === 0 ? mete(i + 1) : SACA;
      ({ estado } = motor.reducir(estado, { tipo: 'pide', operacion }));
      const vistos = encargosDe(estado);
      expect(vistos.length).toBe(Math.min(i + 1, A_LA_VISTA));
      expect(vistos.filter(({ como }) => como === 'ultimo').map(({ orden }) => orden)).toEqual([i + 1]);
    }
  });
});
