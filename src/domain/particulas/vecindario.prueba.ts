import { describe, expect, it } from 'vitest';
import {
  avanzarBufer,
  crearBufer,
  escribirParticula,
  particulasDelBufer,
  repartir,
  sitioDe,
} from './bufer.ts';
import { calcularFuerzas, celdaDe, crearEstadoInicial, ordenarPorCeldas } from './modelo.ts';
import { comparacionesPorPaso, vecindarioDe } from './vecindario.ts';

const caja = (cuantas: number) => {
  const bufer = crearBufer(crearEstadoInicial(cuantas, 2026));
  repartir(bufer);
  return bufer;
};

describe('a quién mira una partícula', () => {
  it('con rejilla, a las de su celda y las de alrededor, por orden de celda', () => {
    const { centro, celda, celdas, vecinas } = vecindarioDe(caja(64), 0, true);
    // Con 64 partículas la caja tiene cuatro celdas por lado, y la primera está en una esquina.
    expect(celda).toBe(0);
    expect(celdas).toEqual([0, 1, 4, 5]);
    expect(centro.sitio).toBe(0);
    const sitios = vecinas.map(({ sitio }) => sitio);
    expect(sitios).toEqual(sitios.toSorted((a, b) => a - b));
    expect(sitios).toContain(0);
  });

  it('sin rejilla, a todas', () => {
    const { celdas, vecinas } = vecindarioDe(caja(64), 10, false);
    expect(celdas).toEqual([]);
    expect(vecinas.map(({ sitio }) => sitio)).toEqual(Array.from({ length: 64 }, (_, k) => k));
  });

  it('no se empuja a sí misma', () => {
    const { vecinas } = vecindarioDe(caja(64), 10, true);
    expect(vecinas.find(({ sitio }) => sitio === 10)?.empuje).toBeNull();
  });

  it('cuenta cuántas hay en su celda', () => {
    const bufer = caja(64);
    const celdas = particulasDelBufer(bufer).map(({ x, y }) => celdaDe(x, y, bufer.celdasPorLado));
    for (const [sitio, suya] of celdas.entries()) {
      expect(vecindarioDe(bufer, sitio, true).enSuCelda).toBe(celdas.filter((c) => c === suya).length);
    }
  });

  it('sabe en qué sitio quedará al ordenarlas, y dónde empieza su celda', () => {
    const sinOrdenar = crearBufer(crearEstadoInicial(200, 7));
    const ordenada = crearBufer(crearEstadoInicial(200, 7));
    repartir(ordenada);
    for (const [sitio, { id }] of particulasDelBufer(sinOrdenar).entries()) {
      const { celda, primerSitio, sitioAlOrdenar } = vecindarioDe(sinOrdenar, sitio, true);
      expect(sitioAlOrdenar).toBe(sitioDe(ordenada, id));
      expect(primerSitio).toBe(ordenada.inicio.getUint32(4 * celda, true));
    }
  });

  it('los empujes suman, bit a bit, la fuerza del modelo', () => {
    const estado = crearEstadoInicial(200, 7);
    const fuerzas = calcularFuerzas(ordenarPorCeldas(estado.particulas, estado.celdasPorLado));
    const bufer = crearBufer(estado);
    repartir(bufer);
    for (const { sobre, fx, fy } of fuerzas) {
      expect(vecindarioDe(bufer, sitioDe(bufer, sobre.id), true).total).toEqual({ fx, fy });
    }
  });

  it('una sola no tiene a nadie', () => {
    const { vecinas, enSuCelda, total } = vecindarioDe(caja(1), 0, true);
    expect(vecinas).toHaveLength(1);
    expect(enSuCelda).toBe(1);
    expect(total).toEqual({ fx: 0, fy: 0 });
  });

  it('la celda sale de donde está ahora, aunque no se haya vuelto a repartir', () => {
    const bufer = caja(64);
    escribirParticula(bufer, 0, { x: 3.5, y: 3.5, vx: 0, vy: 0 });
    expect(vecindarioDe(bufer, 0, true).celda).toBe(15);
  });
});

describe('cuántas comparaciones hace un paso', () => {
  it('sin rejilla, cada una con todas las demás', () => {
    expect(comparacionesPorPaso(caja(64), false)).toBe(64 * 63);
    expect(comparacionesPorPaso(caja(1), false)).toBe(0);
  });

  it('con rejilla, lo que mira cada una menos ella misma', () => {
    const bufer = caja(100);
    for (let k = 0; k < 10; k += 1) avanzarBufer(bufer);
    const una = (_: unknown, sitio: number): number => vecindarioDe(bufer, sitio, true).vecinas.length - 1;
    const todas = Array.from({ length: 100 }, una).reduce((a, b) => a + b, 0);
    expect(comparacionesPorPaso(bufer, true)).toBe(todas);
  });
});
