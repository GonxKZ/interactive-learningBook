import { describe, expect, it } from 'vitest';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { abrirAlcance } from './alcance.ts';
import { comprobarEjercicio, ordenDePista, TIPOS_DE_EJERCICIO } from './ejercicios.ts';
import type { EjercicioEscrito } from './ejercicios.ts';

const alcanceNuevo = () =>
  abrirAlcance({}, '/libro/ambito-y-vida/', { libro: libroDePrueba, capitulo: 'ambito-y-vida' });
const problemas = (escrito: Partial<EjercicioEscrito>, veces = 1): readonly string[] => {
  const alcance = alcanceNuevo();
  for (let vez = 0; vez < veces; vez += 1) {
    comprobarEjercicio(alcance, {
      id: 'sombra',
      titulo: 'Busca la sombra',
      tipo: 'lapiz',
      antes: '<p>¿Dónde está?</p>',
      piezas: [
        { clase: 'pista', contenido: '<p>Mira dentro.</p>' },
        { clase: 'solucion', contenido: '<p>En el bloque.</p>' },
      ],
      sobra: '',
      pegada: false,
      ...escrito,
    });
  }
  return alcance.informe()?.split('\n').slice(2) ?? [];
};

describe('lo que se comprueba de un ejercicio', () => {
  it('con enunciado, pistas y solución no hay nada que decir', () => {
    expect(problemas({})).toEqual([]);
  });

  it('puede no tener pistas, pero no quedarse sin solución', () => {
    const solucion = { clase: 'solucion', contenido: '<p>En el bloque.</p>' } as const;
    expect(problemas({ piezas: [solucion] })).toEqual([]);
    expect(problemas({ piezas: [] })).toEqual([
      '<Ejercicio id="sombra">: no tiene <Solucion>. Se esperaba una <Solucion> al final, con el razonamiento.',
    ]);
    expect(problemas({ piezas: [solucion, solucion] })).toEqual([
      '<Ejercicio id="sombra">: tiene 2 <Solucion>. Se esperaba una sola, al final.',
    ]);
  });

  it('una pista detrás de la solución llega tarde', () => {
    expect(
      problemas({
        piezas: [
          { clase: 'solucion', contenido: '<p>En el bloque.</p>' },
          { clase: 'pista', contenido: '<p>Mira dentro.</p>' },
        ],
      }),
    ).toEqual([
      '<Ejercicio id="sombra">: hay una <Pista> detrás de la <Solucion>. Se esperaban las pistas antes, de la más vaga a la más concreta.',
    ]);
  });

  it('una opción de una predicción no pinta nada en un ejercicio', () => {
    expect(
      problemas({
        piezas: [
          { clase: 'opcion', contenido: 'Sí' },
          { clase: 'solucion', contenido: '<p>En el bloque.</p>' },
        ],
      }),
    ).toEqual([
      '<Ejercicio id="sombra">: lleva una <Opcion> o una <Respuesta> sueltas. Se esperaban dentro de un <Predice>.',
    ]);
  });

  it('sin enunciado no hay ejercicio, aunque lo que haya sea una etiqueta vacía', () => {
    expect(problemas({ antes: '<p> </p>' })).toEqual([
      '<Ejercicio id="sombra">: no tiene enunciado. Se esperaba el enunciado antes de la primera <Pista>.',
    ]);
  });

  it('un enunciado que solo es una figura vale', () => {
    expect(problemas({ antes: '<figure data-codigo="a/b"></figure>' })).toEqual([]);
  });

  it('una pieza pegada al texto y un texto entre las piezas se señalan', () => {
    expect(problemas({ pegada: true, sobra: 'Suelto' })).toEqual([
      '<Ejercicio id="sombra">: una <Pista> o la <Solucion> se ha quedado dentro del párrafo, la lista o la cita de encima. Se esperaba una línea en blanco antes y otra después de cada una.',
      '<Ejercicio id="sombra">: hay texto detrás de la primera <Pista>: «Suelto». Se esperaba todo el enunciado antes de las pistas, y lo demás dentro de ellas o de la solución.',
    ]);
  });

  it('una pista o una solución vacías no se quedan calladas', () => {
    const vacia = '<Ejercicio id="sombra">: hay una <Pista> o una <Solucion> sin nada dentro. ';
    const solucion = { clase: 'solucion', contenido: '<p>En el bloque.</p>' } as const;
    expect(problemas({ piezas: [{ clase: 'pista', contenido: '' }, solucion] })).toEqual([
      `${vacia}Se esperaba su texto entre las dos etiquetas.`,
    ]);
    expect(problemas({ piezas: [{ clase: 'solucion', contenido: '<p> </p>' }] })).toEqual([
      `${vacia}Se esperaba su texto entre las dos etiquetas.`,
    ]);
  });

  it('con espacios o mayúsculas en el id, el enlace y el título del ejercicio dejarían de funcionar', () => {
    expect(problemas({ id: 'Busca la sombra' })).toEqual([
      '<Ejercicio id="Busca la sombra">: ese id no sirve para enlazarlo. Se esperaban minúsculas sin tildes y palabras unidas por guiones, como «cuenta-los-objetos».',
    ]);
  });

  it('un tipo que no existe se señala con el más parecido', () => {
    expect(problemas({ tipo: 'lápiz' })).toEqual([
      '<Ejercicio tipo="lápiz">: no hay ningún tipo de ejercicio «lápiz». Se esperaba uno de estos: lapiz, instrumento, codigo o diseno. El más parecido es «lapiz».',
    ]);
  });

  it('dos ejercicios con el mismo id en una página no se pueden recordar por separado', () => {
    expect(problemas({}, 2)).toEqual([
      '<Ejercicio id="sombra">: ya hay otro ejercicio con ese id en la página. Se esperaba un id distinto para cada uno: con él se recuerda lo que hizo el lector.',
    ]);
  });
});

describe('cómo se rotula', () => {
  it('cada tipo dice con qué se hace y qué se puede apuntar', () => {
    expect(Object.keys(TIPOS_DE_EJERCICIO)).toEqual(['lapiz', 'instrumento', 'codigo', 'diseno']);
  });

  it('una pista sola no lleva número; varias dicen cuántas hay', () => {
    expect(ordenDePista(0, 1)).toBe('Una pista');
    expect(ordenDePista(1, 3)).toBe('Pista 2 de 3');
  });
});
