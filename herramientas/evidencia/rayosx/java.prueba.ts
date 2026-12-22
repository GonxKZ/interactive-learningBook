/** Con lo que escribieron de verdad javac, javap y `ArbolDeJava.java` de `muestras/Caja.java`. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { textoDeTramo } from '#dominio/evidencia/trozo.ts';
import { conSusHijos, leerArbolDeJava } from './java-arbol.ts';
import { cotejar } from './java-cotejo.ts';
import { leerDetalle } from './java-listado.ts';
import type { InstruccionDeJava } from './java-listado.ts';
import { emparejar, unir } from './java.ts';

const muestra = (nombre: string): string =>
  readFileSync(new URL(`muestras/Caja.${nombre}`, import.meta.url), 'utf8');
const CODIGO = muestra('java');
const LISTADO = muestra('listado.txt');
const DETALLE = muestra('detalle.txt');
const ARBOL = leerArbolDeJava(muestra('arbol.txt'));

/** Cada línea sin adornos y el código del que sale: «iload_3 ← s». */
const leer = (listado = LISTADO, detalle = DETALLE): readonly string[] =>
  unir(listado, detalle, ARBOL, CODIGO)
    .filter(({ texto }) => texto !== '')
    .map(({ texto, origenes }) => {
      const corto = texto
        .replace(/^\s+(?:\d+: (?=[a-z]))?/u, '')
        .replace(/\s+\/\/.*$/u, '')
        .replaceAll(/\s+/gu, ' ')
        .trim();
      return [corto, ...origenes.map((tramo) => textoDeTramo(CODIGO, tramo))].join(' ← ');
    });
const delMetodo = (empieza: string, lineas = leer()): readonly string[] => {
  const desde = lineas.findIndex((linea) => linea.startsWith(empieza));
  const acaba = lineas.findIndex((linea, indice) => indice > desde + 1 && /^[^←]*\);(?: ←|$)|^\}$/u.test(linea));
  return lineas.slice(desde, acaba).filter((linea) => linea !== 'Code:');
};

describe('el bytecode de Java', () => {
  it('reparte las instrucciones de cada sentencia entre sus expresiones', () => {
    expect(delMetodo('int mete(')).toEqual([
      'int mete(int[], java.lang.Integer); ← int mete(int[] v, Integer extra)',
      'aload_1 ← v',
      'iconst_0 ← 0',
      'iaload ← v[0]',
      'istore_3 ← int s = v[0];',
      'iconst_1 ← 1',
      'istore 4 ← int i = 1',
      'iload 4 ← i',
      'aload_1 ← v',
      'arraylength ← v.length',
      'if_icmpge 45 ← i < v.length',
      'iload_3 ← s',
      'bipush 10 ← TOPE',
      'if_icmpge 45 ← s < TOPE',
      'aload_1 ← v',
      'iload 4 ← i',
      'iaload ← v[i]',
      'ifge 30 ← v[i] < 0',
      'goto 39 ← continue;',
      'iload_3 ← s',
      'aload_1 ← v',
      'iload 4 ← i',
      'iaload ← v[i]',
      'iconst_2 ← 2',
      'imul ← v[i] * 2',
      'iadd ← s += v[i] * 2',
      'istore_3 ← s += v[i] * 2',
      'iinc 4, 1 ← i++',
      'goto 7 ← for (int i = 1; i < v.length && s < TOPE; i++)',
      'aload_0 ← cuantas',
      'dup ← cuantas += extra',
      'getfield #7 ← cuantas',
      'aload_2 ← extra',
      'invokevirtual #13 ← extra',
      'iadd ← cuantas += extra',
      'putfield #7 ← cuantas += extra',
      'aload_1 ← v',
      'iload_3 ← s',
      'iinc 3, -1 ← s--',
      'dup2 ← v[s--]++',
      'iaload ← v[s--]',
      'iconst_1 ← v[s--]++',
      'iadd ← v[s--]++',
      'iastore ← v[s--]++',
      'iload_3 ← s',
      'ifeq 76 ← s != 0',
      'iload_3 ← s',
      'goto 81 ← s != 0 ? s : -cuantas',
      'aload_0 ← cuantas',
      'getfield #7 ← cuantas',
      'ineg ← -cuantas',
      'ireturn ← return s != 0 ? s : -cuantas;',
    ]);
  });

  it('distingue lo que ha escrito alguien de lo que pone javac', () => {
    const cuenta = delMetodo('java.util.function.IntSupplier cuenta(');
    const llamada = 'System.out.printf("%d%n", mas + 1)';
    expect(cuenta.slice(1, 15)).toEqual([
      'getstatic #19 ← System.out',
      'ldc #25 ← "%d%n"',
      ...['iconst_1', 'anewarray #2', 'dup', 'iconst_0'].map((una) => `${una} ← ${llamada}`),
      'lload_1 ← mas',
      'lconst_1 ← 1',
      'ladd ← mas + 1',
      'invokestatic #27 ← mas + 1',
      `aastore ← ${llamada}`,
      `invokevirtual #33 ← ${llamada}`,
      `pop ← ${llamada};`,
      'aload_0 ← cuantas',
    ]);
    expect(cuenta).toContain('invokedynamic #39, 0 ← "hay " + cuantas');
    expect(cuenta).toContain('lookupswitch { ← switch (cuantas)');
    expect(cuenta).toContain('1: 56 ← switch (cuantas)');
    expect(cuenta).toContain('invokevirtual #43 ← texto.toCharArray()');
    expect(cuenta).toContain('caload ← for (char c : texto.toCharArray())');
    // javac dice que esta sentencia empieza varias líneas antes: lo que vale es dónde acaba.
    expect(cuenta.slice(-2)).toEqual([
      'invokedynamic #49, 0 ← () -> texto.length() + cuantas',
      'areturn ← return () -> texto.length() + cuantas;',
    ]);
  });

  it('cada declaración, con la suya, y lo que añade javac, sin ninguna', () => {
    const lineas = leer();
    expect(lineas).toContain('class Caja { ← class Caja');
    expect(lineas).toContain('static final int TOPE; ← static final int TOPE = 10;');
    expect(lineas).toContain('class Caja$1 { ← new Object()');
    expect(lineas).toContain('final Caja this$0;');
    expect(delMetodo('private int lambda$cuenta$0(')).toEqual([
      'private int lambda$cuenta$0(java.lang.String); ← () -> texto.length() + cuantas',
      'aload_1 ← texto',
      'invokevirtual #58 ← texto.length()',
      'aload_0 ← cuantas',
      'getfield #7 ← cuantas',
      'iadd ← texto.length() + cuantas',
      'ireturn ← texto.length() + cuantas',
    ]);
    expect(delMetodo('Caja();')).toEqual([
      'Caja();',
      'aload_0',
      'invokespecial #1',
      'aload_0 ← private int cuantas = 1;',
      'iconst_1 ← 1',
      'putfield #7 ← private int cuantas = 1;',
      'return',
    ]);
    expect(delMetodo('Caja$1(Caja);').slice(6)).toEqual([
      'aload_0 ← int y = cuantas;',
      'aload_0 ← cuantas',
      'getfield #1 ← cuantas',
      'getfield #13 ← cuantas',
      'putfield #19 ← int y = cuantas;',
      'return',
    ]);
  });

  it('si con información sale otro código, no se sabe de dónde es nada', () => {
    expect(() => leer(LISTADO, DETALLE.replace('imul', 'idiv'))).toThrow(/^javac genera otro código/u);
    expect(() => leer(LISTADO, '')).toThrow('falta un método');
  });

  it('si la tabla de líneas dice otra cosa, se calla', () => {
    // La sentencia «s += v[i] * 2» está en la línea 11.
    const otra = DETALLE.replace('line 11: 30', 'line 5: 30');
    expect(otra).not.toBe(DETALLE);
    const mete = delMetodo('int mete(', leer(LISTADO, otra));
    expect(mete.slice(19, 27)).toEqual(['iload_3', 'aload_1', 'iload 4', 'iaload', 'iconst_2', 'imul', 'iadd', 'istore_3']);
  });
});

describe('emparejar lo que se enseña con lo que lleva información', () => {
  const una = (nombre: string, lugar: number, operando = ''): InstruccionDeJava => ({ nombre, lugar, operando, nota: '' });

  it('los saltos a la instrucción de al lado que quita javac no estorban', () => {
    const limpias = [una('iconst_0', 0), una('goto', 1, '4'), una('return', 4)];
    const informadas = [una('iconst_0', 0), una('goto', 1, '7'), una('goto', 4, '7'), una('return', 7)];
    expect(emparejar(limpias, informadas)).toEqual([0, 1, 3]);
    expect(emparejar([una('iconst_0', 0), una('return', 1)], informadas)).toEqual([0, 3]);
  });
  it('si no se sabe cuál de los saltos falta, ninguno tiene pareja, pero lo demás sí', () => {
    const limpias = [una('goto', 0, '3'), una('return', 3)];
    const informadas = [una('goto', 0, '9'), una('goto', 3, '9'), una('return', 6)];
    expect(emparejar(limpias, informadas)).toEqual([null, 2]);
  });
  it('un salto que va a otro sitio porque se ha movido todo es el mismo', () => {
    expect(emparejar([una('ifeq', 0, '4')], [una('ifeq', 0, '7')])).toEqual([0]);
  });
  it.each([
    ['otra instrucción', [una('iadd', 0)], [una('isub', 0)]],
    ['otro operando', [una('bipush', 0, '9')], [una('bipush', 0, '8')]],
    ['una de menos', [una('iadd', 0)], []],
  ])('%s: no es el mismo código', (_, limpias, informadas) => {
    expect(emparejar(limpias, informadas)).toBeNull();
  });
});

describe('repartir una sentencia', () => {
  const nodos = ARBOL.flatMap(conSusHijos);
  const mete = leerDetalle(DETALLE).find(({ declara }) => declara.startsWith('int mete('));
  const suma = nodos.find(({ clase, desde }) => clase === 'EXPRESSION_STATEMENT' && CODIGO.startsWith('s += v', desde));
  const deLaSuma = mete?.instrucciones.filter(({ lugar }) => lugar >= 30 && lugar <= 38) ?? [];
  const variables = mete?.variables ?? [];

  it('lee las tablas de cada método', () => {
    expect(mete?.instrucciones[4]).toEqual({ lugar: 4, nombre: 'iconst_1', operando: '', nota: '' });
    expect(mete?.variables).toContainEqual({ hueco: 3, nombre: 's', desde: 4, hasta: 82 });
    expect(mete?.lineas[0]).toEqual({ linea: 8, desde: 0 });
  });

  it('no reparte nada si sobra, falta o cambia una instrucción', () => {
    if (suma === undefined) throw new Error('no está la suma');
    const probar = (instrucciones: readonly InstruccionDeJava[], suyas = variables): number | undefined =>
      cotejar(suma, instrucciones, suyas, { modo: 'sentencia' })?.length;
    expect(probar(deLaSuma)).toBe(8);
    expect(probar(deLaSuma.slice(0, -1))).toBeUndefined();
    expect(probar(deLaSuma.slice(1))).toBeUndefined();
    expect(probar([...deLaSuma, ...deLaSuma.slice(-1)])).toBeUndefined();
    expect(probar(deLaSuma.toSpliced(6, 1, { lugar: 36, nombre: 'isub', operando: '', nota: '' }))).toBeUndefined();
    // Sin saber qué variable hay en cada hueco, tampoco.
    expect(probar(deLaSuma, [])).toBeUndefined();
  });
});
