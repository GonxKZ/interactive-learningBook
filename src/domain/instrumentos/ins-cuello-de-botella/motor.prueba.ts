import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelCuelloDeBotella } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const LISTA = [5, 3, 1, 4, 2];
const BUCLE: Configuracion = { programa: 'bucle', tubos: 1, lista: LISTA };
const SEGUIDO: Configuracion = { programa: 'seguido', tubos: 1, lista: LISTA };
const turno: Accion = { tipo: 'turno' };

function hastaPararse(configuracion: Configuracion, tope = 500): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < tope && motor.siguiente(estado) !== null; i += 1)
    ({ estado } = motor.reducir(estado, turno));
  return estado;
}

const textos = (configuracion: Configuracion, cuantos: number): readonly string[] => {
  let estado = motor.iniciar(configuracion);
  return Array.from({ length: cuantos }).flatMap(() => {
    const transicion = motor.reducir(estado, turno);
    ({ estado } = transicion);
    return transicion.sucesos.map((suceso) => motor.narrar(suceso).texto);
  });
};

describe('un tubo por el que pasa una palabra cada vez', () => {
  it('cuenta las órdenes, los datos y lo que solo sirve para saber dónde mirar', () => {
    const { cuenta, turnos, maquina } = hastaPararse(BUCLE);
    expect(cuenta).toEqual({ ordenes: 43, direcciones: 15, datos: 16 });
    expect(turnos).toBe(74);
    expect(maquina.memoria[9]).toBe(15);
  });

  it('gasta catorce turnos por número y cuatro para darse cuenta de que ha acabado', () => {
    for (const cuantos of [1, 2, 3, 4, 5]) {
      expect(hastaPararse({ ...BUCLE, lista: LISTA.slice(0, cuantos) }).turnos).toBe(14 * cuantos + 4);
    }
  });

  it('sin bucle bastan trece', () => {
    const { cuenta, turnos, maquina } = hastaPararse(SEGUIDO);
    expect(cuenta).toEqual({ ordenes: 7, direcciones: 0, datos: 6 });
    expect([turnos, maquina.memoria[9]]).toEqual([13, 15]);
  });

  it('dice qué cruza y para qué sirve', () => {
    expect(textos(BUCLE, 2)).toEqual([
      'De la celda 0 viene 26, la orden LOAD 10.',
      'De la celda 10 viene 5, un número de la cuenta.',
    ]);
    expect(textos(BUCLE, 14).slice(-6)).toEqual([
      'De la celda 0 viene 26, que solo sirve para saber qué celda toca luego.',
      'De la celda 5 viene 56, la orden ADD 8.',
      'De la celda 8 viene 1, que solo sirve para saber qué celda toca luego.',
      'De la celda 6 viene 32, la orden STORE 0.',
      'A la celda 0 va 27, que solo sirve para saber qué celda toca luego.',
      'De la celda 7 viene 80, la orden JUMP 0.',
    ]);
  });
});

describe('dos tubos, uno para las órdenes y otro para los datos', () => {
  it('mientras viaja un dato viaja la orden siguiente', () => {
    const { turnos, maquina } = hastaPararse({ ...SEGUIDO, tubos: 2 });
    expect([turnos, maquina.memoria[9]]).toEqual([7, 15]);
    expect(textos({ ...SEGUIDO, tubos: 2 }, 2).at(-1)).toBe(
      'De la celda 10 viene 5, un número de la cuenta. A la vez, de la celda 1 viene 59, la orden ADD 11.',
    );
  });

  it('un programa no puede reescribir una orden que está en la otra memoria', () => {
    const estado = hastaPararse({ ...BUCLE, tubos: 2 }, 200);
    expect(motor.siguiente(estado)).not.toBeNull();
    expect(estado.ordenes?.[0]).toBe(26);
    expect(estado.maquina.memoria[0]).toBeGreaterThan(26);
  });
});

describe('la lista la puede cambiar el lector', () => {
  it('antes de empezar', () => {
    const { estado } = motor.reducir(motor.iniciar(BUCLE), { tipo: 'lista', lista: [7, 9] });
    expect(estado.maquina.memoria.slice(10, 13)).toEqual([7, 9, 0]);
  });

  it('con la máquina en marcha ya no', () => {
    const { estado } = motor.reducir(motor.iniciar(BUCLE), turno);
    const { sucesos } = motor.reducir(estado, { tipo: 'lista', lista: [7, 9] });
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'La lista se cambia antes de empezar. Vuelve al principio y prueba otra vez.',
    ]);
  });

  it.each([
    [[], 'La lista necesita entre 1 y 5 números.'],
    [[1, 2, 3, 4, 5, 6], 'La lista necesita entre 1 y 5 números.'],
    [[3, 0, 2], 'Con un 0 en medio, el programa creería que la lista acaba ahí.'],
    [[256], 'En una celda no cabe 256.'],
    [LISTA, 'Esa ya es la lista.'],
  ])('%j no sirve, y dice por qué', (lista, texto) => {
    const inicial = motor.iniciar(BUCLE);
    const { estado, sucesos } = motor.reducir(inicial, { tipo: 'lista', lista });
    expect(estado).toBe(inicial);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([texto]);
  });
});

describe('las escenas contestan lo que cuenta el capítulo', () => {
  it.each([
    ['el-bucle', '74'],
    ['sin-bucle', '13'],
    ['dos-tubos', '7'],
    ['bucle-partido', 'Suma una y otra vez el primer número y no se para'],
  ])('%s: %s', (id, esperada) => {
    const escena = mesaDelCuelloDeBotella.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(
      respuesta?.clase === 'respondida' ? escena?.prediccion?.opciones[respuesta.opcion] : respuesta,
    ).toBe(esperada);
  });
});
