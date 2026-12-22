import { describe, expect, it } from 'vitest';
import { alternativasDeCompra, avanzarCompra, iniciarCompra, siguienteDeCompra } from './motor.ts';
import { describirCompra, narrarCompra } from './narrar.ts';
import { examinarCompra, piezasDeCompra } from './piezas.ts';
import type { AccionDeCompra, ConfiguracionDeCompra, EstadoDeCompra } from './tipos.ts';

const segura: ConfiguracionDeCompra = {
  modo: 'compra',
  reparto: 'orquestacion',
  claves: true,
  recuerdaAnuladas: true,
  intentos: 2,
  rechazan: [],
  apagados: [],
  percances: { perdidos: 1, duplicados: 1, prisas: 1 },
  piloto: { pierde: [], duplica: [], retrasa: [] },
  precio: 40,
  viajeMs: 40,
  plazoMs: 1000,
};
const con = (cambios: Partial<ConfiguracionDeCompra>): EstadoDeCompra =>
  iniciarCompra({ ...segura, ...cambios });
const hacer = (estado: EstadoDeCompra, ...acciones: AccionDeCompra[]): EstadoDeCompra =>
  acciones.reduce((actual, accion) => avanzarCompra(actual, accion).estado, estado);
const entrega = (...mensajes: string[]): AccionDeCompra[] =>
  mensajes.map((mensaje) => ({ tipo: 'entrega', mensaje }));

const textos = (estado: EstadoDeCompra, accion: AccionDeCompra): string =>
  avanzarCompra(estado, accion)
    .sucesos.map((suceso) => narrarCompra(suceso).texto)
    .join(' ');
const valor = (estado: EstadoDeCompra, id: string): string | undefined => examinarCompra(estado, id)?.valor;

const ACABADA: AccionDeCompra[] = [
  { tipo: 'compra' },
  ...entrega('haz-pedidos-1', 'hecho-pedidos-1', 'haz-almacen-1', 'hecho-almacen-1'),
  ...entrega('haz-pagos-1', 'hecho-pagos-1'),
];

describe('lo que cuenta la compra', () => {
  it('dice quién pide cada cosa y qué hace cada servicio', () => {
    expect(textos(con({}), { tipo: 'compra' })).toBe(
      'El cliente pulsa «comprar». El coordinador pide al servicio de pedidos que abra el pedido.',
    );
    const pedido = hacer(con({}), { tipo: 'compra' });
    expect(textos(pedido, { tipo: 'entrega', mensaje: 'haz-pedidos-1' })).toBe(
      'El servicio de pedidos abre el pedido. Contesta al coordinador: «hecho».',
    );
  });

  it('con dos cobros, dice que es el segundo de la misma compra', () => {
    const estado = hacer(
      con({ claves: false }),
      ...ACABADA.slice(0, -1),
      { tipo: 'pierde', mensaje: 'hecho-pagos-1' },
      { tipo: 'vence' },
    );
    expect(textos(estado, { tipo: 'entrega', mensaje: 'haz-pagos-2' })).toContain(
      'El servicio de pagos cobra 40 € otra vez: ya son 2 cobros de la misma compra.',
    );
  });

  it('cuando se pierde la respuesta, avisa de que el trabajo está hecho y nadie lo sabe', () => {
    const estado = hacer(con({}), ...ACABADA.slice(0, -1));
    expect(textos(estado, { tipo: 'pierde', mensaje: 'hecho-pagos-1' })).toBe(
      'Se pierde la respuesta de pagos: «hecho». Lo que pidió el coordinador está hecho, pero él no lo sabe.',
    );
    expect(textos(hacer(estado, { tipo: 'pierde', mensaje: 'hecho-pagos-1' }), { tipo: 'vence' })).toBe(
      'Se acaba el plazo y el servicio de pagos no ha contestado. No hay forma de saber si lo hizo. El coordinador pide otra vez al servicio de pagos que cobre la compra.',
    );
  });

  it('una devolución que no corresponde a ningún cobro se cuenta como lo que es', () => {
    const estado = hacer(
      con({ claves: false, intentos: 1 }),
      ...ACABADA.slice(0, -2),
      { tipo: 'pierde', mensaje: 'haz-pagos-1' },
      { tipo: 'vence' },
    );
    expect(textos(estado, { tipo: 'entrega', mensaje: 'deshaz-pagos-1' })).toContain(
      'devuelve 40 € que no había cobrado',
    );
  });

  it('describe cada cosa que puede pasar con palabras distintas', () => {
    let estado = con({ apagados: ['envios'] });
    for (let accion = siguienteDeCompra(estado); accion !== null; accion = siguienteDeCompra(estado)) {
      const descripciones = alternativasDeCompra(estado).map((una) => describirCompra(una));
      expect(new Set(descripciones).size).toBe(descripciones.length);
      ({ estado } = avanzarCompra(estado, accion));
    }
    expect(describirCompra({ tipo: 'entrega', mensaje: 'haz-pagos-2' })).toBe(
      'Llega la 2.ª petición a pagos',
    );
    expect(describirCompra({ tipo: 'pierde', mensaje: 'lo que sea' })).toBe(
      'Se pierde un mensaje que no existe',
    );
  });
});

describe('lo que se puede examinar en la compra', () => {
  it('el coordinador cree lo que le han contestado, no lo que ha pasado', () => {
    const cobrado = hacer(con({}), ...ACABADA.slice(0, -1));
    expect(valor(cobrado, 'pagos')).toBe('hecho');
    expect(valor(cobrado, 'coordinador/pagos')).toBe('espera respuesta');
    const enterado = hacer(cobrado, ...entrega('hecho-pagos-1'));
    expect(valor(enterado, 'coordinador/pagos')).toBe('hecho');
    expect(valor(enterado, 'coordinador/envios')).toBe('espera respuesta');
  });

  it('lo anulado, lo que no se pudo y lo que nadie llegó a pedir son cosas distintas', () => {
    let estado = con({ rechazan: ['pagos'] });
    for (let accion = siguienteDeCompra(estado); accion !== null; accion = siguienteDeCompra(estado)) {
      ({ estado } = avanzarCompra(estado, accion));
    }
    const sabe = ['pedidos', 'almacen', 'pagos', 'envios'].map((id) => valor(estado, `coordinador/${id}`));
    expect(sabe).toEqual(['anulado', 'anulado', 'no pudo', 'sin pedir']);
    expect(valor(estado, 'coordinador')).toBe('compra anulada');
    expect(valor(estado, 'cliente')).toBe('se queda sin comprar');
  });

  it('en la cuenta del cliente quedan el cobro y la devolución', () => {
    let estado = con({ rechazan: ['envios'], percances: { perdidos: 0, duplicados: 0, prisas: 0 } });
    const cuentas = new Set<string | undefined>();
    for (let accion = siguienteDeCompra(estado); accion !== null; accion = siguienteDeCompra(estado)) {
      ({ estado } = avanzarCompra(estado, accion));
      cuentas.add(valor(estado, 'cliente/cuenta'));
    }
    expect([...cuentas]).toEqual(['sin movimientos', '−40 €', '0 €']);
    expect(examinarCompra(estado, 'pagos')?.partes).toEqual([
      'pagos/hecho-1',
      'pagos/anulado-1',
      'pagos/clave',
    ]);
    expect(examinarCompra(estado, 'pagos/anulado-1')?.nombre).toBe('Devolución de 40 €');
  });

  it('sin coordinador no hay coordinador, y los avisos perdidos están en la cola', () => {
    const estado = hacer(
      con({ reparto: 'coreografia' }),
      { tipo: 'compra' },
      { tipo: 'pierde', mensaje: 'haz-pedidos-1' },
    );
    expect(piezasDeCompra(estado)).not.toContain('coordinador');
    expect(examinarCompra(estado, 'coordinador')).toBeNull();
    expect(examinarCompra(estado, 'avisos')?.partes).toEqual(['haz-pedidos-1']);
    expect(examinarCompra(estado, 'haz-pedidos-1')?.padre).toBe('avisos');
  });

  it('un mensaje hacia un servicio apagado espera a que vuelva', () => {
    const estado = hacer(con({ apagados: ['pedidos'] }), { tipo: 'compra' });
    expect(examinarCompra(estado, 'haz-pedidos-1')).toMatchObject({
      valor: 'nadie lo recibe',
      relaciones: [{ tipo: 'espera', hacia: 'pedidos' }],
    });
    expect(valor(estado, 'pedidos')).toBe('apagado');
  });

  it('lo que no existe no se puede examinar', () => {
    for (const id of [
      '',
      'nada',
      'pagos/hecho-1',
      'pagos/hecho-0',
      'coordinador/x',
      'haz-pagos-1',
      'peticion-1',
    ]) {
      expect(examinarCompra(con({}), id), id).toBeNull();
    }
    expect(examinarCompra(con({ claves: false }), 'pagos/clave')).toBeNull();
    expect(examinarCompra(con({}), 'avisos')).toBeNull();
  });
});
