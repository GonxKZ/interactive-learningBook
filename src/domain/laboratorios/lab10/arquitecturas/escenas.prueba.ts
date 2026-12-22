import { describe, expect, it } from 'vitest';
import { claveDe } from '../../../../application/laboratorio/datos.ts';
import { responder } from '../../nucleo/historias.ts';
import { disponer } from './disposicion.ts';
import { escenas } from './escenas.ts';
import { motor } from './motor.ts';
import { pisar } from './pisada.ts';

const responderA = (id: string) => {
  const escena = escenas.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  const respuesta = responder(motor, escena, { claveDe, maximo: 1000 });
  if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no se ha podido responder`);
  return {
    opcion: escena.prediccion?.opciones[respuesta.opcion],
    explicacion: respuesta.explicacion,
  };
};

describe('lo que sale en cada escena', () => {
  // Las cifras de líneas son las que graba lackey en los programas de C y C++; aquí se fijan las de la escena.
  it.each([
    ['la-misma-pecera', 'En nada: tienen los mismos bits', ['24 fotogramas', 'ningún programa']],
    [
      'que-lee-cada-fotograma',
      'Los objetos, el doble',
      ['tocan 32 líneas y los arrays, 16', 'se usan 34 bytes', 'se usan 42'],
    ],
    [
      'el-campo-que-estorba',
      'Tres: los que guardan juntos todos los datos de una partícula',
      ['de 31 a 47 líneas', 'de 42 a 55', 'de 20 a 20', 'de 25 a 25'],
    ],
    [
      'cuando-no-cabe',
      'Con menos de 500',
      ['Contando líneas, caben hasta 421', 'caben 545', 'en el ECS, 837', 'por campo, 1159'],
    ],
    [
      'un-tipo-mas',
      'Nada',
      [
        'mide 60 bytes y con cuatro, 60',
        '5 líneas en los objetos',
        'y 1 en el ECS',
        'en todos hay que escribir la regla de la brasa',
      ],
    ],
    ['objetos-desperdigados', 'Ninguna', ['Toca 32 en los dos casos', '69 bytes', '459 bytes']],
    [
      'ecs-y-objetos-juntos',
      'Sí, con los mismos bits',
      ['12 fotogramas', 'los 6 programas tienen los mismos bits'],
    ],
  ])('%s: %s', (id, opcion, dice) => {
    const respuesta = responderA(id);
    expect(respuesta.opcion).toBe(opcion);
    for (const trozo of dice) expect(respuesta.explicacion).toContain(trozo);
  });

  it('en la libre hay alguna pecera en la que los objetos tocan menos líneas que la tabla', () => {
    // Con una sola clase y pocas partículas, cada objeto cae entero en sus líneas y los de la tabla, no.
    const mundo = { cuantas: 12, semilla: 1, clases: 1, bytesFrios: 64, barajados: false } as const;
    expect(pisar(disponer('objetos', mundo)).lineas).toBeLessThan(pisar(disponer('tabla', mundo)).lineas);
  });

  it('las escenas van de la que presenta los programas a la que se deja entera al lector', () => {
    expect(escenas.map(({ id }) => id)).toEqual([
      'la-misma-pecera',
      'que-lee-cada-fotograma',
      'el-campo-que-estorba',
      'cuando-no-cabe',
      'un-tipo-mas',
      'objetos-desperdigados',
      'ecs-y-objetos-juntos',
      'libre',
    ]);
  });
});
