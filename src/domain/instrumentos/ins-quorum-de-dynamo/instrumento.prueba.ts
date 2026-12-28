import { describe, expect, it } from 'vitest';
import { mesaDelQuorum } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';
import type { Id } from './almacen.ts';

const { motor, escenarios } = mesaDelQuorum;
const configuracionDe = (id: string): Configuracion =>
  (escenarios.find((una) => una.id === id) ?? escenarios[0]).configuracion;
const hacer = (desde: Estado, ...acciones: readonly Accion[]) => {
  let estado = desde;
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const hastaElFinal = (configuracion: Configuracion) =>
  hacer(motor.iniciar(configuracion), ...configuracion.guion.map((): Accion => ({ tipo: 'sigue' })));
const cambia = (cual: Id): Accion => ({ tipo: 'cambia', cual });
const ESCRIBE: Accion = { tipo: 'escribe' };
const LEE: Accion = { tipo: 'lee' };

it('con una apagada, otra guarda lo suyo y se lo devuelve', () => {
  const { estado, textos } = hastaElFinal(configuracionDe('una-apagada'));
  expect(textos).toEqual([
    'Se escribe un carrito con 2 libros. Lo guardan A, B y C.',
    'Se apaga B. Lo que tiene sigue en su disco.',
    'Se escribe un carrito con 3 libros. Lo guardan A, C y D, y D apunta que es para B.',
    'Vuelve B, con 2 libros. No se ha enterado de lo último.',
    'Contestan A y B, y el carrito tiene 3 libros. Es lo último que se escribió.',
    'B recibe de D el carrito de 3 libros, y D borra su nota.',
  ]);
  expect(estado.maquinas.map(({ libros }) => libros)).toEqual([3, 3, 3, 0, 0, 0]);
  expect(estado.noVieron).toBe(0);
});

it('la historia del programa: la primera lectura no ve lo último y la segunda sí', () => {
  const { estado, textos } = hastaElFinal(configuracionDe('dejarselo-al-vecino'));
  expect(textos[2]).toBe(
    'Se escribe un carrito con 2 libros. Lo guardan C, D y E, y D apunta que es para A y E apunta que es para B.',
  );
  expect(textos[6]).toBe(
    'Contestan A y B, y el carrito tiene 1 libro. La escritura de 2 libros había terminado, y ninguna de ellas la tiene.',
  );
  expect(textos[7]).toBe(
    'A recibe de D el carrito de 2 libros y B recibe de E el carrito de 2 libros. Las notas se borran.',
  );
  expect(textos[8]).toBe('Contestan A y B, y el carrito tiene 2 libros. Es lo último que se escribió.');
  expect(estado.noVieron).toBe(1);
});

describe('sin relajar', () => {
  const ESTRICTO: Configuracion = { ...configuracionDe('una-apagada'), relajado: false, guion: [] };
  it('con dos apagadas no se escribe ni se lee', () => {
    const { textos } = hacer(
      motor.iniciar(ESTRICTO),
      cambia('a'),
      cambia('b'),
      ESCRIBE,
      LEE,
      cambia('c'),
      LEE,
    );
    expect(textos.slice(2, 4)).toEqual([
      'No se puede escribir. Solo contesta C, y hacen falta 2.',
      'No se puede leer. Solo contesta C, y hacen falta 2.',
    ]);
    expect(textos.at(-1)).toBe('No se puede leer. No contesta ninguna, y hacen falta 2.');
  });
});

it('las prestadas que contestan tienen lo último, y no lo enseñan', () => {
  const nuevo = motor.iniciar(configuracionDe('una-apagada'));
  const dos = hacer(nuevo, cambia('a'), cambia('b'), ESCRIBE, cambia('c'), LEE);
  expect(dos.textos.at(-1)).toBe(
    'Contestan D y E, y no aparece ningún carrito. La escritura de 2 libros había terminado, pero D la guarda para A y E la guarda para B, y no la enseñan.',
  );
  const una = hacer(nuevo, cambia('b'), ESCRIBE, cambia('a'), cambia('b'), cambia('c'), LEE);
  expect(una.textos.at(-1)).toBe(
    'Contestan B y D, y el carrito tiene 1 libro. La escritura de 2 libros había terminado, pero D la guarda para B, y no la enseña. B no la tiene.',
  );
});

describe('la pregunta de «una apagada», con los ajustes que deja tocar', () => {
  const { prediccion } = escenarios[0];
  const contesta = (ajustes: Partial<Configuracion>) => {
    const { estado } = hastaElFinal({ ...configuracionDe('una-apagada'), ...ajustes });
    if (prediccion?.segun !== 'esta-historia') throw new Error('Se contesta con una sola historia');
    const historia = [{ estado, terminada: true }] as const;
    return [prediccion.opciones[prediccion.correcta(historia)], prediccion.explicacion(historia)];
  };
  it.each([1, 2, 3])('con W = %i y relajado, el carrito acaba en sus tres máquinas', (w) => {
    expect(contesta({ w })[0]).toBe('Tres');
  });
  it('sin relajar no llega a B, y con W = 3 ni siquiera se escribe', () => {
    expect(contesta({ relajado: false, w: 2 })[0]).toBe('Dos');
    expect(contesta({ relajado: false, w: 3 })).toEqual([
      'Ninguna',
      'Ninguna. Sin B solo contestan A y C, y hacían falta las tres para darlo por escrito.',
    ]);
  });
});

it('si la prestada se apaga antes de devolver, el dato no llega a su sitio', () => {
  const { estado, textos } = hacer(
    motor.iniciar(configuracionDe('una-apagada')),
    cambia('b'),
    ESCRIBE,
    cambia('d'),
    cambia('b'),
    { tipo: 'devuelve' },
  );
  expect(textos.at(-1)).toBe('Ninguna tiene nada que devolver a alguien que esté en pie.');
  expect(motor.examinar(estado, 'b')).toMatchObject({ valor: 'encendida, con 1 libro' });
  expect(motor.examinar(estado, 'd')).toMatchObject({ valor: 'apagada, con 2 libros para B' });
});

it('en cuanto el lector hace otra cosa, el guion se acaba', () => {
  const nuevo = motor.iniciar(configuracionDe('una-apagada'));
  expect(motor.siguiente(hacer(nuevo, ESCRIBE).estado)).toEqual({ tipo: 'sigue' });
  const { estado } = hacer(nuevo, LEE);
  expect(motor.siguiente(estado)).toBeNull();
  expect(motor.describir({ tipo: 'sigue' }, estado)).toBe('La historia ha acabado');
});
