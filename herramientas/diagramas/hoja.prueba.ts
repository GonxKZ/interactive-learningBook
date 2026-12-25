import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { aSvg } from './diagrama.ts';
import { abrirHoja, recorrido } from './hoja.ts';
import type { CajaPuesta, Hoja, Lado } from './hoja.ts';
import type { Letra } from './letra.ts';

/** Una letra en la que todas miden lo mismo: media altura. Así las cuentas se pueden hacer de cabeza. */
const LETRA: Letra = {
  ancho: (texto, _cara, tamano) => Array.from(texto).length * tamano * 0.5,
  incrustar: () => Promise.resolve(''),
};
/** Lo que dice la hoja al cerrarla, renglón a renglón. Si todo está bien, nada. */
function alCerrar(
  dibujar: (hoja: Hoja) => void,
  sitio: { ancho: number; alto?: number } = { ancho: 600 },
): string[] {
  const hoja = abrirHoja(LETRA, sitio);
  dibujar(hoja);
  try {
    hoja.cerrar();
    return [];
  } catch (error) {
    return error instanceof Error ? error.message.split('\n') : [String(error)];
  }
}

describe('una hoja no se cierra si', () => {
  it('dos cajas se pisan', () => {
    const queja = alCerrar((hoja) => {
      hoja.caja({ x: 20, y: 20, ancho: 200 }, { titulo: 'Una' });
      hoja.caja({ x: 150, y: 30, ancho: 200 }, { titulo: 'Otra' });
    });
    expect(queja).toEqual(['«Una» y «Otra» se pisan']);
  });

  it('una palabra es más ancha que su caja', () => {
    const queja = alCerrar((hoja) => {
      hoja.caja({ x: 20, y: 20, ancho: 80 }, { titulo: 'Esternocleidomastoideo' });
    });
    expect(queja).toEqual(['«Esternocleidomastoideo» no cabe en 52']);
  });

  it('algo se sale', () => {
    const queja = alCerrar(
      (hoja) => {
        hoja.caja({ x: 500, y: 20, ancho: 120 }, { titulo: 'Caja' });
        hoja.texto({ x: 560, y: 200 }, 'un letrero');
      },
      { ancho: 600, alto: 300 },
    );
    expect(queja).toEqual(['«Caja» se sale de la hoja', 'El letrero «un letrero» se sale de la hoja']);
  });

  it('una flecha cruza una caja que no es de las suyas', () => {
    const queja = alCerrar((hoja) => {
      const [una, , otra] = hoja.fila({ x: 20, y: 20, ancho: 560 }, [
        { titulo: 'Una' },
        { titulo: 'Dos' },
        { titulo: 'Tres' },
      ]);
      if (una !== undefined && otra !== undefined) hoja.flecha([una, 'derecha'], [otra, 'izquierda']);
    });
    expect(queja).toEqual(['La flecha de «Una» a «Tres» cruza «Dos»']);
  });

  it('un letrero pisa una caja, otro letrero o una flecha', () => {
    const queja = alCerrar((hoja) => {
      const una = hoja.caja({ x: 20, y: 20, ancho: 100 }, { titulo: 'Una' });
      const otra = hoja.caja({ x: 400, y: 20, ancho: 100 }, { titulo: 'Otra' });
      hoja.flecha([una, 'derecha'], [otra, 'izquierda']);
      hoja.texto({ x: 100, y: 25 }, 'encima');
      hoja.texto({ x: 200, y: 100 }, 'aquí');
      hoja.texto({ x: 210, y: 104 }, 'y aquí');
    });
    expect(queja).toEqual([
      'El letrero «encima» pisa «Una»',
      'El letrero «encima» pisa la flecha de «Una» a «Otra»',
      'Los letreros «aquí» y «y aquí» se pisan',
    ]);
  });

  it('el letrero de una flecha va pegado a una caja', () => {
    // «si todo va bien» mide 101 con esta letra. Con 104 entre las dos cajas cabe, pero no se separa de ellas.
    const entre = (hueco: number) =>
      alCerrar((hoja) => {
        const una = hoja.caja({ x: 20, y: 60, ancho: 100, alto: 120 }, { titulo: 'Una' });
        const otra = hoja.caja({ x: 120 + hueco, y: 60, ancho: 100, alto: 120 }, { titulo: 'Otra' });
        hoja.flecha([una, 'derecha'], [otra, 'izquierda'], { texto: 'si todo va bien' });
      });
    expect(entre(104)).toEqual([
      'El letrero «si todo va bien» va pegado a «Una»',
      'El letrero «si todo va bien» va pegado a «Otra»',
    ]);
    expect(entre(116)).toEqual([]);
  });

  it('un texto pide más renglones de los que tiene', () => {
    const en = (ancho: number) =>
      alCerrar((hoja) => {
        hoja.texto({ x: 20, y: 20, ancho }, 'De la gramática al programa', { tamano: 14, renglones: 1 });
      });
    expect(en(150)).toEqual(['«De la gramática al programa» pide 2 renglones y tiene 1']);
    expect(en(200)).toEqual([]);
  });

  it('una caja queda a medias dentro de un marco', () => {
    const queja = alCerrar((hoja) => {
      hoja.marco({ x: 20, y: 20, ancho: 200, alto: 200 }, 'El marco');
      hoja.caja({ x: 40, y: 60, ancho: 100 }, { titulo: 'Dentro' });
      hoja.caja({ x: 180, y: 120, ancho: 100 }, { titulo: 'A medias' });
    });
    expect(queja).toEqual(['«A medias» queda a medias en «El marco»']);
  });
});

const palabra = fc.stringMatching(/^[a-zñáéíóú]{1,9}$/u);
const frase = fc.array(palabra, { minLength: 1, maxLength: 20 }).map((palabras) => palabras.join(' '));

test.prop([
  fc.array(fc.record({ titulo: frase, texto: frase }), { minLength: 1, maxLength: 4 }),
  fc.integer({ min: 8, max: 60 }),
])(
  'las cajas de una fila miden lo mismo de alto, no se pisan y llegan justo hasta el final',
  (cajas, hueco) => {
    const hoja = abrirHoja(LETRA, { ancho: 920 });
    const puestas = hoja.fila({ x: 40, y: 40, ancho: 840, hueco }, cajas);
    expect(() => hoja.cerrar()).not.toThrow();
    expect(new Set(puestas.map(({ alto }) => alto)).size).toBe(1);
    const ultima = puestas.at(-1);
    expect((ultima?.x ?? 0) + (ultima?.ancho ?? 0)).toBeCloseTo(880);
  },
);

const NINGUNO: readonly [number, number] = [NaN, NaN];
const LADOS = ['arriba', 'abajo', 'izquierda', 'derecha'] as const satisfies readonly Lado[];
const caja = fc
  .record({
    x: fc.integer({ min: 0, max: 800 }),
    y: fc.integer({ min: 0, max: 800 }),
    ancho: fc.integer({ min: 40, max: 300 }),
    alto: fc.integer({ min: 30, max: 200 }),
  })
  .map((zona): CajaPuesta => ({ ...zona, nombre: 'caja' }));
const enElBorde = ({ x, y, ancho, alto }: CajaPuesta, [px, py]: readonly [number, number]): boolean =>
  ((px === x || px === x + ancho) && py >= y && py <= y + alto) ||
  ((py === y || py === y + alto) && px >= x && px <= x + ancho);

test.prop([caja, caja, fc.constantFrom(...LADOS), fc.constantFrom(...LADOS)])(
  'una flecha sale del borde de una caja, llega al de la otra y va siempre recta o en ángulo recto',
  (desde, hasta, sale, entra) => {
    const puntos = recorrido([desde, sale], [hasta, entra]);
    const [primero, ultimo] = [puntos[0] ?? NINGUNO, puntos.at(-1) ?? NINGUNO];
    expect(enElBorde(desde, primero)).toBe(true);
    // Si las dos están casi a la misma altura, la flecha va recta y puede llegar a menos de un píxel del borde.
    expect(enElBorde(hasta, ultimo) || puntos.length === 2).toBe(true);
    puntos.slice(1).forEach(([x, y], i) => {
      const [antesX, antesY] = puntos[i] ?? NINGUNO;
      expect(x === antesX || y === antesY).toBe(true);
    });
  },
);

it('el archivo lleva su descripción, y lo que se escribe no se confunde con etiquetas', () => {
  const hoja = abrirHoja(LETRA, { ancho: 300 });
  hoja.caja({ x: 20, y: 20, ancho: 260 }, { titulo: 'std::vector<int> & "co"' });
  const { trazos, alto } = hoja.cerrar();
  const svg = aSvg({ cuenta: 'Una caja con <int>', ancho: 300, alto }, trazos, {
    tema: 'claro',
    letra: LETRA,
    fuentes: '',
  });
  expect(svg).toContain('aria-label="Una caja con &lt;int&gt;"');
  expect(Array.from(svg.matchAll(/>([^<]*)<\/text>/gu), ([, dicho]) => dicho)).toEqual([
    'std::vector&lt;int&gt;',
    '&amp;',
    '&quot;co&quot;',
  ]);
});
