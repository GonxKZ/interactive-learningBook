/** La lámina «Del sitio al valor» dice los bytes que salen al ejecutar los programas del capítulo. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-objeto-valor-y-representacion/lamina.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { salidaDe } from './_salidas.ts';

const pieza = (id: string): string => lamina.piezas.find((una) => una.id === id)?.queEs ?? '';

describe('los datos de la lámina', () => {
  it('están completos y bien unidos', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('los bytes del −0 son los que imprime `bytes.c`', () => {
    expect(salidaDe('bytes', 'ejecutar')).toContain('00 00 00 00 00 00 00 80');
    expect(pieza('v')).toContain('`00 00 00 00 00 00 00 80`');
  });

  it('los bytes de la partícula son los que imprime `relleno.c`', () => {
    expect(salidaDe('relleno', 'ejecutar')).toContain('72 aa aa aa 07 00 00 00');
    expect(lamina.piezas.find(({ id }) => id === 'p')?.detalle?.[0]).toContain('`72 aa aa aa 07 00 00 00`');
  });
});
