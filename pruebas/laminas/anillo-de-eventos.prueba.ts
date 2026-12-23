/** Lo que se ve en el anillo de eventos es lo que cuenta su lámina, y lo que haría el anillo de verdad. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-anillo-de-eventos/lamina.ts';
import {
  enElAnillo,
  estadoDelPaso,
  instanteDe,
  montaje,
  PEDIDAS,
  REPOSO,
  SACADAS,
  sitioDe,
  SITIOS,
} from '#contenido/laminas/lam-anillo-de-eventos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-anillo-de-eventos/montaje.ts';

const PASOS = lamina.recorridos[0]?.pasos ?? [];
const enElPaso = (pieza: string): Estado =>
  estadoDelPaso(
    'una-vuelta',
    PASOS.findIndex((paso) => paso.pieza === pieza),
  );
const queEs = (pieza: string): string => lamina.piezas.find(({ id }) => id === pieza)?.queEs ?? '';

/** Los números de las fichas de una pieza, en el orden en que se pidieron. */
const fichasDe = (pieza: string, estado = REPOSO): readonly number[] =>
  montaje(estado).solidos.flatMap(({ id, pieza: suya }) =>
    suya === pieza && id.startsWith('peticion-') ? [Number(id.slice('peticion-'.length))] : [],
  );
const encendidas = (estado: Estado): readonly string[] =>
  montaje(estado).solidos.flatMap(({ id, luz = 0 }) => (luz > 0.35 ? [id] : []));
/** El sitio que señala una aguja: gira al revés que las cuentas, y cada sitio son 45 grados. */
const senalaA = (aguja: string, estado = REPOSO): number => {
  const solido = montaje(estado).solidos.find(({ id }) => id === aguja);
  return -(solido?.giro?.[1] ?? NaN) / (360 / SITIOS) - 0.5;
};

describe('en el papel', () => {
  it('las fichas de cada pieza son las que dice su ficha', () => {
    expect(fichasDe('sitios/atendidas')).toEqual([4, 5, 6]);
    expect(queEs('sitios/atendidas')).toContain('Las peticiones 4, 5 y 6, en los sitios 3, 4 y 5.');
    expect(fichasDe('sitios/antiguas')).toEqual([7, 8]);
    expect(queEs('sitios/antiguas')).toContain('en los sitios 6 y 7');
    expect(fichasDe('sitios/nuevas')).toEqual([9, 10, 11]);
    expect(queEs('sitios/nuevas')).toContain('en los sitios 0, 1 y 2');
    expect([4, 7, 9].map(sitioDe)).toEqual([3, 6, 0]);
  });

  it('la cabeza señala a la más antigua que espera, y la cola, al primer sitio libre', () => {
    expect(senalaA('aguja-de-la-cabeza')).toBeCloseTo(sitioDe(SACADAS + 1));
    expect(queEs('cabeza')).toContain('Vale 6');
    expect(senalaA('aguja-de-la-cola')).toBeCloseTo(sitioDe(PEDIDAS + 1));
    expect(queEs('cola')).toContain('Vale 3');
  });

  it('caben siete y esperan cinco, así que quedan los dos sitios que se cuentan al final', () => {
    const libres = SITIOS - 1 - (PEDIDAS - SACADAS);
    expect(libres).toBe(2);
    expect(encendidas(enElPaso('sitios/atendidas'))).toEqual(['peticion-4', 'peticion-5']);
  });
});

describe('al contarlo', () => {
  it('la 9 pasa por la placa del resto antes de entrar, y escribe encima de la 1', () => {
    const { puestas, conSitio } = instanteDe(enElPaso('resto'));
    expect([puestas, conSitio]).toEqual([8, 9]);
    expect(fichasDe('sitios', enElPaso('resto'))).toEqual([1, 2, 3]);
    expect(fichasDe('sitios', enElPaso('sitios/nuevas'))).toEqual([]);
    expect(sitioDe(9)).toBe(sitioDe(1));
  });

  it('con cada aguja se enciende el sitio que señala', () => {
    expect(encendidas(enElPaso('cabeza'))).toEqual(['sitio-6', 'aguja-de-la-cabeza']);
    expect(encendidas(enElPaso('cola'))).toEqual(['sitio-3', 'aguja-de-la-cola']);
  });

  test.prop([fc.integer({ min: SITIOS, max: 1000 })])(
    'pasen las que pasen, hay una petición en cada sitio',
    (puestas) => {
      const sitios = enElAnillo({ puestas, conSitio: puestas }).map(sitioDe);
      expect(sitios.toSorted((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    },
  );
});
