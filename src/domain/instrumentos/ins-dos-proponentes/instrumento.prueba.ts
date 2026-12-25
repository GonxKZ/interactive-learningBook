import { describe, expect, it } from 'vitest';
import { mesaDeDosProponentes } from './instrumento.ts';
import type { Accion, Configuracion, Estado, Suceso } from './instrumento.ts';
import { elegidos } from './paxos.ts';

const { motor, escenarios } = mesaDeDosProponentes;

/** Hasta el final sin que nadie toque nada, con lo que se va contando. */
function sola(configuracion: Configuracion): { estado: Estado; contado: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const contado: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const transicion = motor.reducir(estado, accion);
    ({ estado } = transicion);
    contado.push(...transicion.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, contado };
}

const tras = (
  configuracion: Configuracion,
  acciones: readonly Accion[],
): { estado: Estado; sucesos: readonly Suceso[] } =>
  acciones.reduce(
    ({ estado, sucesos }, accion) => {
      const paso = motor.reducir(estado, accion);
      return { estado: paso.estado, sucesos: [...sucesos, ...paso.sucesos] };
    },
    { estado: motor.iniciar(configuracion), sucesos: [] as readonly Suceso[] },
  );

const TODAS: Configuracion = { quitada: 'ninguna', cuantos: 2, guiada: false };

describe('si nadie toca nada', () => {
  it('se cuenta la historia de quien propone lo suyo', () => {
    const { contado } = sola({ quitada: 'propone-lo-suyo', cuantos: 2, guiada: true });
    expect(contado.slice(0, 8)).toEqual([
      'A le promete el 1 a Ana.',
      'A le promete el 2 a Bea.',
      'B le promete el 1 a Ana. Ana ya tiene dos promesas y propone el rojo.',
      'B acepta el rojo con el 1.',
      'B le promete el 2 a Bea. Le cuenta que ha aceptado el rojo con el 1. Bea ya tiene dos promesas y propone el azul.',
      'C acepta el rojo con el 1. Son dos votos, y queda elegido.',
      'A acepta el azul con el 2.',
      'B acepta el azul con el 2. Son dos votos, y ahora hay dos valores elegidos.',
    ]);
  });

  it('con todas las reglas, Bea propone lo que le han contado', () => {
    const { contado } = sola({ quitada: 'ninguna', cuantos: 2, guiada: true });
    expect(contado[4]).toContain(
      'Bea ya tiene dos promesas y propone el rojo, que es lo que le han contado.',
    );
  });

  it('si los mensajes llegan como salieron, gana Ana y no hay duelo', () => {
    const { estado } = sola(TODAS);
    expect(elegidos(estado.grupo)).toEqual(['rojo']);
    expect(estado.grupo.intentos).toHaveLength(2);
  });

  it('una sola siempre acaba, y con el primer número', () => {
    const { estado } = sola({ ...TODAS, cuantos: 1 });
    expect(elegidos(estado.grupo)).toEqual(['rojo']);
    expect(estado.grupo.intentos.map(({ numero }) => numero)).toEqual([1]);
  });

  it('cuando ya no queda nada en camino, se acaba', () => {
    for (const { configuracion } of escenarios) {
      const { estado } = sola(configuracion);
      expect(motor.alternativas?.(estado)).toEqual([]);
    }
  });
});

describe('cuando el lector reparte', () => {
  it('al salirse de la historia, los mensajes llegan como salieron', () => {
    const { estado } = tras({ quitada: 'propone-lo-suyo', cuantos: 2, guiada: true }, [
      { tipo: 'entrega', numero: 2, maquina: 'c' },
    ]);
    expect(estado.guion).toEqual([]);
    expect(motor.siguiente(estado)).toEqual({ tipo: 'entrega', numero: 1, maquina: 'a' });
  });

  it('un «no» hace que vuelva a preguntar con otro número', () => {
    const { sucesos } = tras(TODAS, [
      { tipo: 'entrega', numero: 2, maquina: 'a' },
      { tipo: 'entrega', numero: 1, maquina: 'a' },
    ]);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto).at(-1)).toBe(
      'A ha prometido el 2 y al 1 le dice que no. Ana lo deja y vuelve a preguntar con el 3.',
    );
  });

  it('lo que no está en camino no llega', () => {
    const inicial = motor.iniciar(TODAS);
    expect(motor.reducir(inicial, { tipo: 'entrega', numero: 7, maquina: 'b' })).toEqual({
      estado: inicial,
      sucesos: [{ tipo: 'nada', numero: 7, maquina: 'b' }],
    });
  });

  it('una máquina que se apaga recuerda lo que tenía en el disco, salvo si se quita esa regla', () => {
    const promete: Accion = { tipo: 'entrega', numero: 1, maquina: 'a' };
    const apaga: Accion = { tipo: 'apaga', maquina: 'a' };
    const conDisco = tras(TODAS, [promete, apaga]);
    expect(conDisco.estado.grupo.maquinas.a.prometido).toBe(1);
    expect(conDisco.sucesos.at(-1)).toEqual({ tipo: 'apaga', maquina: 'a', olvida: false });
    const sinDisco = tras({ ...TODAS, quitada: 'olvida' }, [promete, apaga]);
    expect(sinDisco.estado.grupo.maquinas.a.prometido).toBe(0);
  });
});

describe('lo que se puede mirar', () => {
  it('una máquina dice qué ha prometido y qué tiene, y un intento, de cuál ha copiado', () => {
    const { estado } = sola({ quitada: 'ninguna', cuantos: 2, guiada: true });
    expect(motor.examinar(estado, 'maquina-b')?.valor).toBe('ha prometido el 2, tiene el rojo con el 2');
    expect(motor.examinar(estado, 'intento-2')?.relaciones[0]).toMatchObject({
      tipo: 'copia',
      hacia: 'intento-1',
    });
    expect(motor.examinar(estado, 'elegido')?.valor).toBe('el rojo');
  });

  it('si solo pregunta una, de la otra no hay nada que mirar', () => {
    const estado = motor.iniciar({ ...TODAS, cuantos: 1 });
    expect(motor.piezas(estado)).not.toContain('bea');
    expect(motor.examinar(estado, 'bea')).toBeNull();
  });
});
