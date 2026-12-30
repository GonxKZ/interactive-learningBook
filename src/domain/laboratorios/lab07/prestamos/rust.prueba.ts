import { describe, expect, it } from 'vitest';
import { leerPrograma } from './leer.ts';
import { comprobarPrograma, erroresDe } from './rust.ts';

const enMain = (...lineas: readonly string[]): string => ['fn main() {', ...lineas, '}'].join('\n');
/** Los errores de un programa, «E0502@4», o la línea que la mesa no entiende y por qué. */
function dice(codigo: string): string {
  const veredicto = comprobarPrograma(codigo);
  return 'porque' in veredicto
    ? `${veredicto.linea}: ${veredicto.porque}`
    : erroresDe(veredicto)
        .map(({ codigo: cual, linea }) => `${cual ?? 'sin código'}@${linea}`)
        .join(' ');
}

const MAL_MAIN = '`main` no puede recibir nada, y aquí tampoco puede devolver nada';
const SIN_NOMBRE = '`_` no guarda nada, y la mesa no lo entiende: hay que poner un nombre';
const SOLO_HUECOS = 'la mesa solo entiende `{}` y `{nombre}`';
const NO_DOCUMENTA =
  'el comentario de tres barras que hay delante no documenta nada: para una nota suelta bastan dos';
const DE_RUST = 'ya es algo de Rust, y la mesa no entiende que se le cambie';

describe('leer un programa', () => {
  it('saca el árbol, con la línea de cada cosa', () => {
    const codigo = [
      '// Un comentario no cuenta.',
      "struct Nave<'a> { nombre: &'a String, partes: Vec<Box<i32>>, }",
      '',
      "fn mira<'a, 'b>(mut n: Nave<'a>, otra: &'b mut Nave<'a>, nada: ()) -> &'a String {",
      '    let mut x: i32 = 1_000 + 2 * (3 - 4); // Al final de la línea tampoco.',
      '    let y;',
      '    y = !(x == 3) && x != 4 || x < 5 && x > 6 || x <= 7 && x >= 8;',
      '    if x > 1 { x += 1; } else if y { x -= 2; } else { x *= 3; }',
      '    while x < 9 { loop { break; } continue; }',
      '    { drop(n); }',
      '    println!("nada");',
      '    println!("{} y {}", x, otra.partes[0],);',
      '    *otra.partes[x] = 5;',
      '    let v = vec![&x, &mut x, & &x];',
      '    let p = Punto { x: true, y: false };',
      '    v.push(Box::new(String::from("a \\"b\\" {}")));',
      '    if y { return otra.nombre; }',
      '    otra.nombre',
      '}',
      'fn vacia() { return; }',
    ].join('\n');
    expect(leerPrograma(codigo)).toMatchSnapshot();
  });

  it.each([
    ['let x = 1;', '1: fuera de las funciones solo puede haber `struct` y `fn`, y hay `let`'],
    ['fn main() {\n    let x = @;\n}', '2: no se esperaba `@`'],
    ['fn main() {\n    let x = 1;\n', '3: falta cerrar una llave'],
    ['fn main', '1: el programa se acaba y falta `(`'],
    ['fn main(', '1: falta un nombre al final'],
    ['fn', '1: falta un nombre al final'],
    ['fn main() {\n    let x =', '2: el programa se acaba a medias'],
    ['fn main() {\n    let if = 1;\n}', '2: se esperaba un nombre y hay `if`'],
    ['fn main() {\n    let std::x = 1;\n}', '2: se esperaba un nombre y hay `std::x`'],
    ['fn main() {\n    let vec! = 1;\n}', '2: se esperaba un nombre y hay `vec!`'],
    ['fn main() {\n    let "x" = 1;\n}', '2: se esperaba un nombre y hay `"x"`'],
    ['fn main() {\n    let x 1;\n}', '2: se esperaba `;` y hay `1`'],
    ['fn main() {\n    let x = 1\n    let y = 2;\n}', '3: se esperaba `;` y hay `let`'],
    ['fn main() {\n    f(1)\n    f(2);\n}', '3: falta un punto y coma en la línea de antes'],
    ['fn main() {\n    { 3 }\n}', '2: un bloque no puede dejar un valor: falta un punto y coma'],
    ['fn main() {\n    while true { 3 }\n}', '2: un bloque no puede dejar un valor: falta un punto y coma'],
    ['fn main() {\n    if true { 3 }\n}', '2: un `if` que da un valor necesita un `else`'],
    ['fn f() -> i32 {\n    if true { 3 } else {\n    }\n}', '2: una rama del `if` da un valor y la otra no'],
    [
      'fn f() -> i32 {\n    if true { 3 } else { 4 }\n    5\n}',
      '3: nadie se queda con el valor que da el `if` de antes',
    ],
    ["fn f<'a: >(x: &'a i32) {}", '1: se esperaba un tiempo de vida y hay `>`'],
    ['fn f<T>(x: T) {}', '1: se esperaba un tiempo de vida y hay `T`'],
    ['fn f<', '1: falta un tiempo de vida al final'],
    ['fn f(x: &&) {}', '1: se esperaba un nombre y hay `)`'],
    ['fn main() {\n    let _ = 1;\n}', `2: ${SIN_NOMBRE}`],
    ['fn main() {\n    let x = _;\n}', `2: ${SIN_NOMBRE}`],
    ['fn main() {\n    println!("{r}");\n}', '2: no hay ninguna variable que se llame `r`'],
    ['fn main() {\n    println!("{0}", 1);\n}', `2: ${SOLO_HUECOS}`],
    ['fn main() {\n    println!("{:?}", 1);\n}', `2: ${SOLO_HUECOS}`],
    ['fn main() {\n    println!("{");\n}', `2: ${SOLO_HUECOS}`],
    ['fn main() {\n    println!("a}");\n}', `2: ${SOLO_HUECOS}`],
    ['fn main() {\n    println!("\\\\u{41}");\n}', `2: ${SOLO_HUECOS}`],
    ['fn main() {\n    println!("\\x7b");\n}', `2: ${SOLO_HUECOS}`],
    ['fn main() {\n    let try = 1;\n}', '2: se esperaba un nombre y hay `try`'],
    ['fn main() {\n    let x = 1;\n    /// uno\n}', `4: ${NO_DOCUMENTA}`],
    ['fn main() {}\n/// uno', `2: ${NO_DOCUMENTA}`],
    ['fn main() {\n    /// uno\n    drop(1);\n}', `3: ${NO_DOCUMENTA}`],
    ['fn f(\n    /// uno\n    a: i32) {}', `3: ${NO_DOCUMENTA}`],
    ['fn main() {\n    println!("a\\q");\n}', '2: `\\q` no quiere decir nada dentro de un texto'],
    ['fn main() {\n    println!("\\\\\\x4g");\n}', '2: `\\x` no quiere decir nada dentro de un texto'],
    ['fn main() {\n    println!(x);\n}', '2: `println!` empieza por un texto entre comillas'],
    ['fn main() {\n    println!("{}");\n}', '2: el texto tiene 1 hueco `{}` y hay 0 valores'],
    ['fn main() {\n    println!("{} {}", 1);\n}', '2: el texto tiene 2 huecos `{}` y hay 1 valor'],
    ['fn main() {\n    println!("a" 1);\n}', '2: se esperaba `)` y hay `1`'],
    ['fn main() {\n    let x = |y| y;\n}', '2: no se esperaba `|`'],
    ['fn main() {\n    let x = match;\n}', '2: no se esperaba `match`'],
    ['fn main() {\n    let x = format!("a");\n}', '2: no se esperaba `format!`'],
    ['fn main() {\n    let x = i32::MAX;\n}', '2: la mesa no conoce `i32::MAX`'],
    ["fn main() {\n    let x = 'a;\n}", "2: no se esperaba `'a`"],
  ])('%j no se puede leer', (codigo, porque) => {
    expect(dice(codigo)).toBe(porque);
  });

  it('dos `&` juntos son dos referencias', () => {
    expect(leerPrograma('fn f(x: &&mut i32) { let y = &&x; }')).toEqual(
      leerPrograma('fn f(x: & &mut i32) { let y = & &x; }'),
    );
    expect(dice(enMain('let x = &&1;', 'let y: &&i32 = x;', 'let z = true && true;'))).toBe('');
  });

  it('las llaves dobles y las de una letra con número no son huecos', () => {
    expect(dice(enMain('let x = 1;', 'println!("{{}} {} }}{{ \\u{41} \\n \\x41 \\" \\\\ \\0", x);'))).toBe(
      '',
    );
  });

  it('un comentario que documenta va delante de algo que se declara', () => {
    const codigo = [
      '//! El programa.',
      '/// Un punto.',
      'struct P {',
      '    /// El ancho.',
      '    x: i32,',
      '    //// Esto no documenta.',
      '}',
      '/// La principal.',
      'fn main() {',
      '    /// Uno.',
      '    let p = P { x: 1 };',
      '    // Una nota.',
      '}',
    ];
    expect(dice(codigo.join('\n'))).toBe('');
  });

  it('una barra doblada delante de unas llaves las deja como huecos', () => {
    expect(dice(enMain('println!("\\\\u{} \\\\{}", 1, 2);'))).toBe('');
  });

  it('en la condición de un `if`, la llave abre su bloque', () => {
    expect(dice(enMain('let X = true;', 'if X { drop(X); }', 'while X { break; }'))).toBe('');
  });
});

describe('los tipos que no casan', () => {
  it.each([
    [['let x = y;'], 'no hay ninguna variable que se llame `y`'],
    [['let x: bool = 3;'], 'hay un valor de tipo `i32` donde hace falta `bool`'],
    [['let x: i32 = true;'], 'hay un valor de tipo `bool` donde hace falta `i32`'],
    [['let x: Vec<bool> = vec![1];'], 'hay un valor de tipo `i32` donde hace falta `bool`'],
    [['let x: Box<i32> = 3;'], 'hay un valor de tipo `i32` donde hace falta `Box<i32>`'],
    [['let x: &mut i32 = &3;'], 'hay un valor de tipo `&i32` donde hace falta `&mut i32`'],
    [['let x: usize = 1; let y: i32 = x;'], 'hay un valor de tipo `usize` donde hace falta `i32`'],
    [
      ['let x: usize = 1; let y: i32 = 2; let z = x + y;'],
      'hay un valor de tipo `i32` donde hace falta `usize`',
    ],
    [['let x = String::new() + 1;'], 'la mesa solo sabe usar `+` con números, y aquí hay `String`'],
    [['let x = true * false;'], 'la mesa solo sabe usar `*` con números, y aquí hay `bool`'],
    [['let x = 1; let y = &x == &x;'], 'la mesa solo sabe usar `==` con números, y aquí hay `&i32`'],
    [['let x: i32 = "a";'], 'hay un valor de tipo `&str` donde hace falta `i32`'],
    [['let x: &String = "a";'], 'hay un valor de tipo `str` donde hace falta `String`'],
    [['let x: &str = String::new();'], 'hay un valor de tipo `String` donde hace falta `&str`'],
    [['let x: str = "a";'], 'un `str` no tiene un tamaño fijo, y tiene que ir detrás de un `&`'],
    [['let x: Box<str> = "a";'], 'la mesa no entiende `Box<str>`'],
    [['let x = "a"; x.push_str("b");'], 'no se puede llamar a `push_str`'],
    [['let x: HashMap = 1;'], 'la mesa no conoce el tipo `HashMap`'],
    [["let x: P<'static> = 1;"], '`P` lleva 0 tiempos de vida'],
    [["let x: &'a i32 = &1;"], "no hay ningún tiempo de vida que se llame `'a`"],
    [['let v = vec![];'], 'hay que escribir de qué es este `Vec`, como en `let v: Vec<i32> = Vec::new();`'],
    [
      ['let v = Vec::new();'],
      'hay que escribir de qué es este `Vec`, como en `let v: Vec<i32> = Vec::new();`',
    ],
    [
      ['let x;', 'let y = x;', 'x = 1;'],
      'la mesa todavía no sabe de qué tipo es `x`: escríbelo al declararla',
    ],
    [['let mut s = String::new(); s += 1;'], 'solo se puede operar y asignar con números'],
    [['break;'], 'no hay ningún bucle del que salir'],
    [['continue;'], 'no hay ningún bucle del que salir'],
    [['1 = 2;'], 'a la izquierda del `=` tiene que haber un sitio donde guardar'],
    [['let x = 1; let y = x.a;'], 'lo que hay delante de `.a` no tiene campos'],
    [['let mut x = 1; x.a = 2;'], '`i32` no tiene campos'],
    [['let p = P { x: 1 }; let y = p.z;'], '`P` no tiene ningún campo `z`'],
    [['let p = P { };'], 'falta el campo `x`'],
    [['let p = P { x: 1, x: 2 };'], 'el campo `x` está dos veces'],
    [['let p = P { z: 1 };'], '`P` no tiene ningún campo `z`'],
    [['let p = Q { x: 1 };'], 'no hay ninguna estructura que se llame `Q`'],
    [['let x = 1; let y = *x;'], '`i32` no se puede seguir con `*`'],
    [['let x = f(1);'], 'la mesa no conoce la función `f`'],
    [['uno();'], '`uno` recibe 1 valor y aquí hay 0'],
    [['drop();'], '`drop` recibe un valor'],
    [['drop(1, 2);'], '`drop` recibe un valor'],
    [['String::from(1);'], '`String::from` recibe un texto'],
    [['String::new(1);'], '`String::new` recibe 0 valores y aquí hay 1'],
    [['let v: Vec<i32> = Vec::new(1);'], '`Vec::new` recibe 0 valores y aquí hay 1'],
    [['let v = vec![1]; v.sort();'], 'la mesa no conoce el método `sort`'],
    [['let v = vec![1]; v.toString();'], 'la mesa no conoce el método `toString`'],
    [['let v = vec![1]; v.push_str("a");'], 'no se puede llamar a `push_str`'],
    [['let mut s = String::new(); s.push(1);'], 'no se puede llamar a `push`'],
    [['let x = 1; x.len();'], 'no se puede llamar a `len`'],
    [['let mut s = String::new(); s.push_str();'], '`push_str` recibe un texto'],
    [['let mut s = String::new(); s.push_str("a", "b");'], '`push_str` recibe un texto'],
    [['let v = vec![P { x: 1 }]; let w = v.clone();'], 'la mesa no sabe clonar un `Vec` de eso'],
    [['if 1 { }'], 'hay un valor de tipo `i32` donde hace falta `bool`'],
    [['let x = !1;'], 'hay un valor de tipo `i32` donde hace falta `bool`'],
    [['let x = 1 && true;'], 'hay un valor de tipo `i32` donde hace falta `bool`'],
    [['let x = true || 1;'], 'hay un valor de tipo `i32` donde hace falta `bool`'],
    [['let x = 1; let y = x[0];'], 'solo se puede entrar con corchetes en un `Vec`'],
    [['let mut x = 1; x[0] = 2;'], 'solo se puede entrar con corchetes en un `Vec`'],
  ] as const)('%j se queda fuera', (lineas, porque) => {
    const resto = '\nstruct P { x: i32 }\nfn uno(x: i32) {}';
    expect(dice(enMain(...lineas) + resto)).toBe(`${lineas.length === 3 ? 3 : 2}: ${porque}`);
  });

  it.each([
    ['fn f() -> i32 { return; }', '1: falta el valor que devuelve la función'],
    ['fn f() -> i32 {\n    let x = 1;\n}', '3: la función se acaba sin devolver ningún valor'],
    ['fn f() {}\nfn f() {}', '1: hay dos declaraciones con el mismo nombre'],
    ['struct P { x: i32 }\nstruct P { x: i32 }', '1: hay dos declaraciones con el mismo nombre'],
  ])('%j', (codigo, porque) => {
    expect(dice(codigo)).toBe(porque);
  });
});

/** Lo que no son préstamos y tampoco compila. Que `rustc` los rechaza está comprobado en `contraste.prueba.ts`. */
describe('lo que `rustc` rechaza antes de mirar los préstamos', () => {
  const MAYOR = 'que llega hasta 2147483647';
  const SEGUIDAS = 'dos comparaciones seguidas necesitan paréntesis que digan cuál va primero';
  it.each([
    [
      enMain('let v = vec![1, 2];', 'println!("{}", v);'),
      3,
      '`println!` no sabe escribir `Vec<i32>`: hay que darle un elemento, o su longitud',
    ],
    [
      enMain('let v = &Box::new(P { x: 1 });', 'println!("{}", v);'),
      3,
      '`println!` no sabe escribir `P`: hay que darle uno de sus campos',
    ],
    [enMain('println!("{}", nada());'), 2, '`println!` no tiene nada que escribir: eso no da ningún valor'],
    [enMain('let x = 1;', 'let y = 2147483648;'), 3, `2147483648 no cabe en un \`i32\`, ${MAYOR}`],
    [enMain('let x: i32;', 'x = 1 + 3_000_000_000;'), 3, `3000000000 no cabe en un \`i32\`, ${MAYOR}`],
    [
      enMain('let x: usize = 18446744073709551616;'),
      2,
      '18446744073709551616 no cabe en un `usize`, que llega hasta 18446744073709551615',
    ],
    [
      'fn main() {}\nstruct A { a: A }',
      2,
      '`A` se guarda dentro de sí misma y no acabaría nunca: hace falta un `Box`',
    ],
    [
      'struct C { b: B }\nstruct A { b: B }\nstruct B { x: i32, a: A }',
      2,
      '`A` se guarda dentro de sí misma y no acabaría nunca: hace falta un `Box`',
    ],
    ["struct A<'a> { n: i32 }", 1, "ningún campo de `A` usa `'a`"],
    ["struct A<'a> { v: Vec<A<'a>> }", 1, "ningún campo de `A` usa `'a`"],
    [
      "struct B<'a, 'b> { b: &'a i32, a: A<'b, 'a> }\nstruct A<'a, 'b> { v: Vec<B<'b, 'a>> }",
      1,
      "ningún campo de `B` usa `'b`",
    ],
    ['fn f(a: i32, b: i32, a: i32) {}', 1, 'hay dos parámetros que se llaman `a`'],
    ["fn f(a: i32<'_>) {}", 1, '`i32` no lleva tiempos de vida'],
    [enMain('if 1 < 2 == true { }'), 2, SEGUIDAS],
    [enMain('let x = true && 1 == 1 != false;'), 2, SEGUIDAS],
    [enMain('1 += 2;'), 2, 'a la izquierda de `+=` tiene que haber un sitio donde guardar'],
    [enMain('let x;'), 2, 'no hay manera de saber de qué tipo es `x`'],
    [
      enMain('let nada = 1;', 'nada();'),
      3,
      '`nada` es una variable, y no se la puede llamar como a una función',
    ],
    [enMain('println!("\\u{110000}");'), 2, '`\\u{110000}` no quiere decir nada dentro de un texto'],
    [enMain('println!("\\u{D800}");'), 2, '`\\u{D800}` no quiere decir nada dentro de un texto'],
    ['fn main() {}\n//! El programa.', 2, 'un comentario con `//!` solo puede ir al principio del programa'],
    ['struct A { a: i32, a: i32 }', 1, 'hay dos campos que se llaman `a`'],
    ["fn f<'a, 'a>(x: &'a i32) {}", 1, "hay dos tiempos de vida que se llaman `'a`"],
    ["struct A<'a, 'a> { x: &'a i32 }", 1, "hay dos tiempos de vida que se llaman `'a`"],
    ["fn f<'static>(x: &'static i32) {}", 1, "`'static` no se puede declarar, porque Rust ya le da un uso"],
    ["fn f<'_>(x: &'_ i32) {}", 1, "`'_` no se puede declarar, porque Rust ya le da un uso"],
    ['fn main(x: i32) {}', 1, MAL_MAIN],
    ['fn main() -> i32 { 3 }', 1, MAL_MAIN],
    ["fn main<'a>() {}", 1, MAL_MAIN],
  ])('%j', (codigo, linea, porque) => {
    const veredicto = comprobarPrograma(`${codigo}\nfn nada() {}\nstruct P { x: i32 }`);
    expect(veredicto).toEqual({ linea, porque, noCompila: true });
  });

  it('de lo que solo es un límite de la mesa no dice que no compile', () => {
    expect(comprobarPrograma(enMain('let _ = 1;'))).toEqual({ linea: 2, porque: SIN_NOMBRE });
    expect(comprobarPrograma(enMain('let f = main;'))).toEqual({
      linea: 2,
      porque: '`main` es una función, y la mesa solo entiende que se la llame',
    });
    expect(comprobarPrograma('fn drop(x: &String) {}')).toEqual({ linea: 1, porque: `\`drop\` ${DE_RUST}` });
    expect(comprobarPrograma('\nstruct Vec { n: i32 }')).toEqual({ linea: 2, porque: `\`Vec\` ${DE_RUST}` });
  });

  it.each([
    [
      enMain(
        'let v = vec![1];',
        'let b = Box::new(&v[0]);',
        'println!("{} {} {}", b, &&true, &mut String::new());',
      ),
    ],
    [
      enMain(
        'let x = 2147483647;',
        'let y: usize = 18446744073709551615;',
        'let v: Vec<usize> = vec![3000000000];',
      ),
    ],
    ['struct A { a: Box<A>, b: Vec<A> }'],
    ["struct A<'a> { a: &'a A<'a> }"],
    ["struct B<'a, 'b> { a: A<'b, 'a> }\nstruct A<'a, 'b> { a: &'a i32, b: Vec<Box<&'b i32>> }"],
  ])('%j compila', (codigo) => {
    expect(dice(codigo)).toBe('');
  });
});

describe('las firmas', () => {
  it.each([
    ["struct R<'a> { r: &'a i32 }\nfn f(x: &i32) -> R<'_> { R { r: x } }", ''],
    ["fn f(x: &'_ i32) -> &'_ i32 { let r: &'_ i32 = x; r }", ''],
    ["struct R { r: &'_ i32 }", 'E0106@1'],
    ["fn f() -> &'_ i32 { &1 }", 'E0106@1'],
    ["fn f(a: &'_ i32, b: &i32) -> &'_ i32 { a }", 'E0106@1'],
    ['fn f(a: &i32) -> &i32 { a }', ''],
    ['fn f() -> &i32 { &1 }', 'E0106@1'],
    ['fn f(a: &i32, b: &i32) -> &i32 { a }', 'E0106@1'],
    ["fn f<'a>(a: &'a i32, b: &'a i32) -> &i32 { a }", 'E0106@1'],
    ["fn f<'a>(a: & &'a i32) -> &i32 { *a }", 'E0106@1'],
    ["fn f(a: &'static i32, n: i32) -> &i32 { a }", ''],
    ["fn f<'a>(a: &'a i32, b: &i32) -> &i32 { a }", 'E0106@1'],
    ["struct P<'a> { r: &'a i32 }\nfn f(p: P) -> &i32 { p.r }", ''],
    ['struct P { r: &i32 }', 'E0106@1'],
    ["\nstruct P { r: &'a i32 }", 'E0261@2'],
    ["fn f(a: &'a i32) {}", 'E0261@1'],
    ["fn f(a: &'a i32) -> &i32 { a }", 'E0261@1 E0106@1'],
    ["fn f() -> &'static i32 { &1 }", ''],
  ])('%j: %j', (codigo, errores) => {
    expect(dice(codigo)).toBe(errores);
  });
});

describe('lo mal declarado', () => {
  const MAL = 'struct Q { r: &i32, n: i32 }\nfn g(a: &i32, b: &i32) -> &i32 { a }\n';
  const DOS_VECES = 'let s = String::new(); drop(s); drop(s);';

  it.each([
    ['fn f() { DOS }', 'E0106@1 E0106@2 E0382@3'],
    ['fn f(q: Q) { DOS }', 'E0106@1 E0106@2 E0382@3'],
    ['fn f(q: Q) -> i32 { DOS q.n }', 'E0106@1 E0106@2 E0382@3'],
    ['fn f(q: &Q) -> &i32 { DOS q.r }', 'E0106@1 E0106@2'],
    ['fn f() { DOS let q = Q { r: &1, n: 2 }; }', 'E0106@1 E0106@2'],
    ['fn f() { DOS g(&1, &2); }', 'E0106@1 E0106@2'],
    ["fn f(a: &'z i32) { DOS }", 'E0106@1 E0106@2 E0261@3'],
  ])('en %j solo estropea la función que lo usa', (funcion, errores) => {
    expect(dice(MAL + funcion.replace('DOS', DOS_VECES))).toBe(errores);
  });
});
