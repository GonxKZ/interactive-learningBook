import { describe, expect, it } from 'vitest';
import { agrupada, expresionDe, leer, programaDe } from './_pruebas/a-mano.ts';
import { escribirPrograma } from './impresor.ts';
import { trozoDe } from './posicion.ts';
import { FUERZAS_DE_L } from './pratt.ts';
import { ARGUMENTOS_MAXIMOS, NIVELES_MAXIMOS, type SucesoSintactico } from './sintactico.ts';

const codigos = (fuente: string): readonly string[] => leer(fuente).errores.map(({ codigo }) => codigo);
const senalados = (fuente: string): readonly string[] =>
  leer(fuente).errores.map(({ tramo }) => trozoDe(fuente, tramo));

describe('qué agrupa con qué', () => {
  it.each([
    ['a o b y c', '(a o (b y c))'],
    ['a y b o c', '((a y b) o c)'],
    ['no a y b', '((no a) y b)'],
    ['no a == b', '(no (a == b))'],
    ['no no a', '(no (no a))'],
    ['a == b < c', '(a == (b < c))'],
    ['a < b != c > d', '((a < b) != (c > d))'],
    ['a <= b + c', '(a <= (b + c))'],
    ['a + b >= c', '((a + b) >= c)'],
    ['a - b - c', '((a - b) - c)'],
    ['a - (b - c)', '(a - (b - c))'],
    ['a ++ b ++ c', '((a ++ b) ++ c)'],
    ['a + b * c', '(a + (b * c))'],
    ['a * b % c / d', '(((a * b) % c) / d)'],
    ['-a * b', '((- a) * b)'],
    ['a * -b', '(a * (- b))'],
    ['- -a', '(- (- a))'],
    ['-a.b(c)', '(- a.b(c))'],
    ['a.b.c(d)(e, f)', 'a.b.c(d)(e, f)'],
    ['a con { b: 1 }.c', '[a con …].c'],
    ['-a con {}', '(- [a con …])'],
    ['P { a: 1 }.a + 1', '(P{…}.a + 1)'],
    ['fn() {}()', 'fn()'],
    ['y y y', '(y y y)'],
    ['o o o y y', '(o o (o y y))'],
    ['cierto o falso', '(true o false)'],
    ['"a" ++ 1.5', '(a ++ 1.5)'],
  ])('`%s` es `%s`', (fuente, esperada) => {
    expect(agrupada(expresionDe(fuente))).toBe(esperada);
  });

  it('cambia si cambian las fuerzas', () => {
    const suma = { fuerza: 75, asociatividad: 'derecha' } as const;
    const fuerzas = { ...FUERZAS_DE_L, infijos: { ...FUERZAS_DE_L.infijos, '+': suma } };
    const [declaracion] = leer('sea x = a * b + c + d;', { fuerzas }).programa.declaraciones;
    expect(declaracion?.clase === 'ligadura' && agrupada(declaracion.valor)).toBe('(a * (b + (c + d)))');
  });
});

describe('las sentencias y las declaraciones', () => {
  it('lee un programa con todo lo que tiene L y lo escribe igual', () => {
    const fuente = `estructura Punto { x: Num, y: Num }

estructura Vacia {}

sea origen: Punto = Punto { x: 0.0, y: 0.0 };

regla cae(p: Particula, dt: Num) -> Particula {
  devuelve p con { vy: p.vy - 9.8 * dt };
}

fn aplica(f: fn(Ent, Num) -> Ent, g: fn()) -> fn() -> Ent {
  var n = 0;
  sea vacia = fn() {};
  si n == 0 y no cierto {
    g();
  } sino si n > 0 {
    n = -(n + 1);
  } sino {
    devuelve fn() -> Ent {
      devuelve f(n, 1.5);
    };
  }
  para i en 0..n * 2 {
    escribe("a" ++ "\\n\\t\\"\\\\");
  }
  si (Vacia {} con {}).a {}
  devuelve;
}
`;
    expect(escribirPrograma(programaDe(fuente))).toBe(fuente);
  });

  it('admite comas al final en campos, parámetros y valores', () => {
    const fuente = 'estructura P { a: Ent, } fn f(a: Ent,) {} sea p = P { a: 1, };';
    expect(codigos(fuente)).toEqual([]);
    expect(codigos('sea a = f(1,);')).toEqual(['falta-expresion']);
    expect(codigos('sea a: fn(Ent,) = f;')).toEqual(['falta-expresion']);
  });

  it('guarda el sitio de una llamada en el principio de lo que se llama', () => {
    const expresion = expresionDe('(  f  (1))');
    expect(
      expresion.clase === 'llamada' && [expresion.sitio.columna, expresion.tramo.inicio.columna],
    ).toEqual([12, 9]);
  });

  it('ensancha el tramo con los paréntesis', () => {
    const fuente = 'sea x = ((a + b)) * c;';
    const [declaracion] = programaDe(fuente).declaraciones;
    const producto = declaracion?.clase === 'ligadura' ? declaracion.valor : null;
    expect(producto?.clase === 'binaria' && trozoDe(fuente, producto.izquierdo.tramo)).toBe('((a + b))');
  });
});

describe('seguir después de un error', () => {
  it.each<readonly [string, readonly string[]]>([
    ['sea a = 1 sea b = 2 fn f() {}', ['falta-punto-y-coma', 'dos-valores-seguidos']],
    ['sea a = ; sea b = ; sea c = 1;', ['falta-expresion', 'falta-expresion']],
    ['fn f() { sea a = ; b(; c(); } sea d = ;', ['falta-expresion', 'falta-expresion', 'falta-expresion']],
    ['fn f() { a = 1 si b {} para i en 0..1 {} devuelve }', ['falta-punto-y-coma', 'falta-punto-y-coma']],
    ['estructura P { a Num } estructura Q { b: }', ['inesperado', 'inesperado']],
    ['fn f() { sea = 1; { } sea b = ; }', ['inesperado', 'falta-expresion', 'falta-expresion']],
    ['fn f() { si ) { a(); } sino { b(); } sea c = ; }', ['falta-expresion', 'falta-expresion']],
    ['} ) sea a = 1; }', ['cierre-de-mas', 'cierre-de-mas']],
    ['fn f() { ;; }', ['sobra-punto-y-coma', 'sobra-punto-y-coma']],
    ['', []],
    [';', ['sobra-punto-y-coma']],
  ])('en `%s` encuentra todos', (fuente, esperados) => {
    expect(codigos(fuente)).toEqual(esperados);
  });

  it('nota que falta una llave cuando empieza otra declaración', () => {
    expect(codigos('fn f() {\n  si a {\n    b();\nregla g() {}')).toEqual(['sin-cerrar']);
    expect(codigos('fn f() {\n  a();\nestructura P {}')).toEqual(['sin-cerrar']);
    expect(codigos('fn f() {\n  a();\nfn g() {}')).toEqual(['sin-cerrar']);
    expect(codigos('fn f() {\n  fn g() {}\n}')).toEqual(['funcion-dentro-de-funcion']);
  });

  it('señala el tramo exacto', () => {
    expect(senalados('fn f() { a b; }')).toEqual(['a b']);
    expect(senalados('fn f() { a < b < c; }')).toEqual(['<']);
    expect(senalados('a(); b();\nsea c = 1;\nd();')).toEqual(['a(); b();', 'd();']);
    expect(senalados('fn f() { x = 1; f(2) = 3; }')).toEqual(['f(2) = 3']);
  });

  it('solo se queja de las palabras de otros lenguajes si el programa no las usa de nombre', () => {
    expect(codigos('fn f(x: Ent) { sea if = 1; if; }')).toEqual([]);
    expect(codigos('fn f() { sea do = 1; do; }')).toEqual([]);
    expect(codigos('fn f() { return; }')).toEqual(['palabra-de-otro-lenguaje']);
    expect(codigos('fn f() { let = 1; }')).toEqual([]);
    expect(codigos('struct P {} def f() {} let a = 1;')).toEqual(
      Array.from({ length: 3 }, () => 'palabra-de-otro-lenguaje'),
    );
    expect(codigos('fn f() { if a {} else if b {} else {} for i in 0..1 {} }')).toEqual(
      Array.from({ length: 6 }, () => 'palabra-de-otro-lenguaje'),
    );
  });

  it('distingue `a--` de restar un número negativo', () => {
    expect(codigos('fn f() { a - -1; }')).toEqual([]);
    expect(codigos('fn f() { a ++ b; }')).toEqual([]);
    expect(codigos('fn f() { a-- }')).toEqual(['asignacion-compuesta', 'falta-punto-y-coma']);
  });
});

describe('los límites', () => {
  const parentesis = (cuantos: number): string => `sea a = ${'('.repeat(cuantos)}1${')'.repeat(cuantos)};`;

  it('admite niveles hasta el máximo y ni uno más', () => {
    // El programa y la declaración ya ocupan dos niveles, y la expresión de dentro otro.
    expect(codigos(parentesis(NIVELES_MAXIMOS - 3))).toEqual([]);
    expect(codigos(parentesis(NIVELES_MAXIMOS - 2))).toEqual(['demasiado-anidado']);
  });

  it('cuenta también los niveles de una cadena de operadores, que no anida al leerla', () => {
    const suma = (cuantos: number): string => `sea a = 1${' + 1'.repeat(cuantos)};`;
    expect(codigos(suma(NIVELES_MAXIMOS - 2))).toEqual([]);
    expect(codigos(suma(NIVELES_MAXIMOS))).toEqual(['demasiado-anidado']);
  });

  it('admite 255 argumentos y 255 parámetros', () => {
    const unos = (cuantos: number): string => Array.from({ length: cuantos }, () => '1').join(',');
    expect(codigos(`sea a = f(${unos(ARGUMENTOS_MAXIMOS)});`)).toEqual([]);
    expect(codigos(`sea a = f(${unos(ARGUMENTOS_MAXIMOS + 1)});`)).toEqual(['demasiados']);
    const parametros = Array.from({ length: ARGUMENTOS_MAXIMOS }, (_, i) => `a${i}: Ent`).join(',');
    expect(codigos(`fn f(${parametros}) {}`)).toEqual([]);
  });
});

describe('los sucesos', () => {
  const contar = (fuente: string): readonly string[] => {
    const vistos: string[] = [];
    const alSuceder = (suceso: SucesoSintactico): void => {
      if (suceso.tipo === 'compara') {
        const { operador, fuerza, minimo, entra } = suceso;
        vistos.push(`${operador} ${fuerza} ${entra ? '>=' : '<'} ${minimo}`);
      } else if (suceso.tipo === 'nodo') vistos.push(`nodo ${suceso.nodo.rotulo}`);
      else if (suceso.tipo === 'abre' || suceso.tipo === 'cierra')
        vistos.push(`${suceso.tipo} ${suceso.regla}`);
      else if (suceso.tipo === 'error') vistos.push(`error ${suceso.error.codigo}`);
      else vistos.push(`${suceso.tipo} ${suceso.ficha}`);
    };
    leer(fuente, { alSuceder });
    return vistos;
  };

  it('cuentan la lectura de `1 + 2 * 3` paso a paso', () => {
    expect(contar('sea x = 1 + 2 * 3;')).toEqual([
      'abre programa',
      'abre ligadura',
      'toma 0',
      'toma 1',
      'toma 2',
      'abre expresion',
      'toma 3',
      'nodo 1',
      '+ 60 >= 0',
      'toma 4',
      'abre expresion',
      'toma 5',
      'nodo 2',
      '* 70 >= 61',
      'toma 6',
      'abre expresion',
      'toma 7',
      'nodo 3',
      'cierra expresion',
      'nodo *',
      'cierra expresion',
      'nodo +',
      'cierra expresion',
      'toma 8',
      'nodo sea x',
      'cierra ligadura',
      'nodo programa',
      'cierra programa',
    ]);
  });

  it('cierran todo lo que abren, aunque haya errores, y cuentan lo que se salta', () => {
    const vistos = contar('fn f() { sea a = ; b(3 + ; } @ sea');
    const cuantos = (tipo: string): number => vistos.filter((suceso) => suceso.startsWith(tipo)).length;
    expect(cuantos('abre')).toBe(cuantos('cierra'));
    expect(cuantos('salta')).toBeGreaterThan(0);
    expect(cuantos('error')).toBe(3);
  });
});
