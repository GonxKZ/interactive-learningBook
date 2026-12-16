import { describe, expect, it } from 'vitest';
import { localizarBiblioteca } from './biblioteca.ts';

/** Un disco de mentira en el que solo existen las rutas dadas. */
function disco(...rutas: readonly string[]): (ruta: string) => boolean {
  const existentes = new Set(rutas);
  return (ruta) => existentes.has(ruta);
}

describe('localizarBiblioteca', () => {
  it('sube por los directorios hasta dar con CATALOGO_MAESTRO.json', () => {
    const existe = disco('/biblioteca/CATALOGO_MAESTRO.json');
    expect(localizarBiblioteca('/biblioteca/web/.worktrees/ortografia', existe, undefined)).toBe(
      '/biblioteca',
    );
  });

  it('se queda con el catálogo más cercano', () => {
    const existe = disco('/a/CATALOGO_MAESTRO.json', '/a/b/CATALOGO_MAESTRO.json');
    expect(localizarBiblioteca('/a/b/c', existe, undefined)).toBe('/a/b');
  });

  it('también lo encuentra en el directorio de partida', () => {
    expect(localizarBiblioteca('/a/b', disco('/a/b/CATALOGO_MAESTRO.json'), undefined)).toBe('/a/b');
  });

  it('devuelve null si llega a la raíz sin encontrarlo', () => {
    expect(localizarBiblioteca('/a/b/c', disco('/a/b/c/otro.json'), undefined)).toBeNull();
  });

  it('obedece a BIBLIOTECA_RAIZ antes que a los directorios superiores', () => {
    const existe = disco('/a/CATALOGO_MAESTRO.json', '/otra/CATALOGO_MAESTRO.json');
    expect(localizarBiblioteca('/a/b', existe, '/otra')).toBe('/otra');
  });

  it('con BIBLIOTECA_RAIZ apuntando a un sitio sin catálogo, trabaja sin biblioteca', () => {
    const existe = disco('/a/CATALOGO_MAESTRO.json');
    expect(localizarBiblioteca('/a/b', existe, '/no/existe')).toBeNull();
  });

  it('trata una BIBLIOTECA_RAIZ vacía como si no estuviera', () => {
    expect(localizarBiblioteca('/a/b', disco('/a/CATALOGO_MAESTRO.json'), '')).toBe('/a');
  });
});
