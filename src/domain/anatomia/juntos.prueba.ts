import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { pieza } from './_pruebas/nucleo.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Vinculo } from './anatomia.ts';
import { juntarVinculos, nombreEntre, verboDe } from './juntos.ts';
import { TIPOS_DE_RELACION } from './relacion.ts';
import type { Matiz, Relacion } from './relacion.ts';

const JUSTO_ANTES: Matiz = {
  id: 'justo-antes',
  verbo: 'precede',
  directa: 'está justo antes que',
  inversa: 'está justo después de',
  queSignifica: 'Van seguidos.',
};
const sale = (hacia: string, resto: Partial<Relacion> = {}): Vinculo => ({
  relacion: { tipo: 'apunta', desde: 'yo', hacia, explicacion: 'Por algo.', ...resto },
  otra: hacia,
  lamina: resto.enLamina ?? null,
  sentido: 'sale',
});
const llega = (desde: string, resto: Partial<Relacion> = {}): Vinculo => ({
  relacion: { tipo: 'apunta', desde, hacia: 'yo', explicacion: 'Por algo.', ...resto },
  otra: desde,
  lamina: null,
  sentido: 'llega',
});
const leidos = (vinculos: readonly Vinculo[]) =>
  juntarVinculos(vinculos, [JUSTO_ANTES]).map(({ lecturas }) =>
    lecturas.map(({ verbo, otras }) => [verbo, ...otras].join(' ')),
  );

describe('juntarVinculos', () => {
  it('junta los que tienen la misma explicación, aunque no vayan seguidos', () => {
    expect(leidos([sale('a'), sale('b', { explicacion: 'Por otra cosa.' }), sale('c')])).toEqual([
      ['apunta a a c'],
      ['apunta a b'],
    ]);
  });

  it('si la explicación vale para dos verbos, los dice uno detrás de otro', () => {
    const matiz = { tipo: 'precede', matiz: 'justo-antes' } as const;
    expect(leidos([llega('a', matiz), sale('b', matiz), llega('c', matiz)])).toEqual([
      ['está justo después de a c', 'está justo antes que b'],
    ]);
  });

  it.each([
    ['la explicación', sale('b', { explicacion: 'Por otra cosa.' })],
    ['la obra que se cita', sale('b', { cita: { recurso: 'otra', lugar: '§2' } })],
    ['el lugar que se cita', sale('b', { cita: { recurso: 'guia', lugar: '§3' } })],
    ['la lámina', sale('b', { cita: { recurso: 'guia', lugar: '§2' }, enLamina: 'lam-otra' })],
  ])('no junta los que se distinguen en %s', (_, otro) => {
    expect(leidos([sale('a', { cita: { recurso: 'guia', lugar: '§2' } }), otro])).toEqual([
      ['apunta a a'],
      ['apunta a b'],
    ]);
  });

  it('en una relación mutua da igual de qué lado esté escrita', () => {
    expect(leidos([sale('a', { tipo: 'compite' }), llega('b', { tipo: 'compite' })])).toEqual([
      ['compite con a b'],
    ]);
  });

  it('no pierde ni repite ninguno, y ninguna explicación sale dos veces', () => {
    const uno = fc.record({
      tipo: fc.constantFrom(...TIPOS_DE_RELACION.slice(0, 3)),
      explicacion: fc.constantFrom('Una.', 'Otra.', 'Y otra.'),
      entra: fc.boolean(),
    });
    fc.assert(
      fc.property(fc.array(uno), (datos) => {
        const vinculos = datos.map(({ entra, ...resto }, i) =>
          (entra ? llega : sale)(`p${String(i)}`, resto),
        );
        const grupos = juntarVinculos(vinculos);
        const razones = grupos.map(({ vinculo }) => vinculo.relacion.explicacion);
        expect(new Set(razones).size).toBe(razones.length);
        const dichos = grupos.flatMap(({ vinculo, lecturas }) =>
          lecturas.flatMap(({ verbo, otras }) =>
            otras.map((otra) => `${otra} ${verbo} ${vinculo.relacion.explicacion}`),
          ),
        );
        const debidos = vinculos.map(
          (vinculo) => `${vinculo.otra} ${verboDe(vinculo)} ${vinculo.relacion.explicacion}`,
        );
        expect(dichos.toSorted()).toEqual(debidos.toSorted());
      }),
    );
  });
});

describe('verboDe', () => {
  it('lee el vínculo desde la pieza, y con el verbo del matiz si lo tiene', () => {
    const matices = [JUSTO_ANTES];
    expect(verboDe(sale('a'), matices)).toBe('apunta a');
    expect(verboDe(llega('a'), matices)).toBe('es apuntado por');
    const conMatiz = { tipo: 'precede', matiz: 'justo-antes' } as const;
    expect(verboDe(sale('a', conMatiz), matices)).toBe('está justo antes que');
    expect(verboDe(llega('a', conMatiz), matices)).toBe('está justo después de');
  });
});

describe('nombreEntre', () => {
  const llamada = (id: string, nombre: string, padre: string | null = null) => ({
    ...pieza(id),
    nombre,
    padre,
  });
  const estado = (id: string) => llamada(id, 'Estado', id.slice(0, id.lastIndexOf('/')));
  const piezas = [
    ...['0', '1'].flatMap((cual) => [
      llamada(cual, `Núcleo ${cual}`),
      llamada(`${cual}/l1`, 'La caché L1', cual),
      estado(`${cual}/l1/estado`),
    ]),
    llamada('suelto', 'Estado'),
    llamada('otro', 'Otro'),
  ];
  const indice = indexarAnatomia({ piezas, relaciones: [], recorridos: [] });
  const entre = (id: string, otras: readonly string[]): string => {
    const suya = indice.pieza(id);
    if (suya === null) throw new Error(`No hay ninguna pieza «${id}»`);
    return nombreEntre(suya, otras, indice);
  };

  it('es el suyo si no hay otra que se llame igual', () => {
    expect(entre('0/l1/estado', ['otro', '0/l1', '0/l1/estado'])).toBe('Estado');
  });

  it('si la hay, dice dentro de cuál está, y se salta las madres que también se llaman igual', () => {
    expect(entre('0/l1/estado', ['1/l1/estado'])).toBe('Estado (Núcleo 0)');
    expect(entre('1/l1/estado', ['otro', '0/l1/estado'])).toBe('Estado (Núcleo 1)');
    expect(entre('0/l1', ['1/l1'])).toBe('La caché L1 (Núcleo 0)');
  });

  it('la que no está dentro de ninguna se queda con su nombre, que ya no se confunde', () => {
    expect(entre('suelto', ['0/l1/estado'])).toBe('Estado');
    expect(entre('0/l1/estado', ['suelto'])).toBe('Estado (La caché L1)');
  });
});
