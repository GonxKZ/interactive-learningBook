import { describe, expect, it } from 'vitest';
import { direccionDeArchivo, elegirPaginas } from './paginas.ts';

describe('páginas del sitio construido', () => {
  it('cada index.html es la dirección de su carpeta, con barra final', () => {
    expect(direccionDeArchivo('index.html')).toBe('/');
    expect(direccionDeArchivo('libro/memoria-virtual/index.html')).toBe('/libro/memoria-virtual/');
    expect(direccionDeArchivo('404.html')).toBe('/404.html');
    expect(direccionDeArchivo('libro\\tlb\\index.html')).toBe('/libro/tlb/');
  });

  const todas = [
    '/',
    '/404.html',
    '/libro/tlb/',
    '/laminas/lam-proceso/',
    '/galeria/laminas/lam-proceso/',
    '/laminas/lam-tlb/',
  ];

  it('sin filtro, todas, ordenadas', () => {
    expect(elegirPaginas(todas, [])).toEqual([
      '/',
      '/404.html',
      '/galeria/laminas/lam-proceso/',
      '/laminas/lam-proceso/',
      '/laminas/lam-tlb/',
      '/libro/tlb/',
    ]);
  });

  it('un filtro elige las direcciones que lo contienen: la página y su muestra de la galería', () => {
    expect(elegirPaginas(todas, ['laminas/lam-proceso'])).toEqual([
      '/galeria/laminas/lam-proceso/',
      '/laminas/lam-proceso/',
    ]);
    expect(elegirPaginas(todas, ['/laminas/'])).toEqual([
      '/galeria/laminas/lam-proceso/',
      '/laminas/lam-proceso/',
      '/laminas/lam-tlb/',
    ]);
  });

  it('la dirección exacta de una página elige solo esa', () => {
    expect(elegirPaginas(todas, ['/laminas/lam-proceso/'])).toEqual(['/laminas/lam-proceso/']);
    expect(elegirPaginas(todas, ['/'])).toEqual(['/']);
  });

  it('varios filtros suman', () => {
    expect(elegirPaginas(todas, ['tlb', '404'])).toEqual(['/404.html', '/laminas/lam-tlb/', '/libro/tlb/']);
  });

  it('un filtro que no elige nada es un error, no una auditoría vacía que pasa', () => {
    expect(() => elegirPaginas(todas, ['lam-procesos'])).toThrow(
      'Ninguna página coincide con «lam-procesos»',
    );
  });
});
