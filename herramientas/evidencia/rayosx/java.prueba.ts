/** Con lo que escribieron de verdad javac, javap y `ArbolDeJava.java` de los archivos de Java de `muestras`. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { textoDeTramo } from '#dominio/evidencia/trozo.ts';
import { conSusHijos, leerArbolDeJava } from './java-arbol.ts';
import type { NodoDeJava } from './java-arbol.ts';
import { cotejar } from './java-cotejo.ts';
import { leerDetalle } from './java-listado.ts';
import type { InstruccionDeJava } from './java-listado.ts';
import { emparejar, unir } from './java.ts';

const muestra = (nombre: string, de = 'Caja'): string =>
  readFileSync(new URL(`muestras/${de}.${nombre}`, import.meta.url), 'utf8');
const CODIGO = muestra('java');
const LISTADO = muestra('listado.txt');
const DETALLE = muestra('detalle.txt');
const ARBOL = leerArbolDeJava(muestra('arbol.txt'));

/** Cada línea sin adornos y el código del que sale: «iload_3 ← s». */
const leer = (listado = LISTADO, detalle = DETALLE, arbol = ARBOL, codigo = CODIGO): readonly string[] =>
  unir(listado, detalle, arbol, codigo)
    .filter(({ texto }) => texto !== '')
    .map(({ texto, origenes }) => {
      const corto = texto
        .replace(/^\s+(?:\d+: (?=[a-z]))?/u, '')
        .replace(/\s+\/\/.*$/u, '')
        .replaceAll(/\s+/gu, ' ')
        .trim();
      return [corto, ...origenes.map((tramo) => textoDeTramo(codigo, tramo))].join(' ← ');
    });
const delMetodo = (empieza: string, lineas = leer()): readonly string[] => {
  const desde = lineas.findIndex((linea) => linea.startsWith(empieza));
  const acaba = lineas.findIndex(
    (linea, indice) => indice > desde + 1 && /^[^←]*\);(?: ←|$)|^\}$/u.test(linea),
  );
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
    expect(mete.slice(19, 27)).toEqual([
      'iload_3',
      'aload_1',
      'iload 4',
      'iaload',
      'iconst_2',
      'imul',
      'iadd',
      'istore_3',
    ]);
  });
});

describe('los rincones de javac', () => {
  const codigo = muestra('java', 'Rincones');
  const arbol = leerArbolDeJava(muestra('arbol.txt', 'Rincones'));
  const detalle = muestra('detalle.txt', 'Rincones');
  const lineas = leer(muestra('listado.txt', 'Rincones'), detalle, arbol, codigo);

  it('de una lambda que es una asignación, javac solo da el lado izquierdo', () => {
    expect(delMetodo('private static void lambda$apuntar$0(', lineas)).toEqual([
      'private static void lambda$apuntar$0(java.lang.Integer); ← e -> cuenta += e',
      'getstatic #33 ← cuenta',
      'aload_0 ← e',
      'invokevirtual #44 ← e',
      'iadd ← cuenta += e',
      'putstatic #33 ← cuenta += e',
      'return',
    ]);
    expect(delMetodo('private static void lambda$apuntar$2(', lineas).slice(1, 9)).toEqual([
      'aload_0 ← v',
      'iconst_0 ← 0',
      'dup2 ← v[0] += e',
      'iaload ← v[0]',
      'aload_1 ← e',
      'invokevirtual #44 ← e',
      'iadd ← v[0] += e',
      'iastore ← v[0] += e',
    ]);
    // Si se usa lo que vale, se deja una copia.
    expect(delMetodo('private int lambda$apuntar$4(', lineas)).toContain('dup_x1 ← suma += 2');
  });

  it('si de un nombre salen instrucciones que no son las de leerlo, no se sabe de dónde son', () => {
    const otra = leer(muestra('listado.txt', 'Rincones'), detalle, arbol.map(sinAsignaciones), codigo);
    expect(delMetodo('private static void lambda$apuntar$0(', otra).slice(1, 6)).toEqual([
      'getstatic #33',
      'aload_0',
      'invokevirtual #44',
      'iadd',
      'putstatic #33',
    ]);
  });

  it('las constantes de una enumeración con cuerpo, cada una con su clase', () => {
    expect(lineas).toContain(
      'public static final Rincones$Color VERDE; ← VERDE(2) { int peso() { return 3; } }',
    );
    expect(lineas).toContain('final class Rincones$Color$1 extends Rincones$Color { ← VERDE(2)');
    expect(lineas).toContain('final class Rincones$Color$2 extends Rincones$Color { ← AZUL');
    const pesos = lineas.flatMap((linea, indice) =>
      linea.startsWith('int peso();') ? [[linea, lineas[indice + 2]]] : [],
    );
    expect(pesos.slice(1)).toEqual([
      ['int peso(); ← int peso()', 'iconst_3 ← 3'],
      ['int peso(); ← int peso()', 'iconst_4 ← 4'],
    ]);
  });

  it('el campo que añade javac no le quita su código al método de antes', () => {
    expect(lineas).toContain('private static final Rincones$Color[] $VALUES;');
    const metodos = leerDetalle(detalle);
    expect(metodos.find(({ declara }) => declara.startsWith('private int lambda$apuntar$4('))?.anadido).toBe(
      true,
    );
    // `$VALUES` va detrás de la última lambda de la clase de fuera, y delante de `values()`, que nadie ha marcado.
    expect(
      metodos.filter(({ declara }) => declara.includes(' values()')).map(({ anadido }) => anadido),
    ).toEqual([false]);
    const [campo] = leerDetalle(
      '{\n  int f();\n    flags: (0x0000)\n  private static final int[] $VALUES;\n    flags: (0x101a) ACC_SYNTHETIC\n}',
    );
    expect(campo).toMatchObject({ declara: 'int f();', anadido: false });
  });

  it('en `b++` el cambio de tipo es de la suma, y la coma no es de ninguna variable', () => {
    const vueltas = delMetodo('static int vueltas(', lineas);
    expect(vueltas.slice(3, 8)).toEqual([
      'iload_1 ← b',
      'iconst_1 ← b++',
      'iadd ← b++',
      'i2b ← b++',
      'istore_1 ← b++',
    ]);
    expect(vueltas).toContain('istore_2 ← int i = 0');
  });

  it('si dos trozos tienen las mismas instrucciones, manda el de dentro', () => {
    const vueltas = delMetodo('static int vueltas(', lineas);
    expect(vueltas).toContain('astore 4 ← try');
    expect(vueltas.filter((linea) => linea.endsWith('for (;;)'))).toEqual(['goto 27 ← for (;;)']);
  });
});

/** El mismo árbol, como si javac no supiera que las asignaciones lo son. */
const sinAsignaciones = (nodo: NodoDeJava): NodoDeJava => ({
  ...nodo,
  clase: nodo.clase.endsWith('ASSIGNMENT') ? 'OTRA' : nodo.clase,
  hijos: nodo.hijos.map(sinAsignaciones),
});

describe('más de una cosa en la misma línea', () => {
  const lineas = leer(
    muestra('listado.txt', 'Detalles'),
    muestra('detalle.txt', 'Detalles'),
    leerArbolDeJava(muestra('arbol.txt', 'Detalles')),
    muestra('java', 'Detalles'),
  );

  it('de dos variables que se declaran juntas, la segunda empieza en su nombre', () => {
    expect(lineas).toContain('int suma; ← int suma');
    expect(lineas).toContain('int resta; ← resta;');
    expect(delMetodo('void prueba(', lineas).slice(1, 5)).toEqual([
      'iconst_1 ← 1',
      'istore_3 ← int x = 1',
      'iconst_2 ← 2',
      'istore 4 ← y = 2;',
    ]);
  });

  it('el índice que se convierte a número es del índice', () => {
    expect(delMetodo('private static void lambda$prueba$0(', lineas).slice(3, 8)).toEqual([
      'aload_1 ← e',
      'invokevirtual #34 ← e',
      'aload_1 ← e',
      'invokevirtual #34 ← e',
      'iastore ← otra.datos[e] = e',
    ]);
  });

  it('una constante con cuerpo se reconoce aunque lleve dentro una lambda', () => {
    expect(lineas).toContain('final class Detalles$Pares$1 extends Detalles$Pares { ← NADA');
    expect(lineas).toContain('final class Detalles$Pares$2 extends Detalles$Pares { ← ALGO');
  });
});

describe('emparejar lo que se enseña con lo que lleva información', () => {
  const una = (nombre: string, lugar: number, operando = ''): InstruccionDeJava => ({
    nombre,
    lugar,
    operando,
    nota: '',
  });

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
  const suma = nodos.find(
    ({ clase, desde }) => clase === 'EXPRESSION_STATEMENT' && CODIGO.startsWith('s += v', desde),
  );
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
    expect(
      probar(deLaSuma.toSpliced(6, 1, { lugar: 36, nombre: 'isub', operando: '', nota: '' })),
    ).toBeUndefined();
    // Sin saber qué variable hay en cada hueco, tampoco.
    expect(probar(deLaSuma, [])).toBeUndefined();
  });
});
