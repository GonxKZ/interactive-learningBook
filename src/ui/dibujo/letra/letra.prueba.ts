import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { leerMetricas } from './metricas.ts';
import { abrirTipografia } from './sfnt.ts';
import { alturasDe, caracteresSinLetra, medirTexto } from './tipografias.ts';

const requerir = createRequire(import.meta.url);
const bytes = (paquete: string, archivo: string): Uint8Array =>
  new Uint8Array(readFileSync(requerir.resolve(`${paquete}/files/${archivo}`)));

describe('abrir archivos de letra', () => {
  it('WOFF y WOFF2 de la misma letra dan las mismas métricas', () => {
    const woff = leerMetricas(abrirTipografia(bytes('@fontsource/charis', 'charis-latin-400-normal.woff')));
    const woff2 = leerMetricas(abrirTipografia(bytes('@fontsource/charis', 'charis-latin-400-normal.woff2')));
    for (const caracter of 'aMñ0 «»') {
      const codigo = caracter.codePointAt(0) ?? 0;
      expect(woff2.avance(woff2.glifo(codigo) ?? 0)).toBe(woff.avance(woff.glifo(codigo) ?? 0));
    }
  });

  it('rechaza lo que no es una letra', () => {
    expect(() => abrirTipografia(new TextEncoder().encode('<!doctype html>'))).toThrow(
      /No es un archivo de letra/u,
    );
  });
});

describe('medir texto', () => {
  // Valores leídos con fontTools en los mismos archivos: Charis tiene 2048 unidades por eme.
  it('Charis mide lo que dicen sus tablas', () => {
    expect(['a', 'M', '0', ' '].map((c) => medirTexto(c, { letra: 'texto', peso: 400 }, 2048))).toEqual([
      1042, 1794, 1153, 600,
    ]);
  });

  it('en Iosevka las letras miden medio cuerpo, pero una flecha mide el cuerpo entero', () => {
    expect(medirTexto('Caché L1 «sí»', { letra: 'codigo', peso: 400 }, 10)).toBe(65);
    expect(medirTexto('→', { letra: 'codigo', peso: 400 }, 10)).toBe(10);
  });

  // Comparado con Chrome 159 (getComputedTextLength, sin interletraje ni ligaduras): difiere en menos
  // de 0,014 unidades a cuerpo 100, que es el redondeo del navegador a 1/64 de píxel.
  it('Archivo al 88 % de anchura mide como en el navegador, en varios pesos', () => {
    expect(medirTexto('Caché L1 de datos', { letra: 'interfaz', peso: 400 }, 100)).toBeCloseTo(735.5, 6);
    expect(medirTexto('Caché L1 de datos', { letra: 'interfaz', peso: 500 }, 100)).toBeCloseTo(747.7, 6);
    expect(medirTexto('Caché L1 de datos', { letra: 'interfaz', peso: 700 }, 100)).toBeCloseTo(783.3, 6);
    expect(medirTexto('Búfer de reordenación (ROB)', { letra: 'interfaz', peso: 400 }, 100)).toBeCloseTo(
      1169.7,
      6,
    );
  });

  it('a la anchura normal, Archivo es más ancha', () => {
    const tablas = abrirTipografia(bytes('@fontsource-variable/archivo', 'archivo-latin-wdth-normal.woff2'));
    const normal = leerMetricas(tablas, { wdth: 100, wght: 400 });
    const estrecha = leerMetricas(tablas, { wdth: 88, wght: 400 });
    const glifo = normal.glifo('M'.codePointAt(0) ?? 0) ?? 0;
    expect(normal.avance(glifo)).toBeGreaterThan(estrecha.avance(glifo));
  });

  it('dice qué caracteres no tiene una letra y se niega a medirlos', () => {
    expect(caracteresSinLetra('μ → ≤ ñ «»', { letra: 'interfaz', peso: 400 })).toEqual(['μ', '→', '≤']);
    expect(caracteresSinLetra('μ → ≤ ñ', { letra: 'codigo', peso: 400 })).toEqual([]);
    expect(() => medirTexto('2 µs → 3', { letra: 'interfaz', peso: 400 }, 12)).toThrow(/U\+00B5|U\+2192/u);
  });

  it('no inventa pesos que una letra fija no tiene', () => {
    expect(() => medirTexto('a', { letra: 'texto', peso: 300 }, 12)).toThrow(/no tiene peso 300/u);
  });

  it('da las alturas de la letra en fracciones del cuerpo', () => {
    expect(alturasDe({ letra: 'codigo', peso: 400 })).toEqual({
      ascendente: 0.965,
      descendente: 0.285,
      mayusculas: 0.735,
      equis: 0.52,
    });
  });
});
