import { describe, expect, it } from 'vitest';
import { leerTraspasos } from './traspasos.ts';

const CODIGO = `fn main() {
    let ficha = Ficha { nombre: String::from("Ana") };
    let nombre = ficha.nombre;
    let r;
    let otra: String;
    otra = nombre;
    r = &otra;
    let caja = Box::new(1);
    let suma = |x: i32| x + 1;
    let año = nombre; let siete = otra;
}
`;
const fuentes = new Map([['vidas.rs', CODIGO]]);

/** Lo que escribe rustc 1.98 con -Zmir-include-spans y -Zmir-opt-level=0, recortado a lo que hace falta. */
const mir = (...sentencias: string[]): string =>
  [
    'fn main() -> () {',
    '    let mut _0: ();                      // return place in scope 0 at vidas.rs:1:11: 1:11',
    '    scope 1 {',
    '        debug ficha => _1;               // in scope 1 at vidas.rs:2:9: 2:14',
    '        debug nombre => _2;              // in scope 2 at vidas.rs:3:9: 3:15',
    '        debug r => _3;                   // in scope 3 at vidas.rs:4:9: 4:10',
    '        debug otra => _4;                // in scope 4 at vidas.rs:5:9: 5:13',
    '        debug caja => _5;                // in scope 5 at vidas.rs:8:9: 8:13',
    '        debug x => _6;                   // in scope 6 at vidas.rs:9:17: 9:18',
    '    }',
    '',
    ...sentencias,
    '}',
  ].join('\n');
const leer = (...sentencias: string[]) => leerTraspasos(mir(...sentencias), fuentes);
const resumir = (...sentencias: string[]): string[] =>
  leer(...sentencias).traspasos.map(
    ({ hace, variable, parte }) => `${hace} ${[variable, ...parte].join('.')}`,
  );

describe('leer del MIR cuándo pierde su valor una variable', () => {
  it('una variable que se pasa a otra se mueve, y la otra recibe su valor', () => {
    const sitio = { archivo: 'vidas.rs', linea: 6, columna: 12, vez: 0, veces: 1, parte: [] };
    expect(
      leer(
        '    bb0: {',
        '        _4 = move _2;                    // scope 4 at vidas.rs:6:12: 6:18',
        '    }',
      ).traspasos,
    ).toEqual([
      { hace: 'mueve', ...sitio, variable: 'nombre', declarada: 3 },
      { hace: 'asigna', ...sitio, variable: 'otra', declarada: 5 },
    ]);
  });

  it.each([
    ['(_1.0: std::string::String)', 'mueve ficha.0'],
    ['((_1.2: Ficha).1: std::string::String)', 'mueve ficha.2.1'],
    ['(_1[3 of 4]: Ficha)', null],
    ['_1[3 of 4]', 'mueve ficha.3'],
    ['_1[_9]', null],
    ['((_1 as Some).0: std::string::String)', 'mueve ficha.0'],
    ['(*_1)', 'mueve ficha.dentro'],
    ['((*_1).1: std::option::Option<std::boxed::Box<(u8, u8)>>)', 'mueve ficha.dentro.1'],
  ])('de «%s» se mueve la parte que es', (que, sale) => {
    expect(resumir('    bb0: {', `        _9 = move ${que};   // scope 1 at vidas.rs:3:18: 3:30`)).toEqual(
      sale === null ? [] : [sale],
    );
  });

  it('dar valor a un campo es darle valor solo a él', () => {
    expect(
      resumir(
        '    bb0: {',
        '        (_1.0: std::string::String) = move _9;   // scope 1 at vidas.rs:3:5: 3:30',
      ),
    ).toEqual(['asigna ficha.0']);
  });

  it('lo que se saca de una `Box` por el puntero que lleva dentro es de la `Box`', () => {
    const puntero =
      '_9 = copy ((_5.0: std::ptr::Unique<Nodo>).0: std::ptr::NonNull<Nodo>) as *const Nodo (Transmute)';
    expect(
      resumir(
        '    bb0: {',
        `        ${puntero};   // scope 5 at vidas.rs:8:20: 8:25`,
        '        _2 = move ((*_9).1: std::string::String);   // scope 5 at vidas.rs:8:20: 8:25',
      ),
    ).toEqual(['mueve caja.dentro.1', 'asigna nombre']);
    // El mismo número puede llevar después otra cosa.
    expect(
      resumir(
        '    bb0: {',
        `        ${puntero};   // scope 5 at vidas.rs:8:20: 8:25`,
        '        _9 = copy _8;   // scope 5 at vidas.rs:8:20: 8:25',
        '        _7 = move (*_9);   // scope 5 at vidas.rs:8:20: 8:25',
      ),
    ).toEqual([]);
    // Mover el puntero no es mover la caja.
    expect(
      resumir(
        '    bb0: {',
        `        ${puntero};   // scope 5 at vidas.rs:8:20: 8:25`,
        '        _7 = move _9;   // scope 5 at vidas.rs:8:20: 8:25',
      ),
    ).toEqual([]);
  });

  it('una llamada se lleva sus argumentos, y su línea es la primera de la expresión', () => {
    expect(
      leer(
        '    bb0: {',
        '        _9 = juntar(move _1, copy _8, move _2) -> [return: bb1, unwind: bb3]; // scope 4 at vidas.rs:6:12: 8:6',
      ).traspasos.map(({ hace, variable, linea }) => [hace, variable, linea]),
    ).toEqual([
      ['mueve', 'ficha', 6],
      ['mueve', 'nombre', 6],
    ]);
  });

  it('cuenta las veces que sale una instrucción del mismo sitio, sin las que no dan ninguna', () => {
    const veces = (...sentencias: string[]) =>
      leer('    bb0: {', ...sentencias).traspasos.map(({ hace, vez, veces: de }) => [hace, vez, de]);
    const enX = '// scope 1 at vidas.rs:9:17: 9:18';
    const enOtro = '// scope 1 at vidas.rs:9:25: 9:26';
    // La guarda de un «match» mira primero por una referencia y mueve después.
    expect(
      veces(
        `        _9 = &_1;   ${enX}`,
        `        _8 = copy _7;   ${enOtro}`,
        `        StorageLive(_6);   ${enX}`,
        `        FakeRead(ForMatchedPlace(None), _1);   ${enX}`,
        `        goto -> bb4;   ${enX}`,
        `        _8 = copy _7;   ${enOtro}`,
        `        _6 = copy _7;   ${enX}`,
      ),
    ).toEqual([['asigna', 1, 2]]);
    // Seguidas, son la misma.
    expect(veces(`        _9 = &_1;   ${enX}`, `        _6 = copy _7;   ${enX}`)).toEqual([['asigna', 0, 1]]);
  });

  it('da la columna en bytes, que es como la guarda el ejecutable', () => {
    const columna = (de: number) =>
      leer(
        '    bb0: {',
        `        _9 = move _2;   // scope 1 at vidas.rs:10:${String(de)}: 10:${String(de + 4)}`,
      ).traspasos[0]?.columna;
    expect(columna(9)).toBe(9);
    expect(columna(15)).toBe(16);
    expect(columna(35)).toBe(36);
  });

  it('lo que solo ocurre tras un pánico no cuenta', () => {
    expect(
      leer(
        '    bb0: {',
        '        _4 = move _2;                    // scope 4 at vidas.rs:6:12: 6:18',
        '    bb3 (cleanup): {',
        '        _9 = move _1;                    // scope 4 at vidas.rs:7:1: 7:2',
        '    bb4: {',
        '        _9 = move _4;                    // scope 4 at vidas.rs:7:5: 7:9',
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
      leer('    bb0: {', `        _9 = move _1;   // scope 8 at ${deFuera}:146:9: 146:62`).traspasos,
    ).toEqual([]);
    const ajena = `fn main() -> () {\n    debug args => _1;   // in scope 9 at ${deFuera}:146:28: 146:61\n    bb0: {\n        _2 = move _1;   // scope 8 at vidas.rs:7:5: 7:9`;
    expect(leerTraspasos(ajena, fuentes)).toEqual({ traspasos: [], sinValor: [] });
  });

  it('sabe cuáles se declaran sin valor, con tipo o sin él, y que el parámetro de un cierre no lo es', () => {
    expect(leer('    bb0: {').sinValor).toEqual([
      { archivo: 'vidas.rs', variable: 'r', declarada: 4 },
      { archivo: 'vidas.rs', variable: 'otra', declarada: 5 },
    ]);
  });
});
