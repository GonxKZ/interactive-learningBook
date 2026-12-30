import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { pieza } from './_pruebas/nucleo.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Vinculo } from './anatomia.ts';
import { DETRAS, detrasDe, juntarVinculos, nombreEntre } from './juntos.ts';
import { LECTURAS, TIPOS_DE_RELACION } from './relacion.ts';
import type { Matiz, Relacion } from './relacion.ts';

const JUSTO_ANTES: Matiz = {
  id: 'justo-antes',
  verbo: 'precede',
  directa: 'está justo antes que',
  inversa: 'está justo después de',
  queSignifica: 'Van seguidos.',
  detras: { directa: 'justo después de esto', inversa: 'justo antes de esto' },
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
    lecturas.map(({ detras, otras }) => `${otras.join(' ')}, ${detras}`),
  );

describe('juntarVinculos', () => {
  it('junta los que tienen la misma explicación, aunque no vayan seguidos', () => {
    expect(leidos([sale('a'), sale('b', { explicacion: 'Por otra cosa.' }), sale('c')])).toEqual([
      ['a c, adonde se apunta desde aquí'],
      ['b, adonde se apunta desde aquí'],
    ]);
  });

  it('si la explicación vale en las dos direcciones, las dice una detrás de otra', () => {
    const matiz = { tipo: 'precede', matiz: 'justo-antes' } as const;
    expect(leidos([llega('a', matiz), sale('b', matiz), llega('c', matiz)])).toEqual([
      ['a c, justo antes de esto', 'b, justo después de esto'],
    ]);
  });

  it.each([
    ['la explicación', sale('b', { explicacion: 'Por otra cosa.' })],
    ['la obra que se cita', sale('b', { cita: { recurso: 'otra', lugar: '§2' } })],
    ['el lugar que se cita', sale('b', { cita: { recurso: 'guia', lugar: '§3' } })],
    ['la lámina', sale('b', { cita: { recurso: 'guia', lugar: '§2' }, enLamina: 'lam-otra' })],
  ])('no junta los que se distinguen en %s', (_, otro) => {
    expect(leidos([sale('a', { cita: { recurso: 'guia', lugar: '§2' } }), otro])).toEqual([
      ['a, adonde se apunta desde aquí'],
      ['b, adonde se apunta desde aquí'],
    ]);
  });

  it('en una relación mutua da igual de qué lado esté escrita', () => {
    expect(leidos([sale('a', { tipo: 'compite' }), llega('b', { tipo: 'compite' })])).toEqual([
      ['a b, en competencia con esto'],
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
          lecturas.flatMap(({ detras, otras }) =>
            otras.map((otra) => `${otra} ${detras} ${vinculo.relacion.explicacion}`),
          ),
        );
        const debidos = vinculos.map(
          (vinculo) => `${vinculo.otra} ${detrasDe(vinculo)} ${vinculo.relacion.explicacion}`,
        );
        expect(dichos.toSorted()).toEqual(debidos.toSorted());
      }),
    );
  });
});

describe('detrasDe', () => {
  it('dice lo que es la otra pieza para la que se lee, con las palabras del matiz si las tiene', () => {
    const matices = [JUSTO_ANTES];
    expect(detrasDe(sale('a'), matices)).toBe('adonde se apunta desde aquí');
    expect(detrasDe(llega('a'), matices)).toBe('desde donde se apunta aquí');
    const conMatiz = { tipo: 'precede', matiz: 'justo-antes' } as const;
    expect(detrasDe(sale('a', conMatiz), matices)).toBe('justo después de esto');
    expect(detrasDe(llega('a', conMatiz), matices)).toBe('justo antes de esto');
  });

  it('un matiz que no lo dice se lee como su verbo común', () => {
    const { detras: _, ...callado } = JUSTO_ANTES;
    expect(detrasDe(sale('a', { tipo: 'precede', matiz: 'justo-antes' }), [callado])).toBe('después de esto');
  });

  it('las relaciones con dirección se leen distinto desde cada lado, y las mutuas, igual', () => {
    for (const tipo of TIPOS_DE_RELACION) {
      const { directa, inversa } = DETRAS[tipo];
      expect(directa === inversa, tipo).toBe(LECTURAS[tipo].simetrica);
    }
  });

  it('no hay dos relaciones que se lean igual', () => {
    const dichas = TIPOS_DE_RELACION.flatMap((tipo) => [
      ...new Set([DETRAS[tipo].directa, DETRAS[tipo].inversa]),
    ]);
    expect(new Set(dichas).size).toBe(dichas.length);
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
