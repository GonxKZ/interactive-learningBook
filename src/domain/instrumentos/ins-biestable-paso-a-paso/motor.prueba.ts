import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelBiestable } from './instrumento.ts';
import { motor, queGuarda } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

/** Deja que la simulación siga sola, como mucho `maximo` pasos. */
function sola(configuracion: Configuracion, maximo = 100): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < maximo; i += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const srSuelto: Configuracion = { circuito: 'sr', guarda: 0, entradas: { s: 1, r: 1 }, guion: [] };

describe('el motor del biestable', () => {
  it('empieza quieto y con lo que se le ha dicho que guarde', () => {
    for (const circuito of ['sr', 'latch', 'flanco'] as const) {
      for (const guarda of [0, 1] as const) {
        const estado = motor.iniciar({ circuito, guarda, entradas: {}, guion: [] });
        expect(estado.quieto).toBe(true);
        expect(motor.siguiente(estado)).toBeNull();
        expect(queGuarda(estado)).toBe(guarda);
      }
    }
  });

  it('sigue el guion y deja pasar el tiempo entre un toque y otro', () => {
    const fin = sola({
      ...srSuelto,
      guion: [
        { en: 2, entrada: 's', valor: 0 },
        { en: 6, entrada: 's', valor: 1 },
      ],
    });
    expect(fin.paso).toBeGreaterThanOrEqual(6);
    expect(queGuarda(fin)).toBe(1);
    expect(fin.guion).toEqual([]);
  });

  it('un anillo impar no acaba nunca y uno par no llega a moverse', () => {
    const anillo = (inversores: number): Configuracion => ({
      circuito: 'anillo',
      inversores,
      guarda: 0,
      entradas: {},
      guion: [],
    });
    expect(sola(anillo(3), 50).paso).toBe(50);
    expect(sola(anillo(2), 50).paso).toBe(0);
  });

  it('cuenta las puertas que han cambiado en cada paso', () => {
    let { estado } = motor.reducir(motor.iniciar(srSuelto), { tipo: 'toque', entrada: 's', valor: 0 });
    const { sucesos, estado: despues } = motor.reducir(estado, { tipo: 'paso' });
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['Q cambia a 1.']);
    estado = despues;
    expect(
      motor.reducir(estado, { tipo: 'paso' }).sucesos.map((suceso) => motor.narrar(suceso).texto),
    ).toEqual(['Q̄ cambia a 0. El circuito se ha quedado quieto.']);
  });

  it('explica por qué no procede un toque', () => {
    const estado = motor.iniciar(srSuelto);
    for (const [accion, motivo] of [
      [{ tipo: 'toque', entrada: 'd', valor: 1 }, 'Este circuito no tiene ninguna entrada que se llame así.'],
      [{ tipo: 'toque', entrada: 's', valor: 1 }, 'S̄ ya estaba a 1.'],
    ] as const) {
      const { estado: igual, sucesos } = motor.reducir(estado, accion);
      expect(igual).toBe(estado);
      expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([motivo]);
    }
  });
});

describe('las escenas contestan lo que cuenta el capítulo', () => {
  it.each([
    ['tres-inversores', 'No para de cambiar'],
    ['soltar-el-mando', '1, aunque S̄ haya vuelto a donde estaba'],
    ['soltar-los-dos', 'Ninguno: no para de cambiar'],
    ['latch-o-flanco', 'El latch un 1 y el biestable un 0'],
    ['dato-con-prisa', 'Ninguno: no para de cambiar'],
  ])('%s: %s', (id, esperada) => {
    const escena = mesaDelBiestable.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(
      respuesta?.clase === 'respondida' ? escena?.prediccion?.opciones[respuesta.opcion] : respuesta,
    ).toBe(esperada);
  });
});
