import { describe, expect, test } from 'vitest';
import { bloqueNecesario, iniciar, reducir, siguiente } from './camino.ts';
import type { Accion, Estado, Suceso } from './camino.ts';

const leer = (bloque: number): Accion => ({ tipo: 'leer', bloque });

/** Deja que el núcleo haga su trabajo y apunta qué bloques mira, en orden. */
function hastaElFinal(estado: Estado): { estado: Estado; mirados: number[]; sucesos: Suceso[] } {
  const mirados: number[] = [];
  const sucesos: Suceso[] = [];
  let actual = estado;
  for (let accion = siguiente(actual); accion !== null; accion = siguiente(actual)) {
    if (accion.tipo === 'leer') mirados.push(accion.bloque);
    const paso = reducir(actual, accion);
    actual = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  return { estado: actual, mirados, sucesos };
}

const recorrer = (disco: Estado['disco'], ruta: string): ReturnType<typeof hastaElFinal> =>
  hastaElFinal(iniciar({ disco, ruta }));

describe('el camino hasta la primera letra', () => {
  test('de /apuntes/nota.txt se miran ocho bloques y se leen seis', () => {
    const { estado, mirados } = recorrer('sencillo', '/apuntes/nota.txt');
    expect(mirados).toEqual([0, 1, 4, 6, 4, 11, 4, 12]);
    expect(estado.enMemoria).toEqual([0, 1, 4, 6, 11, 12]);
    expect(estado.lecturas).toBe(6);
    expect(estado.recorrido).toEqual([
      { nombre: '/', inodo: 2 },
      { nombre: 'apuntes', inodo: 12 },
      { nombre: 'nota.txt', inodo: 13 },
    ]);
    expect(estado.desenlace).toEqual({
      clase: 'encontrado',
      inodo: 13,
      bloque: 12,
      posicion: 49_152,
      byte: 104,
    });
  });

  test('la raíz sola termina en su primer bloque', () => {
    const { estado } = recorrer('sencillo', '/');
    expect(estado.recorrido).toEqual([{ nombre: '/', inodo: 2 }]);
    expect(estado.desenlace).toMatchObject({ clase: 'encontrado', inodo: 2, bloque: 6 });
  });

  test('un nombre con dos puntos sube y uno solo se queda', () => {
    const { estado } = recorrer('sencillo', '/apuntes/./../apuntes//numeros.txt');
    expect(estado.recorrido.map(({ inodo }) => inodo)).toEqual([2, 12, 12, 2, 12, 14]);
    expect(estado.desenlace).toMatchObject({ clase: 'encontrado', bloque: 13, byte: 49 });
  });

  test('un nombre que no está se busca en todos los bloques del directorio', () => {
    const { estado, mirados } = recorrer('sencillo', '/lost+found/x');
    expect(mirados).toEqual([0, 1, 4, 6, 4, 7, 8, 9, 10]);
    expect(estado.desenlace).toEqual({ clase: 'no-existe', nombre: 'x', en: 'lost+found' });
  });

  test('no se puede entrar en un archivo', () => {
    const { estado } = recorrer('sencillo', '/apuntes/nota.txt/hola');
    expect(estado.desenlace).toEqual({ clase: 'no-es-directorio', nombre: 'nota.txt' });
  });
});

describe('los enlaces', () => {
  test('idea.txt lleva al mismo inodo que nota.txt', () => {
    expect(recorrer('con-enlaces', '/apuntes/idea.txt').estado.recorrido.at(-1)).toEqual({
      nombre: 'idea.txt',
      inodo: 13,
    });
  });

  test('/hoy guarda una ruta y se sigue desde el directorio en el que está', () => {
    const { estado, mirados, sucesos } = recorrer('con-enlaces', '/hoy');
    expect(estado.recorrido.map(({ nombre }) => nombre)).toEqual(['/', 'hoy', '/', 'apuntes', 'nota.txt']);
    expect(mirados).toEqual([0, 1, 4, 6, 4, 4, 6, 4, 11, 4, 12]);
    expect(estado.lecturas).toBe(6);
    expect(sucesos).toContainEqual({
      tipo: 'sigue-enlace',
      escalon: 1,
      cambian: [2, 3, 4],
      inodo: 15,
      ruta: 'apuntes/nota.txt',
      bloque: 4,
      delDisco: false,
    });
    expect(estado.desenlace).toMatchObject({ clase: 'encontrado', bloque: 12 });
  });

  test('donde ya ponía ese nombre no cambia nada', () => {
    const { sucesos } = recorrer('con-enlaces', '/hoy/apuntes/apuntes');
    expect(sucesos.find(({ tipo }) => tipo === 'sigue-enlace')).toMatchObject({
      escalon: 1,
      cambian: [2, 4, 5, 6],
    });
  });

  test('lo que venía detrás del enlace se busca después', () => {
    expect(recorrer('con-enlaces', '/hoy/x').estado.desenlace).toEqual({
      clase: 'no-es-directorio',
      nombre: 'nota.txt',
    });
  });
});

describe('la memoria', () => {
  const { estado: trasNota } = recorrer('sencillo', '/apuntes/nota.txt');

  test('pedir otro archivo del mismo directorio cuesta una lectura', () => {
    const { estado } = reducir(trasNota, { tipo: 'pedir', ruta: '/apuntes/numeros.txt' });
    expect(estado).toMatchObject({ necesita: { que: 'inodo', inodo: 2 }, lecturas: 0, desenlace: null });
    const { estado: final, mirados } = hastaElFinal(estado);
    expect(mirados).toEqual([4, 6, 4, 11, 4, 13]);
    expect(final.lecturas).toBe(1);
  });

  test('pedir el mismo otra vez no cuesta ninguna', () => {
    const { estado } = reducir(trasNota, { tipo: 'pedir', ruta: '/apuntes/nota.txt' });
    expect(hastaElFinal(estado).estado.lecturas).toBe(0);
  });

  test('si se olvida todo hay que empezar por el superbloque', () => {
    const olvidado = reducir(trasNota, { tipo: 'olvidar' });
    expect(olvidado.sucesos).toEqual([{ tipo: 'olvida', bloques: 6 }]);
    expect(olvidado.estado.enMemoria).toEqual([]);
    const { estado } = reducir(olvidado.estado, { tipo: 'pedir', ruta: '/' });
    expect(estado.necesita).toEqual({ que: 'superbloque' });
  });

  test('olvidar sin tener nada no cambia nada', () => {
    const vacio = iniciar({ disco: 'sencillo', ruta: '/' });
    const { estado, sucesos } = reducir(vacio, { tipo: 'olvidar' });
    expect(estado).toBe(vacio);
    expect(sucesos).toEqual([{ tipo: 'olvida', bloques: 0 }]);
  });

  test('olvidar a mitad de camino obliga a releer lo que haga falta', () => {
    let estado = iniciar({ disco: 'sencillo', ruta: '/apuntes/nota.txt' });
    for (const bloque of [0, 1, 4, 6]) estado = reducir(estado, leer(bloque)).estado;
    estado = reducir(estado, { tipo: 'olvidar' }).estado;
    expect(bloqueNecesario(estado)).toBe(4);
    expect(hastaElFinal(estado).estado.lecturas).toBe(7);
  });
});

describe('leer sin saber por qué', () => {
  const inicio = iniciar({ disco: 'sencillo', ruta: '/apuntes/nota.txt' });

  test('acertar por casualidad no adelanta el camino, pero deja el bloque en la memoria', () => {
    const { estado, sucesos } = reducir(inicio, leer(12));
    expect(estado.enMemoria).toEqual([12]);
    expect(estado.lecturas).toBe(1);
    expect(estado.necesita).toEqual({ que: 'superbloque' });
    expect(sucesos).toEqual([{ tipo: 'sin-motivo', bloque: 12, esElFinal: true }]);
  });

  test('un bloque cualquiera tampoco dice nada', () => {
    expect(reducir(inicio, leer(40)).sucesos).toEqual([{ tipo: 'sin-motivo', bloque: 40, esElFinal: false }]);
  });

  test('volver a leer lo que ya está en la memoria no va al disco', () => {
    const { estado } = reducir(inicio, leer(40));
    const otra = reducir(estado, leer(40));
    expect(otra.estado).toBe(estado);
    expect(otra.sucesos).toEqual([{ tipo: 'ya-en-memoria', bloque: 40 }]);
  });

  test('volver a abrir uno que está en la memoria no cuesta nada ni cambia lo que se busca', () => {
    const { estado } = reducir(reducir(inicio, leer(40)).estado, leer(41));
    const { estado: otra, sucesos } = reducir(estado, leer(40));
    expect(sucesos).toEqual([{ tipo: 'ya-en-memoria', bloque: 40 }]);
    expect(otra).toEqual({ ...estado, abierto: 40 });
    expect(estado.abierto).toBe(41);
  });

  test.each([-1, 64, 1.5, Number.NaN])('el bloque %s no existe', (bloque) => {
    const { estado, sucesos } = reducir(inicio, leer(bloque));
    expect(estado).toBe(inicio);
    expect(sucesos).toEqual([{ tipo: 'fuera-del-disco', bloque: Number.isNaN(bloque) ? null : bloque }]);
  });

  test('al terminar ya no hace falta leer', () => {
    const { estado } = recorrer('sencillo', '/apuntes');
    expect(siguiente(estado)).toBeNull();
    expect(bloqueNecesario(estado)).toBeNull();
    const { sucesos, estado: igual } = reducir(estado, leer(3));
    expect(igual).toBe(estado);
    expect(sucesos).toEqual([{ tipo: 'terminado' }]);
    // Lo que ya está en la memoria se puede seguir abriendo.
    expect(reducir(estado, leer(0)).estado).toEqual({ ...estado, abierto: 0 });
  });
});

test('cada paso cuenta lo que ha averiguado', () => {
  const { sucesos } = recorrer('sencillo', '/apuntes/nota.txt');
  expect(sucesos).toEqual([
    { tipo: 'monta', bloque: 0, delDisco: true, bytesPorBloque: 4096, bytesPorInodo: 256 },
    { tipo: 'situa-tabla', bloque: 1, delDisco: true, tabla: 4 },
    {
      tipo: 'abre-inodo',
      escalon: 0,
      bloque: 4,
      delDisco: true,
      inodo: 2,
      nombre: '/',
      clase: 'directorio',
      primero: 6,
    },
    { tipo: 'encuentra', escalon: 1, bloque: 6, delDisco: true, nombre: 'apuntes', inodo: 12 },
    {
      tipo: 'abre-inodo',
      bloque: 4,
      delDisco: false,
      escalon: 1,
      inodo: 12,
      nombre: 'apuntes',
      clase: 'directorio',
      primero: 11,
    },
    { tipo: 'encuentra', escalon: 2, bloque: 11, delDisco: true, nombre: 'nota.txt', inodo: 13 },
    {
      tipo: 'abre-inodo',
      bloque: 4,
      delDisco: false,
      escalon: 2,
      inodo: 13,
      nombre: 'nota.txt',
      clase: 'archivo',
      primero: 12,
    },
    { tipo: 'llega', bloque: 12, delDisco: true, posicion: 49_152, byte: 104 },
  ]);
});
