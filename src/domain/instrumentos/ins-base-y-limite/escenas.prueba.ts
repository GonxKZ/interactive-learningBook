import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenas } from './escenas.ts';
import { mesaDeRepartos } from './instrumento.ts';

describe('las preguntas de las escenas', () => {
  it.each([
    ['una-suma-por-acceso', 1],
    ['mudarse', 1],
    ['sitio-que-nadie-usa', 2],
    ['no-cabe', 2],
  ])('%s', (id, correcta) => {
    const escena = escenas.find((otra) => otra.id === id);
    if (escena === undefined) throw new Error(`No hay escena ${id}`);
    expect(responderEscena(mesaDeRepartos.motor, escena)).toMatchObject({
      clase: 'respondida',
      opcion: correcta,
    });
  });
});
