import { describe, expect, it } from 'vitest';
import { porcentaje, reglaDeCara, reglaDeRespaldo } from './css.ts';

describe('porcentajes', () => {
  it('redondea a centésimas y quita los ceros que sobran', () => {
    expect([porcentaje(1.07421875), porcentaje(0.5), porcentaje(0), porcentaje(1.000004)]).toEqual([
      '107.42%',
      '50%',
      '0%',
      '100%',
    ]);
  });
});

describe('regla @font-face de una cara propia', () => {
  it('declara archivo, peso, estilo, rango y métricas, y no bloquea el texto', () => {
    expect(
      reglaDeCara({
        familia: 'Estratos Texto',
        peso: 400,
        estilo: 'italic',
        archivo: '/fuentes/estratos-texto-400-italic-nucleo.0123456789.woff2',
        rango: 'U+20-7E, U+A0-FF',
        metricas: { ascendente: 1.07421875, descendente: 0.244140625, separacion: 0 },
      }),
    ).toBe(
      [
        '@font-face {',
        "  font-family: 'Estratos Texto';",
        "  src: url('/fuentes/estratos-texto-400-italic-nucleo.0123456789.woff2') format('woff2');",
        '  font-weight: 400;',
        '  font-style: italic;',
        '  font-display: optional;',
        '  unicode-range: U+20-7E, U+A0-FF;',
        '  ascent-override: 107.42%;',
        '  descent-override: 24.41%;',
        '  line-gap-override: 0%;',
        '}',
      ].join('\n'),
    );
  });

  it('una fuente variable declara el intervalo de pesos', () => {
    expect(
      reglaDeCara({
        familia: 'Estratos Interfaz',
        peso: [400, 700],
        estilo: 'normal',
        archivo: '/fuentes/x.woff2',
        rango: 'U+20',
        metricas: { ascendente: 0.878, descendente: 0.21, separacion: 0 },
      }),
    ).toContain('  font-weight: 400 700;\n');
  });

  it('activa rasgos OpenType cuando la cara los pide', () => {
    expect(
      reglaDeCara({
        familia: 'Estratos Código',
        peso: 400,
        estilo: 'normal',
        archivo: '/fuentes/x.woff2',
        rango: 'U+20-7E',
        metricas: { ascendente: 0.965, descendente: 0.285, separacion: 0 },
        rasgosActivos: ['NWID'],
      }),
    ).toContain("  font-feature-settings: 'NWID';\n");
  });
});

describe('regla @font-face de un respaldo', () => {
  it('busca la letra en el sistema y la ajusta', () => {
    expect(
      reglaDeRespaldo({
        familia: 'Estratos Texto respaldo',
        peso: 600,
        estilo: 'normal',
        locales: ['Times New Roman Bold', 'TimesNewRomanPS-BoldMT'],
        ajustes: { tamano: 1.2345, ascendente: 0.87, descendente: 0.2, separacion: 0 },
      }),
    ).toBe(
      [
        '@font-face {',
        "  font-family: 'Estratos Texto respaldo';",
        "  src: local('Times New Roman Bold'), local('TimesNewRomanPS-BoldMT');",
        '  font-weight: 600;',
        '  font-style: normal;',
        '  size-adjust: 123.45%;',
        '  ascent-override: 87%;',
        '  descent-override: 20%;',
        '  line-gap-override: 0%;',
        '}',
      ].join('\n'),
    );
  });

  it('no admite nombres que romperían la regla', () => {
    expect(() =>
      reglaDeRespaldo({
        familia: "Mala'",
        peso: 400,
        estilo: 'normal',
        locales: ['Arial'],
        ajustes: { tamano: 1, ascendente: 1, descendente: 0, separacion: 0 },
      }),
    ).toThrow(/comilla/u);
  });
});
