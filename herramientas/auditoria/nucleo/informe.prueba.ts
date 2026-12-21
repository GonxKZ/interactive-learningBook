import { describe, expect, it } from 'vitest';
import { caja } from './_pruebas/fabrica.ts';
import type { Defecto } from './defectos.ts';
import { agruparHallazgos, excepcionesSobrantes, informeHtml, resumen } from './informe.ts';

const defecto = (
  clase: Defecto['clase'],
  mensaje: string,
  selectores: readonly string[],
): Defecto & { recorte: string | null } => ({
  clase,
  mensaje,
  implicados: selectores.map((selector) => ({
    elemento: 0,
    selector,
    descripcion: selector,
    caja: caja(0, 0, 1, 1),
  })),
  recorte: `${selectores.join('')}.png`,
});

describe('hallazgos', () => {
  it('el mismo defecto en varias condiciones es un solo hallazgo, con todas ellas', () => {
    const hallazgos = agruparHallazgos([
      {
        pagina: '/a/',
        condicion: '320-claro',
        defectos: [defecto('solape', '«L1» y «L2» se pisan: 4 × 3 px en común', ['#l1', '#l2'])],
      },
      {
        pagina: '/a/',
        condicion: '390-claro',
        defectos: [defecto('solape', '«L1» y «L2» se pisan: 2 × 3 px en común', ['#l1', '#l2'])],
      },
      { pagina: '/a/', condicion: '320-oscuro', defectos: [defecto('contraste', 'poco', ['#l1'])] },
      { pagina: '/b/', condicion: '320-claro', defectos: [defecto('solape', 'otro', ['#l1', '#l2'])] },
    ]);
    expect(
      hallazgos.map(({ pagina, clase, condiciones, mensaje, recorte }) => ({
        pagina,
        clase,
        condiciones,
        mensaje,
        recorte,
      })),
    ).toEqual([
      {
        pagina: '/a/',
        clase: 'solape',
        condiciones: ['320-claro', '390-claro'],
        mensaje: '«L1» y «L2» se pisan: 4 × 3 px en común',
        recorte: '#l1#l2.png',
      },
      { pagina: '/a/', clase: 'contraste', condiciones: ['320-oscuro'], mensaje: 'poco', recorte: '#l1.png' },
      { pagina: '/b/', clase: 'solape', condiciones: ['320-claro'], mensaje: 'otro', recorte: '#l1#l2.png' },
    ]);
  });

  it('los defectos sin elemento se agrupan por su mensaje', () => {
    const consola = (mensaje: string): Defecto & { recorte: null } => ({
      clase: 'consola',
      mensaje,
      implicados: [],
      recorte: null,
    });
    const hallazgos = agruparHallazgos([
      { pagina: '/a/', condicion: '320-claro', defectos: [consola('error uno'), consola('error dos')] },
      { pagina: '/a/', condicion: '390-claro', defectos: [consola('error uno')] },
    ]);
    expect(hallazgos.map(({ mensaje, condiciones }) => [mensaje, condiciones.length])).toEqual([
      ['error uno', 2],
      ['error dos', 1],
    ]);
  });
});

describe('excepciones que sobran', () => {
  it('una declaración que no perdonó nada en ninguna condición ya no hace falta', () => {
    const sobrantes = excepcionesSobrantes(
      [
        {
          pagina: '/a/',
          declaraciones: [
            { selector: '#g', valor: 'permite-cruce: la flecha cruza a propósito', usada: false },
          ],
        },
        {
          pagina: '/a/',
          declaraciones: [
            { selector: '#g', valor: 'permite-cruce: la flecha cruza a propósito', usada: true },
          ],
        },
        {
          pagina: '/b/',
          declaraciones: [{ selector: '#h', valor: 'permite-solape: dos capas a propósito', usada: false }],
        },
      ],
      [
        { pagina: '/b/', selector: '#x', defecto: 'vacio', motivo: 'se rellena al hidratar la isla' },
        { pagina: '/a/', mensaje: 'fuente', defecto: 'peticion', motivo: 'una fuente que viene de fuera' },
      ],
      new Set([1]),
    );
    expect(sobrantes.map(({ pagina, mensaje }) => [pagina, mensaje])).toEqual([
      [
        '/b/',
        '#h: «permite-solape: dos capas a propósito» no ha perdonado nada; si el defecto ya no está, bórrala',
      ],
      [
        '/b/',
        'La excepción 1 del archivo (vacio en #x) no ha perdonado nada; si el defecto ya no está, bórrala',
      ],
    ]);
  });
});

describe('resumen y página del informe', () => {
  const hallazgos = agruparHallazgos([
    {
      pagina: '/a/',
      condicion: '320-claro',
      defectos: [defecto('solape', '«<b>L1</b>» y «L2» se pisan', ['#l1', '#l2'])],
    },
    { pagina: '/a/', condicion: '320-claro', defectos: [defecto('contraste', 'poco contraste', ['#p'])] },
  ]);

  it('el resumen cuenta por clase y dice dónde está el informe', () => {
    expect(
      resumen(hallazgos, { paginas: 1, condiciones: 27, segundos: 12.34, carpeta: 'reports/visual' }),
    ).toEqual(
      [
        '2 defectos en 1 página (27 condiciones, 12,3 s):',
        '',
        '/a/',
        '  Textos o controles que se pisan: «<b>L1</b>» y «L2» se pisan',
        '    #l1, #l2 · 320-claro',
        '  Contraste insuficiente: poco contraste',
        '    #p · 320-claro',
        '',
        'Informe con las imágenes de cada defecto: reports/visual/index.html',
      ].join('\n'),
    );
    expect(resumen([], { paginas: 3, condiciones: 27, segundos: 2, carpeta: 'r' })).toBe(
      'Ningún defecto en 3 páginas (27 condiciones, 2 s).',
    );
  });

  it('la página del informe escapa lo que viene de la página auditada', () => {
    const html = informeHtml(hallazgos, { paginas: 1, condiciones: 27, segundos: 1, carpeta: '.' });
    expect(html).toContain('&lt;b&gt;L1&lt;/b&gt;');
    expect(html).not.toContain('<b>L1</b>');
    expect(html).toContain('<img src="#l1#l2.png"');
    expect(html).toContain('lang="es"');
  });
});
