import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  DIRECCIONES,
  ESPACIO,
  KIB,
  MEMORIA,
  PAGINA,
  trozosDe,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import type { Zona } from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import {
  abreviar,
  direccionDelPaso,
  enLaTira,
  PAPELES,
  PARTE_SUYA,
  PASOS_DE_LA_TIRA,
  pasoDeLaDireccion,
  partir,
  RENGLON,
  renglonesDe,
  usadasDe,
  usadasDeLaPagina,
  usadoEn,
} from './geometria.ts';

const EDITOR = { id: 'editor', codigo: 10, monton: 6, pila: 3 } as const;
const papel = fc.constantFrom(...PAPELES);
const trozo = fc
  .tuple(fc.integer({ min: 0, max: MEMORIA / KIB - 1 }), fc.integer({ min: 1, max: 48 }))
  .map(([desde, mide]) => ({ desde: desde * KIB, hasta: Math.min(MEMORIA, (desde + mide) * KIB) }));

describe('la RAM por renglones', () => {
  it('entera, son cuatro renglones de 64 KiB u ocho de 32', () => {
    expect(PAPELES.map(renglonesDe)).toEqual([4, 8]);
  });

  it('un programa de 48 KiB que empieza en 64 cabe en un renglón ancho y se parte en el estrecho', () => {
    const suyo = { desde: 64 * KIB, hasta: 112 * KIB };
    expect(partir(suyo, 'ancho')).toEqual([
      { renglon: 1, desde: 0, hasta: 0.75, viene: false, sigue: false },
    ]);
    expect(partir(suyo, 'estrecho')).toEqual([
      { renglon: 2, desde: 0, hasta: 1, viene: false, sigue: true },
      { renglon: 3, desde: 0, hasta: 0.5, viene: true, sigue: false },
    ]);
  });

  test.prop([trozo, papel])('los pedazos no se pisan, no dejan nada fuera y no se salen', (suyo, en) => {
    const pedazos = partir(suyo, en);
    const bytes = pedazos.map(({ renglon, desde, hasta }) => [
      (renglon + desde) * RENGLON[en],
      (renglon + hasta) * RENGLON[en],
    ]);
    expect(bytes[0]?.[0]).toBe(suyo.desde);
    expect(bytes.at(-1)?.[1]).toBe(suyo.hasta);
    for (const [lugar, { renglon, desde, hasta, viene, sigue }] of pedazos.entries()) {
      expect(renglon).toBeLessThan(renglonesDe(en));
      expect(desde).toBeGreaterThanOrEqual(0);
      expect(hasta).toBeLessThanOrEqual(1);
      expect(hasta).toBeGreaterThan(desde);
      expect(viene).toBe(lugar > 0);
      expect(sigue).toBe(lugar < pedazos.length - 1);
      if (sigue) expect(bytes[lugar]?.[1]).toBe(bytes[lugar + 1]?.[0]);
    }
  });
});

describe('lo que se usa de lo reservado', () => {
  const espacio: Zona = {
    programa: 'editor',
    tramo: 'espacio',
    pagina: null,
    tamano: 48 * KIB,
    usados: 19 * KIB,
    base: 64 * KIB,
  };

  it('en el espacio entero, el código, el montón y la pila, con huecos entre ellos', () => {
    expect(usadasDe(espacio, EDITOR).map(({ desde, hasta }) => [desde / KIB, hasta / KIB])).toEqual([
      [64, 74],
      [80, 86],
      [109, 112],
    ]);
  });

  test.prop([papel, fc.integer({ min: 64, max: 208 })])(
    'sumado por pedazos, da lo mismo que usa el programa',
    (en, base) => {
      const zona = { ...espacio, base: base * KIB };
      const usadas = usadasDe(zona, EDITOR);
      const suma = partir({ desde: zona.base, hasta: zona.base + zona.tamano }, en)
        .flatMap((pedazo) => {
          const mide = (pedazo.hasta - pedazo.desde) * RENGLON[en];
          return usadoEn(pedazo, usadas, en).map(({ desde, hasta }) => (hasta - desde) * mide);
        })
        .reduce((total, una) => total + una, 0);
      expect(suma).toBeCloseTo(zona.usados, 3);
    },
  );

  it('la página en la que empieza la pila está vacía por delante, y la del montón, por detrás', () => {
    const paginas = trozosDe('paginas', EDITOR)
      .flatMap((una) => ('tamano' in una ? [una] : una))
      .map((una) => ({ ...una, base: 0 }));
    const usada = (pagina: number): readonly number[] => {
      const zona = paginas.find((una) => una.pagina === pagina);
      if (zona === undefined) return [];
      const { desde, hasta } = usadasDeLaPagina(zona, EDITOR, pagina, PAGINA);
      return [desde / KIB, hasta / KIB];
    };
    expect(usada(0)).toEqual([0, 4]);
    expect(usada(2)).toEqual([0, 2]);
    expect(usada(5)).toEqual([0, 2]);
    expect(usada(11)).toEqual([1, 4]);
  });
});

it('cada nombre se acorta hasta donde se distingue de los demás', () => {
  const todos = ['correo', 'compilador', 'juego', 'editor'];
  expect(todos.map((uno) => abreviar(todos, uno))).toEqual(['cor', 'com', 'ju', 'ed']);
  expect(abreviar(['reloj', 'relojero'], 'reloj')).toBe('reloj');
});

describe('la tira de lo que ve un programa', () => {
  it('acaba lo suyo donde acaban sus 48 KiB, y deja un poco para lo que ya no lo es', () => {
    expect(enLaTira(0)).toBe(0);
    expect(enLaTira(ESPACIO)).toBe(PARTE_SUYA);
    expect(PARTE_SUYA).toBeGreaterThan(0.88);
    expect(PARTE_SUYA).toBeLessThan(0.92);
    expect(enLaTira(DIRECCIONES - 1)).toBeLessThanOrEqual(1);
  });

  test.prop([fc.integer({ min: 0, max: PASOS_DE_LA_TIRA })])(
    'cada paso del mando es una dirección que existe',
    (paso) => {
      const direccion = direccionDelPaso(paso);
      expect(direccion).toBeLessThan(DIRECCIONES);
      expect(pasoDeLaDireccion(direccion)).toBe(paso);
      if (paso > 0) expect(direccion).toBeGreaterThan(direccionDelPaso(paso - 1));
    },
  );
});
