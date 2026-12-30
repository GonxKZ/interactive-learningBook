import { describe, expect, it } from 'vitest';
import { IMPLEMENTACIONES, comprobar } from './_pruebas/implementaciones.ts';
import {
  CONDICIONES,
  NIVELES_ABIERTOS,
  ejecutar,
  moverParticulas,
  type Condiciones,
  type Particula,
  type Resultado,
} from './anfitrion.ts';
import * as PROGRAMAS from './programas.ts';

const dentro = (cuerpo: string): string => `fn principal() {\n${cuerpo}\n}`;

describe.each(IMPLEMENTACIONES)('%s', (_, implementacion) => {
  const correr = (fuente: string, condiciones?: Condiciones): Resultado =>
    ejecutar(implementacion, comprobar(fuente), condiciones);

  /** Lo que escribe un programa que solo enseña el valor de una expresión, o la clase del fallo. */
  const valor = (expresion: string): string => {
    const { salida, fallo } = correr(dentro(`escribe(texto(${expresion}));`));
    return fallo?.clase ?? salida.join('|');
  };

  describe('los programas de referencia', () => {
    it('hola', () => {
      expect(correr(PROGRAMAS.HOLA)).toEqual({
        salida: [
          'suma de cuadrados: 385',
          'raíz de 2: 1.4142135623730951',
          '7 / -2 = -3, 7 % -2 = 1',
          '0.1 + 0.2 = 0.30000000000000004',
          '1.0 / 0.0 = inf',
          'cierto',
        ],
        fallo: null,
        gastado: 21,
      });
    });

    it('dos contadores hechos con la misma función no se estorban', () => {
      expect(correr(PROGRAMAS.CONTADOR)).toEqual({ salida: ['a: 3, b: 1'], fallo: null, gastado: 7 });
    });

    it('una función usa las variables de donde se escribió', () => {
      expect(correr(PROGRAMAS.AMBITO_LEXICO).salida).toEqual(['global', 'global', 'bloque']);
    });

    it('el mayor entero más uno se detiene en el signo más', () => {
      expect(correr(PROGRAMAS.DESBORDA)).toEqual({
        salida: ['9223372036854775807'],
        fallo: { clase: 'desbordamiento', sitio: { linea: 4, columna: 11 } },
        gastado: 1,
      });
    });

    it('un bucle se detiene en la vuelta en que se acaba el presupuesto', () => {
      const vueltas = (porFuera: number): string =>
        PROGRAMAS.PRESUPUESTO_JUSTO.replace('0..1000', '0..10').replace('0..998', `0..${porFuera}`);
      const condiciones = { ...CONDICIONES, limites: { ...CONDICIONES.limites, presupuesto: 991 } };
      expect(correr(vueltas(98), condiciones)).toEqual({ salida: ['980'], fallo: null, gastado: 991 });
      expect(correr(vueltas(99), condiciones)).toEqual({
        salida: [],
        fallo: { clase: 'presupuesto-agotado', sitio: { linea: 4, columna: 9 } },
        gastado: 991,
      });
    });
  });

  describe('las cuentas con enteros', () => {
    const MENOR = '(-9223372036854775807 - 1)';
    it.each([
      ['2 + 3 * 4', '14'],
      ['7 / 2', '3'],
      ['7 / -2', '-3'],
      ['-7 / 2', '-3'],
      ['7 % -2', '1'],
      ['-7 % 2', '-1'],
      [`${MENOR} % -1`, '0'],
      [`${MENOR} / -1`, 'desbordamiento'],
      [`-${MENOR}`, 'desbordamiento'],
      [`abs${MENOR}`, 'desbordamiento'],
      [`${MENOR} - 1`, 'desbordamiento'],
      ['3037000500 * 3037000500', 'desbordamiento'],
      ['3037000499 * 3037000499', '9223372030926249001'],
      ['1 / 0', 'division-por-cero'],
      ['1 % 0', 'division-por-cero'],
      ['abs(-5) + abs(5)', '10'],
      ['min(2, 1) * 10 + max(2, 1)', '12'],
      ['min(1, 2) * 10 + max(1, 2)', '12'],
    ])('%s es %s', (expresion, esperado) => {
      expect(valor(expresion)).toBe(esperado);
    });
  });

  describe('las cuentas con reales', () => {
    it.each([
      ['0.1 + 0.2', '0.30000000000000004'],
      ['1.0 / 3.0', '0.3333333333333333'],
      ['1.0 / 0.0', 'inf'],
      ['-1.0 / 0.0', '-inf'],
      ['0.0 / 0.0', 'nan'],
      ['5.5 % -2.0', '1.5'],
      ['-5.5 % 2.0', '-1.5'],
      ['1.0 / (0.0 * -1.0)', '-inf'],
      ['1.0 / min(0.0, -0.0)', '-inf'],
      ['1.0 / max(-0.0, 0.0)', 'inf'],
      ['min(1.0, 0.0 / 0.0)', 'nan'],
      ['max(0.0 / 0.0, 1.0)', 'nan'],
      ['-0.0', '0'],
      ['100.0', '100'],
      ['1.0e21', '1e+21'],
      ['1.5e-7', '1.5e-7'],
      ['raiz(2.0)', '1.4142135623730951'],
      ['raiz(-1.0)', 'nan'],
      ['suelo(-1.5)', '-2'],
      ['1.0 / suelo(-0.0)', '-inf'],
      ['abs(-2.5)', '2.5'],
      ['num(9007199254740993)', '9007199254740992'],
      ['ent(-2.9)', '-2'],
      ['ent(-0.5)', '0'],
      ['ent(9223372036854774784.0)', '9223372036854774784'],
      ['ent(9223372036854775808.0)', 'conversion-invalida'],
      ['ent(-9223372036854775808.0)', '-9223372036854775808'],
      ['ent(-9223372036854777856.0)', 'conversion-invalida'],
      ['ent(0.0 / 0.0)', 'conversion-invalida'],
      ['ent(1.0 / 0.0)', 'conversion-invalida'],
    ])('%s es %s', (expresion, esperado) => {
      expect(valor(expresion)).toBe(esperado);
    });
  });

  describe('las comparaciones', () => {
    const NAN = '(0.0 / 0.0)';
    it.each([
      ['1 < 2', true],
      ['2 < 2', false],
      ['2 <= 2', true],
      ['3 <= 2', false],
      ['3 > 2', true],
      ['2 > 2', false],
      ['2 >= 2', true],
      ['1 >= 2', false],
      ['2 == 2', true],
      ['2 != 2', false],
      ['1.5 < 2.5', true],
      ['1.5 <= 1.5', true],
      ['2.5 > 1.5', true],
      ['1.5 >= 1.5', true],
      ['0.0 == -0.0', true],
      [`${NAN} == ${NAN}`, false],
      [`${NAN} != ${NAN}`, true],
      [`${NAN} < 1.0`, false],
      [`${NAN} <= 1.0`, false],
      [`${NAN} > 1.0`, false],
      [`${NAN} >= 1.0`, false],
      ['"a" == "a"', true],
      ['"a" == "b"', false],
      ['"a" != "b"', true],
      ['cierto == falso', false],
      ['cierto != falso', true],
      ['no cierto', false],
      ['cierto y falso', false],
      ['falso o cierto', true],
      ['falso y 1 / 0 == 1', false],
      ['cierto o 1 / 0 == 1', true],
    ])('%s es %s', (expresion, esperado) => {
      expect(valor(expresion)).toBe(esperado ? 'cierto' : 'falso');
    });
  });

  it('los textos se unen y se escriben tal cual', () => {
    expect(valor('"a\\n" ++ texto(cierto) ++ texto(falso) ++ texto(-3) ++ texto("ñ€𝛼")')).toBe(
      'a\nciertofalso-3ñ€𝛼',
    );
  });

  it('las estructuras se copian con cambios y la original queda igual', () => {
    const fuente = `estructura P { x: Num, n: Ent }
fn principal() {
  sea a = P { n: 1, x: 2.5 };
  sea b = a con { n: a.n + 1 };
  escribe(texto(a.n) ++ " " ++ texto(b.n) ++ " " ++ texto(b.x) ++ " " ++ texto((b con { x: 0.5 }).x));
}`;
    expect(correr(fuente).salida).toEqual(['1 2 2.5 0.5']);
  });

  it('los campos se calculan en el orden en que están escritos', () => {
    const fuente = `estructura P { x: Num, n: Ent }
fn di(n: Ent) -> Ent { escribe(texto(n)); devuelve n; }
fn principal() { sea a = P { n: di(1), x: num(di(2)) }; sea b = a con { n: di(3) + di(4), x: num(di(5)) }; }`;
    expect(correr(fuente).salida).toEqual(['1', '2', '3', '4', '5']);
  });

  it('cada vuelta de un `para` tiene su propia variable', () => {
    const fuente = `fn llama(f: fn() -> Ent, g: fn() -> Ent) -> Ent { devuelve f() * 10 + g(); }
estructura F { f: fn() -> Ent }
fn haz(cual: Ent) -> fn() -> Ent {
  para i en 0..3 { si i == cual { devuelve fn() -> Ent { devuelve i; }; } }
  devuelve fn() -> Ent { devuelve -1; };
}
fn principal() { escribe(texto(llama(haz(1), haz(2)))); escribe(texto(haz(9)())); }`;
    expect(correr(fuente).salida).toEqual(['12', '-1']);
  });

  it('dos funciones que capturan la misma variable ven los mismos cambios, también cuando ya se ha cerrado', () => {
    const fuente = `estructura Par { suma: fn(Ent), lee: fn() -> Ent }
fn par() -> Par {
  var n = 10;
  sea p = Par { suma: fn(m: Ent) { n = n + m; }, lee: fn() -> Ent { devuelve n; } };
  (p.suma)(1);
  n = n * 2;
  devuelve p;
}
fn principal() { sea p = par(); sea q = par(); (p.suma)(5); escribe(texto((p.lee)()) ++ " " ++ texto((q.lee)())); }`;
    expect(correr(fuente).salida).toEqual(['27 22']);
  });

  it('una función puede capturar lo que ya había capturado la que la rodea', () => {
    const fuente = `fn f() -> fn() -> Ent {
  var n = 1;
  sea g = fn() -> fn() -> Ent { sea a = 100; devuelve fn() -> Ent { n = n + 1; devuelve n + a; }; };
  sea h = g();
  h();
  devuelve h;
}
fn principal() { escribe(texto(f()())); }`;
    expect(correr(fuente).salida).toEqual(['103']);
  });

  it('un `para` recorre hasta el penúltimo, y ninguna vuelta si no hay nada entre medias', () => {
    const fuente = dentro(`para i en -1..2 { escribe(texto(i)); }
para i en 3..3 { escribe("no"); }
para i en 4..3 { escribe("no"); }
para i en 9223372036854775806..9223372036854775807 { escribe(texto(i)); }`);
    expect(correr(fuente)).toEqual({
      salida: ['-1', '0', '1', '9223372036854775806'],
      fallo: null,
      gastado: 5,
    });
  });

  it('`devuelve` sale de todos los bucles y bloques en los que esté', () => {
    const fuente = `fn busca() -> Ent {
  para i en 0..5 { para j en 0..5 { si i * j == 6 { devuelve i * 10 + j; } sino si i > 4 { sea nada = 1; } } }
  devuelve -1;
}
fn vacia() { devuelve; }
fn principal() { vacia(); escribe(texto(1 + busca())); }`;
    expect(correr(fuente).salida).toEqual(['24']);
  });

  it('una nativa guardada en una variable se llama igual y no gasta presupuesto', () => {
    const fuente = dentro('sea f = raiz; sea g = escribe; g(texto(f(9.0)));');
    expect(correr(fuente)).toEqual({ salida: ['3'], fallo: null, gastado: 1 });
  });

  it('`RADIO` y `LADO` valen lo que dice el anfitrión', () => {
    const condiciones = { ...CONDICIONES, caja: { radio: 0.5, lado: 7 } };
    expect(correr(dentro('escribe(texto(RADIO) ++ " " ++ texto(LADO));'), condiciones).salida).toEqual([
      '0.5 7',
    ]);
  });

  describe('los fallos', () => {
    it.each([
      ['sea a = 1;\n  sea b = a + 9223372036854775807;', 'desbordamiento', 3, 13],
      ['sea a = -(-9223372036854775807 - 1);', 'desbordamiento', 2, 9],
      ['sea a = (ent)(0.0 / 0.0);', 'conversion-invalida', 2, 9],
      ['sea f = ent; sea a = 1 + f(1.0 / 0.0);', 'conversion-invalida', 2, 26],
      ['si cierto y 1 % 0 == 0 { }', 'division-por-cero', 2, 15],
    ])('%s', (cuerpo, clase, linea, columna) => {
      expect(correr(dentro(cuerpo)).fallo).toEqual({ clase, sitio: { linea, columna } });
    });

    it('lo que se había escrito antes se conserva', () => {
      expect(correr(dentro('escribe("antes"); escribe(texto(1 / 0)); escribe("después");')).salida).toEqual([
        'antes',
      ]);
    });

    it('si falla un `sea` de fuera no se ejecuta nada más', () => {
      const fuente =
        'sea a = fn() -> Ent { escribe("uno"); devuelve 1; }();\nsea b = 1 / (a - 1);\nfn principal() { escribe("no"); }';
      expect(correr(fuente)).toEqual({
        salida: ['uno'],
        fallo: { clase: 'division-por-cero', sitio: { linea: 2, columna: 11 } },
        gastado: 1,
      });
    });
  });

  describe('el presupuesto', () => {
    const con = (presupuesto: number): Condiciones => ({
      ...CONDICIONES,
      limites: { ...CONDICIONES.limites, presupuesto },
    });

    it('la llamada del anfitrión también gasta', () => {
      const fuente = 'fn principal() { escribe("hola"); }';
      expect(correr(fuente, con(1))).toEqual({ salida: ['hola'], fallo: null, gastado: 1 });
      expect(correr(fuente, con(0))).toEqual({
        salida: [],
        fallo: { clase: 'presupuesto-agotado', sitio: { linea: 1, columna: 4 } },
        gastado: 0,
      });
    });

    it('cada `sea` de fuera tiene el suyo entero', () => {
      const fuente =
        'fn f() -> Ent { devuelve 1; }\nsea a = f() + f();\nsea b = f() + f();\nfn principal() { f(); }';
      expect(correr(fuente, con(2))).toEqual({ salida: [], fallo: null, gastado: 2 });
      expect(correr(fuente, con(1)).fallo).toEqual({
        clase: 'presupuesto-agotado',
        sitio: { linea: 2, columna: 15 },
      });
    });

    it('unir, comparar y escribir textos largos gasta una unidad por cada 64 bytes', () => {
      const de = (letras: number): string => `"${'x'.repeat(letras)}"`;
      const gasto = (cuerpo: string): number => correr(dentro(cuerpo)).gastado - 1;
      expect(gasto(`escribe(${de(63)});`)).toBe(0);
      expect(gasto(`escribe(${de(64)});`)).toBe(1);
      expect(gasto(`escribe("${'ñ'.repeat(64)}");`)).toBe(2);
      expect(gasto(`sea a = ${de(60)} ++ ${de(3)};`)).toBe(0);
      expect(gasto(`sea a = ${de(60)} ++ ${de(4)};`)).toBe(1);
      expect(gasto(`sea a = ${de(200)} == ${de(64)};`)).toBe(1);
      expect(gasto(`sea a = ${de(200)} != ${de(63)};`)).toBe(0);
    });

    it('un texto que se dobla en cada vuelta se detiene pronto', () => {
      const { fallo, gastado } = correr(
        dentro('var s = "0123456789abcdef";\npara i en 0..100 { s = s ++ s; }'),
        con(1000),
      );
      expect(fallo).toEqual({ clase: 'presupuesto-agotado', sitio: { linea: 3, columna: 26 } });
      expect(gastado).toBe(1000);
    });
  });

  describe('la pila de llamadas', () => {
    /** Una torre de funciones en la que cada una llama a la anterior. */
    const torre = (pisos: number): string => {
      const funciones = Array.from(
        { length: pisos },
        (_, i) => `fn f${i + 1}(n: Ent) -> Ent { devuelve f${i}(n); }`,
      );
      return `fn f0(n: Ent) -> Ent { devuelve n; }\n${funciones.join('\n')}\nfn principal() { escribe(texto(f${pisos}(7))); }`;
    };
    // Función, bloque, `devuelve`, llamada y argumento: cinco niveles por piso, y cuatro el de abajo.
    const NIVELES_DE_PRINCIPAL = 7;
    const caben = Math.floor((NIVELES_ABIERTOS - NIVELES_DE_PRINCIPAL - 4) / 5);

    it('caben las que dicen los niveles, y ni una más', () => {
      expect(correr(torre(caben)).salida).toEqual(['7']);
      expect(correr(torre(caben + 1)).fallo).toEqual({
        clase: 'pila-agotada',
        sitio: { linea: 2, columna: 33 },
      });
    });

    it('las llamadas que ya han vuelto no cuentan', () => {
      const fuente = `fn f(n: Ent) -> Ent { devuelve n + 1; }
fn principal() { var a = 0; para i en 0..5000 { a = f(a); } escribe(texto(a)); }`;
      expect(correr(fuente).salida).toEqual(['5000']);
    });
  });

  describe('las reglas', () => {
    const particula: Particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n };
    const cargado = (fuente: string): ReturnType<typeof implementacion> => implementacion(comprobar(fuente));

    it('mueven la partícula de referencia como el prototipo', () => {
      const programa = cargado(PROGRAMAS.REGLAS);
      const uno = moverParticulas(programa, [particula], 0.1);
      expect(uno.particulas).toEqual([
        { id: 7n, x: 10.199999809265137, y: 1.1019999980926514, vx: 2, vy: -3.9800000190734863, edad: 1n },
      ]);
      const [dos] = moverParticulas(programa, uno.particulas, 0.1).particulas;
      expect(dos).toMatchObject({ y: 1, vy: 4.464000225067139 });
    });

    it('si una falla, la partícula se queda como la dejó la anterior y las demás siguen', () => {
      const { particulas, fallos, salida } = moverParticulas(
        cargado(`regla uno(p: Particula, dt: Num) -> Particula { escribe("uno"); devuelve p con { x: p.x + 1.0 }; }
regla dos(p: Particula, dt: Num) -> Particula { escribe("dos"); devuelve p con { edad: 10 / p.id }; }
regla tres(p: Particula, dt: Num) -> Particula { devuelve p con { x: p.x * 2.0 }; }`),
        [{ ...particula, id: 0n }, particula],
        0.1,
      );
      expect(particulas.map(({ x, edad }) => [x, edad])).toEqual([
        [11, 0n],
        [22, 1n],
      ]);
      expect(salida).toEqual(['uno', 'dos', 'uno', 'dos']);
      expect(fallos).toEqual([
        { regla: 'dos', id: 0n, fallo: { clase: 'division-por-cero', sitio: { linea: 2, columna: 91 } } },
      ]);
    });

    it('no pueden cambiar el `id`', () => {
      const { particulas, fallos } = moverParticulas(
        cargado('regla r(p: Particula, dt: Num) -> Particula { devuelve p con { id: p.id + 1, x: 0.0 }; }'),
        [particula],
        0.1,
      );
      expect(particulas).toEqual([particula]);
      expect(fallos).toEqual([
        { regla: 'r', id: 7n, fallo: { clase: 'id-cambiado', sitio: { linea: 1, columna: 7 } } },
      ]);
    });

    it('lo que una partícula cambia en una variable compartida no lo ven las demás', () => {
      const { particulas } = moverParticulas(
        cargado(`fn cuenta() -> fn() -> Num { var n = 0.0; devuelve fn() -> Num { n = n + 1.0; devuelve n; }; }
sea siguiente = cuenta();
regla r(p: Particula, dt: Num) -> Particula { siguiente(); devuelve p con { x: siguiente() }; }`),
        [particula, particula, particula],
        0.1,
      );
      expect(particulas.map(({ x }) => x)).toEqual([2, 2, 2]);
    });

    it('lo que no cabe en 32 bits se guarda como infinito', () => {
      const { particulas } = moverParticulas(
        cargado(
          'regla r(p: Particula, dt: Num) -> Particula { devuelve p con { x: 1.0e300, y: -1.0e300 }; }',
        ),
        [particula],
        0.1,
      );
      expect(particulas[0]).toMatchObject({ x: Infinity, y: -Infinity });
    });

    it('un programa sin `principal` se carga y no hace nada más', () => {
      const { principal, reglas, inicio } = cargado(PROGRAMAS.REGLAS);
      expect(principal).toBeNull();
      expect(reglas.map(({ nombre }) => nombre)).toEqual(['gravedad', 'mueve', 'suelo']);
      expect(inicio).toEqual({ salida: [], fallo: null, gastado: 0 });
    });
  });
});
