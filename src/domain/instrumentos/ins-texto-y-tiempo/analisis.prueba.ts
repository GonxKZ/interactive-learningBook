import { describe, expect, it } from 'vitest';
import { analizar } from './analisis.ts';
import {
  almacen,
  asignar,
  binaria,
  bloque,
  bytes,
  construir,
  contenido,
  convertir,
  declarar,
  destruir,
  devolver,
  direccion,
  entero,
  evaluar,
  funcion,
  global,
  imprimir,
  liberar,
  llamar,
  miembro,
  nombre,
  nulo,
  programa,
  reservar,
  reservarBytes,
  sinSigno,
  type Programa,
} from './programa.ts';

const recuerda: Programa = programa('c', [
  funcion(
    'azar',
    'int',
    [],
    [
      declarar('x', 'unsigned', entero(1), 'static'),
      asignar(
        'x',
        binaria(
          '%',
          binaria('+', binaria('*', nombre('x'), sinSigno(1103515245)), sinSigno(12345)),
          sinSigno(2147483648),
        ),
      ),
      devolver(convertir('int', binaria('/', nombre('x'), sinSigno(65536)))),
    ],
    { interna: true },
  ),
  funcion('main', 'int', [], [imprimir(llamar('azar'))]),
]);

const errores = (de: Programa) => analizar(de).errores.map((error) => error.regla);

describe('el análisis de un programa', () => {
  it('da a la estática del generador duración estática, sin enlace y ámbito de bloque', () => {
    const analisis = analizar(recuerda);
    expect(analisis.errores).toEqual([]);
    expect(analisis.declaraciones).toEqual([
      expect.objectContaining({
        id: 'azar/0',
        nombre: 'x',
        tipo: 'unsigned',
        lugar: 'bloque',
        funcion: 'azar',
        bloque: 'azar',
        duracion: 'estatica',
        enlace: 'ninguno',
        direccionTomada: false,
        inicializacion: 'constante',
        ambito: { desde: { linea: 4, columna: 21 }, hasta: 7, huecos: [] },
      }),
    ]);
    expect(analisis.resoluciones).toEqual({
      'azar/0#0': 'azar/0',
      'azar/1#0': 'azar/0',
      'azar/1#1': 'azar/0',
      'azar/2#0': 'azar/0',
    });
  });

  it('abre un hueco en la franja del nombre de fuera mientras otro igual lo oculta', () => {
    const analisis = analizar(
      programa('c', [
        global('x', 'int', entero(1)),
        funcion(
          'main',
          'int',
          [],
          [
            imprimir(nombre('x')),
            bloque([declarar('x', 'int', entero(2)), imprimir(nombre('x'))]),
            imprimir(nombre('x')),
          ],
        ),
      ]),
    );
    expect(analisis.errores).toEqual([]);
    const fuera = analisis.declaraciones.find((d) => d.id === 'archivo/0');
    const dentro = analisis.declaraciones.find((d) => d.id === 'main/1/0');
    expect(fuera?.ambito).toEqual({
      desde: { linea: 3, columna: 5 },
      hasta: 12,
      huecos: [{ desde: { linea: 8, columna: 13 }, hasta: 10, por: 'main/1/0' }],
    });
    expect(dentro?.ambito).toEqual({ desde: { linea: 8, columna: 13 }, hasta: 10, huecos: [] });
    expect(dentro).toMatchObject({ bloque: 'main/1', duracion: 'automatica', enlace: 'ninguno' });
    expect(analisis.resoluciones['main/0#0']).toBe('archivo/0');
    expect(analisis.resoluciones['main/1/1#0']).toBe('main/1/0');
    expect(analisis.resoluciones['main/2#0']).toBe('archivo/0');
  });

  it('reparte duración y enlace según dónde y cómo se declara cada nombre', () => {
    const analisis = analizar(
      programa('cpp', [
        global('a', 'int'),
        global('b', 'int', null, 'static'),
        global('c', 'int', null, 'thread_local'),
        global('d', 'int', null, 'static thread_local'),
        almacen('solar', 'static'),
        funcion(
          'main',
          'int',
          [],
          [
            declarar('e', 'int', null, 'static'),
            declarar('f', 'int', null, 'thread_local'),
            declarar('g', 'int', null, 'static thread_local'),
            declarar('h', 'int'),
          ],
        ),
      ]),
    );
    expect(analisis.errores).toEqual([]);
    expect(analisis.declaraciones.map((d) => [d.nombre, d.lugar, d.duracion, d.enlace])).toEqual([
      ['a', 'archivo', 'estatica', 'externo'],
      ['b', 'archivo', 'estatica', 'interno'],
      ['c', 'archivo', 'hilo', 'externo'],
      ['d', 'archivo', 'hilo', 'interno'],
      ['solar', 'archivo', 'estatica', 'interno'],
      ['e', 'bloque', 'estatica', 'ninguno'],
      ['f', 'bloque', 'hilo', 'ninguno'],
      ['g', 'bloque', 'hilo', 'ninguno'],
      ['h', 'bloque', 'automatica', 'ninguno'],
    ]);
  });

  it('en C, thread_local dentro de un bloque exige static', () => {
    const analisis = analizar(
      programa('c', [funcion('main', 'int', [], [declarar('t', 'int', null, 'thread_local')])]),
    );
    expect(analisis.errores).toEqual([{ regla: 'hilo-sin-static', linea: 4, nombre: 't' }]);
  });

  it('en C, lo estático solo se inicializa con constantes; en C++ también con lo demás', () => {
    const conSiMisma = (lenguaje: 'c' | 'cpp') =>
      programa(lenguaje, [
        global('g', 'int', entero(3)),
        global('p', 'int*', direccion('g'), 'static'),
        funcion('main', 'int', [], [declarar('x', 'int', nombre('x'), 'static')]),
      ]);
    expect(analizar(conSiMisma('c')).errores).toEqual([
      { regla: 'inicializador-no-constante', linea: 7, nombre: 'x' },
    ]);
    const enCpp = analizar(conSiMisma('cpp'));
    expect(enCpp.errores).toEqual([]);
    expect(enCpp.declaraciones.map((d) => d.inicializacion)).toEqual([
      'constante',
      'constante',
      'no-constante',
    ]);
    expect(enCpp.resoluciones['main/0#1']).toBe('main/0');
    const reservaFuera = programa('c', [global('p', 'int*', reservar()), funcion('main', 'int', [], [])]);
    expect(errores(reservaFuera)).toEqual(['inicializador-no-constante']);
  });

  it('el nombre del inicializador de int x = x es la propia x que se declara', () => {
    const analisis = analizar(
      programa('c', [funcion('main', 'int', [], [declarar('x', 'int', nombre('x'))])]),
    );
    expect(analisis.errores).toEqual([]);
    expect(analisis.resoluciones).toEqual({ 'main/0#0': 'main/0', 'main/0#1': 'main/0' });
    expect(analisis.declaraciones[0]?.inicializacion).toBe('no-constante');
  });

  it('apunta qué objetos tienen su dirección tomada en algún punto del programa', () => {
    const analisis = analizar(
      programa('c', [
        funcion(
          'main',
          'int',
          [],
          [
            declarar('x', 'int'),
            declarar('y', 'int', entero(1)),
            declarar('p', 'int*', direccion('x')),
            imprimir(nombre('y')),
          ],
        ),
      ]),
    );
    expect(analisis.declaraciones.map((d) => [d.nombre, d.direccionTomada])).toEqual([
      ['x', true],
      ['y', false],
      ['p', false],
    ]);
  });

  it('los parámetros viven en el bloque de su función desde su declarador', () => {
    const analisis = analizar(
      programa('c', [
        funcion(
          'poner',
          'void',
          [
            { nombre: 'q', tipo: 'int*' },
            { nombre: 'v', tipo: 'int' },
          ],
          [asignar(contenido(nombre('q')), nombre('v'))],
        ),
        funcion(
          'main',
          'int',
          [],
          [declarar('x', 'int'), evaluar(llamar('poner', direccion('x'), entero(2)))],
        ),
      ]),
    );
    expect(analisis.errores).toEqual([]);
    expect(analisis.declaraciones.slice(0, 2)).toEqual([
      expect.objectContaining({
        id: 'poner/p0',
        lugar: 'parametro',
        bloque: 'poner',
        duracion: 'automatica',
        ambito: { desde: { linea: 3, columna: 17 }, hasta: 5, huecos: [] },
      }),
      expect.objectContaining({
        id: 'poner/p1',
        ambito: { desde: { linea: 3, columna: 24 }, hasta: 5, huecos: [] },
      }),
    ]);
    expect(analisis.resoluciones['poner/0#0']).toBe('poner/p0');
  });

  it('acepta los faros, el montón y los punteros nulos de C++', () => {
    const analisis = analizar(
      programa('cpp', [
        almacen('solar', 'static'),
        funcion(
          'main',
          'int',
          [],
          [
            declarar('a', 'Faro*', construir('solar', entero(1))),
            imprimir(miembro(nombre('a'))),
            destruir(nombre('a')),
            declarar('p', 'int*', reservar(entero(5))),
            declarar('q', 'int*', nulo()),
            liberar(nombre('p')),
            liberar(nombre('q')),
          ],
        ),
      ]),
    );
    expect(analisis.errores).toEqual([]);
    expect(analisis.resoluciones['main/0#1']).toBe('archivo/0');
  });

  it('rechaza lo que no compilaría o el instrumento no sabe ejecutar', () => {
    const main = (lenguaje: 'c' | 'cpp', ...cuerpo: Parameters<typeof funcion>[3]) =>
      programa(lenguaje, [funcion('main', 'int', [], cuerpo)]);
    expect(errores(main('c', imprimir(nombre('nadie'))))).toEqual(['nombre-no-declarado']);
    expect(errores(main('c', declarar('x', 'int'), declarar('x', 'int')))).toEqual(['nombre-repetido']);
    expect(errores(main('c', declarar('p', 'int*', nulo()), imprimir(nombre('p'))))).toEqual(['tipos']);
    expect(errores(main('c', declarar('x', 'int', nulo())))).toEqual(['tipos']);
    expect(errores(main('c', declarar('x', 'int'), liberar(nombre('x'))))).toEqual(['tipos']);
    expect(errores(main('c', liberar(nulo())))).toEqual([]);
    expect(errores(main('cpp', liberar(nulo())))).toEqual(['tipos']);
    expect(errores(main('c', declarar('x', 'int'), imprimir(contenido(nombre('x')))))).toEqual(['tipos']);
    expect(errores(main('c', imprimir(sinSigno(1))))).toEqual(['tipos']);
    expect(errores(main('c', declarar('p', 'int*', reservar(entero(1)))))).toEqual(['solo-cpp']);
    expect(errores(main('c', almacen('solar')))).toEqual(['solo-cpp']);
    expect(errores(main('cpp', declarar('a', 'char*', reservarBytes(8))))).toEqual(['solo-c']);
    expect(errores(main('c', evaluar(llamar('nadie'))))).toEqual(['funcion-no-declarada']);
    expect(errores(main('c', evaluar(llamar('main'))))).toEqual(['recursion']);
    expect(
      errores(
        programa('c', [
          funcion('uno', 'int', [], []),
          funcion('main', 'int', [], [declarar('v', 'int', binaria('+', llamar('uno'), entero(1)))]),
        ]),
      ),
    ).toEqual(['falta-return', 'llamada-anidada']);
    expect(errores(programa('c', [funcion('uno', 'int', [], [devolver(entero(1))])]))).toEqual(['sin-main']);
    expect(
      errores(
        programa('c', [
          funcion('uno', 'int', [{ nombre: 'a', tipo: 'int' }], [devolver(nombre('a'))]),
          funcion('main', 'int', [], [evaluar(llamar('uno'))]),
        ]),
      ),
    ).toEqual(['tipos']);
  });
});

describe('los huecos de una franja', () => {
  const imprimeX = imprimir(nombre('x'));
  const huecosDe = (de: Programa, id: string) =>
    analizar(de)
      .declaraciones.find((declaracion) => declaracion.id === id)
      ?.ambito.huecos.map(({ por }) => por);

  it('llegan hasta donde acaba el bloque que oculta, aunque acabe donde acaba el archivo', () => {
    const tapada = programa('c', [
      global('x', 'int', entero(1)),
      funcion('main', 'int', [], [declarar('x', 'int', entero(2)), imprimeX]),
    ]);
    expect(huecosDe(tapada, 'archivo/0')).toEqual(['main/0']);
    expect(huecosDe(tapada, 'main/0')).toEqual([]);
  });

  it('son solo los de fuera cuando uno contiene a otro, y uno por cada bloque suelto', () => {
    const anidada = programa('c', [
      funcion(
        'main',
        'int',
        [],
        [
          declarar('x', 'int', entero(1)),
          bloque([declarar('x', 'int', entero(2)), bloque([declarar('x', 'int', entero(3)), imprimeX])]),
          bloque([declarar('x', 'int', entero(4)), imprimeX]),
        ],
      ),
    ]);
    expect(huecosDe(anidada, 'main/0')).toEqual(['main/1/0', 'main/2/0']);
    expect(huecosDe(anidada, 'main/1/0')).toEqual(['main/1/1/0']);
    expect(huecosDe(anidada, 'main/1/1/0')).toEqual([]);
  });

  it('no los abre un nombre igual que ya no se veía cuando este empieza', () => {
    const despues = programa('c', [
      funcion('antes', 'void', [], [declarar('x', 'int', entero(1)), imprimeX]),
      global('x', 'int', entero(2)),
      funcion('main', 'int', [], [imprimeX]),
    ]);
    expect(huecosDe(despues, 'archivo/1')).toEqual([]);
    expect(huecosDe(despues, 'antes/0')).toEqual([]);
    expect(analizar(despues).resoluciones['main/0#0']).toBe('archivo/1');
  });
});

describe('lo que dice el compilador', () => {
  const x = nombre('x');
  const p = nombre('p');
  const deX = declarar('x', 'int', entero(1));
  const deP = declarar('p', 'int*', nulo());
  const enMain = (lenguaje: 'c' | 'cpp', ...cuerpo: Parameters<typeof funcion>[3]) =>
    programa(lenguaje, [funcion('main', 'int', [], cuerpo)]);

  it('un nombre se acaba con su bloque y con su función', () => {
    expect(errores(enMain('c', bloque([deX]), imprimir(x)))).toEqual(['nombre-no-declarado']);
    const deOtra = programa('c', [
      funcion('otra', 'void', [], [deX]),
      funcion('main', 'int', [], [imprimir(x)]),
    ]);
    expect(analizar(deOtra).errores).toEqual([{ regla: 'nombre-no-declarado', linea: 9, nombre: 'x' }]);
  });

  it.each([
    ['un entero donde va un puntero', [deX, declarar('p', 'int*', x)]],
    ['un puntero donde va un entero', [deP, deX, asignar('x', p)]],
    ['un entero asignado a un puntero', [deP, asignar('p', entero(1))]],
    ['un entero guardado donde no apunta nadie', [deX, asignar(contenido(x), entero(1))]],
    ['un puntero guardado en un entero ajeno', [deP, asignar(contenido(p), p)]],
    ['la dirección de un puntero', [deP, declarar('q', 'int*', direccion('p'))]],
    ['un puntero convertido', [deP, imprimir(convertir('int', p))]],
    ['un puntero a la izquierda de una suma', [deP, imprimir(binaria('+', p, entero(1)))]],
    ['un puntero a la derecha de una suma', [deP, imprimir(binaria('+', entero(1), p))]],
    ['una suma sin signo impresa con signo', [imprimir(binaria('+', entero(1), sinSigno(1)))]],
    ['la misma suma al revés', [imprimir(binaria('+', sinSigno(1), entero(1)))]],
  ])('no admite %s', (_, cuerpo) => {
    expect(errores(enMain('c', ...cuerpo))).toEqual(['tipos']);
  });

  it('una suma de dos con signo lo tiene, y una con alguno sin signo no', () => {
    expect(errores(enMain('c', imprimir(binaria('+', entero(1), entero(1)))))).toEqual([]);
    expect(errores(enMain('c', imprimir(binaria('+', entero(1), sinSigno(1)), 'unsigned')))).toEqual([]);
  });

  it('un almacén no se copia ni admite nada, y no es un faro', () => {
    const conAlmacen = (...cuerpo: Parameters<typeof funcion>[3]) =>
      enMain('cpp', almacen('solar'), ...cuerpo);
    expect(errores(conAlmacen(asignar('solar', nombre('solar'))))).toEqual(['tipos']);
    expect(errores(conAlmacen(asignar('solar', nulo())))).toEqual(['tipos']);
    expect(errores(conAlmacen(imprimir(miembro(nombre('solar')))))).toEqual(['tipos']);
    expect(errores(conAlmacen(destruir(nombre('solar'))))).toEqual(['tipos']);
    expect(errores(enMain('cpp', deX, declarar('a', 'Faro*', construir('x', entero(1)))))).toEqual(['tipos']);
    expect(errores(conAlmacen(declarar('a', 'Faro*', construir('solar', nulo()))))).toEqual(['tipos']);
  });

  it('un error no trae otro detrás', () => {
    expect(errores(enMain('c', asignar('nadie', entero(1))))).toEqual(['nombre-no-declarado']);
    expect(errores(enMain('c', deX, asignar('x', nombre('nadie'))))).toEqual(['nombre-no-declarado']);
    expect(errores(enMain('c', declarar('q', 'int*', direccion('nadie'))))).toEqual(['nombre-no-declarado']);
    expect(errores(enMain('c', imprimir(binaria('+', nombre('nadie'), entero(1)))))).toEqual([
      'nombre-no-declarado',
    ]);
  });

  it('sigue leyendo por dentro de una llamada mal colocada', () => {
    expect(errores(enMain('c', imprimir(binaria('+', llamar('nadie'), entero(1)))))).toEqual([
      'llamada-anidada',
      'funcion-no-declarada',
    ]);
  });

  it('cada lenguaje rechaza lo que solo tiene el otro', () => {
    expect(errores(enMain('c', declarar('a', 'Faro*')))).toEqual(['solo-cpp']);
    expect(errores(enMain('c', deP, imprimir(miembro(p))))).toEqual(['solo-cpp', 'tipos']);
    expect(errores(enMain('c', deP, destruir(p)))).toEqual(['solo-cpp', 'tipos']);
    expect(errores(enMain('c', deX, declarar('p', 'int*', construir('x', entero(1)))))).toEqual([
      'solo-cpp',
      'tipos',
      'tipos',
    ]);
    expect(errores(enMain('cpp', bytes('a', 16)))).toEqual(['solo-c']);
    expect(errores(enMain('c', bytes('a', 16)))).toEqual([]);
  });

  it('lo que devuelve una función tiene que ser de su tipo, y main devuelve int y no recibe nada', () => {
    const devuelve = (tipo: 'void' | 'int' | 'int*', valor: Parameters<typeof devolver>[0]) =>
      errores(programa('c', [funcion('f', tipo, [], [devolver(valor)]), funcion('main', 'int', [], [])]));
    expect(devuelve('void', null)).toEqual([]);
    expect(devuelve('void', entero(1))).toEqual(['tipos']);
    expect(devuelve('int', null)).toEqual(['tipos']);
    expect(devuelve('int', nulo())).toEqual(['tipos']);
    expect(devuelve('int*', nulo())).toEqual([]);
    const conMain = (tipo: 'void' | 'int', parametros: Parameters<typeof funcion>[2]) =>
      analizar(programa('c', [funcion('main', tipo, parametros, [])])).errores;
    expect(conMain('void', [])).toEqual([{ regla: 'tipos', linea: 3, nombre: 'main' }]);
    expect(conMain('int', [{ nombre: 'n', tipo: 'int' }])).toEqual([
      { regla: 'tipos', linea: 3, nombre: 'main' },
    ]);
  });

  it('señala la línea de la función cuando el fallo es suyo o de sus parámetros', () => {
    const repetido = programa('c', [
      global('g', 'int'),
      funcion(
        'f',
        'int',
        [
          { nombre: 'a', tipo: 'int' },
          { nombre: 'a', tipo: 'int' },
        ],
        [imprimir(nombre('a'))],
      ),
      funcion('main', 'int', [], []),
    ]);
    expect(analizar(repetido).errores).toEqual([
      { regla: 'nombre-repetido', linea: 5, nombre: 'a' },
      { regla: 'falta-return', linea: 5, nombre: 'f' },
    ]);
  });
});

describe('los inicializadores constantes', () => {
  const deY = declarar('y', 'int', entero(1));
  const y = nombre('y');
  it.each([
    ['una cuenta de constantes', convertir('int', binaria('+', entero(1), sinSigno(2))), 'constante'],
    ['una cuenta con una variable detrás', binaria('+', entero(1), y), 'no-constante'],
    ['una cuenta con una variable delante', binaria('+', y, entero(1)), 'no-constante'],
    ['un puntero que se sigue', contenido(direccion('y')), 'no-constante'],
  ])('%s', (_, inicial, clase) => {
    const { declaraciones, errores: suyos } = analizar(
      programa('c', [funcion('main', 'int', [], [deY, declarar('s', 'int', inicial, 'static')])]),
    );
    expect(declaraciones.at(-1)?.inicializacion).toBe(clase);
    expect(suyos.map(({ regla }) => regla)).toEqual(
      clase === 'constante' ? [] : ['inicializador-no-constante'],
    );
  });

  it('la dirección de una estática lo es; la de una automática, no', () => {
    const conDireccion = (especificador: 'ninguno' | 'static') =>
      errores(
        programa('c', [
          funcion(
            'main',
            'int',
            [],
            [declarar('y', 'int', entero(1), especificador), declarar('p', 'int*', direccion('y'), 'static')],
          ),
        ]),
      );
    expect(conDireccion('static')).toEqual([]);
    expect(conDireccion('ninguno')).toEqual(['inicializador-no-constante']);
  });
});
