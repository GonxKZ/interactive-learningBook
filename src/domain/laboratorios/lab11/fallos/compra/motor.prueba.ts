import { describe, expect, it } from 'vitest';
import {
  alternativasDeCompra,
  avanzarCompra,
  iniciarCompra,
  quieta,
  saldo,
  siguienteDeCompra,
} from './motor.ts';
import type { AccionDeCompra, ConfiguracionDeCompra, EstadoDeCompra, Servicio } from './tipos.ts';
import { SERVICIOS } from './tipos.ts';

const segura: ConfiguracionDeCompra = {
  modo: 'compra',
  reparto: 'orquestacion',
  claves: true,
  recuerdaAnuladas: true,
  intentos: 2,
  rechazan: [],
  apagados: [],
  percances: { perdidos: 0, duplicados: 0, prisas: 0 },
  piloto: { pierde: [], duplica: [], retrasa: [] },
  precio: 40,
  viajeMs: 40,
  plazoMs: 1000,
};
const con = (cambios: Partial<ConfiguracionDeCompra>): EstadoDeCompra =>
  iniciarCompra({ ...segura, ...cambios });

const hacer = (estado: EstadoDeCompra, ...acciones: AccionDeCompra[]): EstadoDeCompra =>
  acciones.reduce((actual, accion) => avanzarCompra(actual, accion).estado, estado);

function hastaElFinal(estado: EstadoDeCompra): EstadoDeCompra {
  let actual = estado;
  for (let paso = 0; paso < 200; paso += 1) {
    const accion = siguienteDeCompra(actual);
    if (accion === null) return actual;
    actual = avanzarCompra(actual, accion).estado;
  }
  throw new Error('la compra no termina');
}

const saldos = (estado: EstadoDeCompra): readonly number[] =>
  SERVICIOS.map((servicio) => saldo(estado, servicio));
const enCamino = (estado: EstadoDeCompra): readonly string[] => estado.enCamino.map(({ id }) => id);

describe('lo que le falta al coordinador cuando se pierde un mensaje', () => {
  const pedida = hacer(con({}), { tipo: 'compra' });
  const leFalta = (estado: EstadoDeCompra, mensaje: string): string | null => {
    const [suceso] = avanzarCompra(estado, { tipo: 'pierde', mensaje }).sucesos;
    return suceso?.tipo === 'se-pierde' ? suceso.leFalta : null;
  };

  it('la respuesta, si no hay nada más en camino', () => {
    expect(leFalta(pedida, 'haz-pedidos-1')).toBe('la-respuesta');
    const contestada = hacer(pedida, { tipo: 'entrega', mensaje: 'haz-pedidos-1' });
    expect(leFalta(contestada, 'hecho-pedidos-1')).toBe('la-respuesta');
  });

  it('nada todavía, si queda una copia', () => {
    const repetida = hacer(pedida, { tipo: 'duplica', mensaje: 'haz-pedidos-1' });
    expect(leFalta(repetida, 'haz-pedidos-1')).toBe('queda-otro');
    expect(leFalta(repetida, 'haz-pedidos-1-copia-1')).toBe('queda-otro');
  });

  it('nada, si ya tenía la respuesta', () => {
    const siguiente = hacer(
      pedida,
      { tipo: 'duplica', mensaje: 'haz-pedidos-1' },
      { tipo: 'entrega', mensaje: 'haz-pedidos-1' },
      { tipo: 'duplica', mensaje: 'hecho-pedidos-1' },
      { tipo: 'entrega', mensaje: 'hecho-pedidos-1' },
    );
    expect(enCamino(siguiente)).toEqual([
      'haz-pedidos-1-copia-1',
      'hecho-pedidos-1-copia-1',
      'haz-almacen-1',
    ]);
    expect(leFalta(siguiente, 'haz-pedidos-1-copia-1')).toBe('nada');
    expect(leFalta(siguiente, 'hecho-pedidos-1-copia-1')).toBe('nada');
    expect(leFalta(siguiente, 'haz-almacen-1')).toBe('la-respuesta');
  });

  it('nada, si se rindió y lo que se pierde es la petición que ya no quiere', () => {
    const rendido = hacer(
      con({ intentos: 1, percances: { perdidos: 1, duplicados: 0, prisas: 1 } }),
      { tipo: 'compra' },
      { tipo: 'vence' },
    );
    expect(leFalta(rendido, 'haz-pedidos-1')).toBe('nada');
    expect(leFalta(rendido, 'deshaz-pedidos-1')).toBe('la-respuesta');
  });
});

describe('las copias que hace la red', () => {
  it('se numeran aparte de las peticiones del coordinador, aunque salgan de otra copia', () => {
    const estado = hacer(
      con({}),
      { tipo: 'compra' },
      { tipo: 'duplica', mensaje: 'haz-pedidos-1' },
      { tipo: 'duplica', mensaje: 'haz-pedidos-1-copia-1' },
      { tipo: 'vence' },
    );
    expect(enCamino(estado)).toEqual([
      'haz-pedidos-1',
      'haz-pedidos-1-copia-1',
      'haz-pedidos-1-copia-2',
      'haz-pedidos-2',
    ]);
  });
});

describe('una compra con coordinador', () => {
  it('no ha pedido nada a nadie hasta que el cliente compra', () => {
    const estado = con({});
    expect(estado.fase).toBe('sin-empezar');
    expect(enCamino(estado)).toEqual([]);
    expect(alternativasDeCompra(estado)).toEqual([{ tipo: 'compra' }]);
  });

  it('pide cada paso cuando el anterior ha contestado', () => {
    let estado = hacer(con({}), { tipo: 'compra' });
    expect(enCamino(estado)).toEqual(['haz-pedidos-1']);
    estado = hacer(estado, { tipo: 'entrega', mensaje: 'haz-pedidos-1' });
    expect(saldos(estado)).toEqual([1, 0, 0, 0]);
    expect(enCamino(estado)).toEqual(['hecho-pedidos-1']);
    estado = hacer(estado, { tipo: 'entrega', mensaje: 'hecho-pedidos-1' });
    expect(enCamino(estado)).toEqual(['haz-almacen-1']);
  });

  it('acaba con los cuatro pasos hechos si nada falla', () => {
    const final = hastaElFinal(con({}));
    expect(final.fase).toBe('completa');
    expect(saldos(final)).toEqual([1, 1, 1, 1]);
    // Cuatro peticiones y cuatro respuestas, a 40 ms cada una.
    expect(final.ms).toBe(320);
    expect(quieta(final)).toBe(true);
  });

  it('si el último paso no se puede hacer, compensa los otros tres del último al primero', () => {
    const orden: Servicio[] = [];
    let estado = con({ rechazan: ['envios'] });
    for (let accion = siguienteDeCompra(estado); accion !== null; accion = siguienteDeCompra(estado)) {
      const transicion = avanzarCompra(estado, accion);
      for (const suceso of transicion.sucesos) if (suceso.tipo === 'compensa') orden.push(suceso.servicio);
      estado = transicion.estado;
    }
    expect(orden).toEqual(['pagos', 'almacen', 'pedidos']);
    expect(estado.fase).toBe('anulada');
    expect(saldos(estado)).toEqual([0, 0, 0, 0]);
    // Compensar no borra: quedan el cobro y la devolución.
    expect(estado.servicios.pagos).toMatchObject({ hechas: 1, compensadas: 1 });
    expect(estado.servicios.envios).toMatchObject({ hechas: 0, compensadas: 0 });
  });

  it('si el primero no se puede hacer, no hay nada que compensar', () => {
    const final = hastaElFinal(con({ rechazan: ['pedidos'] }));
    expect(final.fase).toBe('anulada');
    expect(saldos(final)).toEqual([0, 0, 0, 0]);
    expect(final.ms).toBe(80);
  });
});

describe('cuando se pierde una respuesta', () => {
  const hastaCobrar = (cambios: Partial<ConfiguracionDeCompra>): EstadoDeCompra =>
    hacer(
      con(cambios),
      { tipo: 'compra' },
      { tipo: 'entrega', mensaje: 'haz-pedidos-1' },
      { tipo: 'entrega', mensaje: 'hecho-pedidos-1' },
      { tipo: 'entrega', mensaje: 'haz-almacen-1' },
      { tipo: 'entrega', mensaje: 'hecho-almacen-1' },
      { tipo: 'entrega', mensaje: 'haz-pagos-1' },
      { tipo: 'pierde', mensaje: 'hecho-pagos-1' },
      { tipo: 'vence' },
    );

  it('el coordinador lo vuelve a pedir', () => {
    const estado = hastaCobrar({});
    expect(enCamino(estado)).toEqual(['haz-pagos-2']);
    expect(estado.pedidas).toBe(2);
    expect(estado.ms).toBe(6 * 40 + 1000 - 40);
  });

  it('sin claves, el segundo intento cobra otra vez', () => {
    const estado = hacer(hastaCobrar({ claves: false }), { tipo: 'entrega', mensaje: 'haz-pagos-2' });
    expect(saldo(estado, 'pagos')).toBe(2);
  });

  it('con claves, repite la respuesta y no vuelve a cobrar', () => {
    const { estado, sucesos } = avanzarCompra(hastaCobrar({}), { tipo: 'entrega', mensaje: 'haz-pagos-2' });
    expect(saldo(estado, 'pagos')).toBe(1);
    expect(enCamino(estado)).toEqual(['hecho-pagos-2']);
    expect(sucesos[0]).toMatchObject({ tipo: 'ya-lo-sabia', servicio: 'pagos', recuerdo: 'hecha' });
  });

  it('agotados los intentos se rinde y compensa también el paso del que no sabe nada', () => {
    const estado = hacer(hastaCobrar({}), { tipo: 'pierde', mensaje: 'haz-pagos-2' }, { tipo: 'vence' });
    expect(estado.fase).toBe('atras');
    expect(enCamino(estado)).toEqual(['deshaz-pagos-1']);
  });
});

describe('cuando la anulación adelanta a la petición', () => {
  const adelantada = (recuerdaAnuladas: boolean): EstadoDeCompra => {
    const estado = hacer(
      con({ recuerdaAnuladas, intentos: 1, percances: { perdidos: 0, duplicados: 0, prisas: 1 } }),
      { tipo: 'compra' },
      { tipo: 'entrega', mensaje: 'haz-pedidos-1' },
      { tipo: 'entrega', mensaje: 'hecho-pedidos-1' },
      { tipo: 'entrega', mensaje: 'haz-almacen-1' },
      { tipo: 'entrega', mensaje: 'hecho-almacen-1' },
      // El coordinador se cansa con la petición a pagos todavía en camino.
      { tipo: 'vence' },
      { tipo: 'entrega', mensaje: 'deshaz-pagos-1' },
    );
    return hacer(estado, { tipo: 'entrega', mensaje: 'haz-pagos-1' });
  };

  it('si pagos no apunta lo anulado, acaba cobrando una compra que ya no existe', () => {
    expect(saldo(adelantada(false), 'pagos')).toBe(1);
  });

  it('si lo apunta, la petición que llega tarde no cobra nada', () => {
    const estado = adelantada(true);
    expect(saldo(estado, 'pagos')).toBe(0);
    expect(estado.servicios.pagos.recuerdo).toBe('anulada');
  });
});

describe('una compra sin coordinador', () => {
  it('cada servicio avisa al siguiente y nadie contesta a nadie', () => {
    const estado = hacer(
      con({ reparto: 'coreografia' }),
      { tipo: 'compra' },
      { tipo: 'entrega', mensaje: 'haz-pedidos-1' },
    );
    expect(enCamino(estado)).toEqual(['haz-almacen-1']);
    const final = hastaElFinal(estado);
    expect(final.fase).toBe('completa');
    expect(saldos(final)).toEqual([1, 1, 1, 1]);
    // La mitad de mensajes que con coordinador.
    expect(final.ms).toBe(160);
  });

  it('el rechazo del último vuelve atrás de servicio en servicio', () => {
    const final = hastaElFinal(con({ reparto: 'coreografia', rechazan: ['envios'] }));
    expect(final.fase).toBe('anulada');
    expect(saldos(final)).toEqual([0, 0, 0, 0]);
  });

  it('un aviso perdido se vuelve a mandar porque la cola lo guarda', () => {
    const perdido = hacer(
      con({ reparto: 'coreografia' }),
      { tipo: 'compra' },
      { tipo: 'pierde', mensaje: 'haz-pedidos-1' },
    );
    expect(alternativasDeCompra(perdido)).toEqual([{ tipo: 'vence' }]);
    expect(enCamino(hacer(perdido, { tipo: 'vence' }))).toEqual(['haz-pedidos-2']);
  });

  it('un aviso repetido, sin claves, hace dos veces ese paso y todos los que siguen', () => {
    const estado = hacer(
      con({ reparto: 'coreografia', claves: false }),
      { tipo: 'compra' },
      { tipo: 'entrega', mensaje: 'haz-pedidos-1' },
      { tipo: 'entrega', mensaje: 'haz-almacen-1' },
      { tipo: 'duplica', mensaje: 'haz-pagos-1' },
    );
    expect(enCamino(estado)).toEqual(['haz-pagos-1', 'haz-pagos-1-copia-1']);
    expect(saldos(hastaElFinal(estado))).toEqual([1, 1, 2, 2]);
  });
});

describe('un servicio apagado', () => {
  it('no recibe nada, y su mensaje espera a que vuelva', () => {
    const estado = hacer(con({ apagados: ['pedidos'] }), { tipo: 'compra' });
    const { estado: despues, sucesos } = avanzarCompra(estado, {
      tipo: 'entrega',
      mensaje: 'haz-pedidos-1',
    });
    expect(despues).toBe(estado);
    expect(sucesos[0]?.tipo).toBe('no-procede');
    // Nadie va a contestar, así que el coordinador se puede cansar sin que haga falta ninguna prisa.
    expect(alternativasDeCompra(estado)).toEqual([
      { tipo: 'vence' },
      { tipo: 'enciende', servicio: 'pedidos' },
    ]);
  });

  it('si no vuelve a tiempo, el coordinador se rinde y compensa lo anterior', () => {
    const final = hastaElFinal(con({ apagados: ['pagos'] }));
    expect(final.fase).toBe('anulada');
    expect(final.quedan.prisas).toBe(0);
    expect(final.servicios.almacen).toMatchObject({ hechas: 1, compensadas: 1 });
    expect(saldos(final)).toEqual([0, 0, 0, 0]);
  });

  it('una anulación sí espera a que vuelva, porque hay que insistir hasta que la acepte', () => {
    const rendido = hacer(con({ apagados: ['pedidos'], intentos: 1 }), { tipo: 'compra' }, { tipo: 'vence' });
    expect(rendido.fase).toBe('atras');
    expect(enCamino(rendido)).toEqual(['haz-pedidos-1', 'deshaz-pedidos-1']);
    expect(alternativasDeCompra(rendido)).toEqual([{ tipo: 'enciende', servicio: 'pedidos' }]);
  });

  it('cuando vuelve, la compra sigue', () => {
    const apagado = hacer(
      con({ apagados: ['pagos'] }),
      { tipo: 'compra' },
      { tipo: 'entrega', mensaje: 'haz-pedidos-1' },
      { tipo: 'entrega', mensaje: 'hecho-pedidos-1' },
      { tipo: 'entrega', mensaje: 'haz-almacen-1' },
      { tipo: 'entrega', mensaje: 'hecho-almacen-1' },
    );
    const final = hastaElFinal(hacer(apagado, { tipo: 'enciende', servicio: 'pagos' }));
    expect(final.fase).toBe('completa');
    expect(saldos(final)).toEqual([1, 1, 1, 1]);
  });

  it('se puede apagar con la compra en marcha, y dos veces no', () => {
    const apagado = hacer(con({}), { tipo: 'apaga', servicio: 'pagos' });
    expect(apagado.servicios.pagos.encendido).toBe(false);
    expect(avanzarCompra(apagado, { tipo: 'apaga', servicio: 'pagos' }).estado).toBe(apagado);
    expect(avanzarCompra(con({}), { tipo: 'enciende', servicio: 'pagos' }).sucesos[0]?.tipo).toBe(
      'no-procede',
    );
  });
});

describe('lo que puede pasar', () => {
  it('ofrece perder, duplicar o impacientarse mientras quede de cada percance', () => {
    const estado = hacer(con({ percances: { perdidos: 1, duplicados: 1, prisas: 1 } }), { tipo: 'compra' });
    expect(alternativasDeCompra(estado)).toEqual([
      { tipo: 'entrega', mensaje: 'haz-pedidos-1' },
      { tipo: 'pierde', mensaje: 'haz-pedidos-1' },
      { tipo: 'duplica', mensaje: 'haz-pedidos-1' },
      { tipo: 'vence' },
    ]);
    const perdido = hacer(estado, { tipo: 'pierde', mensaje: 'haz-pedidos-1' });
    expect(perdido.quedan.perdidos).toBe(0);
    const duplicado = hacer(estado, { tipo: 'duplica', mensaje: 'haz-pedidos-1' });
    expect(duplicado.quedan.duplicados).toBe(0);
    const impaciente = hacer(estado, { tipo: 'vence' });
    expect(impaciente.quedan.prisas).toBe(0);
  });

  it('el piloto sigue su plan: pierde, duplica y deja para el final lo que se le diga', () => {
    const pierde = hacer(
      con({
        percances: { perdidos: 1, duplicados: 0, prisas: 0 },
        piloto: { pierde: ['haz-pedidos-1'], duplica: [], retrasa: [] },
      }),
      { tipo: 'compra' },
    );
    expect(siguienteDeCompra(pierde)).toEqual({ tipo: 'pierde', mensaje: 'haz-pedidos-1' });
    const duplica = hacer(
      con({
        percances: { perdidos: 0, duplicados: 1, prisas: 0 },
        piloto: { pierde: [], duplica: ['haz-pedidos-1'], retrasa: [] },
      }),
      { tipo: 'compra' },
    );
    expect(siguienteDeCompra(duplica)).toEqual({ tipo: 'duplica', mensaje: 'haz-pedidos-1' });
    const retrasa = hacer(
      con({
        percances: { perdidos: 0, duplicados: 0, prisas: 1 },
        piloto: { pierde: [], duplica: [], retrasa: ['haz-pedidos-1'] },
      }),
      { tipo: 'compra' },
    );
    expect(siguienteDeCompra(retrasa)).toEqual({ tipo: 'vence' });
  });

  it('un mensaje que no está en camino no llega, ni se pierde, ni se repite', () => {
    const estado = hacer(con({}), { tipo: 'compra' });
    for (const tipo of ['entrega', 'pierde', 'duplica'] as const) {
      const transicion = avanzarCompra(estado, { tipo, mensaje: 'haz-envios-7' });
      expect(transicion.estado).toBe(estado);
      expect(transicion.sucesos[0]?.tipo).toBe('no-procede');
    }
  });

  it('no se puede comprar dos veces, ni se acaba un plazo que nadie espera', () => {
    const empezada = hacer(con({}), { tipo: 'compra' });
    expect(avanzarCompra(empezada, { tipo: 'compra' }).estado).toBe(empezada);
    const final = hastaElFinal(con({}));
    expect(avanzarCompra(final, { tipo: 'vence' }).estado).toBe(final);
    expect(alternativasDeCompra(final)).toEqual([]);
  });
});
