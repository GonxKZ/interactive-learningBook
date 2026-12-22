import { describe, expect, it } from 'vitest';
import type { Maquina } from './maquina.ts';
import { enUnaSolaHoja } from './piezas.ts';
import { hojaActiva, iniciar, reducir, siguiente, SITIOS, type Estado } from './simulacion.ts';

const LUZ: Maquina = {
  inicial: 'encendida',
  estados: [
    { id: 'encendida', nombre: 'encendida', madre: null, inicial: 'suave' },
    { id: 'suave', nombre: 'suave', madre: 'encendida', inicial: null },
    { id: 'fuerte', nombre: 'fuerte', madre: 'encendida', inicial: null },
    { id: 'apagada', nombre: 'apagada', madre: null, inicial: null },
  ],
  transiciones: [
    { desde: 'suave', evento: 'más', hacia: 'fuerte' },
    { desde: 'encendida', evento: 'botón', hacia: 'apagada' },
    { desde: 'apagada', evento: 'botón', hacia: 'encendida' },
    { desde: 'fuerte', evento: 'más', hacia: 'fuerte' },
  ],
};

const seguir = (estado: Estado) => reducir(estado, { tipo: 'seguir' });
const pasos = (estado: Estado, cuantos: number): Estado =>
  Array.from({ length: cuantos }).reduce<Estado>((ultimo) => seguir(ultimo).estado, estado);
const sucesos = (estado: Estado, cuantos: number): readonly string[] =>
  Array.from({ length: cuantos }, (_, i) => seguir(pasos(estado, i)).sucesos[0]?.tipo ?? '');

describe('empezar', () => {
  it('entra hasta la hoja', () => {
    const estado = iniciar({ maquina: LUZ, llegan: [] });
    expect(estado.activos).toEqual(['encendida', 'suave']);
    expect(hojaActiva(estado)).toBe('suave');
    expect(siguiente(estado)).toBeNull();
  });

  it('si no se empieza por uno de fuera, están también los que lo contienen', () => {
    expect(iniciar({ maquina: { ...LUZ, inicial: 'fuerte' }, llegan: [] }).activos).toEqual([
      'encendida',
      'fuerte',
    ]);
  });

  it('solo caben ocho eventos', () => {
    const { cola, recibidos } = iniciar({ maquina: LUZ, llegan: Array.from({ length: 12 }, () => 'más') });
    expect([cola.length, recibidos]).toEqual([SITIOS, SITIOS]);
  });

  it('una máquina sin estados no rompe nada', () => {
    const vacia = iniciar({ maquina: { inicial: 'x', estados: [], transiciones: [] }, llegan: ['más'] });
    expect(hojaActiva(vacia)).toBe('');
    expect(siguiente(pasos(vacia, 4))).toBeNull();
  });
});

describe('un evento que sube', () => {
  const inicio = iniciar({ maquina: LUZ, llegan: ['botón', 'más'] });

  it('se pregunta, sube, se trata, se sale de dentro afuera y se entra', () => {
    expect(sucesos(inicio, 8)).toEqual([
      'coge',
      'sube',
      'trata',
      'sale',
      'sale',
      'entra',
      'coge',
      'se-olvida',
    ]);
    expect([0, 3, 4, 5, 6].map((cuantos) => pasos(inicio, cuantos).activos)).toEqual([
      ['encendida', 'suave'],
      ['encendida', 'suave'],
      ['encendida'],
      [],
      ['apagada'],
    ]);
  });

  it('apunta quién se hizo cargo, y quién no quiso el otro', () => {
    const final = pasos(inicio, 8);
    expect(final.atendidos).toEqual([
      { evento: 'botón', por: 'encendida' },
      { evento: 'más', por: null },
    ]);
    expect(final.fase).toEqual({ tipo: 'quieta' });
    expect(siguiente(final)).toBeNull();
  });

  it('a medio cambiar no está en una sola hoja, y al acabar sí', () => {
    expect([0, 3, 4, 5, 6].map((cuantos) => enUnaSolaHoja(pasos(inicio, cuantos)))).toEqual([
      true,
      true,
      false,
      true,
      true,
    ]);
  });
});

describe('ir a donde ya se está', () => {
  it('no sale ni entra', () => {
    const inicio = iniciar({ maquina: { ...LUZ, inicial: 'fuerte' }, llegan: ['más'] });
    expect(sucesos(inicio, 2)).toEqual(['coge', 'trata']);
    const final = pasos(inicio, 2);
    expect(final.fase).toEqual({ tipo: 'quieta' });
    expect(final.activos).toEqual(['encendida', 'fuerte']);
  });
});

describe('lo que llega mientras tanto', () => {
  const quieta = iniciar({ maquina: LUZ, llegan: ['botón'] });

  it('espera en la cola a que se acabe con el que hay', () => {
    const aMedias = pasos(quieta, 4);
    const { estado, sucesos: dichos } = reducir(aMedias, { tipo: 'mandar', evento: 'botón' });
    expect(dichos).toEqual([{ tipo: 'llega', evento: 'botón', espera: true }]);
    expect(estado.fase).toBe(aMedias.fase);
    expect(estado.cola).toEqual(['botón']);
    expect(estado.recibidos).toBe(2);
    expect(hojaActiva(pasos(estado, 2))).toBe('apagada');
    expect(hojaActiva(pasos(estado, 7))).toBe('suave');
  });

  it('si no hay nada a medias, no espera', () => {
    expect(reducir(quieta, { tipo: 'mandar', evento: 'más' }).sucesos).toEqual([
      { tipo: 'llega', evento: 'más', espera: false },
    ]);
  });

  it('un evento que la máquina no conoce no entra', () => {
    const { estado, sucesos: dichos } = reducir(quieta, { tipo: 'mandar', evento: 'lluvia' });
    expect(estado).toBe(quieta);
    expect(dichos).toEqual([{ tipo: 'no-existe', evento: 'lluvia' }]);
  });

  it('con la cola llena se pierde', () => {
    const llena = iniciar({ maquina: LUZ, llegan: Array.from({ length: SITIOS }, () => 'más') });
    const { estado, sucesos: dichos } = reducir(llena, { tipo: 'mandar', evento: 'botón' });
    expect(estado).toBe(llena);
    expect(dichos).toEqual([{ tipo: 'cola-llena', evento: 'botón' }]);
  });

  it('seguir sin eventos no hace nada', () => {
    const vacia = iniciar({ maquina: LUZ, llegan: [] });
    expect(seguir(vacia)).toEqual({ estado: vacia, sucesos: [{ tipo: 'nada-que-hacer' }] });
  });
});
