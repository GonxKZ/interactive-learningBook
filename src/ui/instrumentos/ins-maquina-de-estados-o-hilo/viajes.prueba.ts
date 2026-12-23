import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-maquina-de-estados-o-hilo/motor.ts';
import { casillasDe, leerBytes, losQueCaben } from './bytes.ts';
import { viajes } from './viajes.ts';

const tras = (bytes: string) => {
  let paso = motor.reducir(motor.iniciar({ llegan: [bytes] }), { tipo: 'llega', conversacion: 1 });
  for (let van = 1; van < bytes.length; van += 1) {
    paso = motor.reducir(paso.estado, { tipo: 'llega', conversacion: 1 });
  }
  return paso;
};
const idas = (bytes: string) =>
  viajes(tras(bytes)).map(({ desde, hacia, que }) => `${desde} ${que} ${hacia}`);

describe('lo que viaja', () => {
  it('la cifra va a las dos versiones a la vez', () => {
    expect(idas('2')).toEqual([
      'conversacion-1 2 conversacion-1/maquina/faltan',
      'conversacion-1 2 conversacion-1/hilo/cifra',
    ]);
    expect(viajes(tras('2')).map(({ tramo }) => tramo)).toEqual([
      [0, 1],
      [0, 1],
    ]);
  });

  it('la última letra entra y después sale el mensaje', () => {
    expect(idas('2no')).toEqual([
      'conversacion-1 o conversacion-1/maquina/texto',
      'conversacion-1/maquina/texto no conversacion-1/maquina/entregados',
      'conversacion-1 o conversacion-1/hilo/texto',
      'conversacion-1/hilo/texto no conversacion-1/hilo/entregados',
    ]);
    expect(viajes(tras('2no')).map(({ tramo }) => tramo)).toEqual([
      [0, 0.5],
      [0.5, 1],
      [0, 0.5],
      [0.5, 1],
    ]);
  });

  it('un mensaje sin letras también se entrega, y la décima letra cae fuera', () => {
    expect(idas('0')).toContain('conversacion-1/hilo/texto vacío conversacion-1/hilo/entregados');
    expect(idas('0abcdefghij')).toContain('conversacion-1 j conversacion-1/maquina/texto');
  });

  it('si no llega nada, no viaja nada', () => {
    const { estado } = tras('2no');
    expect(viajes(motor.reducir(estado, { tipo: 'llega', conversacion: 1 }))).toEqual([]);
    expect(viajes(motor.reducir(estado, { tipo: 'escribe', conversacion: 1, byte: 'ñ' }))).toEqual([]);
  });
});

it('las casillas distinguen lo de este mensaje, la próxima y lo que quedó de antes', () => {
  const [conversacion] = tras('3sol2n').estado.conversaciones;
  if (conversacion === undefined) throw new Error('No hay conversación');
  const { hilo } = conversacion;
  expect(casillasDe(hilo, hilo.i).slice(0, 4)).toEqual([
    { letra: 'n', como: 'suya' },
    { letra: 'o', como: 'proxima' },
    { letra: 'l', como: 'vieja' },
    { letra: null, como: 'vieja' },
  ]);
  expect(casillasDe(hilo, null).every(({ como }) => como === 'vieja')).toBe(true);
});

describe('los bytes escritos', () => {
  it('se leen sin los espacios', () => {
    expect(leerBytes(' 4hola 3sol')).toBe('4hola3sol');
  });

  it.each([
    ['  ', /algún byte/u],
    ['3año', /La eñe no/u],
    ['4Hola', /letras minúsculas/u],
    ['9'.repeat(19), /18 bytes/u],
  ])('de «%s» se dice qué hay que corregir', (escrito, error) => {
    const leidos = leerBytes(escrito);
    expect(typeof leidos === 'string' ? '' : leidos.error).toMatch(error);
  });
});

describe('los mensajes que se ven', () => {
  it('si caben, todos', () => {
    expect(losQueCaben([])).toEqual({ antes: 0, seVen: [] });
    expect(losQueCaben(['hola', 'sol', 'sal'])).toEqual({ antes: 0, seVen: ['hola', 'sol', 'sal'] });
  });
  it('si no, los últimos, y se dice cuántos hay antes', () => {
    expect(losQueCaben(['', 'hola', 'sol', 'hola'])).toEqual({ antes: 1, seVen: ['hola', 'sol', 'hola'] });
    // Un mensaje vacío también ocupa: se escribe «vacío».
    expect(losQueCaben(Array.from({ length: 18 }, () => ''))).toEqual({ antes: 16, seVen: ['', ''] });
  });
  it('el último se ve aunque no quepa', () => {
    expect(losQueCaben(['hola', 'x'.repeat(30)])).toEqual({ antes: 1, seVen: ['x'.repeat(30)] });
  });
});
