import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { AMPLIACIONES, EXPONENTES, NUCLEO, puntosDe, rangoUnicode } from './caracteres.ts';

const codigos = (texto: string): readonly number[] => Array.from(texto, (c) => c.codePointAt(0) ?? 0);

describe('conjuntos de caracteres', () => {
  it('se escriben con texto y con rangos', () => {
    expect([...puntosDe('ab', [0x30, 0x32], 'a')].sort((x, y) => x - y)).toEqual([
      0x30, 0x31, 0x32, 0x61, 0x62,
    ]);
  });

  it('el núcleo tiene todo lo que escribe un texto en español', () => {
    for (const codigo of codigos(
      'aábcdeéfghiíjklmnñoópqrstuúüvwxyzAÁÉÍÑÓÚÜ¿¡«»“”‘’…–·§ºª€ 0123456789×−→≤≥≠≈',
    )) {
      expect(NUCLEO.has(codigo), String.fromCodePoint(codigo)).toBe(true);
    }
    expect(NUCLEO.has(0x00ad), 'guion opcional').toBe(true);
    expect(NUCLEO.has(0x00a0), 'espacio sin corte').toBe(true);
    expect(NUCLEO.has(0x202f), 'espacio fino sin corte').toBe(true);
  });

  it('cada ampliación agrupa lo que suele aparecer junto', () => {
    const contiene = (parte: ReadonlySet<number> | undefined, texto: string): void => {
      for (const codigo of codigos(texto))
        expect(parte?.has(codigo), String.fromCodePoint(codigo)).toBe(true);
    };
    contiene(AMPLIACIONES.get('europeo'), 'ŁłőŠšœŒ');
    contiene(AMPLIACIONES.get('latin'), 'ǅșțẞễ\u0301');
    contiene(AMPLIACIONES.get('griego'), 'αβγδεζηθλμπστφωΓΔΘΛΣΦΩ');
    contiene(AMPLIACIONES.get('signos'), '⇒↦∀∃∈∉∅∧∨∞∑√⌈⌉⌊⌋⟨⟩⁴ⁿ₀₁ℓ™');
    contiene(AMPLIACIONES.get('cajas'), '─│┌┐└┘├┤┬┴┼═║█░▲▼■□␣');
  });

  it('los exponentes y los subíndices van completos, con sus signos', () => {
    expect(EXPONENTES).toEqual(
      new Set([...codigos('⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁱⁿ₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎'), ...puntosDe([0x2090, 0x209c])]),
    );
  });

  it('ningún carácter está en dos partes', () => {
    const partes = [NUCLEO, ...AMPLIACIONES.values()];
    const total = partes.reduce((suma, parte) => suma + parte.size, 0);
    expect(new Set(partes.flatMap((parte) => [...parte])).size).toBe(total);
  });
});

describe('rangoUnicode', () => {
  it('junta los consecutivos y ordena', () => {
    expect(rangoUnicode([0x2014, 0x41, 0x2013, 0x42, 0x43, 0x2018])).toBe('U+41-43, U+2013-2014, U+2018');
  });

  it('no admite un conjunto vacío', () => {
    expect(() => rangoUnicode([])).toThrow(/vacío/u);
  });

  test.prop([fc.uniqueArray(fc.integer({ min: 0x20, max: 0x10ffff }), { minLength: 1, maxLength: 200 })])(
    'describe exactamente los mismos puntos de código',
    (puntos) => {
      const descritos = new Set<number>();
      for (const tramo of rangoUnicode(puntos).split(', ')) {
        const [desde = '', hasta = desde] = tramo.slice(2).split('-');
        for (let c = Number.parseInt(desde, 16); c <= Number.parseInt(hasta, 16); c++) descritos.add(c);
      }
      expect([...descritos].sort((a, b) => a - b)).toEqual([...puntos].sort((a, b) => a - b));
    },
  );
});
