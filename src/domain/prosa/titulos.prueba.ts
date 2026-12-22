import { describe, expect, it } from 'vitest';
import type { BloqueDePrueba } from './_pruebas/documentos.ts';
import { dato, titulo, tituloSinNivel } from './_pruebas/documentos.ts';
import type { Hallazgo } from './documento.ts';
import { hallazgosDe as hallazgosEn } from './_pruebas/revision.ts';
import type { Regla } from './regla.ts';
import { titularConNumero, titulosConLaMismaHechura } from './titulos.ts';

/** Los títulos de un texto que se lee de corrido: detrás del último hay un párrafo. */
const hallazgosDe = (regla: Regla, ...titulos: readonly BloqueDePrueba[]): Hallazgo[] =>
  hallazgosEn(regla, ...titulos, 'Un párrafo.');
const fragmentosDe = (regla: Regla, ...titulos: readonly BloqueDePrueba[]): string[] =>
  hallazgosDe(regla, ...titulos).map(({ fragmento }) => fragmento);

describe('títulos de un archivo de datos', () => {
  it('no se comparan, porque los pasos de un ejemplo no son un índice', () => {
    const pasos = ['Con dos hilos', 'Con tres hilos', 'Con seis hilos'].map((texto) => titulo(2, texto));
    const contados = ['Dos hilos', 'Tres hilos', 'Seis hilos'].map((texto) => titulo(2, texto));
    expect(hallazgosEn(titularConNumero, ...contados, dato('Un campo.'))).toEqual([]);
    expect(fragmentosDe(titularConNumero, ...contados)).toHaveLength(3);
    expect(hallazgosEn(titulosConLaMismaHechura, ...pasos, dato('Un campo.'))).toEqual([]);
    expect(fragmentosDe(titulosConLaMismaHechura, ...pasos)).toHaveLength(2);
  });

  it('el molde inglés se ve en uno solo', () => {
    expect(hallazgosEn(titularConNumero, titulo(2, 'Dos archivos, un objeto'))).toHaveLength(1);
  });
});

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

  it('una lista o un reparto no son el titular inglés', () => {
    const buenos = [
      'Un número, un registro o un sitio de la memoria',
      'Dos raíces, una para cada mitad',
      'Cuatro lecturas, una detrás de otra',
      'Dos hilos, un cerrojo y una espera',
    ];
    const relleno = Array.from({ length: 20 }, () => titulo(2, 'La fuga'));
    expect(fragmentosDe(titularConNumero, ...buenos.map((texto) => titulo(2, texto)), ...relleno)).toEqual(
      [],
    );
    expect(fragmentosDe(titularConNumero, titulo(2, 'Una instrucción, muchos datos'), ...relleno)).toEqual([
      'Una instrucción, muchos datos',
    ]);
  });

  it('un número más adentro es un dato, o parte de un nombre', () => {
    expect(
      fragmentosDe(
        titularConNumero,
        titulo(2, 'De ocho vías en adelante se gana poco'),
        titulo(2, 'Quien pide un byte recibe 64'),
        titulo(2, 'Desmontar una instrucción de x86-64'),
        titulo(2, '1972 fue un buen año'),
      ),
    ).toEqual([]);
  });

  it('avisa de cada título que empieza contando cuando son más de uno de cada cinco', () => {
    const hallazgos = hallazgosDe(
      titularConNumero,
      titulo(2, 'Dos ejes para un dibujo'),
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
        'Dos ejes para un dibujo',
        '«Dos ejes para un dibujo» empieza contando, como 2 de los 8 títulos de este texto. Con más de uno de cada cinco, se nota el molde.',
      ],
      [
        'Las tres casillas malas',
        '«Las tres casillas malas» empieza contando, como 2 de los 8 títulos de este texto. Con más de uno de cada cinco, se nota el molde.',
      ],
    ]);
  });

  it('el número de orden de un apartado no cuenta', () => {
    expect(
      fragmentosDe(
        titularConNumero,
        titulo(3, '1. El lector ingenuo'),
        titulo(3, '2) El experto'),
        titulo(3, '3.1. El oído'),
      ),
    ).toEqual([]);
    expect(
      fragmentosDe(titularConNumero, titulo(3, '1. Los dos ejes'), titulo(3, '2. Tres casillas')),
    ).toHaveLength(2);
    expect(
      hallazgosDe(
        titularConNumero,
        titulo(3, '1. Dos archivos, un objeto'),
        titulo(3, '2. Tres maneras de guardar el estado'),
      ).map(({ mensaje }) => mensaje),
    ).toEqual([
      '«1. Dos archivos, un objeto» sigue el molde de titular inglés «N cosas, M cosas».',
      '«2. Tres maneras de guardar el estado» usa la fórmula «N maneras de».',
    ]);
  });

  it('calla con un título con número de cada cinco o menos, y no cuenta los años', () => {
    expect(
      fragmentosDe(
        titularConNumero,
        titulo(2, 'Dos ejes para un dibujo'),
        titulo(2, 'La fuga'),
        titulo(2, 'El puntero colgante'),
        titulo(2, 'Un falso amigo de 1967'),
        titulo(2, 'Cuenta los objetos'),
      ),
    ).toEqual([]);
  });
});

describe('títulos con la misma hechura', () => {
  const fuga = titulo(2, 'La fuga');
  const colgante = titulo(2, 'El puntero colgante');

  it('avisa del segundo en adelante cuando tres o más, y más de uno de cada cinco, empiezan igual', () => {
    const hallazgos = hallazgosDe(
      titulosConLaMismaHechura,
      titulo(2, 'Lo que guarda la pila'),
      fuga,
      titulo(2, '  Y lo que no guarda'),
      colgante,
      tituloSinNivel('Lo que queda al salir'),
    );
    expect(hallazgos.map(({ fragmento, mensaje, gravedad }) => [fragmento, mensaje, gravedad])).toEqual([
      [
        'Y lo que no guarda',
        '«Y lo que no guarda» empieza como «Lo que guarda la pila», y ya son 3 de los 5 títulos de este texto.',
        'aviso',
      ],
      [
        'Lo que queda al salir',
        '«Lo que queda al salir» empieza como «Lo que guarda la pila», y ya son 3 de los 5 títulos de este texto.',
        'aviso',
      ],
    ]);
  });

  it('deja dos títulos que empiezan igual, y tres si son pocos entre los del texto', () => {
    expect(
      fragmentosDe(
        titulosConLaMismaHechura,
        titulo(2, 'Qué es un tipo'),
        titulo(2, 'Qué ocurre al usar una plantilla'),
        fuga,
      ),
    ).toEqual([]);
    const relleno = Array.from({ length: 12 }, (_, indice) => titulo(2, `Apartado ${String(indice)}`));
    const tres = [titulo(2, 'Qué es'), titulo(2, 'Qué hace'), titulo(2, '¿Qué cuesta?')];
    expect(fragmentosDe(titulosConLaMismaHechura, ...tres, ...relleno)).toEqual([]);
    expect(fragmentosDe(titulosConLaMismaHechura, ...tres, ...relleno.slice(1))).toHaveLength(2);
  });

  it('deja los títulos que comparten el nombre de lo que cuentan, un artículo o el nombre de un apartado fijo', () => {
    expect(
      fragmentosDe(
        titulosConLaMismaHechura,
        titulo(2, 'La memoria caché de nivel 1'),
        titulo(2, 'La memoria caché de nivel 2'),
        titulo(2, 'La memoria caché de nivel 3'),
        titulo(2, 'Ejercicios'),
        titulo(3, 'Ejercicios'),
        titulo(3, 'Ejercicios'),
      ),
    ).toEqual([]);
  });

  it('reconoce todos los comienzos que hacen molde', () => {
    const comienzos =
      'Lo que|Por qué|Para qué|A qué|De qué|En qué|Más allá|Cuando|Sobre|Cómo|Qué|Cuál|Cuáles|Cuánto|Cuánta|Cuántos|Cuántas|Dónde|Quién|Quiénes|Si|Entre|Sin|Con|Desde|Hasta|Contra|Según|Hacia|Bajo|Tras|De|Del|En|Para|Por';
    for (const comienzo of comienzos.split('|')) {
      const iguales = ['nada', 'poco', 'todo'].map((final) => titulo(2, `${comienzo} ${final}`));
      expect(fragmentosDe(titulosConLaMismaHechura, ...iguales), comienzo).toEqual([
        `${comienzo} poco`,
        `${comienzo} todo`,
      ]);
    }
  });

  it('«por qué» y «por» no son el mismo comienzo', () => {
    for (const [largo, corto] of [
      ['Por qué', 'Por'],
      ['Para qué', 'Para'],
      ['De qué', 'De'],
      ['En qué', 'En'],
    ]) {
      expect(
        fragmentosDe(
          titulosConLaMismaHechura,
          titulo(2, `${String(largo)} nada`),
          titulo(2, `${String(largo)} poco`),
          titulo(2, `${String(corto)} todo`),
        ),
        largo,
      ).toEqual([]);
    }
  });

  it('una palabra que solo empieza igual no es la misma hechura', () => {
    expect(
      fragmentosDe(
        titulosConLaMismaHechura,
        titulo(2, 'Condiciones de carrera'),
        titulo(2, 'Consenso entre máquinas'),
        titulo(2, 'Contar referencias'),
      ),
    ).toEqual([]);
  });
});
