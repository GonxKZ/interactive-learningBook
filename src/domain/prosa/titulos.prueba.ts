import { describe, expect, it } from 'vitest';
import { titulo, tituloSinNivel } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { titularConNumero, titulosConLaMismaHechura } from './titulos.ts';

describe('títulos que se apoyan en un número', () => {
  it('avisa del molde de titular inglés «N cosas, M cosas» y de «N maneras de», aunque sean pocos', () => {
    const hallazgos = hallazgosDe(
      titularConNumero,
      titulo(2, 'Dos archivos, un objeto'),
      titulo(2, 'Un nombre, muchos objetos a la vez'),
      tituloSinNivel('Tres maneras de guardar el estado'),
      titulo(2, 'El ámbito se mide en líneas'),
      titulo(2, 'La fuga'),
      titulo(2, 'El puntero colgante'),
      titulo(2, 'Interrogar una declaración'),
      titulo(2, 'Ejercicios'),
      titulo(2, 'Un sitio reservado puede estar vacío'),
      titulo(2, 'Por qué las automáticas caben en una pila'),
      titulo(2, 'Lo que sigue sin respuesta'),
      titulo(2, 'Cuánto dura el sitio'),
      titulo(2, 'Una palabra que cambia de trabajo'),
      titulo(2, 'La norma no habla de ninguna pila'),
      titulo(2, 'Interrogar un archivo'),
    );
    expect(hallazgos.map(({ fragmento, mensaje }) => [fragmento, mensaje])).toEqual([
      [
        'Dos archivos, un objeto',
        '«Dos archivos, un objeto» sigue el molde de titular inglés «N cosas, M cosas».',
      ],
      [
        'Un nombre, muchos objetos a la vez',
        '«Un nombre, muchos objetos a la vez» sigue el molde de titular inglés «N cosas, M cosas».',
      ],
      [
        'Tres maneras de guardar el estado',
        '«Tres maneras de guardar el estado» usa la fórmula «N maneras de».',
      ],
    ]);
  });

  it('avisa de cada título con número cuando son más de uno de cada cinco', () => {
    const hallazgos = hallazgosDe(
      titularConNumero,
      titulo(2, 'Un dibujo con dos ejes'),
      titulo(2, 'Las tres casillas malas'),
      titulo(2, 'La fuga'),
      titulo(2, 'El puntero colgante'),
      titulo(2, 'Un falso amigo de 1967'),
      titulo(2, 'Ejercicios'),
      titulo(2, 'Cuenta los objetos'),
      titulo(2, 'Pide el aviso'),
    );
    expect(hallazgos.map(({ fragmento, mensaje }) => [fragmento, mensaje])).toEqual([
      [
        'Un dibujo con dos ejes',
        '«Un dibujo con dos ejes» se apoya en un número, como 2 de los 8 títulos de este texto. Con más de uno de cada cinco, se nota el molde.',
      ],
      [
        'Las tres casillas malas',
        '«Las tres casillas malas» se apoya en un número, como 2 de los 8 títulos de este texto. Con más de uno de cada cinco, se nota el molde.',
      ],
    ]);
  });

  it('calla con un título con número de cada cinco o menos, y no cuenta los años', () => {
    expect(
      fragmentosDe(
        titularConNumero,
        titulo(2, 'Un dibujo con dos ejes'),
        titulo(2, 'La fuga'),
        titulo(2, 'El puntero colgante'),
        titulo(2, 'Un falso amigo de 1967'),
        titulo(2, 'Cuenta los objetos'),
      ),
    ).toEqual([]);
  });
});

describe('títulos con la misma hechura', () => {
  it('avisa del segundo título que empieza igual que otro o que repite su idea', () => {
    const hallazgos = hallazgosDe(
      titulosConLaMismaHechura,
      titulo(2, 'Cuando dos nombres iguales coinciden'),
      titulo(2, 'Un falso amigo de 1967'),
      titulo(2, 'La fuga'),
      titulo(2, 'Cuando las respuestas no coinciden'),
      tituloSinNivel('El falso amigo de Rust'),
    );
    expect(hallazgos.map(({ fragmento, mensaje }) => [fragmento, mensaje])).toEqual([
      [
        'Cuando las respuestas no coinciden',
        '«Cuando las respuestas no coinciden» tiene la misma hechura que «Cuando dos nombres iguales coinciden».',
      ],
      [
        'El falso amigo de Rust',
        '«El falso amigo de Rust» repite «falso amigo», como «Un falso amigo de 1967».',
      ],
    ]);
  });

  it('deja los títulos que solo comparten un artículo o una palabra y los apartados fijos', () => {
    expect(
      fragmentosDe(
        titulosConLaMismaHechura,
        titulo(2, 'El ámbito se mide en líneas'),
        titulo(2, 'El puntero colgante'),
        titulo(2, 'Un ámbito que depende de quién llama'),
        titulo(2, 'Ejercicios'),
        titulo(3, 'Ejercicios'),
        titulo(2, 'Cuenta los objetos'),
        titulo(2, 'Cuenta atrás para el final'),
      ),
    ).toEqual([]);
  });
});
