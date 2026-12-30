import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { Objeto } from './maquina.ts';
import { repartir } from './reparto.ts';

const objeto = (id: number, bytes: number, desde: number, hasta: number | null): Objeto => ({
  id,
  tipo: 'bytes',
  duracion: 'dinamica',
  declaracion: null,
  llamada: null,
  creadoEn: null,
  dentroDe: null,
  bytes,
  sitio: { desde, hasta },
  vida: { desde, hasta },
  valores: [],
  inalcanzableDesde: null,
});

describe('el reparto de la memoria', () => {
  it('sin nada pedido, la marca está abajo', () => {
    expect(repartir([], 5)).toEqual({ trozos: [], marca: 0, huecos: [] });
    expect(repartir([objeto(1, 8, 3, null)], 2).marca).toBe(0);
  });

  it('va poniendo uno encima de otro, y al devolver el último la marca baja', () => {
    const dos = [objeto(1, 24, 1, null), objeto(2, 16, 2, 3)];
    expect(repartir(dos, 2)).toEqual({
      trozos: [
        { objeto: 1, desde: 0, bytes: 24 },
        { objeto: 2, desde: 24, bytes: 16 },
      ],
      marca: 40,
      huecos: [],
    });
    expect(repartir(dos, 3)).toEqual({ trozos: [{ objeto: 1, desde: 0, bytes: 24 }], marca: 24, huecos: [] });
  });

  it('si se devuelve el de abajo queda un hueco, y el siguiente va allí si cabe', () => {
    const cruzados = (bytes: number) => [
      objeto(1, 24, 1, 3),
      objeto(2, 16, 2, null),
      objeto(3, bytes, 4, null),
    ];
    expect(repartir(cruzados(8), 3)).toEqual({
      trozos: [{ objeto: 2, desde: 24, bytes: 16 }],
      marca: 40,
      huecos: [{ desde: 0, bytes: 24 }],
    });
    expect(repartir(cruzados(8), 4)).toMatchObject({ marca: 40, huecos: [{ desde: 8, bytes: 16 }] });
    expect(repartir(cruzados(24), 4)).toMatchObject({ marca: 40, huecos: [] });
    expect(repartir(cruzados(25), 4)).toMatchObject({ marca: 65, huecos: [{ desde: 0, bytes: 24 }] });
  });

  const pedidos = fc.array(
    fc.record({ bytes: fc.integer({ min: 1, max: 64 }), dura: fc.option(fc.integer({ min: 1, max: 12 })) }),
    { maxLength: 12 },
  );
  const objetosDe = (de: readonly { readonly bytes: number; readonly dura: number | null }[]) =>
    de.map(({ bytes, dura }, lugar) =>
      objeto(lugar + 1, bytes, lugar + 1, dura === null ? null : lugar + 1 + dura),
    );

  test.prop([pedidos, fc.integer({ min: 0, max: 24 })])(
    'nada se pisa, y entre trozos y huecos se llega justo a la marca',
    (de, paso) => {
      const { trozos, huecos, marca } = repartir(objetosDe(de), paso);
      const todos = [...trozos, ...huecos].sort((uno, otro) => uno.desde - otro.desde);
      let hasta = 0;
      for (const { desde, bytes } of todos) {
        expect(desde).toBe(hasta);
        expect(bytes).toBeGreaterThan(0);
        hasta += bytes;
      }
      expect(marca).toBe(hasta);
      const ultimo = todos.at(-1);
      expect(huecos.some((hueco) => hueco.desde === ultimo?.desde)).toBe(false);
    },
  );

  test.prop([pedidos])('ningún bloque se mueve mientras vive', (de) => {
    const objetos = objetosDe(de);
    const sitios = new Map<number, number>();
    for (let paso = 0; paso <= 24; paso += 1) {
      for (const { objeto: id, desde } of repartir(objetos, paso).trozos) {
        expect(sitios.get(id) ?? desde).toBe(desde);
        sitios.set(id, desde);
      }
    }
  });

  test.prop([pedidos])('si lo último en llegar es lo primero en irse, no queda ningún hueco', (de) => {
    // Cada bloque acaba, como mucho, cuando acaba el que tiene debajo.
    let limite: number | null = null;
    const encajados = de.map(({ bytes, dura }, lugar) => {
      const desde = lugar + 1;
      if (limite !== null && limite <= desde) limite = null;
      const suyo: number | null = dura === null ? limite : Math.min(desde + dura, limite ?? Infinity);
      limite = suyo;
      return objeto(desde, bytes, desde, suyo);
    });
    const enPila = encajados.every((uno, lugar) =>
      encajados
        .slice(lugar + 1)
        .every(
          (otro) =>
            uno.sitio.hasta === null ||
            uno.sitio.hasta <= otro.sitio.desde ||
            (otro.sitio.hasta !== null && otro.sitio.hasta <= uno.sitio.hasta),
        ),
    );
    fc.pre(enPila);
    for (let paso = 0; paso <= 24; paso += 1) expect(repartir(encajados, paso).huecos).toEqual([]);
  });
});
