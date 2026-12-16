import { describe, expect, it } from 'vitest';
import type { Escena } from '../dibujo/escena.ts';
import { estiloDeLegibilidad } from './legibilidad.ts';

function escenaCon(cuerpos: readonly number[]): Escena {
  return {
    ancho: 1100,
    alto: 400,
    titulo: 'Prueba',
    descripcion: 'Prueba',
    elementos: cuerpos.map((cuerpo, numero) => ({
      tipo: 'rotulo',
      clase: 'nombre',
      para: `p${String(numero)}`,
      letra: 'interfaz',
      peso: 600,
      cuerpo,
      numero: numero === 0 ? 1 : null,
      renglones: [{ texto: 'x', x: 0, base: cuerpo, ancho: 10 }],
      ancla: 'start',
      caja: { x: 0, y: 0, ancho: 10, alto: cuerpo },
      llamada: null,
    })),
  };
}

describe('los rótulos que sin JavaScript no se leerían', () => {
  it('se esconden por debajo de la anchura a la que medirían menos de 11 píxeles', () => {
    // Con cuerpo 22 manda la anchura mínima (550 px); el de 10 deja de leerse por debajo de 1210 px.
    expect(estiloDeLegibilidad(escenaCon([22, 10]), 'lam-x')).toBe(
      '@container (width < 1210px){.lamina[data-lamina="lam-x"]:not([data-viva]) [data-cuerpo="10"]{visibility:hidden}}',
    );
  });

  it('no esconde nada que se lea a la anchura mínima del dibujo', () => {
    expect(estiloDeLegibilidad(escenaCon([22, 22]), 'lam-x')).toBe('');
  });

  it('con el controlador en marcha no esconde nada: lo decide él', () => {
    expect(estiloDeLegibilidad(escenaCon([22, 10]), 'lam-x')).toContain(':not([data-viva])');
  });
});
