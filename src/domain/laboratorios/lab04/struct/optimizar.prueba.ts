import { describe, expect, it } from 'vitest';
import { generarCasos } from '../comun/_pruebas/generador.ts';
import type { Agregado, Miembro } from '../comun/declaracion.ts';
import { disponer, disponerTipos } from '../comun/disposicion.ts';
import { crucesDeLinea, mejorOrden } from './optimizar.ts';

const c = { lenguaje: 'c', entorno: [] } as const;
const struct = (...miembros: Miembro[]): Agregado => ({ nombre: 'S', clase: 'struct', miembros });
const m = (nombre: string, tipo: string, resto: Partial<Miembro> = {}): Miembro => ({
  nombre,
  tipo,
  ...resto,
});
/** Hay demasiados órdenes para mirarlos todos. */
const DOCE_DISTINTOS = [
  m('a', 'char', { alinear: 16 }),
  m('b', 'short', { alinear: 16 }),
  m('c', 'int', { alinear: 16 }),
  m('d', 'char', { alinear: 16 }),
  m('e', 'double'),
  m('f', 'int'),
  m('g', 'short'),
  m('h', 'char'),
  m('i', 'unsigned', { bits: 11 }),
  m('j', 'long', { bits: 23 }),
  m('k', 'char', { cuantos: 3 }),
  m('l', 'short', { cuantos: 3 }),
];
const nombres = ({ miembros }: { readonly miembros: readonly Miembro[] }): string =>
  miembros.map(({ nombre }) => nombre).join(' ');

describe('trozos de un array partidos entre dos líneas de caché', () => {
  it('no parte ninguno si el tamaño divide a la línea', () => {
    expect(crucesDeLinea({ desde: 0, bytes: 16, paso: 16 }, 1_000_000, 64)).toBe(0);
    expect(crucesDeLinea({ desde: 0, bytes: 64, paso: 64 }, 100, 64)).toBe(0);
  });

  it('de 24 en 24 bytes parte dos de cada ocho', () => {
    // Empiezan en 0, 24, 48 (llega a 72), 8, 32, 56 (llega a 80), 16 y 40 dentro de su línea.
    expect(crucesDeLinea({ desde: 0, bytes: 24, paso: 24 }, 2, 64)).toBe(0);
    expect(crucesDeLinea({ desde: 0, bytes: 24, paso: 24 }, 3, 64)).toBe(1);
    expect(crucesDeLinea({ desde: 0, bytes: 24, paso: 24 }, 8, 64)).toBe(2);
    expect(crucesDeLinea({ desde: 0, bytes: 24, paso: 24 }, 11, 64)).toBe(3);
    expect(crucesDeLinea({ desde: 0, bytes: 24, paso: 24 }, 1_000_000, 64)).toBe(250_000);
  });

  it('cuenta los que miden más que una línea', () => {
    expect(crucesDeLinea({ desde: 0, bytes: 72, paso: 72 }, 10, 64)).toBe(10);
  });

  it('tiene en cuenta dónde empieza el trozo dentro del elemento', () => {
    // Un double en el byte 1 de una struct de 13: 7 de los 64 restos posibles se salen de la línea.
    expect(crucesDeLinea({ desde: 1, bytes: 8, paso: 13 }, 64, 64)).toBe(7);
    expect(crucesDeLinea({ desde: 0, bytes: 8, paso: 16 }, 64, 64)).toBe(0);
  });

  it('lo que no ocupa nada no se parte', () => {
    expect(crucesDeLinea({ desde: 63, bytes: 0, paso: 64 }, 10, 64)).toBe(0);
  });

  it('da lo mismo que mirar los elementos uno a uno', () => {
    for (let paso = 1; paso <= 130; paso += 1) {
      for (const [desde, bytes] of [
        [0, paso],
        [Math.floor(paso / 2), Math.ceil(paso / 2)],
      ] as const) {
        const partidos = Array.from({ length: 200 }, (_, uno) => uno * paso + desde).filter(
          (primero) => Math.floor(primero / 64) !== Math.floor((primero + bytes - 1) / 64),
        );
        expect(crucesDeLinea({ desde, bytes, paso }, 200, 64)).toBe(partidos.length);
      }
    }
  });
});

describe('el mejor orden de los miembros', () => {
  it('pone delante el que más alineación pide', () => {
    const mejor = mejorOrden(struct(m('a', 'char'), m('b', 'double'), m('c', 'char')), c);
    expect(mejor).toMatchObject({ bytes: 16, demostrado: true });
    expect(nombres(mejor)).toBe('b a c');
  });

  it('deja el orden como estaba si ninguno ocupa menos', () => {
    const suya = struct(m('a', 'char'), m('b', 'int'));
    expect(mejorOrden(suya, c)).toEqual({
      miembros: suya.miembros,
      bytes: 8,
      demostrado: true,
      pasos: 0,
    });
  });

  it('mantiene el array flexible al final', () => {
    const mejor = mejorOrden(
      struct(m('a', 'char'), m('x', 'double'), m('b', 'char'), m('datos', 'int', { flexible: true })),
      c,
    );
    expect(nombres(mejor)).toBe('x a b datos');
    expect(mejor.bytes).toBe(16);
  });

  it('en una unión da igual el orden', () => {
    const union: Agregado = { nombre: 'U', clase: 'union', miembros: [m('c', 'char'), m('d', 'double')] };
    expect(mejorOrden(union, c)).toEqual({
      miembros: union.miembros,
      bytes: 8,
      demostrado: true,
      pasos: 0,
    });
  });

  it('mete lo pequeño en el hueco que obliga a dejar un alignas, que ordenar por alineación desperdicia', () => {
    // De mayor a menor (g, h, d, i, s) los datos acaban en el byte 38, y el redondeo a 16 los lleva a 48.
    const suya = struct(
      m('g', 'char', { alinear: 16 }),
      m('h', 'char', { alinear: 16 }),
      m('d', 'double'),
      m('s', 'short'),
      m('i', 'int'),
    );
    const mejor = mejorOrden(suya, c);
    expect(mejor).toMatchObject({ bytes: 32, demostrado: true });
  });

  it('ordena por alineación, la pedida incluida, deja los empates como estaban y pone los bits al final', () => {
    const mejor = mejorOrden(
      struct(
        m('a', 'char'),
        m('x', 'int', { bits: 5 }),
        m('b', 'int'),
        m('c', 'double'),
        m('d', 'short'),
        m('e', 'char', { alinear: 16 }),
        m('f', 'char'),
      ),
      c,
    );
    expect(nombres(mejor)).toBe('e c b d a f x');
    expect(mejor).toMatchObject({ bytes: 32, demostrado: true, pasos: 0 });
  });

  describe('cuánto busca', () => {
    const cpp = (tipos: readonly Agregado[]) =>
      ({ lenguaje: 'c++', entorno: disponerTipos(tipos, 'c++') }) as const;
    const vacia: Agregado = { nombre: 'E', clase: 'struct', miembros: [] };
    /** Ocupa 8 bytes y es dueña de 5: los otros tres los puede usar lo que venga detrás. */
    const presta: Agregado = {
      nombre: 'P',
      clase: 'struct',
      bases: ['E'],
      miembros: [m('i', 'int'), m('c', 'char')],
    };

    it('nada si al ordenar por alineación ya no sobra más que el redondeo', () => {
      expect(mejorOrden(struct(m('a', 'char'), m('b', 'double'), m('c', 'char')), c).pasos).toBe(0);
      expect(
        mejorOrden({ ...struct(m('x', 'char'), m('y', 'char')), bases: ['P'] }, cpp([vacia, presta])),
      ).toMatchObject({ bytes: 8, pasos: 0 });
      expect(mejorOrden(struct(m('p', 'P'), m('x', 'char')), cpp([vacia, presta]))).toMatchObject({
        bytes: 12,
        pasos: 0,
      });
    });

    it('sigue mientras un miembro solapable pueda prestar su relleno', () => {
      const suya = struct(
        m('p', 'P', { solapable: true }),
        m('i', 'int'),
        m('x', 'char'),
        m('y', 'char'),
        m('z', 'char'),
      );
      const mejor = mejorOrden(suya, cpp([vacia, presta]));
      expect(nombres(mejor)).toBe('p x y z i');
      expect(mejor).toMatchObject({ bytes: 12, demostrado: true, pasos: 9 });
    });

    it('de los miembros iguales prueba solo uno', () => {
      const iguales = struct(...['a', 'b', 'c', 'd', 'e', 'f'].map((uno) => m(uno, 'char', { alinear: 16 })));
      // Uno por cada cuántos hay puestos, de cero a seis: probarlos todos serían 720 órdenes.
      expect(mejorOrden(iguales, c)).toMatchObject({ bytes: 96, demostrado: true, pasos: 7 });
    });

    it('no vuelve a mirar lo que hay detrás de dos principios que dejan lo mismo', () => {
      const suya = struct(
        m('g', 'char', { alinear: 16 }),
        m('h', 'char', { alinear: 16 }),
        m('d', 'double'),
        m('s', 'short'),
        m('i', 'int'),
      );
      // Mirar los 60 órdenes distintos de principio a fin serían más de cien pasos.
      expect(mejorOrden(suya, c)).toMatchObject({ bytes: 32, demostrado: true, pasos: 40 });
    });

    it('se para a los 2000 pasos y dice que no lo ha demostrado', () => {
      expect(mejorOrden(struct(...DOCE_DISTINTOS), c)).toMatchObject({
        bytes: 64,
        demostrado: false,
        pasos: 2000,
      });
    });
  });

  it('ningún otro orden ocupa menos: probados todos en las structs de hasta seis miembros', () => {
    const ordenes = (quedan: readonly Miembro[]): readonly (readonly Miembro[])[] =>
      quedan.length === 0
        ? [[]]
        : quedan.flatMap((uno) =>
            ordenes(quedan.filter((otro) => otro !== uno)).map((resto) => [uno, ...resto]),
          );
    let mirados = 0;
    for (const { lenguaje, tipos, agregado } of generarCasos(99, 250)) {
      const flexible = agregado.miembros.filter((miembro) => miembro.flexible === true);
      const movibles = agregado.miembros.filter((miembro) => miembro.flexible !== true);
      if (agregado.clase === 'union' || movibles.length > 6) continue;
      const contexto = { lenguaje, entorno: disponerTipos(tipos, lenguaje) };
      const menor = Math.min(
        ...ordenes(movibles).map(
          (orden) => disponer({ ...agregado, miembros: [...orden, ...flexible] }, contexto).bytes,
        ),
      );
      const mejor = mejorOrden(agregado, contexto);
      expect(mejor.bytes).toBe(menor);
      expect(disponer({ ...agregado, miembros: mejor.miembros }, contexto).bytes).toBe(menor);
      mirados += 1;
    }
    expect(mirados).toBeGreaterThan(100);
  });
});
