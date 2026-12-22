/** Qué contesta cada pieza de una compra cuando el lector la señala, palabra por palabra. */
import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../../nucleo/motor.ts';
import { avanzarCompra, iniciarCompra } from './motor.ts';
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

function pieza(estado: EstadoDeCompra, id: string): PiezaViva {
  const suya = examinarCompra(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}
const valor = (estado: EstadoDeCompra, id: string): string => pieza(estado, id).valor;

/** Un estado con esas cuentas en un servicio, sin tener que contar la historia que lleva a él. */
const conCuentas = (hechas: number, compensadas: number): EstadoDeCompra => {
  const estado = con({});
  const pagos = { ...estado.servicios.pagos, hechas, compensadas };
  return { ...estado, servicios: { ...estado.servicios, pagos } };
};

const HASTA_PAGOS: readonly AccionDeCompra[] = [
  { tipo: 'compra' },
  ...entrega('haz-pedidos-1', 'hecho-pedidos-1', 'haz-almacen-1', 'hecho-almacen-1'),
];

describe('la cuenta del cliente', () => {
  it.each([
    [0, 0, 'sin movimientos'],
    [1, 0, '−40 €'],
    [2, 0, '−80 €'],
    [1, 1, '0 €'],
    [0, 1, '40 €'],
  ])('con %i cobros y %i devoluciones', (hechas, compensadas, saldo) => {
    expect(pieza(conCuentas(hechas, compensadas), 'cliente/cuenta')).toMatchObject({
      valor: saldo,
      cifras: [
        { nombre: 'Cobros', valor: `${hechas}` },
        { nombre: 'Devoluciones', valor: `${compensadas}` },
      ],
    });
  });

  it('solo dice que suma cero cuando hay un cobro y su devolución', () => {
    const sumaCero = (hechas: number, compensadas: number): boolean =>
      pieza(conCuentas(hechas, compensadas), 'cliente/cuenta').explicacion.startsWith('Suma cero');
    expect(sumaCero(1, 1)).toBe(true);
    expect(sumaCero(2, 2)).toBe(true);
    expect([sumaCero(0, 0), sumaCero(1, 0), sumaCero(2, 1), sumaCero(0, 1)]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe('los datos de un servicio', () => {
  it.each([
    [0, 0, 'sin nada hecho'],
    [1, 0, 'hecho'],
    [2, 0, 'hecho 2 veces'],
    [1, 1, 'hecho y anulado'],
    [2, 1, 'hecho 2 veces y anulado una'],
    [3, 2, 'hecho 3 veces y anulado 2'],
    [0, 1, 'anulado sin haberlo hecho'],
    [1, 2, 'anulado sin haberlo hecho'],
  ])('hecho %i veces y compensado %i', (hechas, compensadas, resumen) => {
    expect(valor(conCuentas(hechas, compensadas), 'pagos')).toBe(resumen);
  });

  it('se llaman sin el artículo y con mayúscula', () => {
    const nombres = ['pedidos', 'almacen', 'pagos', 'envios'].map((id) => pieza(con({}), id).nombre);
    expect(nombres).toEqual(['Servicio de pedidos', 'Almacén', 'Servicio de pagos', 'Servicio de envíos']);
  });

  it('cada cosa que hace deja un apunte, y anularla deja otro', () => {
    const estado = conCuentas(2, 1);
    expect(pieza(estado, 'pagos').partes).toEqual([
      'pagos/hecho-1',
      'pagos/hecho-2',
      'pagos/anulado-1',
      'pagos/clave',
    ]);
    expect(pieza(estado, 'pagos/hecho-1')).toMatchObject({
      id: 'pagos/hecho-1',
      padre: 'pagos',
      nombre: 'Cobro de 40 €',
      valor: 'apuntado',
      explicacion:
        'Está escrito en los datos de pagos desde que se hizo, y cualquiera que los mire lo ve, aunque la compra todavía no haya acabado.',
    });
    expect(pieza(estado, 'pagos/hecho-2').nombre).toBe('Cobro de 40 €, por 2.ª vez');
    expect(pieza(estado, 'pagos/anulado-1')).toMatchObject({
      id: 'pagos/anulado-1',
      nombre: 'Devolución de 40 €',
      valor: 'apuntado después',
      explicacion: 'Es un apunte nuevo. No borra el anterior: lo compensa.',
    });
  });

  it('solo se examinan los apuntes que hay', () => {
    const estado = conCuentas(1, 0);
    for (const id of [
      'pagos/hecho-2',
      'pagos/hecho-0',
      'pagos/hecho-1x',
      'pagos/hecho-1/x',
      'pagos/anulado-1',
      'pagos/x',
      'pagos/',
      'pagosa',
      'almacen/hecho-1',
    ]) {
      expect(examinarCompra(estado, id), id).toBeNull();
    }
  });

  it('la clave dice lo que recuerda el servicio, y de dónde sale la idea', () => {
    const cobrado = hacer(con({}), ...HASTA_PAGOS, ...entrega('haz-pagos-1'));
    expect(valor(con({}), 'pagos/clave')).toBe('sin apuntar');
    expect(pieza(cobrado, 'pagos/clave')).toMatchObject({
      padre: 'pagos',
      nombre: 'Clave de la compra de pagos',
      ingles: 'idempotency key',
      valor: 'hecha',
      relaciones: [{ tipo: 'protege', hacia: 'pagos' }],
      cita: {
        recurso: '16_gui_2020_aws_builders_library_making_retries_safe_idempotent_apis',
        lugar: 'p. 4',
      },
    });
    const rechazado = hacer(con({ rechazan: ['pedidos'] }), { tipo: 'compra' }, ...entrega('haz-pedidos-1'));
    expect(valor(rechazado, 'pedidos/clave')).toBe('no se pudo');
  });
});

describe('el coordinador', () => {
  const cobrando = hacer(con({}), ...HASTA_PAGOS);

  it('dice a quién espera, y desde la segunda vez, por qué intento va', () => {
    expect(valor(con({}), 'coordinador')).toBe('sin nada que hacer');
    expect(valor(hacer(con({}), ...HASTA_PAGOS.slice(0, 3)), 'coordinador')).toBe('espera al almacén');
    expect(valor(cobrando, 'coordinador')).toBe('espera a pagos');
    const otraVez = hacer(cobrando, { tipo: 'vence' });
    expect(valor(otraVez, 'coordinador')).toBe('espera a pagos, intento 2');
    const rendido = hacer(otraVez, { tipo: 'vence' });
    expect(valor(rendido, 'coordinador')).toBe('anula lo de pagos');
    expect(pieza(cobrando, 'coordinador')).toMatchObject({
      partes: ['coordinador/pedidos', 'coordinador/almacen', 'coordinador/pagos', 'coordinador/envios'],
      cita: { recurso: '16_pap_1987_garcia_molina_salem_sagas_sigmod', lugar: '§4, p. 5' },
    });
  });

  const loQueSabe = (estado: EstadoDeCompra): readonly string[] =>
    ['pedidos', 'almacen', 'pagos', 'envios'].map((id) => valor(estado, `coordinador/${id}`));

  it('sabe lo que le han contestado, y mientras deshace, lo que le falta por anular', () => {
    expect(loQueSabe(con({}))).toEqual(['sin pedir', 'sin pedir', 'sin pedir', 'sin pedir']);
    expect(loQueSabe(cobrando)).toEqual(['hecho', 'hecho', 'espera respuesta', 'sin pedir']);
    const rechazado = hacer(
      con({ rechazan: ['pagos'] }),
      ...HASTA_PAGOS,
      ...entrega('haz-pagos-1', 'no-puedo-pagos-1'),
    );
    expect(loQueSabe(rechazado)).toEqual(['hecho', 'espera a que lo anule', 'no pudo', 'sin pedir']);
    const sinAlmacen = hacer(rechazado, ...entrega('deshaz-almacen-1', 'deshecho-almacen-1'));
    expect(loQueSabe(sinAlmacen)).toEqual(['espera a que lo anule', 'anulado', 'no pudo', 'sin pedir']);
    const anulada = hacer(sinAlmacen, ...entrega('deshaz-pedidos-1', 'deshecho-pedidos-1'));
    expect(loQueSabe(anulada)).toEqual(['anulado', 'anulado', 'no pudo', 'sin pedir']);
  });

  it('lo que sabe de un servicio es un apunte suyo, no los datos del servicio', () => {
    expect(pieza(cobrando, 'coordinador/almacen')).toMatchObject({
      padre: 'coordinador',
      nombre: 'Lo que sabe del almacén',
      explicacion:
        'Lo que el coordinador tiene apuntado. Puede no coincidir con los datos del almacén, que es donde está lo que ha pasado.',
      relaciones: [
        {
          tipo: 'describe',
          hacia: 'almacen',
          explicacion: 'Es la última noticia que tiene del almacén, o lo último que pidió al almacén.',
        },
      ],
    });
    expect(examinarCompra(cobrando, 'coordinador/pagos/x')).toBeNull();
    expect(examinarCompra(con({ reparto: 'coreografia' }), 'coordinador/pagos')).toBeNull();
  });
});

describe('un mensaje en camino', () => {
  it('dice a dónde va, y lo señala', () => {
    const pedido = hacer(con({}), { tipo: 'compra' });
    expect(pieza(pedido, 'haz-pedidos-1')).toEqual({
      id: 'haz-pedidos-1',
      nombre: 'Petición a pedidos',
      partes: [],
      padre: null,
      valor: 'va a pedidos',
      explicacion: 'Está en la red. Puede llegar, perderse o llegar dos veces.',
      relaciones: [{ tipo: 'apunta', hacia: 'pedidos', explicacion: 'Es quien tiene que atenderlo.' }],
    });
    expect(pieza(hacer(pedido, ...entrega('haz-pedidos-1')), 'hecho-pedidos-1')).toEqual({
      id: 'hecho-pedidos-1',
      nombre: 'Respuesta de pedidos: «hecho»',
      partes: [],
      padre: null,
      valor: 'va hacia el coordinador',
      explicacion: 'El coordinador se entera cuando le llega, no cuando el servicio lo manda.',
      relaciones: [{ tipo: 'apunta', hacia: 'coordinador', explicacion: 'Es a quien va dirigido.' }],
    });
    const anulando = hacer(con({}), ...HASTA_PAGOS, { tipo: 'vence' }, { tipo: 'vence' });
    expect(pieza(anulando, 'deshaz-pagos-1').valor).toBe('va a pagos');
  });

  it('las copias de la red se llaman copias', () => {
    const dos = hacer(con({}), { tipo: 'compra' }, { tipo: 'duplica', mensaje: 'haz-pedidos-1' });
    expect(piezasDeCompra(dos).slice(-2)).toEqual(['haz-pedidos-1', 'haz-pedidos-1-copia-1']);
    expect(pieza(dos, 'haz-pedidos-1-copia-1').nombre).toBe('Copia de la petición a pedidos');
  });

  it('si va a un servicio apagado, espera a que vuelva', () => {
    const estado = hacer(con({ apagados: ['pedidos'] }), { tipo: 'compra' });
    expect(pieza(estado, 'haz-pedidos-1')).toMatchObject({
      valor: 'nadie lo recibe',
      explicacion: 'El servicio al que va está apagado. No puede llegar hasta que vuelva.',
      relaciones: [{ tipo: 'espera', hacia: 'pedidos', explicacion: 'No puede llegar hasta que vuelva.' }],
    });
  });

  it('sin coordinador, el que se pierde se queda en la cola de avisos', () => {
    const saliendo = hacer(con({ reparto: 'coreografia' }), { tipo: 'compra' });
    expect(valor(saliendo, 'avisos')).toBe('vacía');
    const perdido = hacer(saliendo, { tipo: 'pierde', mensaje: 'haz-pedidos-1' });
    expect(pieza(perdido, 'avisos')).toMatchObject({ valor: '1 por repetir', partes: ['haz-pedidos-1'] });
    expect(pieza(perdido, 'haz-pedidos-1')).toMatchObject({
      padre: 'avisos',
      valor: 'perdido, pendiente de repetir',
      explicacion: 'Se perdió por el camino, y la cola guarda una copia.',
      relaciones: [],
    });
    expect(pieza(perdido, 'pedidos').id).toBe('pedidos');
  });
});
