import { describe, expect, it } from 'vitest';
import type { Escena } from './escena.ts';
import { anchoMinimoDe, estampar, estiloDeLegibilidad } from './estampar.tsx';

function escenaCon(cuerpos: readonly number[], numeradas = 1): Escena {
  return {
    ancho: 1100,
    alto: 400,
    titulo: 'Prueba',
    descripcion: 'Prueba',
    elementos: cuerpos.map((cuerpo, numero) => ({
      tipo: 'rotulo',
      clase: numero < numeradas ? 'nombre' : 'nota',
      para: `p${String(numero)}`,
      letra: 'interfaz',
      peso: 600,
      cuerpo,
      numero: numero < numeradas ? numero + 1 : null,
      renglones: [
        { texto: 'uno', x: 0, base: cuerpo, ancho: 10 },
        { texto: 'dos', x: 0, base: 2 * cuerpo, ancho: 10 },
      ],
      ancla: 'start',
      caja: { x: 0, y: 0, ancho: 10, alto: 2 * cuerpo },
      llamada: null,
    })),
  };
}

describe('los rótulos que sin JavaScript no se leerían', () => {
  it('se esconden por debajo de la anchura a la que medirían menos de 11 píxeles', () => {
    // Con cuerpo 22 manda la anchura mínima (550 px); el de 10 deja de leerse por debajo de 1210 px.
    expect(estiloDeLegibilidad(escenaCon([22, 10]), 'lam-x')).toBe(
      [
        '@container (width < 1210px){.lamina[data-lamina="lam-x"]:not([data-viva]) [data-cuerpo="10"]{visibility:hidden}',
        '.lamina[data-lamina="lam-x"]:not([data-viva]) [data-en-vez-de="10"]{visibility:visible}}',
        '@container (width < 550px){.paginas .lamina[data-lamina="lam-x"]:not([data-viva]) [data-cuerpo="22"]{visibility:hidden}',
        '.paginas .lamina[data-lamina="lam-x"]:not([data-viva]) [data-en-vez-de="22"]{visibility:visible}}',
      ].join(''),
    );
  });

  it('solo esconde lo que se lee a la anchura mínima en una página del libro, donde el dibujo encoge más', () => {
    const estilo = estiloDeLegibilidad(escenaCon([22, 22]), 'lam-x');
    expect(estilo).toMatch(/^@container \(width < 550px\)/u);
    expect(estilo.split('.lamina').length).toBe(estilo.split('.paginas .lamina').length);
  });
});

describe('la estampa de una escena', () => {
  it('se puede encoger hasta que el nombre numerado más grande mide 11 píxeles', () => {
    expect(anchoMinimoDe(escenaCon([22, 40]))).toBe(550);
    expect(anchoMinimoDe(escenaCon([22, 40], 2))).toBe(303);
    expect(anchoMinimoDe(escenaCon([22, 40], 0))).toBe(0);
  });

  it('dice qué se lee a su tamaño natural, y de qué pieza es el nombre', () => {
    expect(estampar(escenaCon([22, 11, 10]), 'lam-x', []).rotulos).toEqual([
      { texto: 'uno dos', pieza: 'p0', caja: { x: 0, y: 0, ancho: 10, alto: 44 }, cuerpo: 22 },
      { texto: 'uno dos', pieza: null, caja: { x: 0, y: 0, ancho: 10, alto: 22 }, cuerpo: 11 },
    ]);
  });
});
