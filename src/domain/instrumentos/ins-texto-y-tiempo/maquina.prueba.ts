import { describe, expect, it } from 'vitest';
import { arrancar, correr, dar, objetoDe, type Maquina, type SucesoDeMaquina } from './maquina.ts';
import {
  almacen,
  asignar,
  binaria,
  bloque,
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
  type Lenguaje,
  type Programa,
  type Sentencia,
} from './programa.ts';

const lineas = (maquina: Maquina) => maquina.columnas.map((columna) => columna.linea);
const delNombre = (maquina: Maquina, declaracion: string) =>
  maquina.objetos.filter((objeto) => objeto.declaracion === declaracion);
const soloMain = (lenguaje: Lenguaje, ...cuerpo: readonly Sentencia[]): Programa =>
  programa(lenguaje, [funcion('main', 'int', [], cuerpo)]);

const dosLlamadas = (lenguaje: Lenguaje) =>
  programa(lenguaje, [
    funcion(
      'contar',
      'int',
      [],
      [
        declarar('x', 'int', entero(0)),
        asignar('x', binaria('+', nombre('x'), entero(1))),
        devolver(nombre('x')),
      ],
    ),
    funcion('main', 'int', [], [imprimir(llamar('contar')), imprimir(llamar('contar'))]),
  ]);

const recuerda = programa('c', [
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
  funcion(
    'main',
    'int',
    [],
    [imprimir(llamar('azar')), imprimir(llamar('azar')), imprimir(llamar('azar')), imprimir(llamar('azar'))],
  ),
]);

const colgante = (lenguaje: Lenguaje) =>
  programa(lenguaje, [
    funcion('mala', 'int*', [], [declarar('x', 'int', entero(42)), devolver(direccion('x'))]),
    funcion('main', 'int', [], [declarar('p', 'int*', llamar('mala')), imprimir(contenido(nombre('p')))]),
  ]);

describe('la máquina, paso a paso', () => {
  it('recorre dos llamadas a contar: baja, salta a la función y vuelve a la línea de la llamada', () => {
    const final = correr(dosLlamadas('c'));
    expect(lineas(final)).toEqual([null, 9, 10, 3, 4, 5, 6, 10, 11, 3, 4, 5, 6, 11, 12, null]);
    expect(final.columnas.map((columna) => columna.clase)).toEqual([
      'inicio',
      'entrada',
      'salida',
      'entrada',
      'sentencia',
      'sentencia',
      'sentencia',
      'vuelta',
      'salida',
      'entrada',
      'sentencia',
      'sentencia',
      'sentencia',
      'vuelta',
      'cierre',
      'fin',
    ]);
    expect(final.salida).toEqual(['1', '1']);
    expect(final.final).toEqual({ clase: 'terminado', paso: 15, fugas: [] });
  });

  it('cada llamada a contar crea su propia x: en C vive desde que se entra en el bloque', () => {
    const final = correr(dosLlamadas('c'));
    const equis = delNombre(final, 'contar/0');
    expect(equis.map((x) => [x.sitio, x.vida, x.valores, x.llamada])).toEqual([
      [
        { desde: 3, hasta: 6 },
        { desde: 3, hasta: 6 },
        [
          { paso: 3, valor: null },
          { paso: 4, valor: { clase: 'entero', tipo: 'int', n: 0 } },
          { paso: 5, valor: { clase: 'entero', tipo: 'int', n: 1 } },
        ],
        2,
      ],
      [
        { desde: 9, hasta: 12 },
        { desde: 9, hasta: 12 },
        [
          { paso: 9, valor: null },
          { paso: 10, valor: { clase: 'entero', tipo: 'int', n: 0 } },
          { paso: 11, valor: { clase: 'entero', tipo: 'int', n: 1 } },
        ],
        3,
      ],
    ]);
    expect(
      final.llamadas.map((llamada) => [
        llamada.id,
        llamada.funcion,
        llamada.desde,
        llamada.hasta,
        llamada.lineaDeLlamada,
      ]),
    ).toEqual([
      [1, 'main', 1, 14, null],
      [2, 'contar', 3, 6, 10],
      [3, 'contar', 9, 12, 11],
    ]);
  });

  it('en C++ el almacenamiento de la x llega al entrar y la vida al ejecutarse su declaración', () => {
    const equis = delNombre(correr(dosLlamadas('cpp')), 'contar/0');
    expect(equis.map((x) => [x.sitio, x.vida])).toEqual([
      [
        { desde: 3, hasta: 6 },
        { desde: 4, hasta: 6 },
      ],
      [
        { desde: 9, hasta: 12 },
        { desde: 10, hasta: 12 },
      ],
    ]);
  });

  it('calcula el generador del capítulo: la x estática vive todo el programa y recuerda', () => {
    const final = correr(recuerda);
    expect(final.salida).toEqual(['16838', '5758', '10113', '17515']);
    const [x] = delNombre(final, 'azar/0');
    expect(x?.sitio).toEqual({ desde: 0, hasta: final.paso });
    expect(x?.vida).toEqual({ desde: 0, hasta: final.paso });
    expect(x?.valores[0]).toEqual({ paso: 0, valor: { clase: 'entero', tipo: 'unsigned', n: 1 } });
    expect(x?.valores).toHaveLength(5);
  });

  it('en C, guardar la dirección de una variable muerta ya es indefinido', () => {
    const final = correr(colgante('c'));
    expect(final.final).toEqual({
      clase: 'indefinido',
      paso: 6,
      motivo: 'puntero-colgante',
      objeto: delNombre(final, 'mala/0')[0]?.id,
      sentencia: 'main/0',
    });
    expect(final.columnas.at(-1)).toMatchObject({ clase: 'vuelta', linea: 9 });
  });

  it('en C++, guardarla se deja a la implementación y lo indefinido es seguirla', () => {
    const final = correr(colgante('cpp'));
    const [p] = delNombre(final, 'main/0');
    const [x] = delNombre(final, 'mala/0');
    expect(p?.valores.at(-1)).toEqual({ paso: 6, valor: { clase: 'puntero', a: x?.id ?? -1 } });
    expect(final.notas).toContainEqual({ paso: 6, nota: 'puntero-invalido-copiado', objeto: x?.id });
    expect(final.final).toMatchObject({
      clase: 'indefinido',
      paso: 7,
      motivo: 'indireccion-invalida',
      sentencia: 'main/1',
    });
  });

  it('señala la fuga: el bloque queda sin nadie que sepa su dirección al volver de la función', () => {
    const fuga = programa('c', [
      funcion(
        'apuntar',
        'void',
        [{ nombre: 'codigo', tipo: 'int' }],
        [
          declarar('nota', 'int*', reservar()),
          asignar(contenido(nombre('nota')), nombre('codigo')),
          imprimir(contenido(nombre('nota'))),
        ],
      ),
      funcion(
        'main',
        'int',
        [],
        [evaluar(llamar('apuntar', entero(1))), evaluar(llamar('apuntar', entero(2)))],
      ),
    ]);
    const final = correr(fuga);
    expect(final.salida).toEqual(['1', '2']);
    const bloques = final.objetos.filter((objeto) => objeto.duracion === 'dinamica');
    expect(bloques.map((b) => [b.sitio, b.inalcanzableDesde])).toEqual([
      [{ desde: 4, hasta: 17 }, 7],
      [{ desde: 11, hasta: 17 }, 14],
    ]);
    expect(final.final).toEqual({ clase: 'terminado', paso: 17, fugas: bloques.map((b) => b.id) });
  });

  it('un bloque al que apunta una variable estática no es una fuga al terminar', () => {
    const final = correr(
      programa('c', [
        global('g', 'int*'),
        funcion('main', 'int', [], [declarar('p', 'int*', reservar()), asignar('g', nombre('p'))]),
      ]),
    );
    expect(final.final).toEqual({ clase: 'terminado', paso: 5, fugas: [] });
  });

  it('int x = x: en C lee un objeto vivo sin valor; en C++, uno cuya vida aún no ha empezado', () => {
    // En C no es indefinido: x se declara con inicializador (C23 §6.3.2.1 p2), y un int sin bits
    // de relleno no tiene representaciones que no sean valores. Lo que se lee no se sabe.
    const enC = correr(soloMain('c', declarar('x', 'int', nombre('x'))));
    expect(enC.final).toMatchObject({ clase: 'indeterminado', paso: 2 });
    expect(delNombre(enC, 'main/0')[0]?.vida).toEqual({ desde: 1, hasta: null });
    const enCpp = correr(soloMain('cpp', declarar('x', 'int', nombre('x'))));
    expect(enCpp.final).toMatchObject({ clase: 'indefinido', motivo: 'lectura-fuera-de-vida', paso: 2 });
    expect(delNombre(enCpp, 'main/0')[0]?.vida).toBeNull();
  });

  it('en C solo es indefinido leer una automática sin inicializador cuya dirección nunca se toma', () => {
    expect(correr(soloMain('c', declarar('x', 'int'), imprimir(nombre('x')))).final).toMatchObject({
      clase: 'indefinido',
      motivo: 'lectura-sin-valor',
      paso: 3,
    });
  });

  it('leer sin valor algo cuya dirección se ha tomado no es indefinido en C, pero su valor no se sabe', () => {
    const cuerpo = [declarar('x', 'int'), declarar('p', 'int*', direccion('x')), imprimir(nombre('x'))];
    expect(correr(soloMain('c', ...cuerpo)).final).toMatchObject({ clase: 'indeterminado', paso: 4 });
    expect(correr(soloMain('cpp', ...cuerpo)).final).toMatchObject({
      clase: 'indefinido',
      motivo: 'lectura-sin-valor',
    });
    expect(
      correr(soloMain('c', declarar('p', 'int*', reservar()), imprimir(contenido(nombre('p'))))).final,
    ).toMatchObject({
      clase: 'indeterminado',
    });
  });

  it('hace la aritmética de 32 bits: el desbordamiento con signo es indefinido y el sin signo da la vuelta', () => {
    const imprime = (valor: Parameters<typeof imprimir>[0], formato: 'int' | 'unsigned' = 'int') =>
      correr(soloMain('c', imprimir(valor, formato)));
    expect(imprime(binaria('+', sinSigno(4294967295), sinSigno(1)), 'unsigned').salida).toEqual(['0']);
    expect(imprime(binaria('+', binaria('-', entero(0), entero(1)), sinSigno(3)), 'unsigned').salida).toEqual(
      ['2'],
    );
    expect(imprime(binaria('-', entero(7), entero(10))).salida).toEqual(['-3']);
    expect(imprime(binaria('/', binaria('-', entero(0), entero(7)), entero(2))).salida).toEqual(['-3']);
    expect(imprime(binaria('%', binaria('-', entero(0), entero(7)), entero(2))).salida).toEqual(['-1']);
    expect(imprime(binaria('*', entero(65536), entero(32767))).salida).toEqual(['2147418112']);
    expect(imprime(binaria('+', entero(2147483647), entero(1))).final).toMatchObject({
      motivo: 'desbordamiento',
    });
    expect(imprime(binaria('*', entero(65536), entero(32768))).final).toMatchObject({
      motivo: 'desbordamiento',
    });
    expect(imprime(binaria('/', entero(1), entero(0))).final).toMatchObject({ motivo: 'division-por-cero' });
    expect(imprime(binaria('%', sinSigno(1), sinSigno(0)), 'unsigned').final).toMatchObject({
      motivo: 'division-por-cero',
    });
    const minimo = binaria('-', binaria('-', entero(0), entero(2147483647)), entero(1));
    expect(imprime(binaria('/', minimo, binaria('-', entero(0), entero(1)))).final).toMatchObject({
      motivo: 'cociente-irrepresentable',
    });
    expect(imprime(binaria('%', minimo, binaria('-', entero(0), entero(1)))).final).toMatchObject({
      motivo: 'cociente-irrepresentable',
    });
    const convertido = imprime(convertir('int', sinSigno(4294967295)));
    expect(convertido.salida).toEqual(['-1']);
    expect(convertido.notas).toEqual([{ paso: 2, nota: 'conversion-de-la-implementacion', objeto: null }]);
  });

  it('libera bien una vez, y detecta la doble liberación y la de lo que no viene del montón', () => {
    const libre = correr(
      soloMain('c', declarar('p', 'int*', reservar()), liberar(nombre('p')), liberar(nulo())),
    );
    expect(libre.final).toMatchObject({ clase: 'terminado', fugas: [] });
    expect(libre.objetos.find((o) => o.duracion === 'dinamica')?.sitio).toEqual({ desde: 2, hasta: 3 });
    expect(
      correr(soloMain('c', declarar('p', 'int*', reservar()), liberar(nombre('p')), liberar(nombre('p'))))
        .final,
    ).toMatchObject({ motivo: 'liberacion-doble', paso: 4 });
    expect(
      correr(
        soloMain(
          'cpp',
          declarar('p', 'int*', reservar(entero(1))),
          liberar(nombre('p')),
          liberar(nombre('p')),
        ),
      ).final,
    ).toMatchObject({ motivo: 'liberacion-doble' });
    expect(
      correr(
        soloMain(
          'c',
          declarar('x', 'int', entero(1)),
          declarar('p', 'int*', direccion('x')),
          liberar(nombre('p')),
        ),
      ).final,
    ).toMatchObject({ motivo: 'liberacion-ajena' });
    expect(correr(soloMain('c', declarar('p', 'int*'), liberar(nombre('p')))).final).toMatchObject({
      motivo: 'lectura-sin-valor',
    });
    expect(
      correr(soloMain('c', declarar('p', 'int*', nulo()), imprimir(contenido(nombre('p'))))).final,
    ).toMatchObject({
      motivo: 'indireccion-nula',
    });
  });

  it('en C, copiar un puntero a un bloque liberado ya es indefinido; en C++ no', () => {
    const cuerpo = [
      declarar('p', 'int*', reservar()),
      liberar(nombre('p')),
      declarar('q', 'int*', nombre('p')),
    ];
    expect(correr(soloMain('c', ...cuerpo)).final).toMatchObject({ motivo: 'puntero-colgante', paso: 4 });
    expect(correr(soloMain('cpp', ...cuerpo)).final).toMatchObject({ clase: 'terminado' });
  });

  it('enciende y apaga dos faros en el mismo almacén: un sitio, dos vidas, y el puntero viejo lleva al nuevo', () => {
    const solar = programa('cpp', [
      almacen('solar', 'static'),
      funcion(
        'main',
        'int',
        [],
        [
          declarar('a', 'Faro*', construir('solar', entero(1))),
          imprimir(miembro(nombre('a'))),
          destruir(nombre('a')),
          declarar('b', 'Faro*', construir('solar', entero(2))),
          imprimir(miembro(nombre('a'))),
          destruir(nombre('b')),
        ],
      ),
    ]);
    const final = correr(solar);
    expect(final.salida).toEqual([
      'se enciende el 1',
      '1',
      'se apaga el 1',
      'se enciende el 2',
      '2',
      'se apaga el 2',
    ]);
    const [almacenSolar] = delNombre(final, 'archivo/0');
    expect(almacenSolar?.sitio).toEqual({ desde: 0, hasta: final.paso });
    const faros = final.objetos.filter((objeto) => objeto.tipo === 'Faro');
    expect(faros.map((faro) => [faro.dentroDe, faro.vida])).toEqual([
      [almacenSolar?.id, { desde: 5, hasta: 9 }],
      [almacenSolar?.id, { desde: 16, hasta: 20 }],
    ]);
    const [a] = delNombre(final, 'main/0');
    expect(a?.valores.map((cambio) => [cambio.paso, cambio.valor, cambio.reemplazo])).toEqual([
      [1, null, undefined],
      [6, { clase: 'puntero', a: faros[0]?.id }, undefined],
      [14, { clase: 'puntero', a: faros[1]?.id }, true],
    ]);
    expect(lineas(final).slice(0, 8)).toEqual([null, 16, 17, 6, 7, 8, 17, 18]);
  });

  it('usar un faro apagado, o apagarlo dos veces, es indefinido', () => {
    const conAlmacen = (...cuerpo: readonly Sentencia[]) =>
      programa('cpp', [almacen('solar', 'static'), funcion('main', 'int', [], cuerpo)]);
    const encendido = declarar('a', 'Faro*', construir('solar', entero(1)));
    expect(
      correr(conAlmacen(encendido, destruir(nombre('a')), imprimir(miembro(nombre('a'))))).final,
    ).toMatchObject({
      motivo: 'miembro-fuera-de-vida',
    });
    expect(correr(conAlmacen(encendido, destruir(nombre('a')), destruir(nombre('a')))).final).toMatchObject({
      motivo: 'destruccion-fuera-de-vida',
    });
    const reutilizado = correr(
      conAlmacen(
        encendido,
        declarar('b', 'Faro*', construir('solar', entero(2))),
        imprimir(miembro(nombre('a'))),
      ),
    );
    expect(reutilizado.salida).toEqual(['se enciende el 1', 'se enciende el 2', '2']);
    expect(
      reutilizado.objetos.filter((o) => o.tipo === 'Faro').map((faro) => faro.vida?.hasta ?? null),
    ).toEqual([8, reutilizado.paso]);
  });

  it('los bloques anidados crean y matan sus objetos, y el nombre de dentro oculta al de fuera', () => {
    const final = correr(
      soloMain(
        'c',
        declarar('x', 'int', entero(1)),
        bloque([declarar('x', 'int', entero(2)), imprimir(nombre('x'))]),
        imprimir(nombre('x')),
      ),
    );
    expect(final.salida).toEqual(['2', '1']);
    expect(delNombre(final, 'main/1/0')[0]?.sitio).toEqual({ desde: 3, hasta: 6 });
    expect(lineas(final)).toEqual([null, 3, 4, 5, 6, 7, 8, 9, 10, null]);
  });

  it('pasa los argumentos a los parámetros y escribe a través de un puntero', () => {
    const final = correr(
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
          [
            declarar('x', 'int', entero(0)),
            evaluar(llamar('poner', direccion('x'), entero(7))),
            imprimir(nombre('x')),
          ],
        ),
      ]),
    );
    expect(final.salida).toEqual(['7']);
    expect(final.objetos.filter((objeto) => objeto.declaracion?.startsWith('poner/p') ?? false)).toHaveLength(
      2,
    );
  });

  it('en C++ una estática que se inicializa consigo misma lee el cero que ya tenía', () => {
    const final = correr(
      programa('cpp', [
        funcion('pedir', 'int', [], [declarar('x', 'int', nombre('x'), 'static'), devolver(nombre('x'))]),
        funcion('main', 'int', [], [imprimir(llamar('pedir'))]),
      ]),
    );
    expect(final.salida).toEqual(['0']);
    const [x] = delNombre(final, 'pedir/0');
    expect(x?.sitio.desde).toBe(0);
    expect(x?.vida?.desde).toBe(4);
    expect(final.notas.map((nota) => nota.nota)).toEqual(['lectura-durante-su-inicializacion']);
  });

  it('en C++ una global puede reservar memoria antes de main', () => {
    const final = correr(
      programa('cpp', [
        global('g', 'int*', reservar(entero(5))),
        funcion('main', 'int', [], [imprimir(contenido(nombre('g')))]),
      ]),
    );
    expect(final.salida).toEqual(['5']);
    expect(final.objetos.find((o) => o.duracion === 'dinamica')?.sitio.desde).toBe(0);
    expect(final.final).toMatchObject({ clase: 'terminado', fugas: [] });
  });

  it('un programa que no compila no arranca', () => {
    const maquina = arrancar(soloMain('c', declarar('t', 'int', null, 'thread_local')));
    expect(maquina.final).toEqual({
      clase: 'no-compila',
      errores: [{ regla: 'hilo-sin-static', linea: 4, nombre: 't' }],
    });
    expect(dar(maquina)).toBeNull();
  });

  it('espera en un bloque abierto hasta que alguien escriba la sentencia siguiente', () => {
    let maquina = arrancar(soloMain('c', bloque([bytes16()], { abierto: true })));
    const pasos: number[] = [];
    for (let paso = dar(maquina); paso !== null; paso = dar(maquina)) {
      maquina = paso.maquina;
      pasos.push(maquina.paso);
    }
    expect(pasos).toEqual([1, 2, 3]);
    expect(maquina.final).toBeNull();
    expect(objetoDe(maquina, 'main/0/0')?.bytes).toBe(16);
  });

  it('reserva bytes del montón en C', () => {
    const final = correr(soloMain('c', declarar('a', 'char*', reservarBytes(24)), liberar(nombre('a'))));
    expect(final.objetos.find((o) => o.duracion === 'dinamica')).toMatchObject({ bytes: 24, tipo: 'bytes' });
  });
});

describe('lo que cuenta cada paso', () => {
  const contado = (de: Programa) => {
    const pasos: (readonly SucesoDeMaquina[])[] = [];
    let maquina = arrancar(de);
    for (let paso = dar(maquina); paso !== null; paso = dar(maquina)) {
      maquina = paso.maquina;
      pasos.push(paso.sucesos);
    }
    return pasos;
  };
  const enteroDe = (n: number) => ({ clase: 'entero', tipo: 'int', n }) as const;

  it('una llamada: baja, da valor, muere al volver y entrega lo que devuelve', () => {
    const suma = programa('c', [
      funcion(
        'doble',
        'int',
        [{ nombre: 'v', tipo: 'int' }],
        [declarar('r', 'int', binaria('+', nombre('v'), nombre('v'))), devolver(nombre('r'))],
      ),
      funcion('main', 'int', [], [declarar('x', 'int', llamar('doble', entero(4))), imprimir(nombre('x'))]),
    ]);
    expect(contado(suma)).toEqual([
      [{ clase: 'entra', llamada: 1, funcion: 'main', nacen: [1] }],
      [{ clase: 'llama', funcion: 'doble', argumentos: [enteroDe(4)] }],
      [{ clase: 'entra', llamada: 2, funcion: 'doble', nacen: [2, 3] }],
      [{ clase: 'cambia', objeto: 3, valor: enteroDe(8) }],
      [
        { clase: 'mueren', objetos: [3, 2] },
        { clase: 'vuelve', funcion: 'doble', valor: enteroDe(8) },
      ],
      [
        { clase: 'recibe', valor: enteroDe(8) },
        { clase: 'cambia', objeto: 1, valor: enteroDe(8) },
      ],
      [{ clase: 'imprime', texto: '8' }],
      [
        { clase: 'mueren', objetos: [1] },
        { clase: 'vuelve', funcion: 'main', valor: null },
      ],
      [{ clase: 'termina', fugas: [], mueren: [] }],
    ]);
  });

  it('un bloque de memoria que se pierde lo dice en el paso en que se pierde, y una sola vez', () => {
    const pierde = soloMain(
      'c',
      declarar('p', 'int*', reservar()),
      asignar('p', nulo()),
      declarar('s', 'int', null, 'static'),
      imprimir(entero(1)),
    );
    // El objeto 1 es la estática, que existe desde el principio.
    expect(contado(pierde)).toEqual([
      [{ clase: 'entra', llamada: 1, funcion: 'main', nacen: [2] }],
      [
        { clase: 'reserva', objeto: 3 },
        { clase: 'cambia', objeto: 2, valor: { clase: 'puntero', a: 3 } },
      ],
      [
        { clase: 'cambia', objeto: 2, valor: { clase: 'puntero', a: null } },
        { clase: 'inalcanzable', objetos: [3] },
      ],
      [{ clase: 'nada' }],
      [{ clase: 'imprime', texto: '1' }],
      [
        { clase: 'mueren', objetos: [2] },
        { clase: 'vuelve', funcion: 'main', valor: null },
      ],
      [{ clase: 'termina', fugas: [3], mueren: [1, 3] }],
    ]);
  });

  it('dos faros en un almacén: se construye, se sustituye, se reapunta y se destruye', () => {
    const solar = programa('cpp', [
      almacen('solar', 'static'),
      funcion(
        'main',
        'int',
        [],
        [
          declarar('a', 'Faro*', construir('solar', entero(1))),
          declarar('b', 'Faro*', construir('solar', entero(2))),
          destruir(nombre('b')),
        ],
      ),
    ]);
    const final = correr(solar);
    const [un, otro] = final.objetos.filter(({ tipo }) => tipo === 'Faro').map(({ id }) => id);
    const [a, b] = ['main/0', 'main/1'].map((de) => delNombre(final, de)[0]?.id);
    const pasos = contado(solar);
    // Los pasos se cuentan desde 1; aquí, desde 0.
    expect(pasos.slice(1, 6)).toEqual([
      [{ clase: 'llama', funcion: 'Faro::Faro', argumentos: [enteroDe(1)] }],
      [{ clase: 'construye', objeto: un, almacen: 1, sustituye: null }],
      [{ clase: 'imprime', texto: 'se enciende el 1' }],
      [
        { clase: 'empieza-vida', objeto: un },
        { clase: 'acaba-construccion', objeto: un },
        { clase: 'vuelve', funcion: 'Faro::Faro', valor: { clase: 'puntero', a: un } },
      ],
      [
        { clase: 'recibe', valor: { clase: 'puntero', a: un } },
        { clase: 'cambia', objeto: a, valor: { clase: 'puntero', a: un } },
        { clase: 'empieza-vida', objeto: a },
      ],
    ]);
    expect(pasos[7]).toEqual([
      { clase: 'construye', objeto: otro, almacen: 1, sustituye: un },
      { clase: 'reapunta', punteros: [a], a: otro },
    ]);
    expect(pasos.slice(11, 15)).toEqual([
      [{ clase: 'llama', funcion: 'Faro::~Faro', argumentos: [] }],
      [{ clase: 'destruye', objeto: otro }],
      [{ clase: 'imprime', texto: 'se apaga el 2' }],
      [
        { clase: 'acaba-destruccion', objeto: otro },
        { clase: 'vuelve', funcion: 'Faro::~Faro', valor: null },
      ],
    ]);
    expect(pasos.at(-2)).toContainEqual({ clase: 'mueren', objetos: [b, a] });
    // El faro acaba con su almacén, y se cuenta una vez.
    expect(pasos.at(-1)).toEqual([{ clase: 'termina', fugas: [], mueren: [1, otro] }]);
  });
});

describe('las columnas y los objetos', () => {
  it('cada columna dice en qué llamada está', () => {
    const final = correr(dosLlamadas('c'));
    expect(final.columnas.map(({ llamada }) => llamada)).toEqual([
      null,
      1,
      1,
      2,
      2,
      2,
      2,
      1,
      1,
      3,
      3,
      3,
      3,
      1,
      1,
      null,
    ]);
  });

  it('el constructor y el destructor pasan por sus tres líneas', () => {
    const final = correr(
      programa('cpp', [
        almacen('solar', 'static'),
        funcion(
          'main',
          'int',
          [],
          [declarar('a', 'Faro*', construir('solar', entero(1))), destruir(nombre('a'))],
        ),
      ]),
    );
    const [, construye, destruye] = final.llamadas;
    const deLaLlamada = (id: number | undefined) =>
      final.columnas.filter(({ llamada }) => llamada === id).map(({ clase, linea }) => [clase, linea]);
    const { faro } = final.analisis.texto;
    expect(construye?.funcion).toBe('Faro::Faro');
    expect(deLaLlamada(construye?.id)).toEqual([
      ['entrada', faro?.constructor],
      ['sentencia', faro?.enciende],
      ['cierre', faro?.finConstructor],
    ]);
    expect(destruye?.funcion).toBe('Faro::~Faro');
    expect(destruye?.objeto).toBe(construye?.objeto);
    expect(deLaLlamada(destruye?.id)).toEqual([
      ['entrada', faro?.destructor],
      ['sentencia', faro?.apaga],
      ['cierre', faro?.finDestructor],
    ]);
  });

  it('una estática nace una vez, con su cero, y ocupa lo que ocupa su tipo', () => {
    const final = correr(
      programa('c', [
        global('n', 'int'),
        global('u', 'unsigned', null, 'static'),
        global('q', 'int*'),
        global('t', 'int', entero(7), 'thread_local'),
        funcion('main', 'int', [], [declarar('s', 'int', null, 'static'), declarar('p', 'int*', nulo())]),
      ]),
    );
    expect(
      final.objetos.map(({ declaracion, bytes, valores }) => [declaracion, bytes, valores[0]?.valor]),
    ).toEqual([
      ['archivo/0', 4, { clase: 'entero', tipo: 'int', n: 0 }],
      ['archivo/1', 4, { clase: 'entero', tipo: 'unsigned', n: 0 }],
      ['archivo/2', 8, { clase: 'puntero', a: null }],
      ['archivo/3', 4, { clase: 'entero', tipo: 'int', n: 7 }],
      ['main/0', 4, { clase: 'entero', tipo: 'int', n: 0 }],
      ['main/1', 8, null],
    ]);
    expect(final.objetos.slice(0, 5).map(({ vida }) => vida)).toEqual(
      Array.from({ length: 5 }, () => ({ desde: 0, hasta: final.paso })),
    );
  });

  it('un nombre deja de llevar a su objeto al salir del bloque, y una estática lleva siempre al suyo', () => {
    let maquina = arrancar(
      soloMain(
        'c',
        declarar('s', 'int', null, 'static'),
        bloque([declarar('x', 'int', entero(1))]),
        imprimir(entero(1)),
      ),
    );
    const vistos: (readonly (number | undefined)[])[] = [];
    for (let paso = dar(maquina); paso !== null; paso = dar(maquina)) {
      maquina = paso.maquina;
      vistos.push(['main/0', 'main/1/0'].map((declaracion) => objetoDe(maquina, declaracion)?.id));
    }
    expect(vistos).toEqual([
      [1, undefined],
      [1, undefined],
      [1, 2],
      [1, 2],
      [1, undefined],
      [1, undefined],
      [1, undefined],
      [1, undefined],
    ]);
  });

  it('solo la memoria que se pide puede quedarse sin nadie que la encuentre', () => {
    const final = correr(
      soloMain('c', declarar('x', 'int', entero(1)), declarar('p', 'int*', reservar()), liberar(nombre('p'))),
    );
    expect(final.objetos.map(({ inalcanzableDesde }) => inalcanzableDesde)).toEqual([null, null, null]);
    expect(final.objetos[2]?.valores).toEqual([{ paso: 3, valor: null }]);
  });

  it('un tercer faro no cambia cuándo acabó el primero, ni a dónde llevan los demás punteros', () => {
    const final = correr(
      programa('cpp', [
        funcion(
          'main',
          'int',
          [],
          [
            almacen('solar'),
            declarar('x', 'int', entero(5)),
            declarar('p', 'int*', direccion('x')),
            ...[1, 2, 3].map((n) => declarar(`f${n}`, 'Faro*', construir('solar', entero(n)))),
            imprimir(contenido(nombre('p'))),
          ],
        ),
      ]),
    );
    expect(final.salida.at(-1)).toBe('5');
    expect(delNombre(final, 'main/2')[0]?.valores).toHaveLength(2);
    const faros = final.objetos.filter(({ tipo }) => tipo === 'Faro');
    const nacen = faros.map(({ sitio }) => sitio.desde);
    expect(faros.map(({ sitio }) => sitio.hasta)).toEqual([
      nacen[1],
      nacen[2],
      delNombre(final, 'main/0')[0]?.sitio.hasta,
    ]);
  });

  it('se para en el límite de pasos que se le pide', () => {
    expect(correr(dosLlamadas('c'), 3).paso).toBe(3);
  });
});

describe('las cuentas y las conversiones', () => {
  const imprime = (valor: Parameters<typeof imprimir>[0], formato: 'int' | 'unsigned' = 'int') =>
    correr(soloMain('c', imprimir(valor, formato)));
  const menos = (n: number) => binaria('-', entero(0), entero(n));
  const minimo = binaria('-', menos(2147483647), entero(1));

  it.each([
    ['si un operando no tiene signo, la cuenta tampoco', binaria('-', entero(1), sinSigno(2)), '4294967295'],
    ['y da igual cuál de los dos', binaria('-', sinSigno(1), entero(2)), '4294967295'],
  ])('%s', (_, cuenta, impreso) => {
    expect(imprime(cuenta, 'unsigned').salida).toEqual([impreso]);
  });

  it('los límites de int se alcanzan, y no se pasan', () => {
    expect(imprime(binaria('+', entero(2147483646), entero(1))).salida).toEqual(['2147483647']);
    expect(imprime(minimo).salida).toEqual(['-2147483648']);
    expect(imprime(binaria('-', minimo, entero(1))).final).toMatchObject({ motivo: 'desbordamiento' });
    expect(imprime(binaria('/', minimo, entero(2))).salida).toEqual(['-1073741824']);
    expect(imprime(binaria('/', entero(6), menos(1))).salida).toEqual(['-6']);
  });

  it('de sin signo a int, lo que cabe pasa igual; lo que no, lo decide el compilador en C y la norma en C++', () => {
    expect(imprime(convertir('int', sinSigno(2147483647)))).toMatchObject({
      salida: ['2147483647'],
      notas: [],
    });
    expect(imprime(convertir('int', sinSigno(2147483648))).salida).toEqual(['-2147483648']);
    const enCpp = correr(soloMain('cpp', imprimir(convertir('int', sinSigno(4294967295)))));
    expect(enCpp).toMatchObject({ salida: ['-1'], notas: [] });
  });

  it('el valor toma el tipo de quien lo guarda, lo recibe o lo devuelve', () => {
    const pasa = programa('c', [
      funcion('conSigno', 'int', [], [devolver(sinSigno(4294967295))]),
      funcion('sinSigno', 'unsigned', [], [devolver(menos(1))]),
      funcion(
        'main',
        'int',
        [],
        [
          declarar('x', 'int', sinSigno(4294967294)),
          declarar('u', 'unsigned', menos(3)),
          imprimir(nombre('x')),
          imprimir(nombre('u'), 'unsigned'),
          asignar('x', llamar('conSigno')),
          imprimir(nombre('x')),
          imprimir(llamar('sinSigno'), 'unsigned'),
        ],
      ),
    ]);
    expect(correr(pasa).salida).toEqual(['-2', '4294967293', '-1', '4294967295']);
  });
});

describe('lo que pasa antes de main', () => {
  it('en C++, una global que se calcula empieza a vivir cuando acaba de calcularse', () => {
    const final = correr(
      programa('cpp', [
        global('g', 'int*', reservar(entero(5))),
        global('n', 'int', contenido(direccion('n'))),
        funcion('main', 'int', [], [imprimir(nombre('n'))]),
      ]),
    );
    expect(final.salida).toEqual(['0']);
    expect(final.objetos.slice(0, 2).map(({ vida }) => vida?.desde)).toEqual([0, 0]);
    expect(final.notas).toEqual([{ paso: 0, nota: 'lectura-durante-su-inicializacion', objeto: 2 }]);
  });

  it('si la cuenta no tiene sentido, no se llega a entrar', () => {
    const final = correr(
      programa('cpp', [
        global('cerca', 'int', entero(0)),
        global('g', 'int', binaria('/', entero(1), nombre('cerca'))),
        funcion('main', 'int', [], [imprimir(nombre('g'))]),
      ]),
    );
    expect(final.final).toEqual({
      clase: 'indefinido',
      paso: 0,
      motivo: 'division-por-cero',
      objeto: null,
      sentencia: 'archivo',
    });
    expect(final.columnas).toHaveLength(1);
  });
});

function bytes16(): Sentencia {
  return { clase: 'declaracion', declaracion: { clase: 'bytes', nombre: 'a', cuantos: 16 } };
}
