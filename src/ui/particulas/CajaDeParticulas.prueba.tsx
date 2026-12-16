import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CajaDeParticulas } from './CajaDeParticulas.tsx';

describe('CajaDeParticulas (renderizado estático sin JavaScript)', () => {
  it('dibuja el fotograma inicial, la huella SHA-256 y los bytes IEEE 754 con una sola partícula', () => {
    const html = renderToStaticMarkup(<CajaDeParticulas cuantas={1} semilla={2026} version="P1" />);
    expect(html).toContain('1 partícula');
    expect(html).toContain('SHA-256 canónico (P1):');
    expect(html).toContain('Partícula 0');
    expect(html).toContain('x (float · 4 B)');
    expect(html).toContain('<svg');
  });

  it('muestra los controles de versión y la capa SIMD para 16 partículas', () => {
    const html = renderToStaticMarkup(
      <CajaDeParticulas cuantas={16} semilla={2026} version="P6" senalar="simd" />,
    );
    expect(html).toContain('P6 · SIMD explícito (AVX-512)');
    expect(html).toContain('Bloque AVX-512 de su celda (16 carriles)');
  });

  it('renderiza sin fallar con 10.000 partículas', () => {
    const html = renderToStaticMarkup(<CajaDeParticulas cuantas={10_000} semilla={2026} version="P9" />);
    expect(html).toContain('10.000');
    expect(html).toContain('SHA-256 canónico (P9):');
  });
});
