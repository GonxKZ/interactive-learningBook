import { describe, expect, it } from 'vitest';
import { crearLibroDePrueba, libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { abrirAlcance, alcanceDe, alcanceObligatorio, esperado, numeroSinLibro } from './alcance.ts';

const termino = (valor: string) => ({
  componente: 'T',
  atributo: 'id',
  valor,
  problema: `no hay ningún término «${valor}»`,
  esperado: 'Se esperaba el identificador de un término.',
});

describe('lo que comparten los componentes de una página', () => {
  it('fuera de <Editorial> no hay alcance; lo que lo necesita sin remedio lo dice y explica cómo arreglarlo', () => {
    expect(alcanceDe({})).toBeNull();
    expect(() => alcanceObligatorio({}, 'FichaDeTermino')).toThrow(
      /<FichaDeTermino> necesita estar dentro de <Editorial/u,
    );
  });

  it('cada página tiene el suyo', () => {
    const pagina = {};
    abrirAlcance(pagina, '/libro/x/', { libro: libroDePrueba });
    expect(alcanceDe(pagina)?.libro).toBe(libroDePrueba);
    expect(alcanceObligatorio(pagina, 'T').libro).toBe(libroDePrueba);
    expect(alcanceDe({})).toBeNull();
  });

  it('numera las obras por orden de primera cita, con libro o sin él', () => {
    const alcance = abrirAlcance({}, '/a/', { libro: libroDePrueba });
    expect([alcance.numerar('c23'), alcance.numerar('cpp'), alcance.numerar('c23')]).toEqual([1, 2, 1]);
    expect([...alcance.numeros]).toEqual([
      ['c23', 1],
      ['cpp', 2],
    ]);
    const pagina = {};
    expect([numeroSinLibro(pagina, 'x'), numeroSinLibro(pagina, 'y'), numeroSinLibro(pagina, 'x')]).toEqual([
      1, 2, 1,
    ]);
    expect(numeroSinLibro({}, 'y')).toBe(1);
  });

  it('abrirlo otra vez con el mismo libro devuelve el mismo; con otro, es un error', () => {
    const pagina = {};
    const primero = abrirAlcance(pagina, '/a/', { libro: libroDePrueba });
    primero.incluir('hito:ms-1960-mccarthy-lisp-gc');
    expect(abrirAlcance(pagina, '/a/', { libro: libroDePrueba })).toBe(primero);
    expect(() => abrirAlcance(pagina, '/a/', { libro: crearLibroDePrueba() })).toThrow(/dos libros/u);
  });

  it('entrega cada ficha pedida una sola vez, en el orden en que se pidió', () => {
    const alcance = abrirAlcance({}, '/a/', { libro: libroDePrueba });
    alcance.incluir('recurso:b');
    alcance.incluir('recurso:a');
    alcance.incluir('recurso:b');
    expect(alcance.pendientes()).toEqual(['recurso:b', 'recurso:a']);
    alcance.incluir('recurso:a');
    alcance.incluir('recurso:c');
    expect(alcance.pendientes()).toEqual(['recurso:c']);
  });
});

describe('lo que se lleva una sola vez', () => {
  it('estrenar es verdadero solo la primera vez', () => {
    const alcance = abrirAlcance({}, '/a/', { libro: libroDePrueba });
    expect(alcance.estrenar('categoria:norma')).toBe(true);
    expect(alcance.estrenar('categoria:norma')).toBe(false);
    expect(alcance.estrenar('categoria:abi')).toBe(true);
  });
});

describe('el informe de referencias rotas', () => {
  const texto =
    'Una línea.\nUn <T id="vida-utl">vida</T>.\n\nY otra <T id="vida-utl">vez</T> y <T id="ambto">a</T>.';

  it('no hay informe si no hay defectos', () => {
    expect(abrirAlcance({}, '/a/', { libro: libroDePrueba }).informe()).toBeNull();
  });

  it('dice archivo y línea de cada uso, y cuenta una sola vez lo que se repite', () => {
    const alcance = abrirAlcance({}, '/libro/ambito-y-vida/', {
      libro: libroDePrueba,
      fuente: { archivo: 'contenido/v2/ambito-y-vida.mdx', texto },
    });
    alcance.anotar(termino('vida-utl'));
    alcance.anotar(termino('vida-utl'));
    alcance.anotar(termino('ambto'));
    expect(alcance.informe()).toBe(
      [
        'La página /libro/ambito-y-vida/ no se puede construir: tiene 2 referencias rotas.',
        '',
        'contenido/v2/ambito-y-vida.mdx:2 y 4: <T id="vida-utl">: no hay ningún término «vida-utl». Se esperaba el identificador de un término.',
        'contenido/v2/ambito-y-vida.mdx:4: <T id="ambto">: no hay ningún término «ambto». Se esperaba el identificador de un término.',
      ].join('\n'),
    );
  });

  it('sin el texto del capítulo, dice al menos en qué página', () => {
    const alcance = abrirAlcance({}, '/galeria/', { libro: libroDePrueba });
    alcance.anotar(termino('x'));
    expect(alcance.informe()).toBe(
      [
        'La página /galeria/ no se puede construir: tiene 1 referencia rota.',
        '',
        '<T id="x">: no hay ningún término «x». Se esperaba el identificador de un término.',
      ].join('\n'),
    );
  });

  it('una vez entregado, el informe empieza de cero', () => {
    const alcance = abrirAlcance({}, '/a/', { libro: libroDePrueba });
    alcance.anotar(termino('x'));
    expect(alcance.informe()).not.toBeNull();
    expect(alcance.informe()).toBeNull();
  });
});

describe('qué se esperaba', () => {
  it('sugiere lo más parecido si lo hay', () => {
    expect(esperado('el identificador de un término', 'vida-utl', ['vida-util', 'ambito'])).toBe(
      'Se esperaba el identificador de un término. El más parecido es «vida-util».',
    );
    expect(esperado('una obra', 'enlaze', ['enlace', 'enlaces'])).toBe(
      'Se esperaba una obra. Los más parecidos son «enlace» y «enlaces».',
    );
  });

  it('no sugiere nada cuando nada se parece', () => {
    expect(esperado('un hito', 'zzz', ['ms-1960-algol60-bnf-blocks'])).toBe('Se esperaba un hito.');
  });
});
