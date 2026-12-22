import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { ANCHOS_DE_LENGUETAS, anchoQuePiden } from './lenguetas.ts';

describe('el ancho que piden unas lengüetas', () => {
  it('sale de lo que llevan escrito, y el código ocupa más', () => {
    expect(anchoQuePiden(['C', 'C++'])).toBe('12');
    expect(anchoQuePiden(['Por filas', 'Por columnas'])).toBe('16');
    expect(anchoQuePiden(['static int x'])).toBe('12');
    expect(anchoQuePiden(['`static int x`'])).toBe('12');
    expect(anchoQuePiden(['static int x', 'int x o y'])).toBe('16');
    expect(anchoQuePiden(['`static int x`', '`int x o y`'])).toBe('20');
    expect(anchoQuePiden(Array.from({ length: 6 }, () => 'Una opción muy larga'))).toBe('nunca');
  });

  test.prop([fc.array(fc.string({ minLength: 1, maxLength: 20, unit: fc.constantFrom('a', 'b', ' ') }))])(
    'nunca baja al añadir otra',
    (rotulos) => {
      const lugar = (ancho: string) => ANCHOS_DE_LENGUETAS.findIndex((uno) => String(uno) === ancho);
      const [antes, despues] = [lugar(anchoQuePiden(rotulos)), lugar(anchoQuePiden([...rotulos, 'otra']))];
      expect(despues === -1 || (antes !== -1 && despues >= antes)).toBe(true);
    },
  );

  it('la hoja de estilos tiene una regla para cada uno', () => {
    const hoja = readFileSync(new URL('papel.css', import.meta.url), 'utf8');
    for (const ancho of [...ANCHOS_DE_LENGUETAS, 'nunca']) expect(hoja).toContain(`[data-piden='${ancho}']`);
  });
});
