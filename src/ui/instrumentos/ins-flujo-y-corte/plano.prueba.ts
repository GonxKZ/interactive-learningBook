import { describe, expect, it } from 'vitest';
import { comoCruza } from '#dominio/instrumentos/ins-flujo-y-corte/flujo.ts';
import { mesaDelFlujo } from '#dominio/instrumentos/ins-flujo-y-corte/instrumento.ts';
import { conAgua } from '#dominio/instrumentos/ins-flujo-y-corte/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-flujo-y-corte/motor.ts';
import { CABEN_EN_EL_AGUA, cabenEnLaMala, redDe } from '#dominio/instrumentos/ins-flujo-y-corte/red.ts';
import type { IdRed } from '#dominio/instrumentos/ins-flujo-y-corte/red.ts';
import { ALTO, ANCHO, CORTES, curva, entre, recta, sitioDe, tubosDe } from './plano.ts';
import type { Punto } from './plano.ts';

const CABEN: Readonly<Record<IdRed, readonly number[]>> = {
  agua: CABEN_EN_EL_AGUA,
  mala: cabenEnLaMala(5, 1),
};
const VACIOS = (red: IdRed): readonly number[] => CABEN[red].map(() => 0);

describe.each(['agua', 'mala'] as const)('la red %s', (red) => {
  it('todo cae dentro del dibujo, y el origen está encima', () => {
    const { nudos } = redDe(red);
    for (const nudo of nudos) {
      const { x, y } = sitioDe(red, nudo);
      expect([x > 1 && x < ANCHO - 1, y > 0.5 && y < ALTO[red] - 0.5]).toEqual([true, true]);
    }
    const alturas = nudos.map((nudo) => sitioDe(red, nudo).y);
    expect(alturas).toEqual(alturas.toSorted((una, otra) => una - otra));
  });

  it('lo que pone en los tubos no se pisa, ni pisa a los nudos', () => {
    // En casillas de 27 píxeles, una placa mide 37 por 24 y un nudo, 54 por 34. Con su dibujo, 47 de alto.
    const cajas = [
      ...tubosDe(red, CABEN[red], VACIOS(red)).map(({ rotulo }) => ({ ...rotulo, ancho: 1.4, alto: 0.95 })),
      ...redDe(red).nudos.map((nudo, i, todos) => ({
        ...sitioDe(red, nudo),
        ancho: 2,
        alto: red === 'agua' && (i === 0 || i === todos.length - 1) ? 1.75 : 1.26,
      })),
    ];
    for (const [i, una] of cajas.entries()) {
      for (const otra of cajas.slice(i + 1)) {
        const libres =
          Math.abs(una.x - otra.x) >= (una.ancho + otra.ancho) / 2 ||
          Math.abs(una.y - otra.y) >= (una.alto + otra.alto) / 2;
        expect(libres, `${JSON.stringify(una)} y ${JSON.stringify(otra)}`).toBe(true);
      }
    }
  });

  it('lo que lleva un tubo está más cerca del suyo que de los demás', () => {
    const tubos = tubosDe(red, CABEN[red], VACIOS(red));
    for (const { id, rotulo } of tubos) {
      const lejos = tubos.map(({ de, a }) => {
        const largo = (a.x - de.x) ** 2 + (a.y - de.y) ** 2;
        const parte = ((rotulo.x - de.x) * (a.x - de.x) + (rotulo.y - de.y) * (a.y - de.y)) / largo;
        const { x, y } = entre(de, a, Math.min(1, Math.max(0, parte)));
        return Math.hypot(rotulo.x - x, rotulo.y - y);
      });
      expect(lejos.indexOf(Math.min(...lejos)), `tubo ${id}`).toBe(id);
      expect(Math.min(...lejos)).toBeLessThan(1.3);
    }
  });

  it('la raya del corte cruza los tubos que cruza el corte, y ninguno más', () => {
    const { motor } = mesaDelFlujo;
    let estado: Estado = motor.iniciar({ red, caben: CABEN[red], elige: 'el-mas-corto' });
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, accion));
    }
    const lado = estado.lado ?? [];
    const giro = (a: Punto, b: Punto, c: Punto): number =>
      Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    const cortan = (a: Punto, b: Punto, c: Punto, d: Punto): boolean =>
      giro(a, b, c) !== giro(a, b, d) && giro(c, d, a) !== giro(c, d, b);
    // Corridos una pizca, para que ningún punto de la raya caiga justo en un tubo y cuente dos veces.
    const puntos = CORTES[red].map(({ x, y }) => ({ x: x + 0.0007, y: y + 0.0011 }));
    for (const { id, de, a } of tubosDe(red, CABEN[red], VACIOS(red))) {
      const veces = puntos.slice(1).filter((punto, i) => cortan(puntos[i] ?? punto, punto, de, a)).length;
      expect(veces, `tubo ${id}`).toBe(comoCruza(conAgua(estado), id, lado) === null ? 0 : 1);
    }
  });
});

describe('los tubos', () => {
  it('son tan anchos como lo que cabe, y el agua, como lo que lleva', () => {
    const [arco, canal] = tubosDe('agua', CABEN_EN_EL_AGUA, [4, 1, 0, 0, 0, 0, 0, 0]);
    expect(arco).toMatchObject({ ancho: 0.62, agua: 0.62, desde: 'nudo-presa', hacia: 'nudo-arco' });
    expect(canal).toMatchObject({ ancho: 0.465, agua: 0.155 });
    // Por muy poco que quepa se ve.
    expect(tubosDe('mala', cabenEnLaMala(50, 1), [0, 0, 0, 0, 0])[2]?.ancho).toBe(0.13);
  });

  it('una recta, un punto en medio y una curva que pasa por todos', () => {
    const [de, a] = [
      { x: 0, y: 0 },
      { x: 4, y: 2 },
    ];
    expect(recta({ de, a })).toBe('M0 0L4 2');
    expect(entre(de, a, 0.25)).toEqual({ x: 1, y: 0.5 });
    expect(curva([de, a])).toBe('M0 0C0.667 0.333 3.333 1.667 4 2');
  });
});
