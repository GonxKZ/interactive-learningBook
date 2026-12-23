import { describe, expect, it } from 'vitest';
import type { Operacion } from './bolsas.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const mete = (numero: number): Operacion => ({ tipo: 'mete', numero });
const SACA: Operacion = { tipo: 'saca' };
const GUION = [mete(4), mete(7), mete(7), SACA, SACA, SACA];

function historia(configuracion: Configuracion) {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos };
}

describe('qué puede ocupar el sitio de qué', () => {
  it.each([
    ['bolsa', 'pila', null, 6],
    ['bolsa', 'cola', null, 6],
    ['bolsa', 'conjunto', 'una-mas', 3],
    ['bolsa', 'creciente', 'mismo-tope', 3],
    ['pila', 'pila', null, 6],
    ['pila', 'cola', 'la-ultima', 4],
    ['pila', 'conjunto', 'una-mas', 3],
  ] as const)('en lugar de %s, %s rompe %s en el paso %i', (tipo, candidato, rota, pasos) => {
    const { estado } = historia({ tipo, candidato, guion: GUION });
    expect(estado.rota).toBe(rota);
    expect(estado.hechas).toHaveLength(pasos);
  });
});

describe('lo que cuenta', () => {
  it('dice qué promesa se ha roto', () => {
    expect(historia({ tipo: 'pila', candidato: 'cola', guion: [mete(4), mete(7), SACA] }).textos).toEqual([
      'Se pide `mete(4)`.',
      'Se pide `mete(7)`.',
      '`saca()` da 4. Ya no es verdad esto: «Al sacar sale el último que se metió».',
    ]);
  });

  it('no mete en una llena ni saca de una vacía', () => {
    const { textos, estado } = historia({
      tipo: 'bolsa',
      candidato: 'pila',
      guion: [SACA, mete(1), mete(2), mete(3), mete(4)],
    });
    expect(textos[0]).toBe('Quien la usa mira antes si puede, y ahora está vacía. No pide nada.');
    expect(textos[4]).toBe('Quien la usa mira antes si puede, y ahora está llena. No pide nada.');
    expect(estado.objeto.dentro).toEqual([1, 2, 3]);
  });
});

describe('lo que se puede cambiar', () => {
  it('repite la misma historia con otra cosa', () => {
    const { estado } = historia({ tipo: 'pila', candidato: 'cola', guion: GUION });
    const conPila = motor.reducir(estado, { tipo: 'cambia-el-candidato', candidato: 'pila' }).estado;
    expect(conPila.guion).toEqual(GUION);
    expect(historia(conPila).estado.rota).toBeNull();
    const comoBolsa = motor.reducir(estado, { tipo: 'cambia-el-tipo', esperado: 'bolsa' }).estado;
    expect(historia(comoBolsa).estado.rota).toBeNull();
  });

  it('con una promesa rota ya no se pide nada', () => {
    const { estado } = historia({ tipo: 'pila', candidato: 'cola', guion: GUION });
    expect(motor.reducir(estado, { tipo: 'pide', operacion: SACA })).toEqual({
      estado,
      sucesos: [{ tipo: 'ya-esta', rota: true }],
    });
  });
});
