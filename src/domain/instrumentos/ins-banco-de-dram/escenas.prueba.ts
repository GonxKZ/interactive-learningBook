import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelBanco } from './instrumento.ts';

probarMesa(mesaDelBanco);

describe('las escenas que cita el capítulo de la DRAM', () => {
  it('son estas cuatro', () => {
    expect(mesaDelBanco.escenarios.map(({ id }) => id)).toEqual([
      'acertar-o-chocar',
      'un-bufer-por-subarray',
      'golpear-una-fila',
      'ordena-la-cola',
    ]);
  });

  it.each([
    ['acertar-o-chocar', 'Algo más del doble'],
    ['un-bufer-por-subarray', '2, una por fila'],
    ['golpear-una-fila', 'Solo con un repaso cada 64 ms'],
    ['ordena-la-cola', '16, una por petición'],
  ])('la respuesta de «%s» es «%s»', (id, opcion) => {
    const escena = mesaDelBanco.escenarios.find((otra) => otra.id === id);
    if (escena?.prediccion === undefined) throw new Error(`Falta ${id}`);
    const respuesta = responderEscena(mesaDelBanco.motor, escena);
    expect(respuesta).toMatchObject({ opcion: escena.prediccion.opciones.indexOf(opcion) });
  });
});
