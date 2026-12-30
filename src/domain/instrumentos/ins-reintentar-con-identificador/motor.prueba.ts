import { describe, expect, it } from 'vitest';
import { aSuNombre } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { mesaDeLosReintentos, motor } from './instrumento.ts';

const escena = (id: string): Configuracion => {
  const suya = mesaDeLosReintentos.escenarios.find((una) => una.id === id);
  if (suya === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return suya.configuracion;
};
const acabar = (configuracion: Configuracion): Estado => {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    ({ estado } = motor.reducir(estado, accion));
  return estado;
};
const seguir = (configuracion: Configuracion, acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, motor.iniciar(configuracion));
const llega = (clase: 'peticion' | 'respuesta', intento: number): Accion => ({
  tipo: 'llega',
  paquete: { clase, intento },
});

describe('la petición que llega tarde', () => {
  const HISTORIA = escena('llega-tras-devolver');

  it('con identificador encuentra la entrada devuelta, como en `tarde.py`', () => {
    const { entradas, sabe } = acabar(HISTORIA);
    expect(entradas).toEqual([{ butaca: 1, estado: 'devuelta' }]);
    expect(sabe).toEqual(entradas);
  });

  it('sin identificador vende otra', () => {
    const { entradas } = acabar({ ...HISTORIA, conIdentificador: false });
    expect(entradas).toEqual([
      { butaca: 1, estado: 'devuelta' },
      { butaca: 2, estado: 'vendida' },
    ]);
  });

  it('si la tienda lo ha tirado también vende otra, como en `tarde.py olvida`', () => {
    expect(acabar(escena('lo-ha-tirado')).entradas).toHaveLength(2);
  });
});

describe('lo que puede hacer Ana', () => {
  const LIBRE = escena('libre');

  it('deja de insistir cuando le contestan, y devuelve la entrada una sola vez', () => {
    const contestada = seguir(LIBRE, [{ tipo: 'pide' }, llega('peticion', 1), llega('respuesta', 1)]);
    const puede = (estado: Estado) => motor.alternativas?.(estado).map(({ tipo }) => tipo);
    expect(puede(contestada)).toEqual(['devuelve']);
    const devuelta = motor.reducir(contestada, { tipo: 'devuelve' }).estado;
    expect(puede(devuelta)).toEqual(['olvida']);
    expect(aSuNombre(devuelta)).toBe(0);
  });

  it('una respuesta de antes de devolverla no se la devuelve a ella', () => {
    const estado = seguir(LIBRE, [
      { tipo: 'pide' },
      { tipo: 'pide' },
      llega('peticion', 1),
      llega('peticion', 2),
      llega('respuesta', 1),
      { tipo: 'devuelve' },
      llega('respuesta', 2),
    ]);
    expect(estado.sabe).toEqual([{ butaca: 1, estado: 'devuelta' }]);
  });

  it('una acción que ahora no toca deja todo como estaba', () => {
    const inicio = motor.iniciar(LIBRE);
    for (const accion of [{ tipo: 'devuelve' }, { tipo: 'olvida' }, llega('peticion', 1)] as const) {
      const { estado, sucesos } = motor.reducir(inicio, accion);
      expect(estado).toBe(inicio);
      expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['Ahora no puede ocurrir eso.']);
    }
  });
});

it('lo que se cuenta es lo que dice cada paquete', () => {
  let estado = motor.iniciar(escena('llega-tras-devolver'));
  const contado: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    contado.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  expect(contado).toEqual([
    'Ana pide una entrada y le pone un identificador, 7f3a.',
    'No le han contestado y la pide otra vez. La petición 2 es igual que la primera, también en el identificador.',
    'Llega la petición 1. La tienda vende la butaca 1 y apunta que es la de 7f3a.',
    'A Ana le llega la respuesta a la 1, con la butaca 1, vendida.',
    'Ana se arrepiente y devuelve la butaca 1.',
    'Llega la petición 2. 7f3a ya está apuntado, así que no se vende nada. Se contesta con la butaca 1, devuelta.',
    'A Ana le llega la respuesta a la 2, con la butaca 1, devuelta. De esa butaca ya sabía.',
  ]);
});
