import { describe, expect, it } from 'vitest';
import {
  GRAMATICA_DE_L,
  conflictosLL1,
  conjuntosDe,
  escribirEbnf,
  escribirGramatica,
  type Ebnf,
  type Gramatica,
} from './gramatica.ts';

const f = (clase: 'nombre' | 'entero' | '+' | '(' | ')' | 'y' | 'o'): Ebnf => ({ tipo: 'ficha', clase });
const r = (nombre: string): Ebnf => ({ tipo: 'regla', nombre });
const sec = (...partes: readonly Ebnf[]): Ebnf => ({ tipo: 'secuencia', partes });
const alt = (...opciones: readonly Ebnf[]): Ebnf => ({ tipo: 'alternativa', opciones });

const conjuntos = (gramatica: Gramatica): readonly unknown[] =>
  Array.from(conjuntosDe(gramatica), ([nombre, { anulable, primeros, siguientes }]) => [
    nombre,
    anulable,
    Array.from(primeros).sort().join(' '),
    Array.from(siguientes).sort().join(' '),
  ]);

describe('la gramática de L', () => {
  it('se escribe como en la especificación', async () => {
    await expect(escribirGramatica(GRAMATICA_DE_L)).toMatchFileSnapshot('_pruebas/gramatica.ebnf');
  });

  it('solo nombra reglas que existen y las usa todas', () => {
    const nombradas = new Set<string>(['programa']);
    const mirar = (ebnf: Ebnf): void => {
      if (ebnf.tipo === 'regla') nombradas.add(ebnf.nombre);
      else if (ebnf.tipo === 'secuencia') ebnf.partes.forEach(mirar);
      else if (ebnf.tipo === 'alternativa') ebnf.opciones.forEach(mirar);
      else if (ebnf.tipo !== 'ficha') mirar(ebnf.dentro);
    };
    for (const cuerpo of GRAMATICA_DE_L.values()) mirar(cuerpo);
    expect(Array.from(nombradas).sort()).toEqual(Array.from(GRAMATICA_DE_L.keys()).sort());
  });

  it('casi se puede leer mirando una sola ficha: estos son los sitios donde no', () => {
    const conflictos = conflictosLL1(GRAMATICA_DE_L).map(
      ({ regla, caminos, fichas }) => `${regla}: ${caminos.join(' / ')} (${fichas.join(' ')})`,
    );
    expect(conflictos).toEqual([
      'estructura: { "," , campo } / seguir adelante (,)',
      'firma: { "," , parametro } / seguir adelante (,)',
      'sentencia: asignacion / expresion , ";" (nombre)',
      'primario: NOMBRE / NOMBRE , inicializadores (nombre)',
      'inicializadores: { "," , inicializador } / seguir adelante (,)',
    ]);
  });

  it('nunca pone un nombre detrás de una expresión, y por eso `y` puede ser las dos cosas', () => {
    const siguientes = conjuntosDe(GRAMATICA_DE_L).get('negacion')?.siguientes;
    expect(siguientes?.has('y')).toBe(true);
    expect(siguientes?.has('nombre')).toBe(false);
  });
});

describe('primeros, siguientes y anulables', () => {
  it('salen bien en una gramática de libro', () => {
    // La de las sumas sin recursión por la izquierda.
    const gramatica: Gramatica = new Map([
      ['suma', sec(r('termino'), r('resto'))],
      ['resto', alt(sec(f('+'), r('termino'), r('resto')), sec())],
      ['termino', alt(f('entero'), sec(f('('), r('suma'), f(')')))],
    ]);
    expect(conjuntos(gramatica)).toEqual([
      ['suma', false, '( entero', ') fin'],
      ['resto', true, '+', ') fin'],
      ['termino', false, '( entero', ') + fin'],
    ]);
    expect(conflictosLL1(gramatica)).toEqual([]);
  });

  it('atraviesan lo que puede no estar', () => {
    const gramatica: Gramatica = new Map<string, Ebnf>([
      ['a', sec(r('b'), { tipo: 'opcional', dentro: f('+') }, r('c'), f(')'))],
      ['b', { tipo: 'repetida', dentro: f('nombre') }],
      ['c', alt(r('b'), f('entero'))],
    ]);
    expect(conjuntos(gramatica)).toEqual([
      ['a', false, ') + entero nombre', 'fin'],
      ['b', true, 'nombre', ') + entero nombre'],
      ['c', true, 'entero nombre', ')'],
    ]);
  });

  it('una gramática vacía no tiene nada', () => {
    expect(conjuntos(new Map())).toEqual([]);
  });
});

describe('los conflictos', () => {
  it('cuentan que `y` y `o` son también nombres', () => {
    const gramatica = (otra: Ebnf): Gramatica => new Map([['a', alt(f('nombre'), otra)]]);
    expect(conflictosLL1(gramatica(f('y')))).toEqual([
      { regla: 'a', caminos: ['NOMBRE', '"y"'], fichas: ['y'] },
    ]);
    expect(conflictosLL1(gramatica(f('+')))).toEqual([]);
    const alReves: Gramatica = new Map([['a', alt(f('o'), f('nombre'))]]);
    expect(conflictosLL1(alReves)).toEqual([{ regla: 'a', caminos: ['"o"', 'NOMBRE'], fichas: ['o'] }]);
  });

  it('miran lo que viene detrás de una opción que puede quedarse en nada', () => {
    const gramatica: Gramatica = new Map([
      ['a', sec(r('b'), f('+'))],
      ['b', alt(f('+'), sec())],
    ]);
    expect(conflictosLL1(gramatica)).toEqual([{ regla: 'b', caminos: ['"+"', ''], fichas: ['+'] }]);
  });
});

describe('una opción', () => {
  it('es un conflicto si lo que viene detrás puede empezar igual', () => {
    for (const tipo of ['opcional', 'repetida'] as const) {
      const gramatica: Gramatica = new Map([['a', sec({ tipo, dentro: f('+') }, f('+'))]]);
      const abre = tipo === 'opcional' ? '[ "+" ]' : '{ "+" }';
      expect(conflictosLL1(gramatica)).toEqual([
        { regla: 'a', caminos: [abre, 'seguir adelante'], fichas: ['+'] },
      ]);
    }
  });
});

describe('escribir EBNF', () => {
  it('pone paréntesis solo donde una alternativa va dentro de una secuencia', () => {
    const opciones = alt(f('+'), f('entero'));
    expect(escribirEbnf(opciones)).toBe('"+" | ENTERO');
    expect(escribirEbnf(sec(opciones, f('nombre')))).toBe('( "+" | ENTERO ) , NOMBRE');
    expect(escribirEbnf({ tipo: 'opcional', dentro: opciones })).toBe('[ "+" | ENTERO ]');
    expect(escribirEbnf(alt(sec(f('('), f(')')), f('+')))).toBe('"(" , ")" | "+"');
  });
});
