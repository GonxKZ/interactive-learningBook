/**
 * Las garantías de la saga, comprobadas en todos los estados a los que se puede llegar: con un mensaje
 * perdido, uno repetido y un coordinador impaciente, en cualquier orden de llegada.
 */
import { describe, expect, it } from 'vitest';
import { alternativasDeCompra, avanzarCompra, iniciarCompra, quieta, saldo } from './motor.ts';
import type { ConfiguracionDeCompra, EstadoDeCompra, Reparto, Servicio } from './tipos.ts';
import { SERVICIOS } from './tipos.ts';

const base: ConfiguracionDeCompra = {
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

/** Todos los estados a los que se puede llegar. El tiempo no decide nada, así que no distingue estados. */
function alcanzables(cambios: Partial<ConfiguracionDeCompra>): readonly EstadoDeCompra[] {
  const claveDe = ({ configuracion: _, ms: __, ...resto }: EstadoDeCompra): string => JSON.stringify(resto);
  const partida = iniciarCompra({ ...base, ...cambios });
  const vistos = new Map([[claveDe(partida), partida]]);
  for (const estado of vistos.values()) {
    for (const accion of alternativasDeCompra(estado)) {
      const { estado: despues } = avanzarCompra(estado, accion);
      const clave = claveDe(despues);
      if (!vistos.has(clave)) vistos.set(clave, despues);
    }
  }
  return [...vistos.values()];
}

const saldos = (estado: EstadoDeCompra): readonly number[] =>
  SERVICIOS.map((servicio) => saldo(estado, servicio));
const enteraONada = (estado: EstadoDeCompra): boolean =>
  ['0,0,0,0', '1,1,1,1'].includes(saldos(estado).join());
const sinSalida = (estados: readonly EstadoDeCompra[]): readonly EstadoDeCompra[] =>
  estados.filter((estado) => alternativasDeCompra(estado).length === 0);

const repartos: readonly Reparto[] = ['orquestacion', 'coreografia'];
const rechazos: readonly (readonly Servicio[])[] = [[], ...SERVICIOS.map((servicio) => [servicio])];

/** Lo que no cumple un estado; vacío si todo está bien. Se junta en una lista para comprobarla de una vez. */
function faltas(estado: EstadoDeCompra): readonly string[] {
  const { servicios, fase } = estado;
  const repetidas = SERVICIOS.filter((servicio) => servicios[servicio].hechas > 1);
  const primera = SERVICIOS.findIndex((servicio) => servicios[servicio].compensadas > 0);
  const detras = primera === -1 ? [] : SERVICIOS.slice(primera);
  const sinCompensar = detras.filter((servicio) => saldo(estado, servicio) !== 0);
  const esFinal = alternativasDeCompra(estado).length === 0;
  const suya = saldo(estado, 'envios') === 1 ? 'completa' : 'anulada';
  return [
    ...repetidas.map((servicio) => `${servicio} lo hace dos veces`),
    ...sinCompensar.map((servicio) => `se compensa un paso anterior y ${servicio} sigue hecho`),
    ...(esFinal && !quieta(estado) ? ['se queda parada sin acabar'] : []),
    ...(esFinal && !enteraONada(estado) ? [`acaba a medias: ${saldos(estado).join()}`] : []),
    ...(esFinal && fase !== suya ? [`acaba ${fase} con ${saldos(estado).join()}`] : []),
  ];
}

const parejas = [
  { perdidos: 1, duplicados: 0, prisas: 1 },
  { perdidos: 1, duplicados: 1, prisas: 0 },
  { perdidos: 0, duplicados: 1, prisas: 1 },
];

describe.each(repartos)('con todas las protecciones, en %s', (reparto) => {
  it.each(rechazos)('acaba entera o no queda nada, y nada se hace dos veces (rechaza %s)', (...rechazan) => {
    for (const percances of parejas) {
      const estados = alcanzables({ reparto, rechazan, percances });
      expect(sinSalida(estados).length).toBeGreaterThan(0);
      expect(estados.flatMap(faltas)).toEqual([]);
    }
  });

  // Son miles de estados: con la máquina ocupada, los veinte segundos de costumbre se quedan cortos.
  it('también con los tres percances a la vez', { timeout: 60_000 }, () => {
    expect(alcanzables({ reparto }).flatMap(faltas)).toEqual([]);
  });
});

describe('si falta una protección, hay una historia que lo estropea', () => {
  it('sin claves se puede cobrar dos veces', () => {
    const estados = alcanzables({ claves: false, percances: { perdidos: 1, duplicados: 0, prisas: 0 } });
    expect(estados.some((estado) => saldo(estado, 'pagos') === 2)).toBe(true);
    expect(sinSalida(estados).some((final) => !enteraONada(final))).toBe(true);
  });

  it('con claves pero sin apuntar lo anulado, se puede cobrar una compra anulada', () => {
    const percances = { perdidos: 0, duplicados: 0, prisas: 1 };
    const finales = sinSalida(alcanzables({ recuerdaAnuladas: false, intentos: 1, percances }));
    const estropeados = finales.filter((final) => !enteraONada(final));
    expect(estropeados.some((final) => final.fase === 'anulada' && saldo(final, 'pagos') === 1)).toBe(true);
    // El cobro doble sí está evitado: son dos protecciones distintas.
    for (const final of finales) expect(final.servicios.pagos.hechas).toBeLessThanOrEqual(1);
  });

  it('con un servicio apagado acaba entera o no queda nada, según si vuelve a tiempo', () => {
    for (const reparto of repartos) {
      const percances = { perdidos: 1, duplicados: 0, prisas: 1 };
      const estados = alcanzables({ reparto, percances, apagados: ['pagos'] });
      expect(estados.flatMap(faltas)).toEqual([]);
      const maneras = new Set(sinSalida(estados).map(({ fase }) => fase));
      expect([...maneras].sort()).toEqual(
        reparto === 'orquestacion' ? ['anulada', 'completa'] : ['completa'],
      );
    }
  });
});
