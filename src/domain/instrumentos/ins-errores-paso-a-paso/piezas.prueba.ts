/**
 * Lo que dice cada pieza en cada paso. Se pregunta a `piezasDe` y no al motor, que recuerda las de los
 * programas que ya ha ejecutado.
 */
import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { ENTORNO, escena } from './escenas.ts';
import { ejecutar } from './maquina.ts';
import { piezasDe } from './piezas.ts';
import { apuntar, copiar, imprimir, liberar, pedir } from './programa.ts';
import type { Programa } from './programa.ts';

const todas = (programa: Programa, hechas: number): ReadonlyMap<string, PiezaViva> =>
  piezasDe(programa, ejecutar(programa, ENTORNO), hechas);

function pieza(programa: Programa, hechas: number, id: string): PiezaViva {
  const hallada = todas(programa, hechas).get(id);
  if (hallada === undefined) throw new Error(`no existe ${id}`);
  return hallada;
}
const valor = (programa: Programa, hechas: number, id: string): string => pieza(programa, hechas, id).valor;
const explica = (programa: Programa, hechas: number, id: string): string =>
  pieza(programa, hechas, id).explicacion;

/** Las piezas que tienen dentro otras, con sus nombres. */
const partes = (programa: Programa, hechas: number): Readonly<Record<string, readonly string[]>> =>
  Object.fromEntries(
    [...todas(programa, hechas).values()]
      .filter((una) => una.partes.length > 0)
      .map((una) => [una.id, una.partes]),
  );

const APODO = escena('el-apodo').programa;
const SALDO = escena('saldo-ajeno').programa;
const CAMARA = escena('otro-dueno').programa;
const DOS_VECES = escena('dos-veces').programa;
/** Dos bloques libres en la misma lista, y una escritura que rompe el enlace del primero. */
const DOS_LIBRES: Programa = [pedir('a', 24), pedir('b', 24), liberar('a'), liberar('b'), copiar('b', 'ups')];
const conPalabras = (bloque: string): readonly string[] =>
  ['cabecera', '0', '8', '16'].map((palabra) => `${bloque}/${palabra}`);

describe('qué piezas hay', () => {
  it('antes de empezar, el programa y tres sitios vacíos', () => {
    expect(partes(APODO, 0)).toEqual({ programa: APODO.map((_, i) => `programa/linea-${String(i + 1)}`) });
    const deFuera = ['programa', 'punteros', 'objetos', 'monton'];
    expect([...todas(APODO, 0).keys()].filter((id) => !id.includes('/'))).toEqual(deFuera);
    expect(deFuera.map((id) => valor(APODO, 0, id))).toEqual([
      '0 de 6 líneas',
      'ninguno',
      'ninguno',
      '0 bytes',
    ]);
  });

  it('con dos bloques libres están también las listas y la cima', () => {
    expect(partes(DOS_LIBRES, 4)).toEqual({
      programa: [1, 2, 3, 4, 5].map((linea) => `programa/linea-${String(linea)}`),
      punteros: ['puntero-a', 'puntero-b'],
      objetos: ['objeto-1', 'objeto-2'],
      monton: ['bloque-10', 'bloque-30', 'tabla-de-listas', 'lista-32', 'cima'],
      'bloque-10': conPalabras('bloque-10'),
      'bloque-30': conPalabras('bloque-30'),
    });
  });

  it('la tabla de las listas aparece con el primer free', () => {
    expect(todas(DOS_LIBRES, 2).has('tabla-de-listas')).toBe(false);
    expect(todas(DOS_LIBRES, 3).has('tabla-de-listas')).toBe(true);
  });

  it('los bloques van por dirección, y no por el orden en que se pidieron', () => {
    // `aviso` se pide el último y recibe, por la lista equivocada, un sitio que cae delante del de `saldo`.
    const pedidos = todas(SALDO, 7);
    expect(pedidos.get('monton')?.partes.slice(0, 3)).toEqual(['bloque-10', 'bloque-30', 'bloque-50']);
    expect(pedidos.get('bloque-30')?.valor).toBe('de `aviso`');
  });

  it.each([
    ['el-apodo', APODO],
    ['saldo-ajeno', SALDO],
    ['otro-dueno', CAMARA],
    ['dos-veces', DOS_VECES],
  ])('en %s, cada pieza cuelga de la que la tiene entre sus partes', (_, programa) => {
    const vivas = todas(programa, 4);
    for (const { id, padre, partes: suyas } of vivas.values()) {
      for (const parte of suyas) expect(vivas.get(parte)?.padre, parte).toBe(id);
      if (padre !== null) expect(vivas.get(padre)?.partes, id).toContain(id);
    }
  });

  it('no hay ninguna en un paso que no existe', () => {
    expect(todas(APODO, 99).size).toBe(0);
  });
});

describe('el programa', () => {
  const lineas = (programa: Programa, hechas: number): readonly string[] =>
    programa.map((_, i) => valor(programa, hechas, `programa/linea-${String(i + 1)}`));

  it('distingue la siguiente de las que faltan', () => {
    const pendientes = (cuantas: number): readonly string[] =>
      Array.from({ length: cuantas }, () => 'pendiente');
    expect(lineas(APODO, 0)).toEqual(['la siguiente', ...pendientes(5)]);
    expect(lineas(APODO, 2)).toEqual(['hecha', 'hecha', 'la siguiente', ...pendientes(3)]);
  });

  it('señala la línea del error y la línea en la que se para, que son dos', () => {
    expect(lineas(APODO, 5)).toEqual([
      'hecha',
      'hecha',
      'hecha, con una falta',
      'hecha',
      'aquí se para',
      'pendiente',
    ]);
    expect(pieza(APODO, 5, 'programa/linea-3')).toEqual({
      id: 'programa/linea-3',
      padre: 'programa',
      nombre: 'Línea 3',
      valor: 'hecha, con una falta',
      explicacion: 'Dice `strcpy(apodo, "Reina de los Siete Mares");`. Aquí hay un error.',
      partes: [],
      relaciones: [],
    });
    expect(explica(APODO, 5, 'programa/linea-5')).toBe('Dice `free(lema);`.');
  });

  it('no avisa del error antes de llegar a él', () => {
    expect(explica(APODO, 2, 'programa')).toBe(
      'Una instrucción por línea, de arriba abajo. De momento no hay ningún error.',
    );
    expect(explica(APODO, 2, 'programa/linea-3')).not.toContain('error');
    expect(pieza(APODO, 3, 'programa')).toMatchObject({
      nombre: 'El programa',
      valor: '3 de 6 líneas',
      explicacion: 'Ya ha cometido un error. Lo que haga desde ahí no lo garantiza nadie.',
      categoria: 'norma',
    });
  });
});

describe('la cuenta de C', () => {
  it('un puntero lleva a su bloque y necesita a su objeto', () => {
    expect(pieza(CAMARA, 4, 'puntero-seguida')).toEqual({
      id: 'puntero-seguida',
      padre: 'punteros',
      nombre: 'El puntero `seguida`',
      valor: '0x10',
      explicacion:
        'Guarda una dirección, contada desde el principio del montón. El objeto del que salió existe.',
      partes: [],
      relaciones: [
        { tipo: 'apunta', hacia: 'bloque-10', explicacion: 'La dirección que guarda es la de este bloque.' },
        {
          tipo: 'necesita',
          hacia: 'objeto-1',
          explicacion: 'Solo se puede usar mientras exista este objeto.',
        },
      ],
    });
  });

  it('cuando su objeto termina, el puntero guarda lo mismo y ya es colgante', () => {
    expect(pieza(CAMARA, 6, 'puntero-seguida')).toMatchObject({
      valor: '0x10',
      explicacion:
        'Guarda la dirección de un objeto que ya ha terminado. Es un puntero colgante, y en el número no se nota.',
    });
    expect(explica(CAMARA, 6, 'puntero-ocho')).toMatch(/salió existe\.$/u);
    expect(pieza(CAMARA, 6, 'punteros')).toMatchObject({
      nombre: 'Los punteros',
      valor: '3',
      explicacion: 'Las variables del programa que guardan direcciones.',
    });
  });

  it('un puntero copiado y su original llevan al mismo bloque', () => {
    const programa = [pedir('a', 24), apuntar('b', 'a')];
    const llevan = ['puntero-a', 'puntero-b'].map((id) => pieza(programa, 2, id).relaciones[0]?.hacia);
    expect(llevan).toEqual(['bloque-10', 'bloque-10']);
  });

  it('dos variables que solo cambian en una mayúscula son dos piezas', () => {
    const programa = [pedir('a', 8), pedir('A', 8), pedir('mi_a2', 8)];
    expect(pieza(programa, 3, 'punteros').partes).toEqual(['puntero-a', 'puntero--65', 'puntero-mi-95a2']);
    expect(pieza(programa, 3, 'puntero--65').nombre).toBe('El puntero `A`');
  });

  it('un objeto dice cuántos de sus bytes ha escrito el programa', () => {
    const programa = [pedir('a', 24), copiar('a', 'hola'), copiar('a', 'x'.repeat(23)), liberar('a')];
    expect([1, 2, 3, 4].map((hechas) => explica(programa, hechas, 'objeto-1'))).toEqual([
      'Mide 24 bytes. El programa no ha escrito nada en él.',
      'Mide 24 bytes. El programa ha escrito 5 de ellos.',
      'Mide 24 bytes. El programa lo ha escrito entero.',
      'Lo terminó `free`. Usarlo desde entonces es un error, aunque sus bytes sigan ahí.',
    ]);
    expect(pieza(programa, 2, 'objeto-1')).toMatchObject({
      nombre: 'El objeto que pidió `a` en la línea 1',
      valor: 'vivo',
      cifras: [
        { nombre: 'Bytes pedidos', valor: '24' },
        { nombre: 'Bytes escritos', valor: '5' },
      ],
      relaciones: [{ tipo: 'necesita', hacia: 'bloque-10', explicacion: 'Vive en este bloque.' }],
    });
    expect(pieza(programa, 4, 'objeto-1')).toMatchObject({
      valor: 'terminado en la línea 4',
      relaciones: [{ tipo: 'necesita', hacia: 'bloque-10', explicacion: 'Vivió en él.' }],
    });
  });

  it('dice cuántos objetos viven de todos los que ha habido', () => {
    expect([1, 2, 3, 4].map((hechas) => valor(DOS_LIBRES, hechas, 'objetos'))).toEqual([
      '1 vivo de 1',
      '2 vivos de 2',
      '1 vivo de 2',
      '0 vivos de 2',
    ]);
    expect(pieza(DOS_LIBRES, 1, 'objetos')).toMatchObject({
      nombre: 'Los objetos según C',
      explicacion:
        'Cada `malloc` crea uno y cada `free` termina uno. Esta cuenta no está escrita en la memoria, la llevan las reglas del lenguaje.',
    });
  });

  it('los números largos van separados de tres en tres, y un byte es un byte', () => {
    const deBytes = (bytes: number): string =>
      explica([pedir('a', bytes)], 1, 'objeto-1').split('. ')[0] ?? '';
    expect([1, 1234, 12_345, 123_456].map(deBytes)).toEqual([
      'Mide 1 byte',
      'Mide 1234 bytes',
      'Mide 12\u202f345 bytes',
      'Mide 123\u202f456 bytes',
    ]);
  });
});

describe('la cuenta de glibc', () => {
  it('una cabecera sana dice lo que mide su bloque', () => {
    expect(pieza(APODO, 2, 'bloque-30/cabecera')).toEqual({
      id: 'bloque-30/cabecera',
      padre: 'bloque-30',
      nombre: 'La cabecera de 0x30',
      valor: '`0x21`',
      explicacion:
        'En ella lee glibc que el bloque mide 32 bytes y que el de antes está ocupado. Es lo que escribió al crearlo.',
      partes: [],
      relaciones: [
        { tipo: 'describe', hacia: 'bloque-30', explicacion: 'Dice cuánto mide, y `free` se lo cree.' },
      ],
    });
  });

  it('una pisada dice otra cosa, y cada letra enciende sus marcas', () => {
    const con = (letras: string): PiezaViva =>
      pieza(APODO.with(2, copiar('apodo', letras)), 3, 'bloque-30/cabecera');
    expect(con('Reina de los Siete Mares')).toMatchObject({
      valor: '`0x0`',
      explicacion:
        'En ella lee glibc que el bloque mide 0 bytes. La han pisado, porque en realidad mide 32 bytes.',
    });
    expect(con('Reinas de los Siete Mares')).toMatchObject({
      valor: '`0x73`',
      explicacion:
        'En ella lee glibc que el bloque mide 112 bytes, que el de antes está ocupado y que se pidió con `mmap`. La han pisado, porque en realidad mide 32 bytes.',
    });
    expect(con('d'.repeat(25)).explicacion).toBe(
      'En ella lee glibc que el bloque mide 96 bytes y que es de otra arena. La han pisado, porque en realidad mide 32 bytes.',
    );
    // Con la admiración caen fuera 21 00, los mismos dos bytes que había.
    expect(con('Reina de los Siete Mares!').explicacion).toMatch(/Es lo que escribió al crearlo\.$/u);
  });

  it('cada ocho bytes dicen lo que valen, sus letras y quién los escribió', () => {
    expect(pieza(DOS_VECES, 4, 'bloque-10/0')).toEqual({
      id: 'bloque-10/0',
      padre: 'bloque-10',
      nombre: 'Bytes 0 a 7 de 0x10',
      valor: '`61 62 72 61 63 61 64 61`',
      explicacion: 'En letras, `abracada`. Lo ha escrito la línea 4.',
      partes: [],
      relaciones: [],
    });
    expect(pieza(DOS_VECES, 1, 'bloque-10/16')).toMatchObject({
      nombre: 'Bytes 16 a 23 de 0x10',
      valor: '`00 00 00 00 00 00 00 00`',
      explicacion: 'En letras, `········`. Nadie ha escrito aquí. Linux entrega la memoria a cero.',
    });
  });

  it('lo que hay en un bloque libre es de glibc: el enlace mezclado y su clave', () => {
    // 0x555555559030 >> 12, mezclado con 0x555555559010, que es la dirección del bloque siguiente.
    expect(pieza(DOS_LIBRES, 4, 'bloque-30/0')).toMatchObject({
      valor: '`49 c5 00 00 50 55 00 00`',
      explicacion: 'En letras, `I···PU··`. Lo ha escrito glibc.',
    });
    expect(valor(DOS_LIBRES, 4, 'bloque-30/8')).toBe('`1c fa 3b d1 2e b5 6b 17`');
    expect(explica(DOS_LIBRES, 5, 'bloque-30/0')).toBe(
      'En letras, `ups·PU··`. Lo han escrito glibc y la línea 5.',
    );
  });

  it('si han escrito varias líneas, las nombra por orden', () => {
    const programa = [
      pedir('a', 24),
      copiar('a', 'abracadabra'),
      copiar('a', 'hola'),
      copiar('a', 'x'),
      imprimir('a'),
    ];
    expect(explica(programa, 4, 'bloque-10/0')).toBe(
      'En letras, `x·la·ada`. Lo han escrito la línea 2, la línea 3 y la línea 4.',
    );
  });

  it('en letras solo salen las que se ven, y nunca un acento grave', () => {
    const letras = (texto: string): string =>
      explica([pedir('a', 24), copiar('a', texto)], 2, 'bloque-10/0').slice(
        0,
        'En letras, `········`'.length,
      );
    expect(letras('él `no`')).toBe('En letras, `··l··no·`');
    expect(letras('!~\u007f z')).toBe('En letras, `!~··z···`');
  });

  it('un bloque dice de quién es y quién lo ha tenido', () => {
    expect(pieza(CAMARA, 7, 'bloque-10')).toMatchObject({
      nombre: 'El bloque de 0x10',
      valor: 'de `ocho`',
      explicacion:
        'Mide 32 bytes, ocho de cabecera y 24 para quien lo pide. Lo han tenido, por orden, `siete` y `ocho`.',
      relaciones: [],
    });
    expect(valor(CAMARA, 5, 'bloque-10')).toBe('libre');
    expect(explica(CAMARA, 1, 'bloque-10')).toMatch(/Solo lo ha tenido `siete`\.$/u);
    expect(valor(DOS_VECES, 6, 'bloque-10')).toBe('de `clave` y `chiste`');
    expect(explica(DOS_VECES, 6, 'bloque-10')).toMatch(/por orden, `nota`, `clave` y `chiste`\.$/u);
  });

  it('mientras está libre espera en su lista, y solo en la suya', () => {
    const programa = [pedir('a', 24), pedir('b', 40), liberar('a'), liberar('b')];
    expect(pieza(programa, 4, 'bloque-10').relaciones).toEqual([
      { tipo: 'espera', hacia: 'lista-32', explicacion: 'Está en ella hasta que alguien pida ese tamaño.' },
    ]);
    expect(pieza(programa, 4, 'bloque-30').relaciones).toMatchObject([{ hacia: 'lista-48' }]);
    expect(pieza(programa, 4, 'tabla-de-listas')).toMatchObject({
      nombre: 'La tabla de las listas',
      valor: '768 bytes',
      explicacion:
        'La guarda glibc en un bloque del propio montón, que pidió con el primer `free`. Hay una lista por cada tamaño.',
      relaciones: [
        { tipo: 'posee', hacia: 'lista-32', explicacion: 'Guarda la dirección del primero.' },
        { tipo: 'posee', hacia: 'lista-48', explicacion: 'Guarda la dirección del primero.' },
      ],
    });
  });

  it('una lista dice por orden qué bloques hay', () => {
    expect(pieza(DOS_LIBRES, 4, 'lista-32')).toEqual({
      id: 'lista-32',
      padre: 'monton',
      nombre: 'La lista de los bloques de 32 bytes',
      valor: '0x30 → 0x10',
      explicacion:
        'El primero es el que `malloc` entregará antes. Cada bloque libre guarda dentro la dirección del siguiente.',
      partes: [],
      relaciones: [
        { tipo: 'apunta', hacia: 'bloque-30', explicacion: 'Este bloque está en ella.' },
        { tipo: 'apunta', hacia: 'bloque-10', explicacion: 'Este bloque está en ella.' },
      ],
    });
  });

  it('si alguien pisa el enlace, el camino se corta y lo dice', () => {
    expect(pieza(DOS_LIBRES, 5, 'lista-32')).toMatchObject({
      valor: '0x30 → ?',
      explicacion:
        'El último enlace no lleva a otro bloque libre. Alguien ha escrito en un bloque ya liberado, o lo ha liberado dos veces.',
      relaciones: [{ hacia: 'bloque-30' }],
    });
    expect(pieza(DOS_LIBRES, 5, 'bloque-10').relaciones).toEqual([]);
  });

  it('la cima encoge con cada bloque nuevo, y el montón mide lo que pidió al sistema', () => {
    expect([1, 2, 3].map((hechas) => valor(DOS_LIBRES, hechas, 'cima'))).toEqual([
      '135\u202f136 bytes',
      '135\u202f104 bytes',
      '134\u202f336 bytes',
    ]);
    expect(pieza(DOS_LIBRES, 1, 'cima')).toMatchObject({
      padre: 'monton',
      nombre: 'La cima',
      explicacion: 'Lo que glibc cree que queda sin repartir. De aquí se cortan los bloques nuevos.',
    });
    expect(pieza(DOS_LIBRES, 1, 'monton')).toMatchObject({
      nombre: 'El montón según glibc',
      valor: '135\u202f168 bytes',
      explicacion:
        'La memoria que glibc ha pedido al sistema y reparte en bloques. De los objetos de C no sabe nada.',
      categoria: 'implementacion',
    });
  });
});
