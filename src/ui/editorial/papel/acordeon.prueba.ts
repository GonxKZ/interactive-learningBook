import { describe, expect, it } from 'vitest';
import { desplegar } from './acordeon.ts';

const GRADO = Math.PI / 180;

describe('una tira que se despliega como un mapa', () => {
  it('plegada del todo, los paños están de canto, uno detrás de otro', () => {
    for (const { y, giro } of desplegar([40, 60, 40], 90)) {
      expect(Math.abs(giro)).toBe(90);
      expect(Number.isFinite(y)).toBe(true);
    }
    // El tercero sube lo que miden los dos de arriba.
    expect(desplegar([40, 60, 40], 90)[2]?.y).toBeCloseTo(-100);
  });

  it('abierta, cada paño está donde lo puso la página', () => {
    expect(
      desplegar([40, 60], 0).map(({ y, z, giro }) => [Math.abs(y), Math.abs(z), Math.abs(giro)]),
    ).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ]);
  });

  it('los que miran hacia abajo se quedan en sombra, y abierta la tira está toda a la luz', () => {
    const luces = (angulo: number) => desplegar([40, 60, 40], angulo).map(({ luz }) => luz);
    expect(luces(0)).toEqual([1, 1, 1]);
    const [primera = 0, segunda = 0, tercera = 0] = luces(60);
    expect([primera, tercera]).toEqual([1, 1]);
    expect(segunda).toBeLessThan(1);
    expect(luces(90)[1]).toBeLessThan(segunda);
  });

  it('a medio abrir no se rompe: cada paño empieza donde acaba el de encima', () => {
    const altos = [40, 72, 55, 90, 31];
    for (const angulo of [10, 35, 60, 85]) {
      const panos = desplegar(altos, angulo);
      let sitio = 0;
      const extremos = panos.map(({ y, z, giro }, i) => {
        const alto = altos[i] ?? 0;
        const arriba = { y: sitio + y, z };
        sitio += alto;
        return {
          arriba,
          abajo: { y: arriba.y + alto * Math.cos(giro * GRADO), z: z + alto * Math.sin(giro * GRADO) },
        };
      });
      extremos.slice(1).forEach(({ arriba }, i) => {
        expect(arriba.y).toBeCloseTo(extremos[i]?.abajo.y ?? Number.NaN);
        expect(arriba.z).toBeCloseTo(extremos[i]?.abajo.z ?? Number.NaN);
      });
    }
  });
});
