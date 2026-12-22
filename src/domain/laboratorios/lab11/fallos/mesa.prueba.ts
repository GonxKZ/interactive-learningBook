/** Lo que tiene que descubrir quien juega cada escena, comprobado con lo que calcula el motor. */
import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { EstadoDeCarga } from './carga/tipos.ts';
import { saldo } from './compra/motor.ts';
import type { EstadoDeCompra } from './compra/tipos.ts';
import { SERVICIOS } from './compra/tipos.ts';
import { mesaDeFallos } from './mesa.ts';
import type { ConfiguracionDeFallos, EstadoDeFallos } from './tipos.ts';

const { motor, escenarios } = mesaDeFallos;

function escena(id: string): (typeof escenarios)[number] {
  const suya = escenarios.find((una) => una.id === id);
  if (suya === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return suya;
}

function final(configuracion: ConfiguracionDeFallos, horizonte: number): EstadoDeFallos {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso <= horizonte; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    ({ estado } = motor.reducir(estado, accion));
  }
  throw new Error('la escena no acaba antes de su horizonte');
}

/** Cómo acaban las dos historias de una escena; la segunda es la primera si no compara nada. */
function finales(id: string): readonly [EstadoDeFallos, EstadoDeFallos] {
  const { configuracion, comparar, horizonte } = escena(id);
  return [final(configuracion, horizonte), final(comparar?.configuracion ?? configuracion, horizonte)];
}

const deCarga = (estado: EstadoDeFallos): EstadoDeCarga => {
  if (estado.modo !== 'carga') throw new Error('no es una escena de carga');
  return estado;
};
const deCompra = (estado: EstadoDeFallos): EstadoDeCompra => {
  if (estado.modo !== 'compra') throw new Error('no es una escena de una compra');
  return estado;
};

function respuesta(id: string): { readonly elegida: string; readonly explicacion: string } {
  const suya = escena(id);
  const contestada = responderEscena(motor, suya);
  if (contestada?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
  return {
    elegida: suya.prediccion?.opciones[contestada.opcion] ?? '',
    explicacion: contestada.explicacion,
  };
}

describe('una sola compra', () => {
  it('deshacer-lo-hecho: todo se compensa y aun así quedan dos apuntes en la cuenta', () => {
    const [estado] = finales('deshacer-lo-hecho').map(deCompra);
    expect(estado?.fase).toBe('anulada');
    expect(estado?.servicios.pagos).toMatchObject({ hechas: 1, compensadas: 1 });
    expect(respuesta('deshacer-lo-hecho').elegida).toBe('Un cobro y una devolución');
  });

  it('cobrar-dos-veces: la misma respuesta perdida cuesta un cobro de más sin la clave', () => {
    const [sin, conClave] = finales('cobrar-dos-veces').map((estado) => saldo(deCompra(estado), 'pagos'));
    expect([sin, conClave]).toEqual([2, 1]);
    expect(respuesta('cobrar-dos-veces').elegida).toBe('Dos veces sin la clave y una con ella');
  });

  it('la-orden-que-llega-tarde: cobra una compra anulada, salvo que se apunte lo anulado', () => {
    const [sin, apuntando] = finales('la-orden-que-llega-tarde').map(deCompra);
    expect([sin?.fase, apuntando?.fase]).toEqual(['anulada', 'anulada']);
    expect(sin === undefined ? null : saldo(sin, 'pagos')).toBe(1);
    expect(apuntando === undefined ? null : saldo(apuntando, 'pagos')).toBe(0);
    expect(respuesta('la-orden-que-llega-tarde').elegida).toMatch(/^Sí/u);
  });

  it('pase-lo-que-pase: ninguna historia acaba a medias', () => {
    const { elegida, explicacion } = respuesta('pase-lo-que-pase');
    expect(elegida).toBe('En ninguna');
    // Hay historias de las dos clases: si todas acabaran igual, la escena no probaría nada.
    // Deshecha hay cinco: sin haber hecho nada, o después de uno, dos, tres o cuatro pasos.
    expect(explicacion).toContain(
      'solo hay 6 maneras de acabar: en una la compra está entera y en 5 no queda',
    );
  });

  it('nadie-manda: sin coordinador hay la mitad de mensajes y el mismo resultado', () => {
    const [conEl, sinEl] = finales('nadie-manda').map(deCompra);
    const mensajes = (estado: EstadoDeCompra | undefined): number =>
      Object.values(estado?.copias ?? {}).reduce((suma, cuantos) => suma + cuantos, 0);
    expect([mensajes(conEl), mensajes(sinEl)]).toEqual([8, 4]);
    for (const estado of [conEl, sinEl]) {
      expect(SERVICIOS.map((servicio) => estado?.servicios[servicio].hechas)).toEqual([1, 1, 1, 1]);
    }
  });
});

describe('la tienda entera', () => {
  it('la-cola-que-no-para-de-crecer: rechazar a algunos atiende a más', () => {
    const [sinLimite, conLimite] = finales('la-cola-que-no-para-de-crecer').map(deCarga);
    expect(sinLimite?.cuentas.compra.servidas).toBeLessThan((conLimite?.cuentas.compra.servidas ?? 0) * 0.7);
    // Desde que la espera pasa del plazo, la cola sin límite no vuelve a atender a nadie a tiempo.
    const ultimos = sinLimite?.tramos.slice(-5).map(({ servidas }) => servidas);
    expect(ultimos).toEqual([0, 0, 0, 0, 0]);
    expect(sinLimite?.trabajos.pagos.trabajoTirado).toBeGreaterThan(0);
    expect(conLimite?.trabajos.pagos.trabajoTirado).toBe(0);
  });

  it('la-avalancha-de-reintentos: pagos vuelve sano y la tienda sigue caída', () => {
    const [enElActo, esperando] = finales('la-avalancha-de-reintentos').map(deCarga);
    expect(enElActo?.destinos.pagos.salud).toBe('bien');
    expect(enElActo?.cuentas.compra.fallidas).toBeGreaterThan(10);
    expect(esperando?.cuentas.compra.fallidas).toBe(0);
    // Sin la clave de la compra, cada copia que pagos termina es otro cobro, también en la tienda que espera.
    for (const tienda of [enElActo, esperando]) {
      expect(tienda?.trabajos.pagos.hechos).toBeGreaterThan(tienda?.cuentas.compra.llegadas ?? 0);
    }
    expect(enElActo?.trabajos.pagos.trabajoTirado).toBeGreaterThan(
      (enElActo?.trabajos.pagos.trabajo ?? 0) / 2,
    );
  });

  it('saltan-los-plomos: se cobran menos compras, y el resto de la tienda ni se entera', () => {
    const [sin, conEl] = finales('saltan-los-plomos').map(deCarga);
    expect(conEl?.cuentas.compra.servidas).toBeLessThan(sin?.cuentas.compra.servidas ?? 0);
    expect(conEl?.cuentas.consulta.esperaMayor).toBe(10_000);
    expect(sin?.cuentas.consulta.esperaMayor).toBeGreaterThan(300_000);
    expect(respuesta('saltan-los-plomos').elegida).toBe('Sin cortacircuitos');
    // Aquí una compra con respuesta es un cobro: pagos no acaba ninguna que ya no espere nadie.
    for (const tienda of [sin, conEl]) {
      expect(tienda?.trabajos.pagos.hechos).toBe(tienda?.cuentas.compra.servidas);
    }
  });

  it('solo-se-hunde-un-compartimento: las consultas siguen igual de rápidas', () => {
    const [juntos, aparte] = finales('solo-se-hunde-un-compartimento').map(deCarga);
    expect(aparte?.cuentas.consulta.esperaMayor).toBe(10_000);
    expect(juntos?.cuentas.consulta.esperaMayor).toBeGreaterThan(300_000);
    expect(aparte?.cuentas.compra.servidas).toBeGreaterThan(juntos?.cuentas.compra.servidas ?? 0);
    // Pagos cobra las mismas en las dos: donde los hilos son para todo, a muchos clientes ya les han dicho que no.
    expect([juntos?.trabajos.pagos.hechos, aparte?.trabajos.pagos.hechos]).toEqual([20, 20]);
  });

  it('las dos historias de cada comparación reciben a los mismos clientes a la misma hora', () => {
    for (const { configuracion, comparar } of escenarios) {
      if (comparar === undefined || configuracion.modo !== 'carga') continue;
      expect(comparar.configuracion).toMatchObject({
        semilla: configuracion.semilla,
        llegadas: configuracion.llegadas,
        averias: configuracion.averias,
      });
    }
  });
});

describe('el motor de la mesa', () => {
  const compra = motor.iniciar(escena('deshacer-lo-hecho').configuracion);
  const carga = motor.iniciar(escena('libre').configuracion);

  it('una acción de la otra mitad no hace nada y lo dice', () => {
    for (const [estado, accion] of [
      [compra, { tipo: 'sigue' }],
      [carga, { tipo: 'vence' }],
    ] as const) {
      const transicion = motor.reducir(estado, accion);
      expect(transicion.estado).toBe(estado);
      expect(transicion.sucesos).toHaveLength(1);
      expect(transicion.sucesos[0]?.tipo).toBe('no-procede');
    }
  });

  it('el reloj cuenta milisegundos en las dos mitades', () => {
    const { reloj, reducir } = motor;
    const pedida = reducir(compra, { tipo: 'compra' }).estado;
    expect(reloj?.momento(reducir(pedida, { tipo: 'entrega', mensaje: 'haz-pedidos-1' }).estado)).toBe(40);
    expect(reloj?.momento(reducir(carga, { tipo: 'adelanta', ms: 1.5 }).estado)).toBe(1.5);
    expect(reloj?.describir(1.5)).toBe('1,5 ms');
  });
});
