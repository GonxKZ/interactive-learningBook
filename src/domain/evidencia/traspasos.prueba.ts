import { describe, expect, it } from 'vitest';
import { leerTraspasos } from './traspasos.ts';

const CODIGO = `fn main() {
    let ficha = Ficha { nombre: String::from("Ana") };
    let nombre = ficha.nombre;
    let r;
    let otra: String;
    otra = nombre;
    r = &otra;
}
`;
const fuentes = new Map([['vidas.rs', CODIGO]]);

/** Lo que escribe rustc 1.98 con -Zmir-include-spans, recortado a lo que hace falta. */
const mir = (...sentencias: string[]): string =>
  [
    'fn main() -> () {',
    '    let mut _0: ();                      // return place in scope 0 at vidas.rs:1:11: 1:11',
    '    scope 1 {',
    '        debug ficha => _1;               // in scope 1 at vidas.rs:2:9: 2:14',
    '        debug nombre => _2;              // in scope 2 at vidas.rs:3:9: 3:15',
    '        debug r => _3;                   // in scope 3 at vidas.rs:4:9: 4:10',
    '        debug otra => _4;                // in scope 4 at vidas.rs:5:9: 5:13',
    '    }',
    '',
    ...sentencias,
    '}',
  ].join('\n');
const leer = (...sentencias: string[]) => leerTraspasos(mir(...sentencias), fuentes);

describe('leer del MIR cuándo pierde su valor una variable', () => {
  it('una variable que se pasa a otra se mueve, y la otra recibe su valor', () => {
    expect(
      leer(
        '    bb0: {',
        '        _4 = move _2;                    // scope 4 at vidas.rs:6:12: 6:18',
        '    }',
      ).traspasos,
    ).toEqual([
      { hace: 'mueve', archivo: 'vidas.rs', linea: 6, variable: 'nombre', declarada: 3, parte: [] },
      { hace: 'asigna', archivo: 'vidas.rs', linea: 6, variable: 'otra', declarada: 5, parte: [] },
    ]);
  });

  it('si solo se mueve un campo, dice cuál, también dentro de otro o detrás de un Box', () => {
    const partes = (que: string) =>
      leer('    bb0: {', `        _2 = move ${que};   // scope 1 at vidas.rs:3:18: 3:30`)
        .traspasos.filter(({ hace }) => hace === 'mueve')
        .map(({ variable, parte }) => [variable, parte]);
    expect(partes('(_1.0: std::string::String)')).toEqual([['ficha', [0]]]);
    expect(partes('((_1.2: Ficha).1: std::string::String)')).toEqual([['ficha', [2, 1]]]);
    expect(partes('(*_1)')).toEqual([['ficha', []]]);
  });

  it('una llamada se lleva sus argumentos, y su línea es la primera de la expresión', () => {
    expect(
      leer(
        '    bb0: {',
        '        _5 = juntar(move _1, copy _9, move _2) -> [return: bb1, unwind: bb3]; // scope 4 at vidas.rs:6:12: 8:6',
      ).traspasos.map(({ hace, variable, linea }) => [hace, variable, linea]),
    ).toEqual([
      ['mueve', 'ficha', 6],
      ['mueve', 'nombre', 6],
    ]);
  });

  it('lo que solo ocurre tras un pánico no cuenta', () => {
    expect(
      leer(
        '    bb0: {',
        '        _4 = move _2;                    // scope 4 at vidas.rs:6:12: 6:18',
        '    bb3 (cleanup): {',
        '        _5 = move _1;                    // scope 4 at vidas.rs:7:1: 7:2',
        '    bb4: {',
        '        _5 = move _4;                    // scope 4 at vidas.rs:7:5: 7:9',
      ).traspasos.map(({ variable, linea }) => `${variable}:${String(linea)}`),
    ).toEqual(['nombre:6', 'otra:6', 'otra:7']);
  });

  it('los números de una función no son los de otra', () => {
    const dos = `${mir('    bb0: {')}\nfn suma(_1: i32) -> i32 {\n    bb0: {\n        _0 = move _1;   // scope 0 at vidas.rs:7:5: 7:6\n    }\n}`;
    expect(leerTraspasos(dos, fuentes).traspasos).toEqual([]);
  });

  it('lo que es de la biblioteca, como el cuerpo de println!, no es del ejemplo', () => {
    const deFuera = '/rustc/48a229c/library/std/src/macros.rs';
    expect(
      leer('    bb0: {', `        _5 = move _1;   // scope 8 at ${deFuera}:146:9: 146:62`).traspasos,
    ).toEqual([]);
    const ajena = `fn main() -> () {\n    debug args => _1;   // in scope 9 at ${deFuera}:146:28: 146:61\n    bb0: {\n        _2 = move _1;   // scope 8 at vidas.rs:7:5: 7:9`;
    expect(leerTraspasos(ajena, fuentes)).toEqual({ traspasos: [], sinValor: [] });
  });

  it('sabe cuáles se declaran sin valor, con tipo o sin él', () => {
    expect(leer('    bb0: {').sinValor).toEqual([
      { archivo: 'vidas.rs', variable: 'r', declarada: 4 },
      { archivo: 'vidas.rs', variable: 'otra', declarada: 5 },
    ]);
  });
});
