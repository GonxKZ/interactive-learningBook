import { describe, expect, it } from 'vitest';
import { comprobar } from './_pruebas/implementaciones.ts';
import { BYTES_MAXIMOS } from './analisis.ts';
import {
  Codigo,
  INSTRUCCIONES,
  desensamblar,
  escribirCodigo,
  escribirModulo,
  leerCapturas,
  type FuncionCompilada,
  type Modulo,
} from './bytecode.ts';
import { compilar } from './compilador.ts';
import { CONTADOR, HOLA, REGLAS } from './programas.ts';

/** Usa todas las instrucciones que hay. */
const COMPLETO = `estructura P { x: Num, n: Ent }
sea G = 2;
fn todo(p: P, t: Texto, f: fn(Num) -> Num) -> fn() -> Ent {
  var e = -p.n + 1 - 2 * 3 / 4 % 5;
  var x = -p.x + 1.0 - 2.0 * 3.0 / 4.0 % 5.0;
  sea b = e < 1 o e <= 2 o e > 3 o e >= 4 o e == 5;
  sea c = x < 1.0 y x <= 2.0 y x > 3.0 y x >= 4.0 y x == 5.0;
  sea d = b != c y no (t == "t" ++ "t") y (cierto == falso);
  si d { sea dentro = p con { n: G }; e = dentro.n; } sino si c { x = f(raiz(2.0)); } sino { devuelve fn() -> Ent { devuelve 0; }; }
  para i en 0..e { sea q = P { n: i, x: 1.0 }; sea cuenta = fn() -> Ent { e = e + i; devuelve e; }; cuenta(); }
  devuelve fn() -> Ent { devuelve e; };
}
fn principal() { devuelve; }
`;

const modulos = (): readonly (readonly [string, Modulo])[] =>
  Object.entries({ HOLA, CONTADOR, REGLAS, COMPLETO }).map(([nombre, fuente]) => [
    nombre,
    compilar(comprobar(fuente)),
  ]);
const funcionesDe = ({ funciones }: Modulo): readonly FuncionCompilada[] => Array.from(funciones.values());

describe('el código de la máquina virtual', () => {
  it('es siempre el que se ha revisado', async () => {
    const todo = modulos().map(([nombre, modulo]) => `### ${nombre}\n\n${escribirModulo(modulo)}`);
    await expect(`${todo.join('\n\n')}\n`).toMatchFileSnapshot('_pruebas/codigo.txt');
  });

  it('entre esos programas se usan todas las instrucciones', () => {
    const usadas = new Set(
      modulos().flatMap(([, modulo]) =>
        funcionesDe(modulo).flatMap((funcion) => desensamblar(modulo, funcion).map(({ nombre }) => nombre)),
      ),
    );
    expect(INSTRUCCIONES.map(([nombre]) => nombre).filter((nombre) => !usadas.has(nombre))).toEqual([]);
  });

  it('cada salto lleva al principio de una instrucción y cada instrucción sabe de dónde sale', () => {
    for (const [, modulo] of modulos()) {
      for (const funcion of funcionesDe(modulo)) {
        const leidas = desensamblar(modulo, funcion);
        const principios = leidas.map(({ donde }) => donde);
        expect(leidas.at(-1)?.fin).toBe(funcion.codigo.length);
        expect(Array.from(funcion.origenes.keys())).toEqual(principios);
        for (const { fin, operandos } of leidas) {
          for (const { clase, valor } of operandos) {
            if (clase === 'salto') expect(principios).toContain(fin + valor);
            if (clase === 'vuelta') expect(principios).toContain(fin - valor);
          }
        }
      }
    }
  });

  it('una constante repetida se guarda una vez, y `0.0` no es `-0.0` ni `0`', () => {
    const modulo = compilar(
      comprobar('fn f() { sea a = 1 + 1; sea b = 0.0; sea c = 0; sea d = "0"; sea e = "0"; sea g = 1; }'),
    );
    expect(funcionesDe(modulo)[0]?.constantes).toEqual([1n, 0, 0n, '0']);
  });

  it('sabe qué variable hay en cada ranura en cada momento', () => {
    const modulo = compilar(
      comprobar('fn f(a: Ent) { si a < 1 { sea b = 2; } para i en 0..a { sea c = 3; } sea d = 4; }'),
    );
    const [funcion] = funcionesDe(modulo);
    const variables = funcion?.variables.toSorted((a, b) => a.desde - b.desde || a.ranura - b.ranura);
    expect(variables?.map(({ nombre, ranura, oculta }) => [nombre, ranura, oculta])).toEqual([
      ['a', 0, false],
      ['b', 1, false],
      ['el contador del bucle', 1, true],
      ['el límite del bucle', 2, true],
      ['i', 3, false],
      ['c', 4, false],
      ['d', 1, false],
    ]);
    // Dos variables que ocupan la misma ranura nunca están a la vez.
    for (const una of variables ?? []) {
      for (const otra of variables ?? []) {
        if (una === otra || una.ranura !== otra.ranura) continue;
        expect(una.hasta <= otra.desde || otra.hasta <= una.desde).toBe(true);
      }
    }
  });

  it('una función que no devuelve nada acaba con `NADA`, también si lo dice', () => {
    const modulo = compilar(comprobar('fn f() {}\nfn g() -> Nada {}\nfn h() -> Ent { devuelve 1; }'));
    const finales = funcionesDe(modulo).map((funcion) =>
      desensamblar(modulo, funcion).map(({ nombre }) => nombre),
    );
    expect(finales).toEqual([
      ['NADA', 'DEVUELVE'],
      ['NADA', 'DEVUELVE'],
      ['CONST', 'DEVUELVE'],
    ]);
  });

  it('los operandos de dos bytes llevan delante el menor', () => {
    const codigo = new Codigo();
    codigo.escribir('CONST', { nodo: 1, sitio: { linea: 1, columna: 1 } }, 0x1234);
    codigo.escribirCaptura(true, 0x0102);
    codigo.escribirCaptura(false, 3);
    expect(codigo.bytes).toEqual([0, 0x34, 0x12, 1, 0x02, 0x01, 0, 3, 0]);
    expect(leerCapturas(Uint8Array.from(codigo.bytes), 3, 2)).toEqual([
      { esLocal: true, indice: 0x0102 },
      { esLocal: false, indice: 3 },
    ]);
  });

  it('lo que no cabe en un operando es un error del compilador, no un número recortado', () => {
    const origen = { nodo: 1, sitio: { linea: 1, columna: 1 } };
    expect(() => new Codigo().escribir('CONST', origen, 0x1_0000)).toThrow('65536 no cabe');
    expect(() => new Codigo().escribir('LLAMA', origen, 256)).toThrow('256 no cabe');
    expect(new Codigo().escribir('CONST', origen, 0xffff)).toBe(0);
  });

  it('el programa que más código da por byte cabe en los saltos', () => {
    const repetir = (trozo: string, delante: string, detras: string): string => {
      const veces = Math.floor((BYTES_MAXIMOS - delante.length - detras.length) / trozo.length);
      return `${delante}${trozo.repeat(veces)}${detras}`;
    };
    for (const trozo of ['para i en a..a{}', 'a;', 'a+a;', 'f();', 'si b{}', 'fn(){a;};']) {
      const fuente = repetir(trozo, 'fn f(){}fn g(a:Ent,b:Bool){si b{', '}}');
      const modulo = compilar(comprobar(fuente));
      const mayor = Math.max(...funcionesDe(modulo).map(({ codigo }) => codigo.length));
      expect(mayor).toBeLessThan(65_536);
    }
  });

  it('el código de una función se puede leer suelto', () => {
    const modulo = compilar(comprobar('fn doble(n: Ent) -> Ent { devuelve n * 2; }'));
    const [funcion] = funcionesDe(modulo);
    if (funcion === undefined) throw new Error('No hay ninguna función');
    expect(escribirCodigo(modulo, funcion)).toBe(
      [
        'doble:',
        '    0     1  LOCAL_CARGA 0',
        '    3     1  CONST 0  # 2',
        '    6     1  MUL_E',
        '    7     1  DEVUELVE',
      ].join('\n'),
    );
  });
});
