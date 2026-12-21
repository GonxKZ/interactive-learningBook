import { describe, expect, it } from 'vitest';
import {
  cifra,
  cuantasObras,
  etiquetaDeCondicion,
  FAMILIAS_DE_LICENCIA,
  NOMBRE_DE_FACETA,
  NOMBRE_DE_NIVEL,
  NOMBRE_DE_ORDEN,
  NOMBRE_DE_TIPO,
  nombreDeLicencia,
  nombreDeRuta,
  TIPOS_EN_ORDEN,
} from './nombres.ts';
import { FACETAS, FILTRO_INICIAL, ORDENES } from './filtro.ts';

const distintos = (valores: readonly string[]): boolean => new Set(valores).size === valores.length;

describe('nombres de las opciones', () => {
  it('cada tipo y cada nivel tiene un nombre propio', () => {
    expect(TIPOS_EN_ORDEN).toEqual(['libro', 'articulo', 'especificacion', 'curso', 'comercial']);
    for (const nombres of [
      Object.values(NOMBRE_DE_TIPO),
      Object.values(NOMBRE_DE_NIVEL),
      FACETAS.map((faceta) => NOMBRE_DE_FACETA[faceta]),
      ORDENES.map((orden) => NOMBRE_DE_ORDEN[orden]),
    ]) {
      expect(nombres.every((nombre) => nombre.trim() !== '')).toBe(true);
      expect(distintos(nombres)).toBe(true);
    }
  });

  it('nombra en castellano las familias de licencias que conoce y deja las demás como vienen', () => {
    expect(nombreDeLicencia('Official Standards / Vendor Docs')).toBe(
      'Normas y documentación de fabricantes',
    );
    expect(nombreDeLicencia('Zlib')).toBe('Zlib');
  });

  it('cada familia de licencias tiene una clave que cabe en una dirección y un nombre, sin repetir', () => {
    for (const { familia, clave, etiqueta } of FAMILIAS_DE_LICENCIA) {
      expect(familia.trim()).not.toBe('');
      expect(clave).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
      expect(etiqueta.trim()).not.toBe('');
    }
    expect(distintos(FAMILIAS_DE_LICENCIA.map(({ familia }) => familia))).toBe(true);
    expect(distintos(FAMILIAS_DE_LICENCIA.map(({ clave }) => clave))).toBe(true);
    expect(distintos(FAMILIAS_DE_LICENCIA.map(({ etiqueta }) => etiqueta))).toBe(true);
  });

  it('las licencias van de la más libre a la más cerrada', () => {
    expect(FAMILIAS_DE_LICENCIA.at(0)?.clave).toBe('dominio-publico');
    expect(FAMILIAS_DE_LICENCIA.at(-1)?.clave).toBe('derechos-reservados');
  });

  it('una ruta se nombra sin el número que lleva delante, con cualquier raya', () => {
    expect(nombreDeRuta('Ruta 1 — Ascendente completa')).toBe('Ascendente completa');
    expect(nombreDeRuta('Ruta 10 — Bare-metal y tiempo real')).toBe('Bare-metal y tiempo real');
    expect(nombreDeRuta('Ruta  7– Motores')).toBe('Motores');
    expect(nombreDeRuta('Ruta 3:Memoria')).toBe('Memoria');
    expect(nombreDeRuta('Ruta 4 - Historia')).toBe('Historia');
  });

  it('un título que no empieza por «Ruta n» se queda como está', () => {
    expect(nombreDeRuta('Vuelta a la Ruta 2 — Descendente')).toBe('Vuelta a la Ruta 2 — Descendente');
    expect(nombreDeRuta('Ruta sin número — Algo')).toBe('Ruta sin número — Algo');
  });
});

describe('cifras y recuentos para leer', () => {
  it('escribe los millares como manda la RAE: cuatro cifras juntas y, desde cinco, con espacio fino', () => {
    expect(cifra(0)).toBe('0');
    expect(cifra(999)).toBe('999');
    expect(cifra(1753)).toBe('1753');
    expect(cifra(16384)).toBe('16\u202F384');
    expect(cifra(1234567)).toBe('1\u202F234\u202F567');
  });

  it('dice cuántas obras hay, en singular, en plural o ninguna', () => {
    expect(cuantasObras(0)).toBe('Ninguna obra');
    expect(cuantasObras(1)).toBe('1 obra');
    expect(cuantasObras(1753)).toBe('1753 obras');
  });

  it('nombra cada condición del filtro al proponer quitarla', () => {
    expect(etiquetaDeCondicion({ tipo: 'texto' }, { ...FILTRO_INICIAL, texto: 'lamport' })).toBe(
      'búsqueda «lamport»',
    );
    expect(
      etiquetaDeCondicion({ tipo: 'anios' }, { ...FILTRO_INICIAL, anios: { desde: 1970, hasta: 1980 } }),
    ).toBe('años 1970–1980');
    expect(
      etiquetaDeCondicion({ tipo: 'anios' }, { ...FILTRO_INICIAL, anios: { desde: 1978, hasta: 1978 } }),
    ).toBe('año 1978');
    expect(etiquetaDeCondicion({ tipo: 'anios' }, FILTRO_INICIAL)).toBe('años');
    expect(etiquetaDeCondicion({ tipo: 'faceta', faceta: 'carpeta' }, FILTRO_INICIAL)).toBe('Carpeta');
  });
});
