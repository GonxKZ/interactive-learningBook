import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-isa-frente-a-microarquitectura/lamina.ts';
import { CUANTO, montaje, PASOS } from '#contenido/laminas/lam-isa-frente-a-microarquitectura/montaje.ts';
import {
  acabadas,
  casillasEnUso,
  planificar,
  PROGRAMA,
  SENCILLO,
  TRAS,
  ZEN_4,
} from '#contenido/laminas/lam-isa-frente-a-microarquitectura/nucleos.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const solido = (ciclo: number, id: string): Solido | undefined =>
  montaje({ ciclo }).solidos.find((uno) => uno.id === id);
const registros = (ciclo: number, letra: 's' | 'z'): readonly (string | undefined)[] =>
  Array.from(
    { length: 16 },
    (_, cual) => solido(ciclo, `${letra}-registro-${cual}-letrero`)?.impresos?.[1]?.texto,
  );

describe('el programa', () => {
  it('deja lo que dice la ISA', () => {
    const [rax, rcx, rdx] = TRAS.at(-1) ?? [];
    expect([rax, rcx, rdx, TRAS.at(-1)?.[6]]).toEqual([24n, 29n, 16n, 9n]);
  });
  it('cada instrucción cambia el registro que dice que escribe, y ningún otro', () => {
    for (const [cual, { escribe }] of PROGRAMA.entries()) {
      const cambian = (TRAS[cual + 1] ?? []).flatMap((valor, registro) =>
        valor === TRAS[cual]?.[registro] ? [] : [registro],
      );
      expect(cambian).toEqual([escribe]);
    }
  });
});

describe('los dos núcleos', () => {
  it('el sencillo tarda 10 ciclos y Zen 4, 6', () => {
    expect(planificar(SENCILLO).map(({ entra, calcula, acaba }) => [entra, calcula, acaba])).toEqual(
      PROGRAMA.map((_, cual) => [cual + 1, cual + 2, cual + 3]),
    );
    expect(planificar(ZEN_4)).toEqual([
      { entra: 1, calcula: 2, alu: 0, acaba: 3 },
      { entra: 1, calcula: 2, alu: 1, acaba: 3 },
      { entra: 1, calcula: 2, alu: 2, acaba: 3 },
      { entra: 1, calcula: 2, alu: 3, acaba: 3 },
      { entra: 2, calcula: 3, alu: 0, acaba: 4 },
      { entra: 2, calcula: 3, alu: 1, acaba: 4 },
      { entra: 2, calcula: 4, alu: 0, acaba: 5 },
      { entra: 2, calcula: 5, alu: 0, acaba: 6 },
    ]);
    expect(acabadas(planificar(SENCILLO), 6)).toBe(4);
  });
  it.each([
    [SENCILLO, [16, 16, 16, 16]],
    [ZEN_4, [16, 20, 24, 16]],
  ])('ocupan las casillas que cuenta la lámina', (nucleo, cuantas) => {
    const viajes = planificar(nucleo);
    expect([0, 1, 2, 6].map((ciclo) => casillasEnUso(nucleo, viajes, ciclo).size)).toEqual(cuantas);
  });
  it('en Zen 4, rax acaba en otra casilla', () => {
    const enUso = casillasEnUso(ZEN_4, planificar(ZEN_4), 6);
    expect(enUso.has(0)).toBe(false);
    expect(enUso.has(16 + 6)).toBe(true);
  });
  it('al terminar, cuatro casillas son otras y las demás son las del principio', () => {
    const nuevas = [...casillasEnUso(ZEN_4, planificar(ZEN_4), 6)].filter((casilla) => casilla >= 16);
    expect(nuevas).toHaveLength(4);
    const texto = lamina.recorridos.find(({ id }) => id === 'muchas-casillas')?.pasos.at(-1)?.texto;
    expect(texto).toContain('Cuatro son otras');
  });
});

describe('la lámina', () => {
  it('los registros dan los números a las AGU, y no al revés', () => {
    const conAgus = lamina.relaciones.filter(({ desde, hacia }) => [desde, hacia].includes('z-agus'));
    expect(conAgus.map(({ tipo, desde, hacia }) => [tipo, desde, hacia])).toEqual([
      ['alimenta', 'z-registros', 'z-agus'],
    ]);
  });
});

describe('el montaje', () => {
  it('tiene algún sólido de cada pieza de la lámina y ninguno de otra', () => {
    expect(new Set(montaje({ ciclo: 0 }).solidos.map(({ pieza }) => pieza))).toEqual(
      new Set(lamina.piezas.map(({ id }) => id)),
    );
  });
  it('conserva los mismos sólidos en todos los ciclos, sin repetir nombres', () => {
    const ids = (ciclo: number): readonly string[] => montaje({ ciclo }).solidos.map(({ id }) => id);
    expect(new Set(ids(0)).size).toBe(ids(0).length);
    for (let ciclo = 1; ciclo <= 11; ciclo += 1) expect(ids(ciclo)).toEqual(ids(0));
  });
  it('al final los dos enseñan los mismos registros, y a mitad no', () => {
    expect(registros(10, 's')).toEqual(registros(10, 'z'));
    expect(registros(10, 's').slice(0, 3)).toEqual(['24', '29', '16']);
    expect(registros(5, 's')).not.toEqual(registros(5, 'z'));
  });
  it('las casillas y los puestos están contados', () => {
    const cuantos = ([a, b]: readonly [number, number]): number => a * b;
    expect(Object.values(CUANTO).map(cuantos)).toEqual([224, 320, 6912]);
    expect(solido(2, 'z-casillas')?.copias?.luces?.filter((luz) => luz > 0)).toHaveLength(24);
    expect(solido(2, 'z-casillas')?.copias?.edicion).not.toBe(solido(3, 'z-casillas')?.copias?.edicion);
  });
  it('en cada ciclo, ninguna ficha pisa a otra', () => {
    for (let ciclo = 0; ciclo <= 11; ciclo += 1) {
      const sitios = montaje({ ciclo })
        .solidos.filter(({ id }) => id.includes('-ficha-'))
        .map(({ en }) => en.join());
      expect(new Set(sitios).size).toBe(16);
    }
  });
  it('en el ciclo 2 trabajan las cuatro ALU de Zen 4 y la del sencillo', () => {
    const luz = (id: string): number | undefined => solido(2, id)?.luz;
    expect([0, 1, 2, 3].map((cual) => luz(`z-alu-${cual}`))).toEqual([1, 1, 1, 1]);
    expect(luz('s-alu-0')).toBe(1);
    expect(solido(4, 'z-alu-1')?.luz).toBe(0);
  });
  it('hay un estado por cada paso de cada recorrido', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, estados]) => [id, estados.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });
});
