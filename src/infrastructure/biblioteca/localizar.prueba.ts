import { describe, expect, it } from 'vitest';
import { localizarBiblioteca } from './localizar.ts';

const conCatalogoEn = (...carpetas: readonly string[]) => {
  const archivos = new Set(carpetas.map((carpeta) => `${carpeta}/CATALOGO_MAESTRO.json`));
  return (ruta: string): boolean => archivos.has(ruta);
};

describe('dónde está la biblioteca', () => {
  it('sube por las carpetas hasta encontrar el catálogo', () => {
    const existe = conCatalogoEn('/datos/biblioteca');
    expect(localizarBiblioteca({}, '/datos/biblioteca/web/.worktrees/rama', existe)).toBe(
      '/datos/biblioteca',
    );
    expect(localizarBiblioteca({}, '/datos/biblioteca/web', existe)).toBe('/datos/biblioteca');
    expect(localizarBiblioteca({}, '/datos/biblioteca', existe)).toBe('/datos/biblioteca');
  });

  it('se queda con la más cercana', () => {
    const existe = conCatalogoEn('/a', '/a/b');
    expect(localizarBiblioteca({}, '/a/b/c', existe)).toBe('/a/b');
  });

  it('no la encuentra si no hay catálogo hasta la raíz', () => {
    expect(localizarBiblioteca({}, '/a/b/c', conCatalogoEn())).toBeNull();
  });

  it('obedece a BIBLIOTECA_RAIZ, que manda sobre la búsqueda', () => {
    const existe = conCatalogoEn('/a', '/otra');
    expect(localizarBiblioteca({ BIBLIOTECA_RAIZ: '/otra' }, '/a/b', existe)).toBe('/otra');
    expect(localizarBiblioteca({ BIBLIOTECA_RAIZ: '/otra/sub/..' }, '/a/b', existe)).toBe('/otra');
  });

  it('con BIBLIOTECA_RAIZ sin catálogo no hay biblioteca, aunque la haya más arriba', () => {
    expect(localizarBiblioteca({ BIBLIOTECA_RAIZ: '/no/existe' }, '/a/b', conCatalogoEn('/a'))).toBeNull();
  });

  it('una BIBLIOTECA_RAIZ vacía es como si no estuviera', () => {
    expect(localizarBiblioteca({ BIBLIOTECA_RAIZ: '' }, '/a/b', conCatalogoEn('/a'))).toBe('/a');
  });

  it('resuelve una ruta relativa desde donde empieza a buscar', () => {
    expect(localizarBiblioteca({ BIBLIOTECA_RAIZ: '../..' }, '/a/b/c', conCatalogoEn('/a'))).toBe('/a');
  });
});
