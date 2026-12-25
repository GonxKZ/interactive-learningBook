import { describe, expect, it } from 'vitest';
import { mesaDeNiveles } from '#dominio/instrumentos/ins-niveles-logicos/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-niveles-logicos/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-niveles-logicos/motor.ts';
import { alcanceDe, comoLlega, EN_CADA_VUELTA, lugarDe, trazaDe } from './recorrido.ts';

const cable = mesaDeNiveles.escenarios[0]?.configuracion;
if (cable === undefined) throw new Error('La mesa se ha quedado sin escenas');

const cruzar = (estado: Estado, tramos: number): Estado =>
  Array.from({ length: tramos }).reduce<Estado>(
    (antes) => motor.reducir(antes, { tipo: 'tramo' }).estado,
    estado,
  );

describe('el cable, doblado para que quepa', () => {
  it('va y vuelve: cada vuelta empieza debajo de donde acaba la anterior', () => {
    const lugares = Array.from({ length: 24 }, (_, i) => lugarDe(i + 1, 24));
    expect(lugares.slice(0, 3)).toEqual([
      { fila: 1, columna: 1, haciaAtras: false, dobla: false },
      { fila: 1, columna: 2, haciaAtras: false, dobla: false },
      { fila: 1, columna: 3, haciaAtras: false, dobla: false },
    ]);
    for (const [i, uno] of lugares.entries()) {
      const siguiente = lugares[i + 1];
      if (siguiente === undefined) continue;
      expect(uno.dobla).toBe(siguiente.fila === uno.fila + 1);
      expect(Math.abs(siguiente.columna - uno.columna)).toBe(uno.dobla ? 0 : 1);
    }
    expect(lugares.at(-1)).toEqual({ fila: 3, columna: EN_CADA_VUELTA, haciaAtras: false, dobla: false });
  });

  it('el último tramo no dobla, aunque acabe la vuelta', () => {
    expect(lugarDe(8, 8).dobla).toBe(false);
    expect(lugarDe(8, 12).dobla).toBe(true);
  });
});

describe('la traza de una cifra', () => {
  it('sube y baja con cada tramo, y con puertas vuelve a su sitio', () => {
    const estado = cruzar(motor.iniciar(cable), 2);
    const [una, otra] = [estado.recorrido[1]?.[0], estado.recorrido[2]?.[0]];
    expect(trazaDe(estado, 0)).toBe(
      `M0 2900L1 ${3300 - (una?.llega ?? 0)}L1 2900L2 ${3300 - (otra?.llega ?? 0)}L2 2900`,
    );
  });

  it('dice hasta dónde la puede mover el tramo siguiente, sin salirse de la alimentación', () => {
    const estado = motor.iniciar(cable);
    expect(alcanceDe(estado, 0)).toEqual({ desde: 0, hasta: 800 });
    expect(alcanceDe(estado, 1)).toEqual({ desde: 2000, hasta: 2800 });
    expect(alcanceDe(cruzar(estado, 24), 0)).toBeNull();
  });
});

describe('lo que se dice del mensaje', () => {
  it('cuenta las cifras que se leen bien', () => {
    const estado = motor.iniciar(cable);
    expect(comoLlega(estado)).toBe('Recién escrito, las 8 bien.');
    expect(comoLlega(cruzar(estado, 1))).toBe('Tras 1 tramo, las 8 bien.');
    const sinPuertas = cruzar(motor.iniciar({ ...cable, puertas: false }), 24);
    expect(comoLlega(sinPuertas)).toBe('Tras 24 tramos, 6 de 8 bien.');
  });
});
