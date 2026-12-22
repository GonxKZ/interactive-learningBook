import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeTransferencias } from './instrumento.ts';

probarMesa(mesaDeTransferencias);

describe('las escenas que cita el capítulo de mover datos', () => {
  it.each([
    ['que-manda', 'Más de diez veces más'],
    ['dieciseis-u-ocho', 'Las dos a la vez'],
    ['solapar', 'Algo menos de la mitad'],
    ['manda-el-calculo', 'Casi al mismo tiempo'],
    ['lote-que-compensa', 'La mitad'],
  ])('la respuesta de «%s» es «%s»', (id, opcion) => {
    const escena = mesaDeTransferencias.escenarios.find((otra) => otra.id === id);
    if (escena?.prediccion === undefined) throw new Error(`Falta ${id}`);
    const respuesta = responderEscena(mesaDeTransferencias.motor, escena);
    expect(respuesta).toMatchObject({ opcion: escena.prediccion.opciones.indexOf(opcion) });
  });

  it('son esas cinco', () => {
    expect(mesaDeTransferencias.escenarios).toHaveLength(5);
  });
});
