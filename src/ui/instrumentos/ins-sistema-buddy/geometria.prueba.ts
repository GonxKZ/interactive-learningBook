import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bloque } from '#dominio/instrumentos/ins-sistema-buddy/buddy.ts';
import { mesaDelBuddy } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import { idDeBloque } from '#dominio/instrumentos/ins-sistema-buddy/palabras.ts';
import {
  DE_UNA_VEZ,
  EN_DOS,
  arcoEntre,
  cuentaDe,
  deQuien,
  enBinario,
  esperasDe,
  huecosDe,
  lienzoDe,
  rayaEn,
  reglaDe,
  usado,
} from './geometria.ts';

const { motor } = mesaDelBuddy;

const pide = (kib: number): Accion => ({ tipo: 'pedir', kib });
const libera = (letra: string): Accion => ({ tipo: 'liberar', letra });

/** El terreno después de unos encargos, cada uno hasta que no queda nada a medias. */
function tras(lleno: boolean, ...acciones: readonly Accion[]) {
  let estado = motor.iniciar({ lleno, guion: [] });
  for (const accion of acciones) {
    ({ estado } = motor.reducir(estado, accion));
    while (estado.tarea !== null) ({ estado } = motor.reducir(estado, { tipo: 'seguir' }));
  }
  return estado;
}

const hueco = (inicio: number, orden: number): Bloque => ({ inicio, orden, dueno: null });

/** Los puntos de un camino, sin los que solo tiran de la curva. */
function extremosDe(camino: string) {
  const [curva = ''] = camino.split(/(?<=\d)M/u);
  const numeros = Array.from(curva.matchAll(/-?[\d.]+/gu), ([numero]) => Number(numero));
  return { sale: numeros.slice(0, 2), llega: numeros.slice(-2) };
}

describe('los arcos', () => {
  it('salen del centro de un hueco y llegan encima del que lo hace esperar', () => {
    const { sale, llega } = extremosDe(arcoEntre(hueco(2, 1), hueco(0, 1), DE_UNA_VEZ));
    expect(sale).toEqual([3, 2]);
    expect(llega[0]).toBeGreaterThan(0);
    expect(llega[0]).toBeLessThan(2);
    expect(llega[1]).toBe(2);
  });

  it('los que vienen de más lejos llegan por fuera y suben más', () => {
    const [cerca, lejos] = [hueco(1, 0), hueco(2, 1)].map((espera) =>
      arcoEntre(espera, hueco(0, 0), DE_UNA_VEZ),
    );
    const llegaEn = (camino = ''): number => extremosDe(camino).llega[0] ?? 0;
    const asaDe = (camino = ''): number => Number(/C[\d.]+ (-?[\d.]+)/u.exec(camino)?.[1]);
    expect(llegaEn(lejos)).toBeLessThan(llegaEn(cerca));
    expect(asaDe(lejos)).toBeLessThan(asaDe(cerca));
  });

  it('con la tira en dos renglones, el de la mitad baja o sube de uno a otro', () => {
    const arriba = extremosDe(arcoEntre(hueco(8, 3), hueco(0, 3), EN_DOS));
    expect([arriba.sale[1], arriba.llega[1]]).toEqual([5, 3]);
    const abajo = extremosDe(arcoEntre(hueco(0, 3), hueco(8, 3), EN_DOS));
    expect([abajo.sale[1], abajo.llega[1]]).toEqual([3, 5]);
  });

  it('al pasar de un renglón a otro no pisan ningún número de la regla', () => {
    for (const [inicio, orden] of [
      [0, 0],
      [1, 0],
      [4, 0],
      [0, 1],
      [2, 1],
      [0, 2],
      [0, 3],
    ] as const) {
      const [x = 0] = extremosDe(arcoEntre(hueco(8, 3), hueco(inicio, orden), EN_DOS)).llega;
      expect(x % 2).toBeGreaterThan(0.6);
      expect(x).toBeGreaterThan(inicio);
      expect(x).toBeLessThan(inicio + 2 ** orden);
    }
  });

  it('nunca se salen del lienzo por los lados', () => {
    const estados = fc
      .array(
        fc.oneof(fc.integer({ min: 1, max: 64 }), fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h')),
        { maxLength: 10 },
      )
      .map((encargos) =>
        tras(false, ...encargos.map((uno) => (typeof uno === 'number' ? pide(uno) : libera(uno)))),
      );
    fc.assert(
      fc.property(estados, fc.constantFrom(DE_UNA_VEZ, EN_DOS), (estado, tirada) => {
        const hacia = (bloque: Bloque) => motor.examinar(estado, idDeBloque(bloque))?.relaciones[0]?.hacia;
        for (const { espera, esperado } of esperasDe(estado.bloques, hacia)) {
          const { sale, llega } = extremosDe(arcoEntre(espera, esperado, tirada));
          for (const [x = -1, y = -1] of [sale, llega]) {
            expect(x).toBeGreaterThan(0);
            expect(x).toBeLessThan(tirada.porRenglon);
            expect(y).toBeGreaterThan(0);
          }
        }
      }),
      { numRuns: 60 },
    );
  });
});

describe('quién espera a quién', () => {
  const esperas = (estado: ReturnType<typeof tras>) =>
    esperasDe(
      estado.bloques,
      (bloque) => motor.examinar(estado, idDeBloque(bloque))?.relaciones[0]?.hacia,
    ).map(({ espera, esperado }) => [espera.inicio, esperado.inicio]);

  it('dos vecinos que no son pareja no se esperan', () => {
    expect(esperas(tras(true, libera('b'), libera('c')))).toEqual([
      [1, 0],
      [2, 3],
    ]);
  });

  it('todos los cortes esperan al único bloque ocupado', () => {
    expect(esperas(tras(false, pide(5)))).toEqual([
      [2, 0],
      [4, 0],
      [8, 0],
    ]);
  });

  it('dos parejas libres se unen con una sola flecha, que sale de la segunda', () => {
    const partido = motor.reducir(motor.reducir(tras(false), pide(5)).estado, { tipo: 'seguir' }).estado;
    expect(esperas(partido)).toEqual([[8, 0]]);
  });
});

describe('la regla', () => {
  it('la raya más larga es la del primer corte', () => {
    expect([0, 1, 2, 4, 6, 8, 12, 16].map(rayaEn)).toEqual([4, 0, 1, 2, 1, 3, 2, 4]);
  });

  it('hay una raya en cada página, también donde la tira pasa de renglón', () => {
    const rayas = (camino: string): number => camino.match(/M/gu)?.length ?? 0;
    expect(rayas(reglaDe(DE_UNA_VEZ))).toBe(17);
    expect(rayas(reglaDe(EN_DOS))).toBe(18);
    expect(reglaDe(EN_DOS)).toContain('M0 7V');
  });

  it('el lienzo mide lo mismo que la tira', () => {
    expect(lienzoDe(DE_UNA_VEZ)).toBe('0 0 16 5');
    expect(lienzoDe(EN_DOS)).toBe('0 0 8 8');
  });
});

describe('la cuenta de la pareja', () => {
  it('las dos direcciones solo se distinguen en el bit que vale lo que mide el bloque', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 3 }), fc.nat({ max: 15 }), (orden, lugar) => {
        const inicio = lugar - (lugar % 2 ** orden);
        const cuenta = cuentaDe(hueco(inicio, orden));
        if (cuenta === null) throw new Error('tiene pareja');
        const [una, otra] = [enBinario(cuenta.empieza), enBinario(cuenta.suya)];
        const distintos = Array.from({ length: una.length }, (_, cual) => cual).filter(
          (cual) => una[cual] !== otra[cual],
        );
        expect(distintos).toEqual([cuenta.cambia]);
        expect(enBinario(cuenta.mide)[cuenta.cambia]).toBe('1');
      }),
    );
  });

  it('el terreno entero no tiene', () => {
    expect(cuentaDe(hueco(0, 4))).toBeNull();
  });

  it('se hace del bloque que se mira y, si no, del último que ha cambiado', () => {
    const antes = tras(true);
    const { estado, sucesos } = motor.reducir(antes, libera('c'));
    expect(deQuien(estado, sucesos, estado.bloques[5])?.inicio).toBe(5);
    expect(deQuien(estado, sucesos, undefined)?.inicio).toBe(2);
    expect(deQuien(antes, [], undefined)?.inicio).toBe(0);
    const aMedias = motor.reducir(estado, libera('d'));
    expect(deQuien(aMedias.estado, [], undefined)?.inicio).toBe(3);
  });
});

describe('los bloques y las listas', () => {
  it('se ve qué parte usa su dueño', () => {
    const [primero = hueco(0, 0), segundo = hueco(0, 0)] = tras(false, pide(5)).bloques;
    expect(usado(primero)).toBe(62.5);
    expect(usado(segundo)).toBe(0);
  });

  it('en cada lista, dónde empieza cada hueco de su tamaño', () => {
    const { bloques } = tras(false, pide(5));
    expect([0, 1, 2, 3, 4].map((orden) => huecosDe(bloques, orden))).toEqual([[], [8], [16], [32], []]);
  });
});
