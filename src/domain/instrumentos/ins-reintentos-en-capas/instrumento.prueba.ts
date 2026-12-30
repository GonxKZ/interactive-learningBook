import { describe, expect, it } from 'vitest';
import { enLaBase } from './capas.ts';
import { mesaDeReintentos } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDeReintentos;
const configuracionDe = (id: string): Configuracion =>
  (escenarios.find((una) => una.id === id) ?? escenarios[0]).configuracion;
const hacer = (configuracion: Configuracion, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const SIGUE: Accion = { tipo: 'sigue' };
const veces = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => SIGUE);

it('cinco pisos con tres intentos: se rinden de abajo arriba, y cada vez son el triple', () => {
  const { textos } = hacer(configuracionDe('tres-en-cada-una'), ...veces(6));
  expect(textos).toEqual([
    'La petición baja por los 5 servicios y llega a la base de datos, que no contesta.',
    'El 5 prueba tres veces y se rinde. Van 3 preguntas.',
    'El 4 también prueba tres veces, y cada vez se repite todo lo de debajo. Van 9 preguntas.',
    'El 3 también prueba tres veces, y cada vez se repite todo lo de debajo. Van 27 preguntas.',
    'El 2 también prueba tres veces, y cada vez se repite todo lo de debajo. Van 81 preguntas.',
    'El 1 también prueba tres veces, y cada vez se repite todo lo de debajo. A quien lo pidió le llega un error, y la base de datos ha recibido 243 preguntas.',
  ]);
});

describe('con el aviso', () => {
  const { estado, textos } = hacer(configuracionDe('tres-en-cada-una'), { tipo: 'avisa' });
  it('se pasa de 243 a 3', () => {
    expect(textos).toEqual([
      'Cuando se rinde, el de abajo contesta que no se reintente. De 243 se pasa a 3 preguntas.',
    ]);
    expect(motor.siguiente(estado)).toBeNull();
    expect(motor.examinar(estado, 'servicio/2')?.explicacion).toBe(
      'Le llaman una vez, y cada vez llama una vez al de debajo. Podría insistir, pero el aviso le dice que no.',
    );
  });
  it('lo da el de abajo aunque él no insista', () => {
    const { textos: pasos } = hacer({ intentos: [3, 1], avisa: true }, ...veces(3));
    expect(pasos[1]).toBe('El 2 no insiste y contesta que no se reintente.');
    expect(pasos[2]).toMatch(/^Al 1 le llega el aviso/u);
  });
  it('los de arriba lo pasan sin insistir', () => {
    const { textos: pasos } = hacer({ intentos: [3, 3], avisa: true }, ...veces(3));
    expect(pasos.slice(1)).toEqual([
      'El 2 prueba tres veces y contesta que no se reintente. Van 3 preguntas.',
      'Al 1 le llega el aviso, y lo pasa hacia arriba sin insistir. A quien lo pidió le llega un error, y la base de datos ha recibido 3 preguntas.',
    ]);
  });
});

it('tocar un piso le suma un intento, y después de cuatro vuelve a uno', () => {
  const { estado, textos } = hacer(
    configuracionDe('tres-en-cada-una'),
    { tipo: 'intentos', piso: 2 },
    { tipo: 'intentos', piso: 2 },
  );
  expect(textos).toEqual([
    'El 3 prueba ahora cuatro veces. De 243 se pasa a 324 preguntas.',
    'El 3 prueba ahora una vez. De 324 se pasa a 81 preguntas.',
  ]);
  expect(enLaBase(estado)).toBe(81);
});

it('si solo insiste el de arriba, todos los de debajo trabajan tres veces', () => {
  const { estado, textos } = hacer(configuracionDe('solo-el-de-arriba'), ...veces(6));
  // Es el único que insiste: aquí no se puede decir que «también».
  expect(textos.at(-1)).toMatch(/^El 1 prueba tres veces, y cada vez se repite todo lo de debajo\./u);
  expect([2, 3, 4, 5].map((piso) => motor.examinar(estado, `servicio/${piso}`)?.explicacion)).toEqual([
    'Le llaman tres veces, y cada vez llama una vez al de debajo.',
    'Le llaman tres veces, y cada vez llama una vez al de debajo.',
    'Le llaman tres veces, y cada vez llama una vez al de debajo.',
    'Le llaman tres veces, y cada vez llama una vez a la base de datos.',
  ]);
  expect(motor.examinar(estado, 'base')?.explicacion).toContain('se hacen 15 llamadas');
});
