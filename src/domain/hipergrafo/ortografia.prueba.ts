import { describe, expect, it } from 'vitest';
import { respetaElOriginal } from './ortografia.ts';

describe('una corrección ortográfica respeta el original', () => {
  it('si solo añade tildes a vocales, la virgulilla a la n y diéresis', () => {
    expect(respetaElOriginal('Que es la paginacion multinivel', 'Qué es la paginación multinivel')).toBe(
      true,
    );
    expect(respetaElOriginal('diseno', 'diseño')).toBe(true);
    expect(respetaElOriginal('ESPANA', 'ESPAÑA')).toBe(true);
    expect(respetaElOriginal('ambiguedad', 'ambigüedad')).toBe(true);
    expect(respetaElOriginal('Martin-Lof', 'Martin-Löf')).toBe(true);
    expect(respetaElOriginal('AREA', 'ÁREA')).toBe(true);
  });

  it('y signos de apertura', () => {
    expect(respetaElOriginal('Por que? Ya!', '¿Por qué? ¡Ya!')).toBe(true);
  });

  it('da lo mismo si el texto llega compuesto o descompuesto', () => {
    expect(respetaElOriginal('calculo', 'cálculo')).toBe(true);
    expect(respetaElOriginal('calculo', 'cálculo')).toBe(true);
  });

  it('pero no si cambia, añade o quita una letra', () => {
    expect(respetaElOriginal('del sistema diseno', 'del sistema diseñado')).toBe(false);
    expect(respetaElOriginal('Sobremdularizar', 'Sobremodularizar')).toBe(false);
    expect(respetaElOriginal('fin.', 'fin')).toBe(false);
    expect(respetaElOriginal('RAM', 'RAMS')).toBe(false);
  });

  it('ni si cambia una mayúscula o un espacio', () => {
    expect(respetaElOriginal('cache', 'Caché')).toBe(false);
    expect(respetaElOriginal('a b', 'a  b')).toBe(false);
    expect(respetaElOriginal('a b', 'a b')).toBe(false);
  });

  it('ni si niega un signo con una marca', () => {
    expect(respetaElOriginal('<2%', '≮2%')).toBe(false);
    expect(respetaElOriginal('C++ = lento', 'C++ ≠ lento')).toBe(false);
    expect(respetaElOriginal('a -> b', 'a -≯ b')).toBe(false);
  });

  it('ni si pone una marca fuera de la lista o donde no toca', () => {
    expect(respetaElOriginal('NO', 'N̶O̶')).toBe(false);
    expect(respetaElOriginal('a', 'à')).toBe(false);
    expect(respetaElOriginal('c', 'ç')).toBe(false);
    expect(respetaElOriginal('n', 'ň')).toBe(false);
    expect(respetaElOriginal('b', 'b́')).toBe(false);
    expect(respetaElOriginal('a', 'ã')).toBe(false);
    expect(respetaElOriginal('n', 'n̈')).toBe(false);
    expect(respetaElOriginal('RAM', 'R͏AM')).toBe(false);
  });

  it('ni si pone una marca suelta al principio', () => {
    expect(respetaElOriginal('a', '\u0301a')).toBe(false);
    expect(respetaElOriginal('\u0301a', '\u0301a')).toBe(true);
  });

  it('ni si pone dos marcas sobre la misma letra', () => {
    expect(respetaElOriginal('a', 'á́')).toBe(false);
    expect(respetaElOriginal('u', 'ǘ')).toBe(false);
  });

  it('ni si quita o cambia una tilde que el original ya tenía', () => {
    expect(respetaElOriginal('requería', 'requeria')).toBe(false);
    expect(respetaElOriginal('requería', 'requería')).toBe(true);
    expect(respetaElOriginal('requería', 'requeríá')).toBe(true);
    expect(respetaElOriginal('requería', 'requerïa')).toBe(false);
  });

  it('compara caracteres fuera del plano básico como una sola letra', () => {
    expect(respetaElOriginal('a 𝔸 b', 'á 𝔸 b')).toBe(true);
    expect(respetaElOriginal('a 𝔸 b', 'a 𝔹 b')).toBe(false);
  });
});
