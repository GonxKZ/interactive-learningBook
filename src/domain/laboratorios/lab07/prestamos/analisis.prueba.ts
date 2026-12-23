import { describe, expect, it } from 'vitest';
import { analizar } from './analisis.ts';
import type { Reglas } from './comprobar.ts';
import type { Banda } from './tipos.ts';

const enMain = (...lineas: readonly string[]): string => ['fn main() {', ...lineas, '}'].join('\n');
const PUNTO = '\nstruct Punto { x: i32, s: String }';

/** Una banda en una línea: «&mut p.x, a, 3-5». */
const enCorto = ({ sitio, exclusivo, lleva, desde, hasta, paraSiempre, reservado }: Banda): string =>
  [
    `${exclusivo ? '&mut ' : '&'}${sitio}`,
    ...lleva.map(({ nombre }) => nombre),
    `${desde}-${hasta}${paraSiempre ? '…' : ''}${reservado ? ' reservado' : ''}`,
  ].join(', ');
const bandas = (codigo: string, reglas: Reglas = 'usos'): readonly string[] =>
  analizar(codigo, reglas).bandas.map(enCorto);
const estados = (codigo: string, nombre: string): string =>
  analizar(codigo, 'usos')
    .variables.filter((variable) => variable.nombre === nombre)
    .map(({ desde, hasta, tras }) => `${desde}-${hasta}: ${tras.join(' ')}`)
    .join(' | ');

describe('las bandas', () => {
  it('acaban en el último uso, o en la llave con las reglas de antes', () => {
    const codigo = enMain('let v = vec![1];', 'let r = &v;', 'println!("{}", r[0]);', 'let n = 1;');
    expect(bandas(codigo)).toEqual(['&v, r, 3-4']);
    expect(bandas(codigo, 'llaves')).toEqual(['&v, r, 3-6']);
  });

  it('siguen al préstamo cuando pasa de mano en mano', () => {
    const codigo = enMain('let v = vec![1];', 'let r = &v;', 'let q = r;', 'println!("{}", q[0]);');
    expect(bandas(codigo)).toEqual(['&v, r, q, 3-5']);
  });

  it('llegan hasta el último uso aunque antes haya un choque', () => {
    expect(
      bandas(enMain('let mut n = 1;', 'let r = &n;', 'n = 2;', 'let k = 3;', 'println!("{}", r);')),
    ).toEqual(['&n, r, 3-6']);
    expect(bandas(enMain('let r;', '{', 'let n = 1;', 'r = &n;', '}', 'println!("{}", r);'))).toEqual([
      '&n, r, 5-7',
    ]);
  });

  it('se saltan la rama en la que no hacen falta', () => {
    const codigo = enMain('let n = 1;', 'let r = &n;', 'if true {', 'drop(1);', '} else {', 'drop(r);', '}');
    expect(analizar(codigo, 'usos').bandas.map(({ lineas }) => lineas)).toEqual([[3, 4, 6, 7]]);
  });

  it('pasan por las llaves y las líneas en blanco que tienen dentro', () => {
    const lineas = (...escritas: readonly string[]): readonly (readonly number[])[] =>
      analizar(enMain(...escritas), 'usos').bandas.map((banda) => banda.lineas);
    const conSi = ['let v = vec![1];', 'let a = &v[0];', 'if *a > 0 {', 'println!("{}", v[0]);', '}', ''];
    expect(lineas(...conSi, 'println!("{}", a);')).toEqual([[3, 4, 5, 6, 7, 8]]);
    // Al llegar a la llave de un bucle, el programa puede volver a la condición, que usa `a`.
    const conBucle = [
      'let v = 1;',
      '',
      'let a = &v;',
      '',
      'while *a > 0 {',
      '',
      'drop(1);',
      '}',
      '',
      'drop(2);',
    ];
    expect(lineas(...conBucle)).toEqual([[4, 5, 6, 7, 8, 9]]);
    // Y al salir de una rama que no vuelve, el préstamo sigue por la otra.
    const queSale = ['let n = 1;', 'let r = &n;', 'if true {', 'return;', '', '}', 'drop(r);'];
    expect(lineas(...queSale)).toEqual([[3, 4, 7, 8]]);
  });

  it('las llaves y las líneas en blanco de una rama en la que no hace falta se quedan fuera', () => {
    const lineas = (...escritas: readonly string[]): readonly (readonly number[])[] =>
      analizar(enMain('let n = 1;', 'let r = &n;', 'if true {', ...escritas), 'usos').bandas.map(
        (banda) => banda.lineas,
      );
    expect(lineas('drop(1);', '', '} else {', '', 'drop(r);', '}')).toEqual([[3, 4, 7, 8, 9]]);
    expect(lineas('', 'drop(r);', '', '} else {', '', 'drop(1);', '}')).toEqual([[3, 4, 5, 6]]);
    expect(lineas('{', 'drop(r);', '}', '}')).toEqual([[3, 4, 5, 6]]);
    // Las líneas en blanco de la rama vacía van delante de la llave, y no con lo que hay detrás.
    expect(lineas('', '} else if false {', 'drop(r);', '}')).toEqual([[3, 4, 6, 7]]);
    expect(lineas('', '} else {', 'drop(r);', '}')).toEqual([[3, 4, 6, 7]]);
  });

  it('no se cuentan donde el préstamo está en vigor solo si se viene de otro lado', () => {
    const lineas = (...escritas: readonly string[]): readonly (readonly number[])[] =>
      analizar(enMain('let n = 1;', 'let m = 2;', 'let mut r = &n;', ...escritas), 'usos')
        .bandas.filter(({ sitio }) => sitio === 'm')
        .map((banda) => banda.lineas);
    // En la 7 `r` ya señala a otro sitio, aunque por la otra rama se llegue a la 9 con `m` prestada.
    expect(lineas('r = &m;', 'if true {', 'r = &n;', '', '}', 'drop(r);')).toEqual([[5, 6, 9, 10]]);
    // A la 5 se llega sin haber prestado `m` todavía. A la condición se vuelve con ella prestada.
    expect(lineas('', 'while *r > 0 {', 'r = &m;', '}')).toEqual([[6, 7, 8]]);
  });

  it('pasan por la llave de un `else` vacío si se llega a ella desde la otra rama', () => {
    const lineas = (...escritas: readonly string[]): readonly (readonly number[])[] =>
      analizar(enMain('let n = 1;', 'let m = 2;', 'let mut r = &n;', ...escritas), 'usos')
        .bandas.filter(({ sitio }) => sitio === 'm')
        .map((banda) => banda.lineas);
    expect(lineas('if true {', 'r = &m;', '} else {', '', '}', '', 'drop(r);')).toEqual([[6, 7, 9, 10, 11]]);
  });

  it('se quedan en su línea si son de dos fases y alguien lee mientras', () => {
    expect(bandas(enMain('let mut v: Vec<usize> = vec![];', 'v.push(v.len());', 'v.push(1);'))).toEqual([
      '&mut v, 3-3 reservado',
    ]);
  });

  it('dicen de qué trozo son', () => {
    const codigo =
      enMain(
        'let mut p = Punto { x: 1, s: String::new() };',
        'let a = &mut p.x;',
        'let b = &mut p.s;',
        'let c = &mut *b;',
        '*a = 1;',
        'c.clear();',
      ) + PUNTO;
    expect(bandas(codigo)).toEqual(['&mut p.x, a, 3-6', '&mut p.s, b, c, 4-7', '&mut *b, c, 5-7']);
  });

  it('no acaban si lo pide la firma', () => {
    const { bandas: suyas, fallos } = analizar("fn f<'a>() -> &'a i32 {\nlet n = 1;\n&n\n}", 'usos');
    expect(suyas.map(enCorto)).toEqual(['&n, 3-4…']);
    expect(fallos).toEqual([
      {
        id: 'fallo-1',
        codigo: 'E0515',
        linea: 3,
        seVe: 4,
        banda: 'prestamo-1',
        sitio: 'n',
        antes: [],
        mudado: null,
      },
    ]);
  });

  it('dan nombre a lo que sale de un vector', () => {
    const codigo = enMain('let v = vec![String::new()];', 'let s = v[0];') + PUNTO;
    expect(analizar(codigo, 'usos').fallos.map(({ codigo: cual, sitio }) => [cual, sitio])).toEqual([
      ['E0507', 'v[…]'],
    ]);
    const campo = enMain('let v = vec![Punto { x: 1, s: String::new() }];', 'let s = v[0].s;') + PUNTO;
    expect(analizar(campo, 'usos').fallos.map(({ sitio }) => sitio)).toEqual(['v[…].s']);
  });
});

describe('las variables', () => {
  it('están vacías, llenas, a medias o movidas', () => {
    const codigo =
      enMain(
        'let n;',
        'let mut p = Punto { x: 1, s: String::new() };',
        'n = 1;',
        'let s = p.s;',
        'drop(p.x);',
        'p.s = s;',
        'drop(p);',
      ) + PUNTO;
    expect(estados(codigo, 'n')).toBe('2-9: vacía vacía llena llena llena llena llena');
    expect(estados(codigo, 'p')).toBe('3-9: llena llena a medias a medias llena movida');
    expect(estados(codigo, 's')).toBe('5-9: llena llena movida movida');
  });

  it('dentro de un bucle se cuentan como en la primera vuelta, y al salir como en cualquiera', () => {
    const codigo = enMain(
      'let s = String::new();',
      'while true {',
      'let n = 1;',
      'drop(s);',
      '}',
      'let k = 1;',
    );
    expect(estados(codigo, 's')).toBe('2-8: llena llena llena movida movida movida');
  });

  it('en cada rama llevan su cuenta, y donde se juntan basta con que una la haya vaciado', () => {
    const codigo = enMain(
      'let s = String::new();',
      'if true {',
      'drop(s);',
      '} else {',
      'println!("{}", s);',
      '}',
      'let k = 1;',
    );
    expect(estados(codigo, 's')).toBe('2-9: llena llena movida movida llena movida movida');
  });

  it('cada una tiene su tipo, y se sabe si es una referencia', () => {
    const { variables } = analizar('fn f(a: &mut Vec<i32>, mut b: Box<bool>) {\nlet c = 1;\n}', 'usos');
    expect(variables.map(({ id, tipo, cambia, esReferencia }) => [id, tipo, cambia, esReferencia])).toEqual([
      ['variable-1', '&mut Vec<i32>', false, true],
      ['variable-2', 'Box<bool>', true, false],
      ['variable-3', 'i32', false, false],
    ]);
  });
});

describe('lo que se puede hacer cuando acaba un préstamo', () => {
  const permisos = (codigo: string): readonly string[] =>
    analizar(codigo, 'usos').permisos.map(
      ({ linea, sitio, como, desde }) => `${linea}: ${como} ${sitio}, desde ${desde}`,
    );

  it('se cuenta la primera vez, y solo si el préstamo lo impedía', () => {
    const codigo = enMain(
      'let mut v = vec![1];',
      'let r = &v;',
      'println!("{}", r[0]);',
      'println!("{}", v[0]);',
      'v.push(1);',
      'v.push(2);',
      'drop(v);',
    );
    expect(permisos(codigo)).toEqual(['6: cambiar v, desde 4']);
  });

  it('tras uno exclusivo se puede hasta leer, y de dos se dice el que acaba más tarde', () => {
    const codigo = enMain(
      'let mut n = 1;',
      'let a = &mut n;',
      '*a = 2;',
      'let b = &mut n;',
      '*b = 3;',
      'println!("{}", n);',
    );
    expect(permisos(codigo)).toEqual(['5: cambiar n, desde 4', '7: leer n, desde 6']);
    const dos = enMain('let mut n = 1;', 'let a = &n;', 'let b = &n;', 'drop(a);', 'drop(b);', 'n = 2;');
    expect(permisos(dos)).toEqual(['7: cambiar n, desde 6']);
  });

  it('mover también cuenta, y otro campo no', () => {
    const codigo =
      enMain(
        'let mut p = Punto { x: 1, s: String::new() };',
        'let a = &p.s;',
        'println!("{}", a);',
        'p.x = 2;',
        'drop(p.s);',
      ) + PUNTO;
    expect(permisos(codigo)).toEqual(['6: mover p.s, desde 4']);
  });
});

it('los saltos son las ramas, las vueltas y las salidas', () => {
  const codigo = enMain('while true {', 'if false {', 'break;', '}', 'drop(1);', '}', 'drop(2);');
  expect(analizar(codigo, 'usos').saltos).toEqual([
    { de: 2, a: 8 },
    { de: 3, a: 6 },
    { de: 4, a: 8 },
    { de: 6, a: 2 },
  ]);
});

it('si hay errores en las firmas, no se mira nada más', () => {
  expect(analizar('fn f(a: &i32, b: &i32) -> &i32 {\na\n}', 'usos')).toMatchObject({
    bandas: [],
    variables: [],
    fallos: [
      {
        id: 'fallo-1',
        codigo: 'E0106',
        linea: 1,
        seVe: 1,
        banda: null,
        sitio: null,
        antes: [],
        mudado: null,
      },
    ],
  });
});
