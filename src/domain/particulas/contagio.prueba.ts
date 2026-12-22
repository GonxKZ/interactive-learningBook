import { describe, expect, it } from 'vitest';
import { avanzarBufer, copiarBufer, crearBufer, escribirParticula, leerParticula, sitioDe } from './bufer.ts';
import { cambiarBit } from './binario32.ts';
import { comparar } from './contagio.ts';
import { crearEstadoInicial } from './modelo.ts';

const caja = () => crearBufer(crearEstadoInicial(64, 2026));
/** El número de al lado: solo cambia el último bit. */
const elDeAlLado = (valor: number): number => {
  const nuevo = cambiarBit(valor, 0);
  if (typeof nuevo === 'string') throw new Error(`${valor} se queda en ${nuevo}`);
  return nuevo;
};

describe('comparar dos cajas', () => {
  it('una copia no tiene nada distinto', () => {
    const { distinta, cuantas, separacion } = comparar(caja(), caja());
    expect([...distinta]).toEqual(Array.from({ length: 64 }, () => 0));
    expect(cuantas).toBe(0);
    expect(separacion).toBe(0);
  });

  it.each(['x', 'y', 'vx', 'vy'] as const)('ve el último bit de %s de una sola partícula', (campo) => {
    const tocada = caja();
    const antes = leerParticula(tocada, 20);
    escribirParticula(tocada, 20, { ...antes, [campo]: elDeAlLado(antes[campo]) });
    const { distinta, cuantas } = comparar(tocada, caja());
    expect(cuantas).toBe(1);
    expect(distinta[20]).toBe(1);
  });

  it('mide lo que se ha apartado la que más', () => {
    const tocada = caja();
    const antes = leerParticula(tocada, 20);
    escribirParticula(tocada, 20, { ...antes, x: antes.x + 3, y: antes.y - 4 });
    const otra = leerParticula(tocada, 21);
    escribirParticula(tocada, 21, { ...otra, x: otra.x + 1 });
    expect(comparar(tocada, caja()).separacion).toBeCloseTo(5, 5);
  });

  it('compara cada partícula consigo misma aunque las dos cajas la tengan en sitios distintos', () => {
    const ordenada = caja();
    avanzarBufer(ordenada);
    const otra = copiarBufer(ordenada);
    // Se intercambian los sitios 5 y 6, con su identificador.
    for (const columna of [otra.campos.id, otra.campos.x, otra.campos.y, otra.campos.vx, otra.campos.vy]) {
      const [quinta, sexta] = [columna.getUint32(20), columna.getUint32(24)];
      columna.setUint32(20, sexta);
      columna.setUint32(24, quinta);
    }
    expect(comparar(otra, ordenada).cuantas).toBe(0);
  });

  it('un bit cambiado llega a las vecinas en el paso siguiente', () => {
    const [tocada, sinTocar] = [caja(), caja()];
    const sitio = sitioDe(tocada, 37);
    const antes = leerParticula(tocada, sitio);
    escribirParticula(tocada, sitio, { ...antes, x: elDeAlLado(antes.x) });
    const cuantas = [0, 1, 2, 3].map(() => {
      const ahora = comparar(tocada, sinTocar).cuantas;
      avanzarBufer(tocada);
      avanzarBufer(sinTocar);
      return ahora;
    });
    expect(cuantas[0]).toBe(1);
    expect(cuantas[1]).toBeGreaterThan(1);
  });
});
