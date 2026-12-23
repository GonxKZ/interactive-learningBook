/** Programas corrientes en los que sería fácil afirmar un origen que no es el verdadero. */
import { describe, expect, it } from 'vitest';
import { dato, instante, marco } from './_pruebas/fabrica.ts';
import type { Contenido } from './_pruebas/fabrica.ts';
import { GRABADAS, paradasDe } from './_pruebas/grabadas.ts';
import { Historia } from './cambios.ts';
import type { Origen } from './cambios.ts';
import type { Fuente } from './expresiones.ts';

const entero = (id: string, valor: number, nombre = id) => dato(id, { nombre, valor: String(valor) });
const texto = (id: string, contenido: string, nombre = id) =>
  dato(id, {
    nombre,
    tipo: 'char [8]',
    bytes: 8,
    valor: `"${contenido}"`,
    representacion: Buffer.from(contenido).toString('hex').padEnd(16, '0'),
  });
const region = (...datos: readonly ReturnType<typeof dato>[]) => ({
  id: '.data',
  nombre: '.data',
  queGuarda: 'variables globales',
  datos,
});

function historia(codigo: string, ...instantes: readonly Contenido[]): Historia {
  return new Historia(instantes.map(instante), new Map([['p.c', codigo]]));
}

const deFuentes = (fuentes: readonly Fuente[]): string =>
  fuentes
    .map((fuente) => {
      if (fuente.clase === 'literal') return `'${fuente.texto}'`;
      if (fuente.clase === 'devuelto') return 'devuelto';
      return fuente.camino ? `(${fuente.id})` : fuente.id;
    })
    .join(' ');

function enCorto(origen: Origen): string {
  if (origen.clase === 'fuentes') return deFuentes(origen.fuentes);
  return origen.clase === 'direccion' ? `&${origen.de}` : origen.clase;
}

/** Los orígenes de lo que cambia una línea de `main`, con sus variables antes y después. */
function origenes(
  codigo: string,
  antes: readonly ReturnType<typeof dato>[],
  despues: readonly ReturnType<typeof dato>[],
  resto: Omit<Contenido, 'pila' | 'salida'> = {},
): Readonly<Record<string, string>> {
  const h = historia(
    codigo,
    { ...resto, pila: [marco('m', 'main', antes)] },
    { ...resto, pila: [marco('m', 'main', despues)] },
  );
  return Object.fromEntries(h.cambios(0).escrituras.map(({ id, origen }) => [id, enCorto(origen)]));
}

/** Lo que se reconoce de lo que imprime una línea: «de dónde@en qué posición». */
function impresos(
  codigo: string,
  datos: readonly ReturnType<typeof dato>[],
  salida: string,
  devuelto?: { readonly funcion: string; readonly valor: string; readonly visto: string },
): readonly string[] {
  const pila = [marco('m', 'main', datos)];
  const previos: readonly Contenido[] =
    devuelto === undefined
      ? [{ pila }]
      : [
          { pila },
          { pila: [...pila, marco('f', devuelto.funcion)] },
          {
            pila,
            salida: devuelto.visto,
            devuelto: { marco: 'f', valor: devuelto.valor, apuntaA: null },
          },
        ];
  const h = historia(codigo, ...previos, { pila, salida });
  const { impresion } = h.cambios(previos.length - 1);
  return (impresion?.datos ?? []).map(({ fuentes, lugar }) => `${deFuentes(fuentes)}@${lugar}`);
}

describe('varias llamadas en una línea', () => {
  it('fib(3) = fib(2) + fib(1): en el registro solo está lo que ha devuelto la última', () => {
    const codigo = 'int fib(int n) {\n  return n < 2 ? n : fib(n - 1) + fib(n - 2);\n}';
    const de = (id: string, n: number) => marco(id, 'fib', [entero(`${id}/n`, n, 'n')], 2);
    const h = historia(
      codigo,
      { linea: 2, pila: [marco('main', 'main'), de('f3', 3), de('f1', 1)] },
      {
        linea: 2,
        pila: [marco('main', 'main'), de('f3', 3)],
        devuelto: { marco: 'f1', valor: '1', apuntaA: null },
      },
      { linea: 1, pila: [marco('main', 'main')], devuelto: { marco: 'f3', valor: '2', apuntaA: null } },
    );
    expect(deFuentes(h.cambios(0).devuelto)).toBe('f1/n');
    expect(h.cambios(1).devuelto).toEqual([]);
  });

  const entrar = (codigo: string, parametros: readonly number[]): readonly string[] => {
    const main = marco('m', 'main', [entero('a', 1), entero('b', 1), entero('c', 2)]);
    const datos = parametros.map((valor, k) => entero(`f/${k}`, valor));
    const h = historia(codigo, { pila: [main] }, { pila: [main, marco('f', 'mayor', datos)] });
    return h.cambios(0).escrituras.map(({ origen }) => enCorto(origen));
  };

  it('los argumentos son de la llamada que cuadra, si solo cuadra una', () => {
    expect(entrar('x = mayor(a, 0) + mayor(c, 5);', [2, 5])).toEqual(['c', "'5'"]);
    expect(entrar('x = mayor(a, 0) + mayor(b, 0);', [1, 0])).toEqual(['linea', 'linea']);
    expect(entrar('x = mayor(a, 0) + mayor(a, c);', [1, 2])).toEqual(['a', 'c']);
    expect(entrar('x = mayor(mayor(a, b), 1);', [1, 1])).toEqual(['linea', 'linea']);
  });

  it('al volver de una llamada, lo que la línea ya había cambiado no sirve para decidir', () => {
    const pila = (i: number) => [marco('m', 'main', [entero('i', i), entero('x', 0), entero('a', 7)])];
    const h = historia(
      'x = i-- ? a : f(2);',
      { pila: pila(0) },
      { pila: [...pila(-1), marco('f', 'f')] },
      { pila: pila(-1), devuelto: { marco: 'f', valor: '7', apuntaA: null } },
      { pila: [marco('m', 'main', [entero('i', -1), entero('x', 7), entero('a', 7)])] },
    );
    expect(h.cambios(2).escrituras.map(({ origen }) => enCorto(origen))).toEqual(['linea']);
  });
});

describe('dos escrituras posibles', () => {
  it('for circular: el 0 al que vuelve `turno` no es el 0 con el que nació', () => {
    const linea = 'for (int turno = 0; quedan > 0; turno = (turno + 1) % 3) {';
    const [antes, despues] = [
      [entero('turno', 2), entero('quedan', 4)],
      [entero('turno', 0), entero('quedan', 4)],
    ];
    expect(origenes(linea, antes, despues)).toEqual({ turno: 'linea' });
    // Si se sabe de qué línea se viene, se sabe cuál de las dos ha sido.
    const pasar = (...lineas: readonly number[]): string => {
      const codigo = `quedan = 4;\n${linea}\n  quedan--;\n}\nfin();`;
      const instantes = lineas.map((numero, k) => ({
        linea: numero,
        pila: [marco('m', 'main', k === lineas.length - 1 ? despues : antes, numero)],
      }));
      const h = historia(codigo, ...instantes);
      return h.cambios(lineas.length - 2).escrituras.map(({ origen }) => enCorto(origen))[0] ?? '';
    };
    expect(pasar(3, 2, 3)).toBe("turno '1' '3'");
    expect(pasar(1, 2, 3)).toBe("'0'");
    expect(pasar(5, 2, 3)).toBe("'0'");
  });

  it('un bucle de una línea hecho de golpe se explica con su última vuelta', () => {
    const nada = dato('i', { estado: 'sin-inicializar' });
    expect(
      origenes(
        'for (int i = 0; i < 4; i++) x = v;',
        [nada, entero('x', 0), entero('v', 3)],
        [entero('i', 4), entero('x', 3), entero('v', 3)],
      ),
    ).toEqual({ i: 'i', x: 'v' });
    expect(
      origenes(
        'for (i = 0; i < 4; i++) x = i;',
        [entero('i', 1), entero('x', 0)],
        [entero('i', 2), entero('x', 2)],
      ),
    ).toEqual({ i: 'i', x: 'i' });
  });

  it('contando se puede volver a un número de la línea si antes se ha escrito otra cosa', () => {
    const pasar = (codigo: string): string | undefined =>
      origenes(codigo, [entero('k', 1), entero('i', 5)], [entero('k', 2), entero('i', 0)])['i'];
    expect(pasar('for (k = 0; k < 3; k++) { i = 0; i = 1; i--; }')).toBe('linea');
    expect(pasar('for (k = 0; k < 3; k++) { i = 0; if (i--) k; else i++; }')).toBe('linea');
    // Contando desde el 0 no se vuelve al 0: si vale 0, es que no se ha contado.
    expect(pasar('for (k = 0; k < 3; k++) { i = 0; if (k > 7) i++; }')).toBe("'0'");
  });

  it.each([
    ['if (y) x = 1; else x = atoi(s);', 'linea'],
    ['x = 1; scanf("%d", &x);', 'linea'],
    ['x = 1; std::cin >> x;', 'linea'],
    ['x = 1; SUMA(x);', 'linea'],
    ['x = 1; *donde() = 1;', 'linea'],
    ['x = y ? 1 : otra;', "'1'"],
    ['x = 1; z = 3;', "'1'"],
    ['if (y) x = 1;', "'1'"],
  ])('%s', (codigo, origen) => {
    const datos = (x: number) => [entero('x', x), entero('y', 1), entero('otra', 1), entero('z', 3)];
    expect(origenes(codigo, datos(0), datos(1))).toEqual({ x: origen });
  });

  it('intercambio en una sola línea: b recibe lo que tenía a', () => {
    expect(
      origenes(
        '{ int t = a; a = b; b = t; }',
        [entero('a', 1), entero('b', 2), dato('t', { estado: 'sin-inicializar' })],
        [entero('a', 2), entero('b', 1), entero('t', 1)],
      ),
    ).toEqual({ a: 'b', b: 't', t: 'a' });
  });

  it('strcpy: el texto que llega a cada sitio es el suyo', () => {
    expect(
      origenes(
        'strcpy(a, "uno"); strcpy(b, c);',
        [texto('a', ''), texto('b', ''), texto('c', 'uno')],
        [texto('a', 'uno'), texto('b', 'uno'), texto('c', 'uno')],
      ),
    ).toEqual({ a: `'"uno"'`, b: 'linea' });
  });
});

describe('un bucle en una sola línea, con varias vueltas en un paso', () => {
  const pasar = (
    codigo: string,
    antes: Readonly<Record<string, number>>,
    despues: Readonly<Record<string, number>>,
  ) =>
    origenes(
      codigo,
      Object.entries(antes).map(([id, valor]) => entero(id, valor)),
      Object.entries({ ...antes, ...despues }).map(([id, valor]) => entero(id, valor)),
    );

  it.each<
    readonly [
      codigo: string,
      antes: Readonly<Record<string, number>>,
      despues: Readonly<Record<string, number>>,
      origen: Readonly<Record<string, string>>,
    ]
  >([
    ['while (a < 3) a++;', { a: 0 }, { a: 2 }, { a: 'a' }],
    ['do { x = a; a++; } while (a < 3);', { a: 0, x: 9 }, { a: 3, x: 2 }, { a: 'a', x: 'a' }],
    [
      'for (i = 0; i < 9; i++) { if (i == 2) break; x = i; }',
      { i: 5, x: 7 },
      { i: 2, x: 1 },
      { i: 'i', x: 'i' },
    ],
    [
      'for (i = 0; i < 3; i++) { if (i == 1) continue; x = v; }',
      { i: 9, x: 0, v: 5 },
      { i: 3, x: 5 },
      { i: 'i', x: 'v' },
    ],
    // No acaba nunca, pero siempre hace lo mismo.
    ['for (;;) x = v;', { x: 0, v: 3 }, { x: 3 }, { x: 'v' }],
    [
      'for (i = 0; i < 2; i++) x = (char)a == 3 ? (int)v : 9;',
      { i: 7, x: 0, a: 3, v: 5 },
      { i: 2, x: 5 },
      { i: 'i', x: 'v' },
    ],
    [
      'for (i = 0; i < 2; i++) x = sizeof(int) > 8 ? 5 : v;',
      { i: 7, x: 0, v: 5 },
      { i: 2, x: 5 },
      { i: 'i', x: 'v' },
    ],
    // De lo que señala un puntero con el tipo cambiado no se sabe nada, pero el resto de la línea sí.
    [String.raw`for (i = 0; i < 2; i++) printf("%p\n", (void *)&v);`, { i: 7, v: 5 }, { i: 2 }, { i: 'i' }],
  ])('%s', (codigo, antes, despues, origen) => {
    expect(pasar(codigo, antes, despues)).toEqual(origen);
  });

  it('si dos caminos dejan la memoria igual y no dicen lo mismo, no se elige', () => {
    const codigo = 'for (i = 0; i < 2; i++) { if (i) x = v; else x = w; }';
    expect(pasar(codigo, { i: 9, x: 0, v: 4, w: 4 }, { i: 1, x: 4 })).toEqual({ i: 'i', x: 'linea' });
    expect(pasar(codigo, { i: 9, x: 0, v: 4, w: 5 }, { i: 1, x: 4 })).toEqual({ i: 'i', x: 'v' });
  });

  it.each([
    'for (i = 0; i < 2; i++) x = otra(v);',
    'for (i = 0; i < 2; i++) switch (i) { case 0: x = v; }',
    'for (i = 0; i < 2; i++) { int &r = x; r = v; }',
    'for (i = 0; i < 2; i++) { x = v;',
    'for (i = 0; i < 100000; i++) x = v;',
  ])('lo que no se sabe seguir hasta el final no se afirma: %s', (codigo) => {
    const lejos = codigo.includes('100000') ? 99_999 : 2;
    expect(pasar(codigo, { i: 9, x: 0, v: 4 }, { i: lejos, x: 4 })).toEqual({ i: 'linea', x: 'linea' });
  });

  it('un `return` dentro del bucle devuelve lo de la vuelta en la que se sale', () => {
    const main = marco('m', 'main', [], 5);
    const busca = marco('f', 'busca', [entero('f/n', 2, 'n'), entero('f/i', 9, 'i')], 2);
    const h = historia(
      'int busca(int n) {\n  int i; for (i = 0; ; i++) if (i == n) return i;\n}\nint main(void) {\n  busca(2);\n}',
      { linea: 2, pila: [main, busca] },
      { linea: 5, pila: [main], devuelto: { marco: 'f', valor: '2', apuntaA: null } },
    );
    expect(deFuentes(h.cambios(0).devuelto)).toBe('f/i');
  });
});

describe('lo que se lee antes y lo que se lee después', () => {
  const v = (...valores: readonly number[]) =>
    dato('v', {
      bytes: 12,
      partes: valores.map((valor, k) => ({ ...entero(`v[${k}]`, valor, `[${k}]`), desplazamiento: 4 * k })),
    });

  it.each([
    ['x = v[i++];', '(i) v[0]'],
    ['i++; x = v[i];', '(i) v[1]'],
    ['x = v[i]; i++;', '(i) v[0]'],
    ['SUBE(i); x = v[i];', '(i) v[1]'],
    ['i += 2; i--; x = v[i];', '(i) v[1]'],
    ['i += 2; x = v[i]; i--;', 'linea'],
  ])('%s', (codigo, origen) => {
    expect(
      origenes(
        codigo,
        [entero('i', 0), v(5, 5, 5), entero('x', 0)],
        [entero('i', 1), v(5, 5, 5), entero('x', 5)],
      ),
    ).toMatchObject({ x: origen });
  });

  it('en `*p++ = 3` se escribe donde apuntaba p, y el ++ es de p', () => {
    const p = (letra: string, a: string) =>
      dato('p', { tipo: 'int *', bytes: 8, desplazamiento: 16, valor: `‹${letra}›`, apuntaA: a });
    expect(origenes('*p++ = 3;', [v(2, 9, 9), p('A', 'v[0]')], [v(3, 9, 9), p('B', 'v[1]')])).toEqual({
      'v[0]': "'3'",
      p: 'p',
    });
  });

  it('lo que no se llega a mirar no es una fuente', () => {
    const datos = (x: number) => [entero('x', x), entero('a', 1), entero('b', 1)];
    expect(origenes('x = a || b;', datos(0), datos(1))).toEqual({ x: 'a' });
    expect(origenes('x = a && b;', datos(0), datos(1))).toEqual({ x: 'a b' });
  });

  it('una expresión que sigue en la línea de abajo no está entera', () => {
    expect(origenes('x = a +', [entero('x', 0), entero('a', 1)], [entero('x', 1), entero('a', 1)])).toEqual({
      x: 'linea',
    });
    expect(origenes('x = a', [entero('x', 0), entero('a', 1)], [entero('x', 1), entero('a', 1)])).toEqual({
      x: 'linea',
    });
  });

  it('sin signo, restar no baja de cero: da la vuelta', () => {
    const datos = (x: number) => [
      entero('x', x),
      dato('u', { valor: '0', tipo: 'unsigned int' }),
      entero('a', 1),
      entero('b', 1),
    ];
    expect(origenes('x = u - 1 < 0 ? a : b;', datos(0), datos(1))).toEqual({ x: 'b' });
  });

  it('contar en un `uint8_t` da la vuelta, también dentro de un bucle', () => {
    const datos = (i: number, o: number) => [
      entero('i', i),
      dato('o', { tipo: 'uint8_t', bytes: 1, valor: `${o} ','` }),
      entero('a', 250),
    ];
    const bucle = 'for (i = 0; i < 2; i++) o += a;';
    expect(origenes(bucle, datos(5, 4), datos(2, 248))).toEqual({ i: 'i', o: 'o a' });
    expect(origenes('o = a + 10;', datos(5, 7), datos(5, 4))).toEqual({ o: "a '10'" });
  });

  it('un campo de bits guarda solo los suyos', () => {
    const datos = (bajo: number) => [
      dato('bajo', { tipo: 'unsigned int : 3', bytes: 1, valor: String(bajo) }),
      entero('i', 0),
      entero('a', 9),
      entero('b', 1),
    ];
    expect(origenes('if (i == 0) bajo = a; else bajo = b;', datos(0), datos(1))).toEqual({ bajo: 'linea' });
    expect(origenes('while (i == 0) { bajo = a; break; }', datos(0), datos(1))).toEqual({ bajo: 'a' });
  });

  it('un número que no cabe se recorta al guardarlo, así que no se descarta', () => {
    const letra = (valor: number) => dato('x', { tipo: 'char', bytes: 1, valor: `${valor} ','` });
    expect(
      origenes('if (a) x = 300; else x = 44;', [letra(0), entero('a', 1)], [letra(44), entero('a', 1)]),
    ).toEqual({
      x: 'linea',
    });
  });
});

describe('qué nombre es cuál', () => {
  const x = (valor: number) => [entero('x', valor)];

  it('dos estáticas con el mismo nombre en dos funciones: ante la duda, no', () => {
    const regiones = [region(entero('.data/uno/n', 7, 'n'), entero('.data/dos/n', 7, 'n'))];
    expect(origenes('x = n;', x(0), x(7), { regiones })).toEqual({ x: 'linea' });
    expect(origenes('x = n;', x(0), x(7), { regiones: [region(entero('g', 7, 'n'))] })).toEqual({ x: 'g' });
  });

  it('en un método, un campo tapa a lo global que se llama igual', () => {
    const objeto = dato('o', { partes: [entero('o.n', 7, 'n')] });
    const esto = dato('este', { nombre: 'this', tipo: 'T *', bytes: 8, valor: '‹A›', apuntaA: 'o' });
    const regiones = [region(entero('g', 7, 'n'), entero('h', 7, 'otra'))];
    const con = (valor: number) => [...x(valor), esto, objeto];
    expect(origenes('x = n;', con(0), con(7), { regiones })).toEqual({ x: '(este) o.n' });
    expect(origenes('x = otra;', con(0), con(7), { regiones })).toEqual({ x: 'linea' });
  });

  it('en una lambda no se sabe si lo de fuera es copia o referencia', () => {
    const con = (valor: number) => [
      ...x(valor),
      dato('c', { nombre: '__closure', valor: '‹A›', apuntaA: 'z' }),
    ];
    expect(origenes('x = n;', con(0), con(7), { regiones: [region(entero('g', 7, 'n'))] })).toEqual({
      x: 'linea',
    });
  });

  it('lo que no es C ni C++ no se lee: allí `a, b = b, a` significa otra cosa', () => {
    const [uno, otro] = [
      instante({ pila: [marco('m', 'f', x(0))] }),
      instante({ pila: [marco('m', 'f', x(5))] }),
    ];
    const enPython = [uno, otro].map((paso) => ({
      ...paso,
      hilos: [{ ...paso.hilos[0], archivo: 'p.py' }] as const,
    }));
    const h = new Historia(enPython, new Map([['p.py', 'y, x = 5, 5;']]));
    expect(h.cambios(0).escrituras.map(({ origen }) => enCorto(origen))).toEqual(['linea']);
  });
});

describe('lo que sale por pantalla', () => {
  const a = entero('a', 1);

  it.each<readonly [string, string, readonly string[]]>([
    ['printf("Paso 1: %d\\n", a);', 'Paso 1: 1\n', ['a@8']],
    [
      'printf("%d%% de %3d|%-3d|%03d\\n", a, b, a, b);',
      '1% de   2|1  |002\n',
      ['a@0', 'b@6', 'a@10', 'b@14'],
    ],
    ['printf("%d\\n", mayor(a, 0));', '1\n', []],
    // Sin saber qué es `mayor`, podría ser una macro que cambia la `a`.
    ['printf("%d %d\\n", mayor(a, 0), a);', '1 1\n', []],
    ['printf("%d %d\\n", abs(b), a);', '2 1\n', ['a@2']],
    ['printf("%d" " 1\\n", a);', '1 1\n', ['a@0']],
    ['printf(formato, a);', '1\n', []],
    ['printf("%*d\\n", b, a);', ' 1\n', []],
    ['printf("%c%x%s\\n", letra, b, nombre);', 'A2Ana\n', ['letra@0', 'b@1', 'nombre@2']],
    ['printf("%d\\n", a); fprintf(stderr, "%d\\n", b);', '1\n', []],
    ['fprintf(stdout, "%d\\n", a);', '1\n', ['a@0']],
    ['fprintf(registro, "%d\\n", a);', '1\n', []],
    ['LOG(a); printf("%d\\n", a);', '1\n1\n', []],
    ['if (b > 5) LOG(a); else printf("%d\\n", a);', '1\n', []],
    ['if (b > 5) printf("si %d\\n", b); else printf("no %d\\n", a);', 'no 1\n', ['a@3']],
    ['printf("%d", a); printf("%d\\n", a);', '11\n', ['a@0', 'a@1']],
    ['if (b) printf("%d\\n", a); else printf("%d\\n", otra);', '1\n', []],
    ['puts(nombre);', 'Ana\n', ['nombre@0']],
    ['puts("Ana");', 'Ana\n', []],
    ['putchar(letra);', 'A', ['letra@0']],
    ['std::cout << "1: " << a << \' \' << b << std::endl;', '1: 1 2\n', ['a@3', 'b@5']],
    ['std::cout << letra << letra + 1 << "\\n";', 'A66\n', ['letra@0']],
    ['std::cout << std::setw(3) << a << "\\n";', '  1\n', ['a@2']],
    ['std::cout << objeto << a << a << "\\n";', '1111\n', ['a@2', 'a@3']],
    ['std::cout << a << objeto << a << objeto;', '1111', ['a@0']],
    ['std::cout << (a < b) << "\\n";', '1\n', ['a b@0']],
    ['std::cout << a < b;', '1', []],
    ['std::cerr << a << "\\n";', '1\n', []],
  ])('%s', (codigo, salida, esperados) => {
    const datos = [
      a,
      entero('b', 2),
      entero('otra', 1),
      dato('letra', { tipo: 'char', bytes: 1, valor: "65 'A'" }),
      texto('nombre', 'Ana'),
    ];
    const quien = (cual: string): string => cual.replace(/@.*/u, '');
    const vistos = impresos(codigo, datos, salida);
    expect(vistos).toEqual(esperados);
    expect(vistos.every((cual) => !quien(cual).startsWith("'"))).toBe(true);
  });

  it('lo que se escribió sin salto de línea sale con la línea siguiente', () => {
    const pila = [marco('m', 'main', [a, entero('b', 2)])];
    const ver = (primera: string, segunda: string, salida: string): readonly string[] => {
      const h = historia(`${primera}\n${segunda}`, { linea: 1, pila }, { linea: 2, pila }, { pila, salida });
      return (h.cambios(1).impresion?.datos ?? []).map(
        ({ fuentes, lugar }) => `${deFuentes(fuentes)}@${lugar}`,
      );
    };
    // El 1 lo escribió la primera línea; la segunda solo ha puesto el salto.
    expect(ver('printf("%d", 1);', 'if (b) printf("\\n"); else printf("%d\\n", a);', '1\n')).toEqual([]);
    expect(ver('printf("%d ", b);', 'printf("%d\\n", a);', '2 1\n')).toEqual(['a@2']);
    expect(ver('b = 2;', 'printf("%d\\n", a);', '1\n')).toEqual(['a@0']);
  });

  it('lo que devuelve una función sale del registro, no de sus argumentos', () => {
    const vuelta = { funcion: 'mayor', valor: '1', visto: '' };
    expect(impresos('printf("%d\\n", mayor(a, 0));', [a], '1\n', vuelta)).toEqual(['devuelto@0']);
    const conElUno = { ...vuelta, visto: '1' };
    const flujo = 'std::cout << a << mayor(a, 0) << "\\n";';
    expect(impresos(flujo, [a], '11\n', conElUno)).toEqual(['devuelto@0']);
    // Si el primer 1 aún no se ha visto, sale ahora: no se sabe cuál es cuál.
    expect(impresos(flujo, [a], '11\n', vuelta)).toEqual([]);
    expect(impresos('printf("%d %d\\n", mayor(a, 0), mayor(1, a));', [a], '1 1\n', vuelta)).toEqual([]);
  });
});

describe('programas grabados con GDB', () => {
  /** `marco-1/i:5` es la `i`. */
  const nombre = (id: string): string => id.slice(id.indexOf('/') + 1).replace(/:\d+/u, '');

  it.each<readonly [keyof typeof GRABADAS, readonly string[]]>([
    [
      // Un paréntesis con comas y una macro pueden escribir: con uno en medio no se sigue la línea.
      'comas',
      ["3: a ← '0', b ← '0', c ← '2'", '4: i ← linea', '4: a ← linea, b ← linea, i ← linea'],
    ],
    [
      'macros',
      [
        "5: a ← '0', b ← '4', c ← '4'",
        '6: i ← linea',
        '6: a ← linea, i ← linea',
        "7: a ← '0'",
        '8: a ← linea',
      ],
    ],
    [
      // `bits & 2` es 2, y en un `bool` queda 1. El paso pudo empezar detrás de esa cuenta, así que `x` no se sabe.
      'logico',
      ["3: hay ← 'false'", "4: x ← '0', b ← '4', c ← '4', bits ← '6'", "5: i ← '0'", '5: x ← linea, i ← i'],
    ],
    [
      'flotante',
      [
        "3: f ← '0.1f'",
        "4: b ← '4', c ← '4', x ← '0'",
        "5: i ← '0'",
        '5: x ← linea, i ← i',
        "6: x ← '0'",
        '7: x ← b',
      ],
    ],
    [
      'referencia',
      [
        "10: a ← '0'",
        "11: r ← linea, b ← '4', c ← '4'",
        "3: x ← '9'",
        "4: i ← '0'",
        '4: x ← linea, i ← i',
        "5: i ← '0'",
        "5: x ← b '1', i ← i",
        "6: i ← '0'",
        '6: x ← b, i ← i',
        "12: hay ← 'false'",
        '13: visto ← linea',
        "14: n ← '1', m ← '1', y ← '0'",
        "15: i ← '0'",
        '15: y ← m, i ← i',
      ],
    ],
    [
      'sinsigno',
      [
        "3: a ← '1', b ← '4', c ← '4', x ← '0'",
        "4: i ← '0'",
        '4: x ← linea, i ← i',
        "5: x ← '0'",
        '6: x ← c',
        "7: grande ← '3000000000u'",
        "8: x ← '0'",
        "9: i ← '0'",
        '9: x ← linea, i ← i',
        "10: x ← '0'",
        '11: x ← c',
      ],
    ],
    [
      'precio',
      [
        "3: cambio ← '0.1f'",
        "4: barato ← '4.5', caro ← '7.25', precio ← '0'",
        "5: i ← '0'",
        '5: precio ← barato, i ← i',
        "7: total ← '3000000000u'",
        "8: precio ← '0'",
        "9: i ← '0'",
        '9: precio ← barato, i ← i',
        "11: deuda ← '1'",
        "12: precio ← '0'",
        "13: i ← '0'",
        '13: precio ← barato, i ← i',
      ],
    ],
    [
      'refdoble',
      [
        "10: urgente ← '0'",
        "11: urgente ← linea, normal ← '4.5', rapido ← '7.25'",
        "3: precio ← '0'",
        "4: i ← '0'",
        '4: precio ← normal, i ← i',
        "6: i ← '0'",
        '6: i ← i',
      ],
    ],
    [
      // Un `metros` se ve como 3, sin decimales, y dividido entre dos no da 1.
      'otroNombre',
      [
        "4: m ← '3'",
        "5: r ← '7'",
        "6: b ← '2', c ← '2', x ← '0'",
        '7: x ← linea',
        "8: x ← '0'",
        '9: x ← linea',
        "10: x ← '0'",
        '11: i ← linea',
        '11: x ← linea, i ← linea',
        "12: x ← '0'",
        "13: i ← '0'",
        '13: x ← b, i ← i',
      ],
    ],
    [
      // La `i` de la línea 5 ya se ve al acabar la 4, y no es la suya.
      'unpaso',
      ["3: suma ← '0'", "4: suma ← i '5'", "5: i ← '0'", '5: v[0] ← i'],
    ],
  ])('%s: de dónde sale cada valor', (cual, esperado) => {
    const { codigo, paradas } = GRABADAS[cual];
    const h = new Historia(paradasDe({ paradas }), new Map([['p.c', codigo]]));
    const dicho = paradas.slice(1).flatMap((_, paso) => {
      const { linea, escrituras } = h.cambios(paso);
      const suyas = escrituras.map(
        ({ id, origen }) =>
          `${nombre(id)} ← ${enCorto(origen).replaceAll(/marco-\d+\/([^ :]+):\d+/gu, '$1')}`,
      );
      return suyas.length === 0 ? [] : [`${linea?.numero ?? 0}: ${suyas.join(', ')}`];
    });
    expect(dicho).toEqual(esperado);
  });
});
