import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ajustesDeRespaldo, anchoMedio, RESPALDOS, TEXTO_DE_REFERENCIA, varianteDe } from './respaldos.ts';
import { abrirSfnt, medir } from './sfnt.ts';

const deModulos = (ruta: string): Uint8Array =>
  new Uint8Array(readFileSync(new URL(`../../node_modules/${ruta}`, import.meta.url)));

describe('ancho medio', () => {
  it('es el avance medio por carácter, en emes', () => {
    const charis = medir(abrirSfnt(deModulos('@fontsource/charis/files/charis-latin-400-normal.woff')));
    expect(anchoMedio(charis, 'ae')).toBeCloseTo((1042 + 1004) / 2 / 2048, 12);
    const iosevka = medir(abrirSfnt(deModulos('@fontsource/iosevka/files/iosevka-latin-400-normal.woff')));
    expect(anchoMedio(iosevka, TEXTO_DE_REFERENCIA)).toBe(0.5);
  });

  it('se niega a medir un texto con caracteres que la fuente no tiene', () => {
    const iosevka = medir(abrirSfnt(deModulos('@fontsource/iosevka/files/iosevka-latin-400-normal.woff')));
    expect(() => anchoMedio(iosevka, 'a😀')).toThrow(/no tiene «😀»/u);
    expect(() => anchoMedio(iosevka, '')).toThrow(/vacío/u);
  });

  it('el texto de referencia es español corriente: tildes, eñes, cifras y puntuación', () => {
    expect(TEXTO_DE_REFERENCIA).toMatch(/[áéíóú]/u);
    expect(TEXTO_DE_REFERENCIA).toMatch(/ñ/u);
    expect(TEXTO_DE_REFERENCIA).toMatch(/\d/u);
    expect(TEXTO_DE_REFERENCIA.length).toBeGreaterThan(300);
  });
});

describe('ajustes de una letra de respaldo', () => {
  it('escala el respaldo para que ocupe lo mismo y le da las métricas verticales de la letra buena', () => {
    const ajustes = ajustesDeRespaldo(
      { unidadesPorEm: 1000, ascendente: 900, descendente: 300, separacion: 0, anchoMedio: 0.5 },
      0.4,
    );
    expect(ajustes.tamano).toBeCloseTo(1.25, 12);
    expect(ajustes.ascendente).toBeCloseTo(0.9 / 1.25, 12);
    expect(ajustes.descendente).toBeCloseTo(0.3 / 1.25, 12);
    expect(ajustes.separacion).toBe(0);
  });
});

describe('medidas guardadas de las letras de respaldo', () => {
  const casos = Object.values(RESPALDOS).flat();

  it('cada respaldo dice de qué archivo salió su medida y con qué nombres se busca en el sistema', () => {
    for (const respaldo of casos) {
      expect(respaldo.locales.length).toBeGreaterThan(0);
      expect(respaldo.medidoEn).toMatch(/\.ttf /u);
      expect(respaldo.anchoMedio).toBeGreaterThan(0.3);
      expect(respaldo.anchoMedio).toBeLessThan(0.7);
    }
  });

  // Solo se puede comprobar donde estén instaladas: en el equipo donde se midieron lo están.
  for (const respaldo of casos) {
    const [archivo = ''] = respaldo.medidoEn.split(' ');
    const ruta = `/usr/share/fonts/truetype/liberation/${archivo}`;
    it.skipIf(!existsSync(ruta))(`${archivo} mide lo que dice`, () => {
      const medidas = medir(abrirSfnt(new Uint8Array(readFileSync(ruta))));
      expect(anchoMedio(medidas, TEXTO_DE_REFERENCIA)).toBeCloseTo(respaldo.anchoMedio, 6);
    });
  }
});

describe('variante del sistema para cada cara', () => {
  it('usa la negrita desde el seminegro', () => {
    expect([
      varianteDe(400, 'normal'),
      varianteDe(500, 'italic'),
      varianteDe(600, 'normal'),
      varianteDe(700, 'italic'),
    ]).toEqual(['normal', 'cursiva', 'negrita', 'negrita-cursiva']);
  });
});
