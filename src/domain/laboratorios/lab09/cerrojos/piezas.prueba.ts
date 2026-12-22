import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import {
  banderas,
  comprobar,
  conTurno,
  dosCerrojos,
  esperarAviso,
  filosofos,
  giratorio,
  mcs,
  mutexConFutex,
  peterson,
} from './algoritmos.ts';
import { motor } from './motor.ts';
import type { Algoritmo } from './programa.ts';
import type { Accion, Estado, Memoria } from './tipos.ts';

/** El estado después de que avancen esos hilos, en ese orden. Un número negativo vacía el búfer. */
const jugar = (
  algoritmo: Algoritmo,
  hilos: readonly number[] = [],
  memoria: Memoria = 'en-orden',
  cuenta = false,
): Estado =>
  hilos.reduce(
    (estado, hilo) => {
      const accion: Accion = hilo > 0 ? { tipo: 'avanzar', hilo } : { tipo: 'vaciar', hilo: -hilo };
      const { estado: despues } = motor.reducir(estado, accion);
      expect(despues, motor.describir(accion, estado)).not.toBe(estado);
      return despues;
    },
    motor.iniciar({ algoritmo, memoria, busca: null, cuenta }),
  );

function mirar(estado: Estado, id: string): PiezaViva {
  const pieza = motor.examinar(estado, id);
  if (pieza === null) throw new Error(`no hay ninguna pieza «${id}»`);
  expect(pieza.id).toBe(id);
  return pieza;
}

const valor = (estado: Estado, id: string): string => mirar(estado, id).valor;
const explicacion = (estado: Estado, id: string): string => mirar(estado, id).explicacion;
const vinculos = (estado: Estado, id: string): readonly string[] =>
  mirar(estado, id).relaciones.map(({ tipo, hacia, explicacion: porque }) => `${tipo} ${hacia}: ${porque}`);
const cifras = (estado: Estado, id: string): Readonly<Record<string, string>> =>
  Object.fromEntries((mirar(estado, id).cifras ?? []).map(({ nombre, valor: cuanto }) => [nombre, cuanto]));

describe('las piezas a la vista', () => {
  it('son las que tiene cada algoritmo', () => {
    expect(motor.piezas(jugar(peterson()))).toEqual([
      'hilo-1',
      'hilo-2',
      'memoria',
      'dentro',
      'meta-dos-dentro',
      'meta-atasco',
    ]);
    expect(motor.piezas(jugar(esperarAviso(true)))).toEqual([
      'hilo-1',
      'hilo-2',
      'memoria',
      'cerrojo-m',
      'dormidos',
      'meta-atasco',
    ]);
    expect(motor.piezas(jugar(filosofos(2, false)))).toEqual([
      'hilo-1',
      'hilo-2',
      'cerrojo-tenedor1',
      'cerrojo-tenedor2',
      'dentro',
      'meta-atasco',
    ]);
  });

  it('donde se cuentan cosas no se busca nada, y con `exchange` no se cuentan relecturas', () => {
    const cola = jugar(mcs(2), [], 'en-orden', true);
    expect(motor.piezas(cola).slice(-4)).toEqual(['dentro', 'entradas', 'relecturas', 'llamadas']);
    expect(motor.examinar(cola, 'meta-atasco')).toBeNull();
    expect(motor.examinar(cola, 'meta-dos-dentro')).toBeNull();
    const girando = jugar(giratorio(2), [], 'en-orden', true);
    expect(motor.piezas(girando).slice(-3)).toEqual(['dentro', 'entradas', 'llamadas']);
    expect(motor.examinar(girando, 'relecturas')).toBeNull();
  });

  it.each([
    'hilo-3',
    'hilo-0',
    'hilo-1/linea-0',
    'hilo-1/linea-9',
    'hilo-1/linea-x',
    'hilo-3/linea-1',
    'hilo-1/registro-r7',
    'hilo-3/registro-r1',
    'hilo-1/bufer',
    'hilo-3/bufer',
    'hilo-1/nada',
    'lugar-otro',
    'cerrojo-m',
    'dormidos',
    'relecturas',
    'llamadas',
    'entradas',
    'otra',
    'hilo-1/linea-1/mas',
  ])('no hay ninguna «%s» en Peterson con cada escritura en el acto', (id) => {
    expect(motor.examinar(jugar(peterson()), id)).toBeNull();
  });

  it('ni memoria, ni sección crítica, ni que entren dos, donde no las hay', () => {
    expect(motor.examinar(jugar(dosCerrojos(true)), 'memoria')).toBeNull();
    expect(motor.examinar(jugar(esperarAviso(true)), 'dentro')).toBeNull();
    expect(motor.examinar(jugar(filosofos(3, true)), 'meta-dos-dentro')).toBeNull();
  });
});

describe('un hilo', () => {
  it('dice por dónde va, qué lo frena o que ya ha acabado', () => {
    const uno = jugar(giratorio(2), [1]);
    expect(mirar(jugar(giratorio(2)), 'hilo-1')).toMatchObject({
      nombre: 'Hilo 1',
      valor: 'En la línea 1',
      explicacion: 'Puede avanzar en cuanto le toque.',
      partes: ['hilo-1/linea-1', 'hilo-1/linea-2', 'hilo-1/linea-3'],
      relaciones: [],
    });
    expect(valor(uno, 'hilo-1')).toBe('Dentro');
    expect(explicacion(uno, 'hilo-1')).toBe(
      'Está en la sección crítica, y sigue ahí hasta que dé el paso siguiente.',
    );
    expect(valor(uno, 'hilo-2')).toBe('Dando vueltas, lee 1 en `echado`');
    expect(explicacion(uno, 'hilo-2')).toBe('Da vueltas leyendo 1 en `echado`.');
    expect(valor(jugar(giratorio(2), [1, 1, 1]), 'hilo-1')).toBe('Ha acabado');
  });

  it('enseña los cerrojos que tiene y a quién espera', () => {
    const cruzados = jugar(dosCerrojos(false), [1, 2]);
    expect(valor(cruzados, 'hilo-1')).toBe('Esperando un cerrojo');
    expect(vinculos(cruzados, 'hilo-1')).toEqual([
      'posee cerrojo-a: Lo ha cogido, y solo él puede soltarlo.',
      'espera hilo-2: Tiene `b` y todavía no lo ha soltado.',
    ]);
  });

  it('dormido, y esperando a su búfer', () => {
    expect(valor(jugar(esperarAviso(true), [1, 1, 1]), 'hilo-1')).toBe('Dormido');
    const conBufer = jugar(mcs(2), [1], 'x86');
    expect(valor(conBufer, 'hilo-1')).toBe('Esperando a su búfer');
    expect(explicacion(conBufer, 'hilo-1')).toBe('Espera a que salgan de su búfer 1 escritura.');
  });

  it('tiene búfer solo en x86, y los registros que usa', () => {
    expect(mirar(jugar(conTurno(2), [], 'x86'), 'hilo-2').partes.slice(-2)).toEqual([
      'hilo-2/registro-r1',
      'hilo-2/bufer',
    ]);
    expect(mirar(jugar(conTurno(2)), 'hilo-2').partes.at(-1)).toBe('hilo-2/registro-r1');
  });
});

describe('una línea', () => {
  it('dice si le toca, si ya ha pasado o si está por llegar', () => {
    const uno = jugar(comprobar, [1]);
    expect(['1', '2', '3'].map((numero) => valor(uno, `hilo-1/linea-${numero}`))).toEqual([
      'Ya ha pasado',
      'Le toca',
      'Por llegar',
    ]);
    expect(mirar(uno, 'hilo-1/linea-2')).toMatchObject({
      padre: 'hilo-1',
      nombre: 'Línea 2 del hilo 1: `echado.store(1);`',
      explicacion: 'Escribe en la memoria compartida.',
    });
  });

  it('lleva su orden, y en x86 la instrucción que cuesta', () => {
    expect(cifras(jugar(peterson()), 'hilo-1/linea-1')).toEqual({ Orden: 'seq_cst' });
    expect(cifras(jugar(peterson(), [], 'x86'), 'hilo-1/linea-1')).toEqual({
      Orden: 'seq_cst',
      'En x86-64': '`xchg`, que vacía el búfer',
    });
    expect(cifras(jugar(peterson('acq_rel'), [], 'x86'), 'hilo-1/linea-1')).toEqual({
      Orden: 'release',
      'En x86-64': '`mov`, que se queda en el búfer',
    });
    expect(cifras(jugar(peterson('acq_rel'), [], 'x86'), 'hilo-1/linea-3')).toEqual({ Orden: 'acquire' });
    expect(mirar(jugar(peterson()), 'hilo-1/linea-4').cifras).toBeUndefined();
  });

  it.each<[string, Algoritmo, string, string]>([
    ['leer', mcs(2), 'hilo-1/linea-7', 'Lee la memoria compartida y se queda con el valor.'],
    ['girar', comprobar, 'hilo-1/linea-1', 'una vuelta más no cambia nada'],
    ['girar con `exchange`', giratorio(2), 'hilo-1/linea-1', 'En cada vuelta deja un 1 y mira qué había.'],
    ['cambiar', mcs(2), 'hilo-1/linea-2', 'Ningún otro hilo cabe en medio.'],
    ['sumar', conTurno(2), 'hilo-1/linea-1', 'Dos hilos no pueden llevarse el mismo número.'],
    ['comparar', mcs(2), 'hilo-1/linea-8', 'escribe solo si encuentra lo que esperaba'],
    ['dentro', comprobar, 'hilo-1/linea-3', 'lo que solo debe hacer un hilo a la vez'],
    ['tomar', dosCerrojos(true), 'hilo-1/linea-1', 'Si lo tiene otro, espera aquí.'],
    ['soltar', dosCerrojos(true), 'hilo-1/linea-4', 'cualquiera de los que esperan puede cogerlo'],
    ['dormir soltando', esperarAviso(true), 'hilo-1/linea-3', 'Suelta `m` y se duerme en un solo paso.'],
    ['dormir si', mutexConFutex(2), 'hilo-1/linea-3', 'solo si `val` sigue valiendo 2'],
    ['avisar', esperarAviso(true), 'hilo-2/linea-3', 'Si no duerme nadie, no queda ni rastro del aviso.'],
  ])('explica %s', (_, algoritmo, id, frase) => {
    expect(explicacion(jugar(algoritmo), id)).toContain(frase);
  });

  it('explica una valla y dormirse sin más', () => {
    const suelto: Algoritmo = {
      id: 'suelto',
      nombre: 'Suelto',
      inicio: { x: 0 },
      hilos: [[{ tipo: 'valla' }, { tipo: 'dormir', en: 'cv' }]],
    };
    expect(explicacion(jugar(suelto), 'hilo-1/linea-1')).toContain('se adelante a las escrituras');
    expect(explicacion(jugar(suelto), 'hilo-1/linea-2')).toContain('Dormido no gasta procesador.');
  });
});

describe('un registro', () => {
  it('guarda lo que se leyó, y antes está sin usar', () => {
    expect(valor(jugar(conTurno(2)), 'hilo-2/registro-r1')).toBe('Sin usar');
    const dos = jugar(conTurno(2), [1, 2]);
    expect(valor(dos, 'hilo-1/registro-r1')).toBe('0');
    expect(mirar(dos, 'hilo-2/registro-r1')).toMatchObject({
      padre: 'hilo-2',
      nombre: '`r1` del hilo 2',
      valor: '1',
    });
  });
});

describe('el búfer', () => {
  it('enseña lo que falta por llegar, y a dónde', () => {
    expect(mirar(jugar(peterson('acq_rel'), [], 'x86'), 'hilo-1/bufer')).toMatchObject({
      valor: 'Vacío',
      relaciones: [],
    });
    const lleno = jugar(peterson('acq_rel'), [1, 1], 'x86');
    expect(valor(lleno, 'hilo-1/bufer')).toBe('`quiere[1] = 1`, `turno = 2`');
    expect(explicacion(lleno, 'hilo-1/bufer')).toContain('Para los demás todavía no existen.');
    expect(vinculos(lleno, 'hilo-1/bufer')).toEqual([
      'alimenta lugar-quiere-1: Lo que hay aquí de `quiere[1]` todavía tiene que llegar.',
      'alimenta lugar-turno: Lo que hay aquí de `turno` todavía tiene que llegar.',
    ]);
  });
});

describe('la memoria', () => {
  it('tiene una pieza por variable', () => {
    expect(mirar(jugar(peterson()), 'memoria')).toMatchObject({
      valor: '3 variables',
      explicacion: 'Cada escritura llega en el acto.',
      partes: ['lugar-quiere-1', 'lugar-quiere-2', 'lugar-turno'],
    });
    expect(mirar(jugar(giratorio(2), [], 'x86'), 'memoria')).toMatchObject({
      valor: '1 variable',
      explicacion: 'x86-64, con un búfer de escrituras por núcleo.',
    });
  });

  it('dice qué vale cada una y quién la lee sin parar', () => {
    const cola = jugar(conTurno(3), [1, 2, 3]);
    expect(mirar(cola, 'lugar-atendiendo')).toMatchObject({
      padre: 'memoria',
      nombre: '`atendiendo`',
      valor: '0',
      explicacion: 'Todos los hilos leen aquí este valor.',
    });
    expect(cifras(cola, 'lugar-atendiendo')).toEqual({ 'Hilos que dan vueltas con ella': '2' });
    expect(vinculos(cola, 'lugar-atendiendo')).toEqual([
      'alimenta hilo-2: El hilo 2 la lee en cada vuelta. Si alguien la escribe, tiene que traerla otra vez.',
      'alimenta hilo-3: El hilo 3 la lee en cada vuelta. Si alguien la escribe, tiene que traerla otra vez.',
    ]);
  });

  it('con `exchange`, quien gira la escribe en cada vuelta', () => {
    const girando = jugar(giratorio(2), [1, 1]);
    expect(cifras(girando, 'lugar-echado')).toEqual({ 'Hilos que dan vueltas con ella': '1' });
    expect(vinculos(girando, 'lugar-echado')).toEqual([
      'alimenta hilo-2: El hilo 2 la escribe en cada vuelta para ver qué había, y así se la quita a los demás.',
    ]);
  });

  it('avisa si alguien lee otra cosa en su búfer', () => {
    const dos = jugar(peterson('acq_rel'), [1, 1, 2, 2], 'x86');
    expect(explicacion(dos, 'lugar-turno')).toBe(
      'Es lo que hay en la memoria. Pero el hilo 1 lee 2, de su búfer y el hilo 2 lee 1, de su búfer.',
    );
    expect(explicacion(dos, 'lugar-quiere-1')).toBe(
      'Es lo que hay en la memoria. Pero el hilo 1 lee 1, de su búfer.',
    );
  });
});

describe('los cerrojos, la sección crítica y los dormidos', () => {
  it('un cerrojo dice quién lo tiene y quién lo espera', () => {
    expect(mirar(jugar(dosCerrojos(true)), 'cerrojo-a')).toMatchObject({
      nombre: 'Cerrojo `a`',
      valor: 'Libre',
      explicacion: 'Lo tiene un solo hilo cada vez, y nadie lo está esperando.',
    });
    const uno = jugar(dosCerrojos(true), [1]);
    expect(valor(uno, 'cerrojo-a')).toBe('Lo tiene el hilo 1');
    expect(explicacion(uno, 'cerrojo-a')).toBe('El hilo 2 espera a que quede libre.');
    expect(explicacion(uno, 'cerrojo-b')).toContain('nadie lo está esperando');
  });

  it('la sección crítica dice quién está dentro, y si sobra alguien', () => {
    expect(valor(jugar(comprobar), 'dentro')).toBe('Nadie');
    expect(explicacion(jugar(comprobar), 'dentro')).toBe('Aquí solo puede haber un hilo a la vez.');
    const dos = jugar(comprobar, [1, 2, 1, 2]);
    expect(valor(dos, 'dentro')).toBe('Los hilos 1 y 2');
    expect(explicacion(dos, 'dentro')).toContain('justo lo que el algoritmo tenía que impedir');
    expect(explicacion(jugar(filosofos(4, true)), 'dentro')).toBe(
      'Pueden coincidir los que no comparten ningún cerrojo.',
    );
  });

  it('los dormidos salen por orden de llegada', () => {
    expect(valor(jugar(mutexConFutex(3)), 'dormidos')).toBe('Nadie');
    expect(valor(jugar(mutexConFutex(3), [1, 3, 3, 3, 2, 2]), 'dormidos')).toBe('Los hilos 3 y 2');
  });
});

describe('lo que se busca', () => {
  it('dice a cuántos pasos está y cuál es el primero', () => {
    const uno = jugar(comprobar, [1]);
    expect(mirar(jugar(comprobar), 'meta-dos-dentro').valor).toBe('A 4 pasos');
    expect(mirar(uno, 'meta-dos-dentro')).toMatchObject({
      nombre: 'Que haya dos dentro a la vez',
      valor: 'A 3 pasos',
      explicacion:
        'Es el camino más corto desde aquí. El primero: El hilo 2 ejecuta `while (echado.load() != 0) {}`.',
    });
    expect(valor(jugar(comprobar, [1, 2, 1]), 'meta-dos-dentro')).toBe('A 1 paso');
    expect(cifras(uno, 'meta-dos-dentro')).toEqual({
      'Estados mirados': '29',
      Memoria: 'Cada escritura llega en el acto',
    });
  });

  it('dice que está pasando, o que ya no puede pasar', () => {
    expect(valor(jugar(comprobar, [1, 2, 1, 2]), 'meta-dos-dentro')).toBe('Está pasando');
    expect(valor(jugar(banderas, [1, 2]), 'meta-atasco')).toBe('Está pasando');
    expect(mirar(jugar(peterson()), 'meta-dos-dentro')).toMatchObject({
      valor: 'No puede pasar',
      explicacion:
        'Se han mirado los 34 estados a los que puede llegar este programa, y desde aquí no se llega a ninguno en el que pase.',
    });
    expect(valor(jugar(comprobar, [1, 1, 1]), 'meta-dos-dentro')).toBe('No puede pasar');
  });

  it('no se inventa una respuesta si no los ha mirado todos', { timeout: 60_000 }, () => {
    expect(mirar(jugar(mcs(5), [], 'x86'), 'meta-atasco')).toMatchObject({
      nombre: 'Que todos se queden esperando para siempre',
      valor: 'Sin saber',
      explicacion: 'Este programa tiene demasiados estados para mirarlos todos.',
    });
  });
});

describe('las cuentas', () => {
  it('quién ha entrado, cuántas relecturas y cuántas llamadas', () => {
    const inicio = jugar(conTurno(3), [], 'en-orden', true);
    expect(valor(inicio, 'entradas')).toBe('Nadie todavía');
    const fin = jugar(conTurno(3), [1, 2, 3, 1, 1, 1, 2], 'en-orden', true);
    expect(valor(fin, 'entradas')).toBe('1 y 2');
    expect(mirar(fin, 'relecturas')).toMatchObject({ nombre: 'Relecturas', valor: '2' });
    expect(mirar(fin, 'llamadas')).toMatchObject({ nombre: 'Llamadas al núcleo', valor: '0' });
    expect(explicacion(fin, 'llamadas')).not.toBe(explicacion(fin, 'relecturas'));
  });
});
