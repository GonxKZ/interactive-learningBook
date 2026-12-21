import { describe, expect, test } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { iniciar, reducir, siguiente } from './camino.ts';
import type { Estado } from './camino.ts';
import { examinar, piezas } from './piezas.ts';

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

describe('las piezas de primer nivel', () => {
  test('son el núcleo y los 64 bloques', () => {
    expect(piezas()).toHaveLength(65);
    expect(piezas().slice(0, 3)).toEqual(['nucleo', 'bloque-0', 'bloque-1']);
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

describe('cada bloque', () => {
  test('dice si está en la memoria', () => {
    expect(pieza(sencillo, 'bloque-0').valor).toBe('En el disco');
    expect(pieza(pasos(sencillo, 1), 'bloque-0').valor).toBe('En la memoria');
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
    const viva = pieza(sencillo, `bloque-${bloque}`);
    expect(viva.nombre).toBe(nombre);
    expect(viva.partes).toHaveLength(partes);
    expect(viva.padre).toBeNull();
  });

  test('enseña el principio de lo que contiene', () => {
    expect(pieza(sencillo, 'bloque-12').cifras).toContainEqual(
      expect.objectContaining({ nombre: 'primeros bytes', valor: 'hola↵' }),
    );
    expect(pieza(sencillo, 'bloque-13').cifras).toContainEqual(
      expect.objectContaining({ nombre: 'primeros bytes', valor: '1↵2↵3↵4↵5↵6↵7↵8↵' }),
    );
    expect(pieza(sencillo, 'bloque-13').cifras).toContainEqual(
      expect.objectContaining({ nombre: 'empieza en el byte', valor: '53\u202F248' }),
    );
  });
});

describe('dentro de los bloques', () => {
  test('el superbloque dice cuánto mide un inodo', () => {
    expect(pieza(sencillo, 'bloque-0/bytes-por-inodo')).toMatchObject({ padre: 'bloque-0', valor: '256' });
    expect(pieza(sencillo, 'bloque-0/firma').valor).toBe('0xEF53');
  });

  test('el descriptor apunta a los mapas y a la tabla', () => {
    expect(pieza(sencillo, 'bloque-1/tabla-de-inodos')).toMatchObject({
      valor: 'Bloque 4',
      relaciones: [expect.objectContaining({ tipo: 'apunta', hacia: 'bloque-4' })],
    });
  });

  test('un inodo está en su bloque y se compone de sus campos', () => {
    const inodo = pieza(sencillo, 'inodo-13');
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
    expect(pieza(sencillo, 'inodo-13/puntero-0')).toMatchObject({
      padre: 'inodo-13',
      valor: 'Bloque 12',
      relaciones: [expect.objectContaining({ tipo: 'apunta', hacia: 'bloque-12' })],
    });
    expect(pieza(sencillo, 'inodo-13/tipo').valor).toBe('Archivo, permisos 0644');
    expect(pieza(sencillo, 'inodo-13/nombres').valor).toBe('1');
    expect(pieza(conEnlaces, 'inodo-13/nombres').valor).toBe('2');
    expect(pieza(sencillo, 'inodo-13/fecha').valor).toBe('1\u202F700\u202F000\u202F000 segundos desde 1970');
  });

  test('un inodo libre no tiene partes', () => {
    expect(pieza(sencillo, 'inodo-20')).toMatchObject({ padre: 'bloque-5', valor: 'Libre', partes: [] });
  });

  test('los inodos reservados que nadie usa se distinguen de los libres', () => {
    expect(pieza(sencillo, 'inodo-1').valor).toBe('Reservado');
  });

  test('numeros.txt tiene doce punteros directos y uno indirecto', () => {
    expect(pieza(sencillo, 'inodo-14').partes).toHaveLength(4 + 13);
    expect(pieza(sencillo, 'inodo-14/indirecto').relaciones[0]).toMatchObject({ hacia: 'bloque-25' });
    expect(examinar(sencillo, 'inodo-13/indirecto')).toBeNull();
    expect(pieza(sencillo, 'bloque-25/puntero-12')).toMatchObject({ valor: 'Bloque 26', padre: 'bloque-25' });
    expect(examinar(sencillo, 'bloque-25/puntero-17')).toBeNull();
  });

  test('el enlace simbólico lleva la ruta dentro', () => {
    expect(pieza(conEnlaces, 'inodo-15')).toMatchObject({ valor: 'Enlace simbólico a apuntes/nota.txt' });
    expect(pieza(conEnlaces, 'inodo-15').partes).toContain('inodo-15/ruta');
    expect(pieza(conEnlaces, 'inodo-15/ruta').valor).toBe('apuntes/nota.txt');
  });

  test('una entrada de directorio es un nombre y un número de inodo', () => {
    expect(pieza(sencillo, 'bloque-11').partes).toEqual([
      'bloque-11/entrada-0',
      'bloque-11/entrada-12',
      'bloque-11/entrada-24',
      'bloque-11/entrada-40',
    ]);
    expect(pieza(sencillo, 'bloque-11/entrada-24')).toMatchObject({
      nombre: 'nota.txt',
      valor: 'Inodo 13',
      relaciones: [expect.objectContaining({ tipo: 'apunta', hacia: 'inodo-13' })],
    });
  });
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
    '',
  ]) {
    expect(examinar(sencillo, id)).toBeNull();
  }
});

test('todas las piezas se pueden abrir, dicen quién las contiene y se relacionan con piezas que existen', () => {
  for (const inicio of [sencillo, conEnlaces]) {
    for (const estado of [inicio, pasos(inicio, 5), pasos(inicio, 40)]) {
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
