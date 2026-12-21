/**
 * Lo que el explorador da con el catálogo real, si está en esta máquina. Sirve para enterarse pronto
 * de que el catálogo ha cambiado de una manera que el explorador no sabe nombrar u ordenar.
 */
import { describe, expect, test } from 'vitest';
import { compactar } from '#aplicacion/biblioteca/catalogo.ts';
import { FAMILIAS_DE_LICENCIA } from '#aplicacion/biblioteca/nombres.ts';
import { leerBibliotecaReal, raizDeLaBiblioteca } from './catalogo-real.ts';

const raiz = process.env['STRYKER_MUTATOR_WORKER'] === undefined ? raizDeLaBiblioteca() : null;

/**
 * Vitest ejecuta el cuerpo de un `describe` aunque lo salte, para apuntar sus pruebas como saltadas.
 * Por eso el catálogo se lee la primera vez que una prueba lo pide, y nunca si no hay biblioteca.
 */
let leido: {
  readonly biblioteca: ReturnType<typeof leerBibliotecaReal>;
  readonly compacto: ReturnType<typeof compactar>;
} | null = null;
function real() {
  if (raiz === null) throw new Error('No hay biblioteca en esta máquina');
  if (leido === null) {
    const biblioteca = leerBibliotecaReal(raiz);
    leido = { biblioteca, compacto: compactar(biblioteca) };
  }
  return leido;
}

describe.skipIf(raiz === null)('el explorador con el catálogo real', () => {
  test('cada documento sale una vez, y los de origen no salen', () => {
    const { biblioteca, compacto } = real();
    const recursos = [...biblioteca.recursos.values()];
    const copias = recursos.filter(({ copiaDe }) => copiaDe !== null).length;
    const deOrigen = recursos.filter(({ acceso }) => acceso === 'documento-de-origen');
    expect(deOrigen.length).toBeGreaterThan(0);
    expect(compacto.obras.ids).toHaveLength(biblioteca.recursos.size - copias - deOrigen.length);
    expect(compacto.obras.ids.filter((id) => deOrigen.some((origen) => origen.id === id))).toEqual([]);
    expect(compacto.opciones.carpeta.map(({ clave }) => clave)).not.toContain('00');
  });

  test('sabe nombrar en castellano todas las familias de licencias', () => {
    const { compacto } = real();
    const conocidas = new Set(FAMILIAS_DE_LICENCIA.map(({ clave }) => clave));
    expect(compacto.opciones.licencia.filter(({ clave }) => !conocidas.has(clave))).toEqual([]);
  });

  test('ofrece todas las carpetas, temas y rutas del hipergrafo, menos la de los documentos de origen', () => {
    const { biblioteca, compacto } = real();
    const publicadas = biblioteca.hipergrafo.carpetas.filter(({ id }) => id !== '00_fuentes_origen');
    expect(compacto.opciones.carpeta).toHaveLength(publicadas.length);
    expect(compacto.opciones.tema).toHaveLength(biblioteca.hipergrafo.hiperaristas.length);
    expect(compacto.opciones.ruta).toHaveLength(biblioteca.hipergrafo.rutas.length);
    expect(
      compacto.opciones.ruta.map(({ etiqueta }) => etiqueta).filter((una) => /^Ruta \d/u.test(una)),
    ).toEqual([]);
  });

  test('todas las obras tienen título y un año dentro del catálogo', () => {
    const { compacto } = real();
    expect(compacto.obras.titulos.filter((titulo) => titulo.trim() === '')).toEqual([]);
    for (const anio of compacto.obras.aniosOriginales) {
      expect(anio).toBeGreaterThanOrEqual(compacto.anios.desde);
      expect(anio).toBeLessThanOrEqual(compacto.anios.hasta);
    }
  });
});
