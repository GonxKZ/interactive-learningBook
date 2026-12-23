import { describe, expect, test } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escalonesDe, iniciar, reducir, siguiente } from './camino.ts';
import type { Estado } from './camino.ts';
import { examinar, letra, nombresDelInodo, piezas } from './piezas.ts';

const pasos = (estado: Estado, cuantos: number): Estado => {
  let actual = estado;
  for (let i = 0; i < cuantos; i += 1) {
    const accion = siguiente(actual);
    if (accion === null) return actual;
    actual = reducir(actual, accion).estado;
  }
  return actual;
};

const sencillo = iniciar({ disco: 'sencillo', ruta: '/apuntes/nota.txt' });
const conEnlaces = iniciar({ disco: 'con-enlaces', ruta: '/hoy' });

function pieza(estado: Estado, id: string): PiezaViva {
  const encontrada = examinar(estado, id);
  if (encontrada === null) throw new Error(`no existe ${id}`);
  return encontrada;
}

/** Lee un bloque, lo necesite el núcleo o no, y lo deja abierto. */
const abrir = (estado: Estado, bloque: number): Estado => reducir(estado, { tipo: 'leer', bloque }).estado;

describe('las piezas de primer nivel', () => {
  test('son el núcleo, el camino y los 64 bloques', () => {
    expect(piezas()).toHaveLength(66);
    expect(piezas().slice(0, 4)).toEqual(['nucleo', 'camino', 'bloque-0', 'bloque-1']);
    expect(piezas().at(-1)).toBe('bloque-63');
  });
});

describe('el núcleo dice qué busca', () => {
  test.each([
    [0, 'Necesita el superbloque'],
    [1, 'Necesita el descriptor del grupo'],
    [2, 'Necesita el inodo 2'],
    [3, 'Busca «apuntes» en el bloque 6'],
    [4, 'Necesita el inodo 12'],
    [5, 'Busca «nota.txt» en el bloque 11'],
    [7, 'Necesita el bloque 12, con los datos'],
    [8, 'Ha llegado a «h», en el byte 49\u202F152'],
  ])('tras %i pasos', (cuantos, valor) => {
    expect(pieza(pasos(sencillo, cuantos), 'nucleo').valor).toBe(valor);
  });

  test('y cómo ha acabado si no lo encuentra', () => {
    const falta = pasos(iniciar({ disco: 'sencillo', ruta: '/x' }), 20);
    expect(pieza(falta, 'nucleo').valor).toBe('No hay ningún «x» en «/»');
    const dentro = pasos(iniciar({ disco: 'sencillo', ruta: '/apuntes/nota.txt/x' }), 20);
    expect(pieza(dentro, 'nucleo').valor).toBe('«nota.txt» no es un directorio');
  });

  test('el salto de línea se nombra y no se imprime', () => {
    const raiz = pasos(iniciar({ disco: 'sencillo', ruta: '/' }), 20);
    expect(pieza(raiz, 'nucleo').valor).toBe('Ha llegado al byte 2, en la posición 24\u202F576');
  });

  test('cuenta las lecturas', () => {
    expect(pieza(pasos(sencillo, 8), 'nucleo').cifras).toEqual([
      { nombre: 'lecturas del disco', valor: '6', categoria: 'observacion' },
      { nombre: 'bloques en la memoria', valor: '6', categoria: 'observacion' },
    ]);
  });

  test('apunta al bloque que necesita', () => {
    expect(pieza(sencillo, 'nucleo').relaciones).toEqual([
      expect.objectContaining({ tipo: 'necesita', hacia: 'bloque-0' }),
    ]);
    expect(pieza(pasos(sencillo, 8), 'nucleo').relaciones).toEqual([]);
  });
});

describe('el camino', () => {
  const enFilas = (estado: Estado): readonly string[] =>
    pieza(estado, 'camino').partes.map((id) => {
      const { nombre, valor } = pieza(estado, id);
      return `${nombre}: ${valor}. ${pieza(estado, `${id}/contenido`).valor}`;
    });

  test.each([
    [
      0,
      [
        'La raíz: Inodo 2. Por mirar',
        'El nombre «apuntes» de la ruta: Por buscar. Por mirar',
        'El nombre «nota.txt» de la ruta: Por buscar. Por mirar',
      ],
    ],
    [
      3,
      [
        'La raíz: Inodo 2. Bloque 6',
        'El nombre «apuntes» de la ruta: Por buscar. Por mirar',
        'El nombre «nota.txt» de la ruta: Por buscar. Por mirar',
      ],
    ],
    [
      4,
      [
        'La raíz: Inodo 2. Bloque 6',
        'El nombre «apuntes» de la ruta: Inodo 12. Por mirar',
        'El nombre «nota.txt» de la ruta: Por buscar. Por mirar',
      ],
    ],
    [
      6,
      [
        'La raíz: Inodo 2. Bloque 6',
        'El nombre «apuntes» de la ruta: Inodo 12. Bloque 11',
        'El nombre «nota.txt» de la ruta: Inodo 13. Por mirar',
      ],
    ],
    [
      8,
      [
        'La raíz: Inodo 2. Bloque 6',
        'El nombre «apuntes» de la ruta: Inodo 12. Bloque 11',
        'El nombre «nota.txt» de la ruta: Inodo 13. Bloque 12',
      ],
    ],
  ])('tras %i pasos', (cuantos, filas) => {
    expect(enFilas(pasos(sencillo, cuantos))).toEqual(filas);
  });

  test('un enlace simbólico mete en medio los nombres de su ruta', () => {
    expect(enFilas(pasos(conEnlaces, 5))).toEqual([
      'La raíz: Inodo 2. Bloque 6',
      'El nombre «hoy» de la ruta: Inodo 15. La ruta apuntes/nota.txt',
      'La raíz: Inodo 2. Por mirar',
      'El nombre «apuntes» de la ruta: Por buscar. Por mirar',
      'El nombre «nota.txt» de la ruta: Por buscar. Por mirar',
    ]);
    expect(pieza(pasos(conEnlaces, 5), 'camino/1/contenido').relaciones).toEqual([
      {
        tipo: 'apunta',
        hacia: 'camino/2',
        explicacion: 'La ruta se sigue desde el directorio en el que está el enlace.',
      },
    ]);
  });

  test('dice qué nombre no está y cuál no es un directorio', () => {
    const falta = pasos(iniciar({ disco: 'sencillo', ruta: '/apuntes/carta.txt/x' }), 40);
    expect(enFilas(falta).slice(1)).toEqual([
      'El nombre «apuntes» de la ruta: Inodo 12. Bloque 11',
      'El nombre «carta.txt» de la ruta: No está. Por mirar',
      'El nombre «x» de la ruta: Por buscar. Por mirar',
    ]);
    const dentro = pasos(iniciar({ disco: 'sencillo', ruta: '/apuntes/nota.txt/x' }), 40);
    expect(enFilas(dentro).slice(2)).toEqual([
      'El nombre «nota.txt» de la ruta: Inodo 13. No es un directorio',
      'El nombre «x» de la ruta: Por buscar. Por mirar',
    ]);
  });

  test('va diciendo en qué bloque de un directorio grande está mirando', () => {
    let estado = pasos(iniciar({ disco: 'sencillo', ruta: '/lost+found/x' }), 5);
    const bloques: (string | undefined)[] = [];
    while (siguiente(estado) !== null) {
      estado = pasos(estado, 1);
      bloques.push(pieza(estado, 'camino/1/contenido').valor);
    }
    expect(bloques).toEqual(['Bloque 8', 'Bloque 9', 'Bloque 10', 'Bloque 10']);
  });

  test('cada nombre lleva a su contenido, a su inodo y al nombre siguiente', () => {
    const hacia = (estado: Estado, id: string): readonly string[] =>
      pieza(estado, id).relaciones.map((relacion) => relacion.hacia);
    // Sin el descriptor no se sabe dónde está la tabla de inodos.
    expect(hacia(pasos(sencillo, 1), 'camino/0')).toEqual(['camino/0/contenido']);
    expect(hacia(pasos(sencillo, 2), 'camino/0')).toEqual(['camino/0/contenido', 'bloque-4']);
    expect(hacia(pasos(sencillo, 8), 'camino/0/contenido')).toEqual(['bloque-6', 'camino/1']);
    expect(hacia(pasos(sencillo, 8), 'camino/2/contenido')).toEqual(['bloque-12']);
    expect(pieza(sencillo, 'camino')).toMatchObject({ padre: null, valor: '/apuntes/nota.txt' });
    expect(escalonesDe(iniciar({ disco: 'sencillo', ruta: '/' }))).toHaveLength(1);
  });
});

describe('cada bloque', () => {
  test('dice dónde está, y si está abierto', () => {
    expect(pieza(sencillo, 'bloque-0').valor).toBe('En el disco');
    expect(pieza(pasos(sencillo, 1), 'bloque-0').valor).toBe('Abierto, en la memoria');
    expect(pieza(pasos(sencillo, 2), 'bloque-0').valor).toBe('En la memoria');
  });

  test('sin leerlo no se sabe qué es', () => {
    expect(pieza(sencillo, 'bloque-12')).toEqual({
      id: 'bloque-12',
      padre: null,
      nombre: 'Bloque 12',
      valor: 'En el disco',
      explicacion: 'Todavía no se ha leído, y desde fuera es igual que los demás.',
      cifras: [{ nombre: 'empieza en el byte', valor: '49\u202F152', categoria: 'observacion' }],
      partes: [],
      relaciones: [],
    });
  });

  test('solo se ve lo que hay dentro del que está abierto', () => {
    const dos = abrir(abrir(sencillo, 6), 11);
    expect(pieza(dos, 'bloque-6')).toMatchObject({ nombre: 'Directorio raíz', partes: [] });
    expect(examinar(dos, 'bloque-6/entrada-24')).toBeNull();
    expect(pieza(dos, 'bloque-11/entrada-24').valor).toBe('Inodo 13');
    const otraVez = abrir(dos, 6);
    expect(pieza(otraVez, 'bloque-6').partes).toHaveLength(4);
    expect(examinar(otraVez, 'bloque-11/entrada-24')).toBeNull();
    const vacia = reducir(otraVez, { tipo: 'olvidar' }).estado;
    expect(pieza(vacia, 'bloque-6')).toMatchObject({ nombre: 'Bloque 6', partes: [] });
  });

  test.each([
    [0, 'El superbloque', 5],
    [1, 'El descriptor del grupo', 3],
    [2, 'El mapa de bloques', 0],
    [3, 'El mapa de inodos', 0],
    [4, 'Inodos del 1 al 16', 16],
    [5, 'Inodos del 17 al 32', 16],
    [6, 'Directorio raíz', 4],
    [7, 'Directorio lost+found', 2],
    [8, 'Directorio lost+found', 0],
    [11, 'Directorio apuntes', 4],
    [12, 'Datos de nota.txt', 0],
    [25, 'Punteros de numeros.txt', 5],
    [30, 'Datos de numeros.txt', 0],
    [31, 'Libre', 0],
  ])('el bloque %i es «%s»', (bloque, nombre, partes) => {
    const viva = pieza(abrir(sencillo, bloque), `bloque-${bloque}`);
    expect(viva.nombre).toBe(nombre);
    expect(viva.partes).toHaveLength(partes);
    expect(viva.padre).toBeNull();
  });

  test('enseña el principio de lo que contiene', () => {
    expect(pieza(abrir(sencillo, 12), 'bloque-12').cifras).toContainEqual(
      expect.objectContaining({ nombre: 'primeros bytes', valor: 'hola↵' }),
    );
    expect(pieza(abrir(sencillo, 13), 'bloque-13').cifras).toContainEqual(
      expect.objectContaining({ nombre: 'primeros bytes', valor: '1↵2↵3↵4↵5↵6↵7↵8↵' }),
    );
    expect(pieza(abrir(sencillo, 13), 'bloque-13').cifras).toContainEqual(
      expect.objectContaining({ nombre: 'empieza en el byte', valor: '53\u202F248' }),
    );
  });
});

describe('dentro de los bloques', () => {
  const enFilas = (estado: Estado, id: string): readonly string[] =>
    pieza(estado, id).partes.map((parte) => {
      const { nombre, valor } = pieza(estado, parte);
      return `${nombre}: ${valor}`;
    });

  test('están los datos que da dumpe2fs de cada zona', () => {
    expect(enFilas(abrir(sencillo, 0), 'bloque-0')).toEqual([
      'La firma: 0xEF53',
      'Bytes por bloque: 4096',
      'Bytes por inodo: 256',
      'Bloques libres: 33 de 64',
      'Inodos libres: 18 de 32',
    ]);
    expect(enFilas(abrir(sencillo, 1), 'bloque-1')).toEqual([
      'Dónde está el mapa de bloques: Bloque 2',
      'Dónde está el mapa de inodos: Bloque 3',
      'Dónde empieza la tabla de inodos: Bloque 4',
    ]);
    expect(pieza(abrir(sencillo, 2), 'bloque-2').explicacion).toContain('Aquí hay 31 a uno y 33 a cero.');
    expect(pieza(abrir(sencillo, 3), 'bloque-3').explicacion).toContain('Aquí hay 14 a uno y 18 a cero.');
  });

  test('están los campos de un inodo, con sus punteros', () => {
    expect(enFilas(abrir(sencillo, 4), 'inodo-13')).toEqual([
      'Tipo y permisos: Archivo, permisos 0644',
      'Tamaño: 5 bytes',
      'Cuántos nombres tiene: 1',
      'Última modificación: 1\u202F700\u202F000\u202F000 segundos desde 1970',
      'Puntero directo 0: Bloque 12',
    ]);
    expect(enFilas(abrir(sencillo, 4), 'inodo-14').slice(-2)).toEqual([
      'Puntero directo 11: Bloque 24',
      'Puntero indirecto: Bloque 25',
    ]);
    expect(enFilas(abrir(conEnlaces, 4), 'inodo-15').at(-1)).toBe('La ruta a la que lleva: apuntes/nota.txt');
    expect(enFilas(abrir(sencillo, 25), 'bloque-25')).toEqual([
      'Puntero al trozo 12: Bloque 26',
      'Puntero al trozo 13: Bloque 27',
      'Puntero al trozo 14: Bloque 28',
      'Puntero al trozo 15: Bloque 29',
      'Puntero al trozo 16: Bloque 30',
    ]);
    expect(enFilas(abrir(sencillo, 11), 'bloque-11')).toEqual([
      'Entrada `.` de apuntes: Inodo 12',
      'Entrada `..` de apuntes: Inodo 2',
      'Entrada `nota.txt` de apuntes: Inodo 13',
      'Entrada `numeros.txt` de apuntes: Inodo 14',
    ]);
  });

  test('un inodo dice en qué byte del disco empieza', () => {
    expect(pieza(abrir(sencillo, 4), 'inodo-13').cifras).toEqual([
      { nombre: 'empieza en el byte', valor: '19\u202F456', categoria: 'observacion' },
    ]);
  });

  test('un archivo con dos nombres enseña los dos', () => {
    expect(nombresDelInodo('con-enlaces', 13)).toBe('idea.txt y nota.txt');
    expect(nombresDelInodo('sencillo', 2)).toBe('raíz');
    expect(nombresDelInodo('sencillo', 12)).toBe('apuntes');
  });

  test('el superbloque dice cuánto mide un inodo', () => {
    expect(pieza(abrir(sencillo, 0), 'bloque-0/bytes-por-inodo')).toMatchObject({
      padre: 'bloque-0',
      valor: '256',
    });
    expect(pieza(abrir(sencillo, 0), 'bloque-0/firma').valor).toBe('0xEF53');
  });

  test('el descriptor apunta a los mapas y a la tabla', () => {
    expect(pieza(abrir(sencillo, 1), 'bloque-1/tabla-de-inodos')).toMatchObject({
      valor: 'Bloque 4',
      relaciones: [expect.objectContaining({ tipo: 'apunta', hacia: 'bloque-4' })],
    });
  });

  test('un inodo está en su bloque y se compone de sus campos', () => {
    const inodo = pieza(abrir(sencillo, 4), 'inodo-13');
    expect(inodo).toMatchObject({
      padre: 'bloque-4',
      nombre: 'Inodo 13',
      valor: 'Archivo de 5 bytes',
      termino: 'inodo',
    });
    expect(inodo.partes).toEqual([
      'inodo-13/tipo',
      'inodo-13/tamano',
      'inodo-13/nombres',
      'inodo-13/fecha',
      'inodo-13/puntero-0',
    ]);
    expect(pieza(abrir(sencillo, 4), 'inodo-13/puntero-0')).toMatchObject({
      padre: 'inodo-13',
      valor: 'Bloque 12',
      relaciones: [expect.objectContaining({ tipo: 'apunta', hacia: 'bloque-12' })],
    });
    expect(pieza(abrir(sencillo, 4), 'inodo-13/tipo').valor).toBe('Archivo, permisos 0644');
    expect(pieza(abrir(sencillo, 4), 'inodo-13/nombres').valor).toBe('1');
    expect(pieza(abrir(conEnlaces, 4), 'inodo-13/nombres').valor).toBe('2');
    expect(pieza(abrir(sencillo, 4), 'inodo-13/fecha').valor).toBe(
      '1\u202F700\u202F000\u202F000 segundos desde 1970',
    );
  });

  test('un inodo libre no tiene partes', () => {
    expect(pieza(abrir(sencillo, 5), 'inodo-20')).toMatchObject({
      padre: 'bloque-5',
      valor: 'Libre',
      partes: [],
    });
  });

  test('los inodos reservados que nadie usa se distinguen de los libres', () => {
    expect(pieza(abrir(sencillo, 4), 'inodo-1').valor).toBe('Reservado');
  });

  test('numeros.txt tiene doce punteros directos y uno indirecto', () => {
    expect(pieza(abrir(sencillo, 4), 'inodo-14').partes).toHaveLength(4 + 13);
    expect(pieza(abrir(sencillo, 4), 'inodo-14/indirecto').relaciones[0]).toMatchObject({
      hacia: 'bloque-25',
    });
    expect(examinar(abrir(sencillo, 4), 'inodo-13/indirecto')).toBeNull();
    expect(pieza(abrir(sencillo, 25), 'bloque-25/puntero-12')).toMatchObject({
      valor: 'Bloque 26',
      padre: 'bloque-25',
    });
    expect(examinar(abrir(sencillo, 25), 'bloque-25/puntero-17')).toBeNull();
  });

  test('el enlace simbólico lleva la ruta dentro', () => {
    expect(pieza(abrir(conEnlaces, 4), 'inodo-15')).toMatchObject({
      valor: 'Enlace simbólico a apuntes/nota.txt',
    });
    expect(pieza(abrir(conEnlaces, 4), 'inodo-15').partes).toContain('inodo-15/ruta');
    expect(pieza(abrir(conEnlaces, 4), 'inodo-15/ruta').valor).toBe('apuntes/nota.txt');
  });

  test('una entrada de directorio es un nombre y un número de inodo', () => {
    expect(pieza(abrir(sencillo, 11), 'bloque-11').partes).toEqual([
      'bloque-11/entrada-0',
      'bloque-11/entrada-12',
      'bloque-11/entrada-24',
      'bloque-11/entrada-40',
    ]);
    expect(pieza(abrir(sencillo, 11), 'bloque-11/entrada-24')).toMatchObject({
      nombre: 'Entrada `nota.txt` de apuntes',
      valor: 'Inodo 13',
      explicacion: 'Un nombre de 8 bytes y un número de inodo. La entrada siguiente está 16 bytes más allá.',
      relaciones: [{ tipo: 'apunta', hacia: 'bloque-4', explicacion: 'En ese bloque está el inodo 13.' }],
    });
  });
});

test('solo es letra lo que se puede imprimir', () => {
  expect([32, 33, 104, 126, 127, 10].map(letra)).toEqual([null, '!', 'h', '~', null, null]);
});

test('lo que no existe no se puede examinar', () => {
  for (const id of [
    'bloque-64',
    'bloque--1',
    'bloque-01',
    'inodo-0',
    'inodo-33',
    'inodo-13/nada',
    'bloque-11/entrada-1',
    'bloque-12/firma',
    'otra',
    'bloque-0/firma/x',
    'camino/3',
    'camino/0/x',
    '',
  ]) {
    expect(examinar(sencillo, id)).toBeNull();
    expect(examinar(abrir(sencillo, 0), id)).toBeNull();
  }
});

test('todas las piezas se pueden abrir, dicen quién las contiene y se relacionan con piezas que existen', () => {
  for (const inicio of [sencillo, conEnlaces]) {
    const abiertos = Array.from({ length: 64 }, (_, bloque) => abrir(inicio, bloque));
    for (const estado of [inicio, pasos(inicio, 5), pasos(inicio, 40), ...abiertos]) {
      const pendientes: { id: string; padre: string | null }[] = piezas().map((id) => ({ id, padre: null }));
      for (const { id, padre } of pendientes) {
        const viva = pieza(estado, id);
        expect(viva.id).toBe(id);
        expect(viva.padre).toBe(padre);
        expect(viva.explicacion).toMatch(/^[A-ZÁÉÍÓÚ«].*\.$/u);
        for (const { hacia, explicacion } of viva.relaciones) {
          expect(examinar(estado, hacia)).not.toBeNull();
          expect(explicacion).toMatch(/\.$/u);
        }
        pendientes.push(...viva.partes.map((parte) => ({ id: parte, padre: id })));
      }
      expect(new Set(pendientes.map(({ id }) => id)).size).toBe(pendientes.length);
    }
  }
});
