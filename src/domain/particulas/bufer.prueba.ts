import { describe, expect, it } from 'vitest';
import {
  avanzarBufer,
  avanzarContraTodas,
  copiarBufer,
  crearBufer,
  escribirParticula,
  huellaTras,
  leerParticula,
  particulasDelBufer,
  repartir,
  sitioDe,
} from './bufer.ts';
import { avanzarPasos, crearEstadoInicial, huellaCanonico } from './modelo.ts';

describe('el modelo sobre memoria plana', () => {
  it('copia la caja tal como está, también a mitad de camino', () => {
    const caja = avanzarPasos(crearEstadoInicial(40, 7), 3);
    const bufer = crearBufer(caja);
    expect(particulasDelBufer(bufer)).toEqual(caja.particulas);
    expect(bufer).toMatchObject({ cuantas: 40, semilla: 7, paso: 3, lado: caja.lado, celdasPorLado: 3 });
  });

  // Las huellas las escribió ejemplos/particulas/modelo/particulas.c.
  it.each([
    [1, 10, 2026, '07b1d332a2fe27377236426693c78d7a4d7824f56278ec6002997c9946f9ee7b'],
    [4096, 100, 2026, 'a9045e7c602e54024c5229d7d4fa7b1d3642f290700b121ddb4d8e64fb687472'],
  ])('%i partículas y %i pasos con la semilla %i dan la huella de C', (cuantas, pasos, semilla, huella) => {
    expect(huellaTras(cuantas, pasos, semilla)).toBe(huella);
  });

  it('no admite un número de pasos negativo', () => {
    expect(() => huellaTras(4, -1, 0)).toThrow(RangeError);
  });

  it('sin rejilla da la huella de P0, y nadie cambia de sitio', () => {
    // La escribió ejemplos/particulas/cpu/p0.cpp.
    const bufer = crearBufer(crearEstadoInicial(64, 2026));
    for (let k = 0; k < 20; k += 1) avanzarContraTodas(bufer);
    const particulas = particulasDelBufer(bufer);
    expect(huellaCanonico(particulas)).toBe(
      '6f7cfc33cfd4b5e82e4ec0ab63440c747aaa579d02c2106fce803ab4664cc4b4',
    );
    expect(bufer.paso).toBe(20);
    expect(particulas.map(({ id }) => id)).toEqual(Array.from({ length: 64 }, (_, k) => k));
  });

  it('repartir después de cada paso no cambia ningún bit', () => {
    const [una, otra] = [40, 40].map((cuantas) => crearBufer(crearEstadoInicial(cuantas, 7)));
    if (una === undefined || otra === undefined) throw new Error('faltan cajas');
    for (let k = 0; k < 30; k += 1) {
      avanzarBufer(una);
      avanzarBufer(otra);
      repartir(otra);
    }
    avanzarBufer(una);
    avanzarBufer(otra);
    expect(particulasDelBufer(otra)).toEqual(particulasDelBufer(una));
  });

  it('una copia sigue por su cuenta, desde el mismo paso y con los mismos bits', () => {
    const bufer = crearBufer(crearEstadoInicial(40, 7));
    avanzarBufer(bufer);
    const copia = copiarBufer(bufer);
    const antes = particulasDelBufer(bufer);
    avanzarBufer(copia);
    expect(bufer.paso).toBe(1);
    expect(copia.paso).toBe(2);
    expect(particulasDelBufer(bufer)).toEqual(antes);
    avanzarBufer(bufer);
    expect(particulasDelBufer(copia)).toEqual(particulasDelBufer(bufer));
  });

  it('mover una partícula no toca su identificador ni a las demás', () => {
    const bufer = crearBufer(crearEstadoInicial(40, 7));
    const antes = particulasDelBufer(bufer);
    escribirParticula(bufer, 12, { x: 1.5, y: 2.5, vx: -3, vy: 4 });
    expect(leerParticula(bufer, 12)).toEqual({ id: 12, x: 1.5, y: 2.5, vx: -3, vy: 4 });
    expect(particulasDelBufer(bufer).toSpliced(12, 1)).toEqual(antes.toSpliced(12, 1));
  });

  it('un NaN se queda en la partícula que lo tiene, como en C', () => {
    const bufer = crearBufer(crearEstadoInicial(100, 2026));
    escribirParticula(bufer, 2, { ...leerParticula(bufer, 2), x: NaN });
    for (let paso = 0; paso < 5; paso += 1) avanzarBufer(bufer);
    const conNaN = particulasDelBufer(bufer).filter(({ x, y, vx, vy }) => Number.isNaN(x + y + vx + vy));
    expect(conNaN.map(({ id }) => id)).toEqual([2]);
  });

  it('encuentra a cada una por su identificador, y se queja si no está', () => {
    const bufer = crearBufer(crearEstadoInicial(40, 7));
    avanzarBufer(bufer);
    for (const [sitio, { id }] of particulasDelBufer(bufer).entries()) expect(sitioDe(bufer, id)).toBe(sitio);
    expect(() => sitioDe(bufer, 40)).toThrow('No hay ninguna partícula 40 en una caja de 40');
  });
});
