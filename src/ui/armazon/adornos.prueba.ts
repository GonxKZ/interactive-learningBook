import { describe, expect, it } from 'vitest';
import { acortar, juntar } from './adornos.ts';

describe('las notas al pie', () => {
  it('la misma obra citada en dos sitios es una sola nota', () => {
    expect(juntar(['The BCPL Reference Manual, §3.1', 'The BCPL Reference Manual, §4'])).toBe(
      'The BCPL Reference Manual, §3.1; §4',
    );
    expect(juntar(['Una obra sin sitio'])).toBe('Una obra sin sitio');
    expect(juntar(['Una obra', 'Otra'])).toBe('Una obra; Otra');
  });

  it('un título largo se corta por una palabra y conserva el sitio', () => {
    const largo = 'The Development of the C Programming Language (HOPL II), sección «Embryonic C»';
    expect(acortar(largo, 200)).toBe(largo);
    expect(acortar(largo, 30)).toBe('The Development of the C…, sección «Embryonic C»');
  });

  it('si el título ya cabe, no se toca aunque el sitio lo alargue', () => {
    expect(acortar('Un título corto, secciones 3.1 a 3.4', 20)).toBe('Un título corto, secciones 3.1 a 3.4');
  });
});
