import { describe, expect, it } from 'vitest';
import { programaDe } from './_pruebas/a-mano.ts';
import { analizar } from './analisis.ts';
import { comprobarTipos, salidaDe, seSostiene, type SucesoDeTipos } from './comprobador.ts';
import { trozoDe } from './posicion.ts';
import { REGLAS_DE_TIPO } from './reglas-de-tipo.ts';
import { resolverNombres } from './resolutor.ts';
import { escribirTipoDeL } from './tipos.ts';

const PREVIO = `estructura Caja { hace: fn(Ent) -> Num }
sea e = 1; sea n = 1.5; sea b = cierto; sea t = "a";
fn doble(x: Ent) -> Ent { devuelve 2 * x; }
fn mueve(p: Particula) {
`;

/** El tipo de una expresión escrita dentro de una función que conoce `e`, `n`, `b`, `t`, `doble` y `p`. */
function tipoDe(fuente: string): string {
  const { errores, tipos, programa } = analizar(`${PREVIO}  ${fuente};\n}`);
  expect(errores.map(({ mensaje }) => mensaje)).toEqual([]);
  const ultima = programa.declaraciones.at(-1);
  const [sentencia] = ultima?.clase === 'funcion' ? ultima.cuerpo.sentencias : [];
  const tipo = sentencia?.clase === 'expresion' ? tipos?.tipos.get(sentencia.expresion.id) : undefined;
  return tipo === undefined ? 'sin tipo' : escribirTipoDeL(tipo);
}

const codigos = (fuente: string): readonly string[] => analizar(fuente).errores.map(({ codigo }) => codigo);

describe('el tipo de cada expresión', () => {
  it.each([
    ['1', 'Ent'],
    ['1.0', 'Num'],
    ['cierto', 'Bool'],
    ['"a"', 'Texto'],
    ['-e', 'Ent'],
    ['-n', 'Num'],
    ['no b', 'Bool'],
    ['e % 2', 'Ent'],
    ['n / 2.0', 'Num'],
    ['t ++ t', 'Texto'],
    ['e < 2', 'Bool'],
    ['n >= 2.0', 'Bool'],
    ['b == falso', 'Bool'],
    ['t != t', 'Bool'],
    ['b y b o b', 'Bool'],
    ['doble', 'fn(Ent) -> Ent'],
    ['doble(e)', 'Ent'],
    ['escribe(t)', 'Nada'],
    ['escribe', 'fn(Texto)'],
    ['raiz(n)', 'Num'],
    ['suelo(n)', 'Num'],
    ['num(e)', 'Num'],
    ['ent(n)', 'Ent'],
    ['texto(e)', 'Texto'],
    ['texto(b)', 'Texto'],
    ['texto(t)', 'Texto'],
    ['texto(n)', 'Texto'],
    ['abs(e)', 'Ent'],
    ['abs(n)', 'Num'],
    ['min(e, 2)', 'Ent'],
    ['max(n, 2.0)', 'Num'],
    ['RADIO', 'Num'],
    ['LADO', 'Num'],
    ['p', 'Particula'],
    ['p.id', 'Ent'],
    ['p.vy', 'Num'],
    ['p con { x: 1.0 }', 'Particula'],
    ['Caja { hace: num }', 'Caja'],
    ['Caja { hace: num }.hace', 'fn(Ent) -> Num'],
    ['Caja { hace: num }.hace(3)', 'Num'],
    [
      'fn(a: Num, g: fn()) -> fn() -> Ent { devuelve fn() -> Ent { devuelve 1; }; }',
      'fn(Num, fn()) -> fn() -> Ent',
    ],
    ['fn() {}', 'fn()'],
  ])('`%s` es `%s`', (fuente, tipo) => {
    expect(tipoDe(fuente)).toBe(tipo);
  });
});

describe('las versiones de las nativas', () => {
  it('se eligen por el tipo de lo que reciben', () => {
    const { tipos } = analizar(`fn f(t: Texto) {
      texto(1); texto(1.0); texto(cierto); texto(t);
      abs(1); abs(1.0); min(1, 2); min(1.0, 2.0); max(1, 2); max(1.0, 2.0);
      escribe(t); raiz(1.0); suelo(1.0); num(1); ent(1.0);
      sea g = num; g(1);
    }`);
    expect(Array.from(tipos?.nativas.values() ?? [])).toEqual([
      ...['texto_e', 'texto_n', 'texto_b', 'texto_t'],
      ...['abs_e', 'abs_n', 'min_e', 'min_n', 'max_e', 'max_n'],
      ...['escribe', 'raiz', 'suelo', 'num', 'ent'],
    ]);
  });

  it('dejan de serlo si el programa declara otra con su nombre', () => {
    const { tipos, errores } = analizar(
      'fn num(a: Ent) -> Ent { devuelve a; } fn f() -> Ent { devuelve num(1); }',
    );
    expect(errores).toEqual([]);
    expect(tipos?.nativas.size).toBe(0);
  });
});

describe('las estructuras', () => {
  it('son tipos distintos aunque tengan los mismos campos', () => {
    const fuente = 'estructura A { x: Ent } estructura B { x: Ent } sea a: A = B { x: 1 };';
    expect(codigos(fuente)).toEqual(['no-coincide']);
  });

  it('se dan con los campos en cualquier orden', () => {
    expect(codigos('estructura A { x: Ent, y: Num } sea a = A { y: 1.0, x: 1 };')).toEqual([]);
  });

  it('se numeran en el orden en que se declaran, detrás de `Particula`', () => {
    const { tipos } = analizar('estructura B {} estructura A { b: B, c: fn() }');
    const numeros = Array.from(tipos?.estructuras.values() ?? [], (e) => [
      e.nombre,
      e.numero,
      e.guardaFunciones,
    ]);
    expect(numeros).toEqual([
      ['Particula', 0, false],
      ['B', 1, false],
      ['A', 2, true],
    ]);
  });

  it('no dejan que una `var` guarde funciones a escondidas', () => {
    const conFuncion = 'estructura A { f: fn() } estructura B { a: A } fn g(b: B) { var c = b; }';
    expect(codigos(conFuncion)).toEqual(['var-con-funcion']);
    expect(codigos('estructura A { f: Ent } estructura B { a: A } fn g(b: B) { var c = b; }')).toEqual([]);
  });

  it('muy anidadas no tardan', () => {
    const declaraciones = Array.from({ length: 60 }, (_, i) =>
      i === 0 ? 'estructura E0 { a: Ent }' : `estructura E${i} { a: E${i - 1}, b: E${i - 1} }`,
    );
    expect(codigos(`${declaraciones.join(' ')} fn f(e: E59) { var g = e; }`)).toEqual([]);
  });
});

describe('devolver por todos los caminos', () => {
  // La `@` está delante de la llave por la que se sale sin devolver nada.
  it.each([
    'devuelve 1; }',
    'a(); devuelve 1; a(); }',
    'si c { devuelve 1; } sino { devuelve 2; } }',
    'si c { devuelve 1; } sino si d { devuelve 2; } sino { devuelve 3; } }',
    'si c { devuelve 1; } devuelve 2; }',
    'si c { si d { devuelve 1; } } sino { } devuelve 2; }',
    '@}',
    'si c { devuelve 1; } @}',
    'si c { a(); @} sino { devuelve 1; } }',
    'si c { devuelve 1; } sino { a(); @} }',
    'si c { devuelve 1; } sino si d { devuelve 2; } @}',
    'si c { devuelve 1; } sino si d { devuelve 2; } sino { @} }',
    'si c { devuelve 1; } sino { } a(); @}',
    'si c { si d { devuelve 1; } @} sino { devuelve 1; } }',
    'para i en 0..3 { devuelve 1; } @}',
  ])('`%s`', (cuerpo) => {
    const marcado = `fn f(c: Bool, d: Bool) -> Ent { ${cuerpo}`;
    const [declaracion] = programaDe(marcado.replace('@', '')).declaraciones;
    const salida = declaracion?.clase === 'funcion' ? salidaDe(declaracion.cuerpo) : undefined;
    expect(salida === null ? -1 : salida?.inicio.indice).toBe(marcado.indexOf('@'));
  });

  it('señala la llave', () => {
    const fuente = 'fn f(a: Bool) -> Ent { si a { } sino { devuelve 1; } }';
    const [error] = analizar(fuente).errores;
    const tramo = error?.relacionado?.tramo;
    expect(tramo).toEqual({
      inicio: { linea: 1, columna: 31, desplazamiento: 30, indice: 30 },
      fin: { linea: 1, columna: 32, desplazamiento: 31, indice: 31 },
    });
  });
});

describe('un error no arrastra otros', () => {
  it.each([
    [
      'sea a = b; sea c = a + 1; sea d = a.x.y; sea e = a(1); sea f = -a; sea g = no a; sea h = a == 1;',
      ['sin-declarar'],
    ],
    [
      'fn f(a: Punto) -> Punto { sea b: Ent = a; si a {} devuelve a; }',
      ['tipo-sin-declarar', 'tipo-sin-declarar'],
    ],
    ['sea a = (1 + "a") * 2 < 3;', ['suma-de-textos']],
    [
      'sea a = texto(zz) ++ "a"; sea b = abs(yy) + 1; sea c = P { a: xx };',
      ['sin-declarar', 'sin-declarar', 'estructura-sin-declarar', 'sin-declarar'],
    ],
    ['fn f() -> P { } ', ['tipo-sin-declarar']],
    ['fn f() -> P { devuelve; } ', ['tipo-sin-declarar']],
    ['fn f() { devuelve zz; } ', ['sin-declarar']],
    ['fn f() { zz = 1; yy con { x: 1 }; min(xx, 1.0); } ', ['sin-declarar', 'sin-declarar', 'sin-declarar']],
    ['fn f() { escribe(escribe("a")); }', ['sin-valor']],
    ['fn f() -> Ent { devuelve escribe("a"); }', ['sin-valor']],
    ['sea a = escribe(1, 2, zz);', ['sin-valor', 'numero-de-argumentos', 'sin-declarar']],
    ['regla r(p: P, dt: Num) -> Particula { devuelve p; }', ['tipo-sin-declarar']],
  ])('en `%s`', (fuente, esperados) => {
    expect(codigos(fuente)).toEqual(esperados);
  });

  it('una comparación mal hecha sigue siendo un `Bool`', () => {
    expect(codigos('fn f() { si 1 == "a" {} si (1 < "a") y (1 ++ "a") == "b" {} }')).toEqual([
      'comparar-tipos-distintos',
      'operandos',
      'operando',
    ]);
  });
});

describe('las citas de los mensajes', () => {
  it('van en una línea y se cortan si son largas', () => {
    const [error] = analizar(
      'sea a = (fn(uno: Ent,\n  dos: Ent) -> Ent { devuelve uno + dos; })(1);',
    ).errores;
    expect(error?.mensaje).toBe('`(fn(uno: Ent, dos: Ent) -> Ent …` recibe 2 argumentos y aquí hay 1.');
  });
});

describe('los juicios', () => {
  function juicios(fuente: string): readonly (readonly [string, string, boolean, readonly string[]])[] {
    const programa = programaDe(fuente);
    const sucesos: SucesoDeTipos[] = [];
    const nombres = resolverNombres(programa);
    comprobarTipos({ texto: fuente, programa, nombres }, (suceso) => sucesos.push(suceso));
    return sucesos.flatMap((suceso) => {
      if (suceso.tipo !== 'juicio') return [];
      const { juicio } = suceso;
      const tipo = juicio.tipo === null ? 'vale' : escribirTipoDeL(juicio.tipo);
      const premisas = juicio.premisas.map(({ texto, seCumple }) => `${seCumple ? 'sí' : 'no'}: ${texto}`);
      return [[`${juicio.regla} ${trozoDe(fuente, juicio.tramo)}`, tipo, seSostiene(juicio), premisas]];
    });
  }

  it('van de las hojas a la raíz con sus premisas', () => {
    expect(juicios('sea a = 1 + 2 < 4;')).toEqual([
      ['entero 1', 'Ent', true, []],
      ['entero 2', 'Ent', true, []],
      [
        'aritmetica 1 + 2',
        'Ent',
        true,
        ['sí: `1` es `Ent`', 'sí: `2` es `Ent`', 'sí: los dos lados son del mismo tipo'],
      ],
      ['entero 4', 'Ent', true, []],
      [
        'orden 1 + 2 < 4',
        'Bool',
        true,
        ['sí: `1 + 2` es `Ent`', 'sí: `4` es `Ent`', 'sí: los dos lados son del mismo tipo'],
      ],
      ['ligadura sea a = 1 + 2 < 4;', 'vale', true, ['sí: `1 + 2 < 4` es `Bool`']],
    ]);
  });

  it('dicen qué premisa falla', () => {
    const deFallo = (fuente: string): readonly string[] =>
      juicios(fuente).flatMap(([, , , premisas]) => premisas.filter((premisa) => premisa.startsWith('no')));
    expect(deFallo('sea a = 1 + 2.0;')).toEqual([
      'no: los dos lados son del mismo tipo',
      'no: `1 + 2.0` ya tiene un error',
    ]);
    expect(deFallo('fn f() -> Ent { }')).toEqual(['no: en todos los caminos hay un `devuelve`']);
    expect(deFallo('fn f() { devuelve 1; }')).toEqual([
      'no: la función no devuelve nada',
      'no: `1` es `Ent`',
    ]);
    expect(deFallo('fn f() -> Num { devuelve 1; }')).toEqual(['no: `1` es `Ent`, y aquí va `Num`']);
    expect(deFallo('sea a = no 1; sea b = 1 y cierto;')).toEqual([
      'no: `1` es `Ent`, y aquí va `Bool`',
      'no: `1` es `Ent`, y aquí va `Bool`',
    ]);
    expect(deFallo('fn f() -> Num { devuelve; }')).toEqual(['no: la función devuelve `Num`']);
    expect(deFallo('fn f() { escribe(); }')).toEqual(['no: hay un argumento por parámetro']);
    expect(deFallo('fn f() { max(1, 2.0); }')).toEqual(['no: ninguna versión de `max` admite eso']);
    expect(deFallo('fn f(p: Particula) { p.z; p con { z: 1 }; }')).toEqual([
      'no: no hay un campo `z`',
      'no: no hay un campo `z`',
    ]);
    expect(deFallo('estructura A { x: Ent, x: Ent } estructura A {} sea a = A {};')).toEqual([
      'no: ningún campo se repite',
      'no: no había otro tipo `A`',
      'no: están todos los campos',
    ]);
    expect(deFallo('fn f() { var g = f0; }')).toEqual([
      'no: `f0` no tiene tipo',
      'no: `f0` ya tiene un error',
    ]);
    expect(deFallo('fn f() { var g = escribe; g = escribe; }')).toEqual([
      'no: `fn(Texto)` no guarda funciones',
    ]);
  });

  it('usan todas las reglas de la tabla', () => {
    const fuente = `estructura P { a: Ent }
      sea g = P { a: 1 };
      fn f(q: P) -> Num {
        var x = -1.5; sea t = "a" ++ texto(cierto);
        si no (x == 2.0) y 1 < 2 { x = 2.0 * num(q.a); }
        para i en 0..3 { abs(i); }
        sea r = q con { a: 2 };
        devuelve x;
      }`;
    const usadas = new Set(juicios(fuente).map(([regla]) => regla.split(' ')[0]));
    expect(Array.from(usadas).sort()).toEqual(Object.keys(REGLAS_DE_TIPO).sort());
  });
});
