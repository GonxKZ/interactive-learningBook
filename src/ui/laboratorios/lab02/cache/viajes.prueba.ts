import { describe, expect, it } from 'vitest';
import { escenariosDeCache } from '#dominio/laboratorios/lab02/cache/escenarios.ts';
import { mesaDeCache } from '#dominio/laboratorios/lab02/cache/mesa.ts';
import type { ConfiguracionDeMesa, EstadoDeMesa } from '#dominio/laboratorios/lab02/cache/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { viajes } from './viajes.ts';

const { motor } = mesaDeCache;

interface Paso {
  readonly anterior: EstadoDeMesa;
  readonly estado: EstadoDeMesa;
  readonly viajan: readonly Viaje[];
}

function pasosDe(configuracion: ConfiguracionDeMesa, tope: number): readonly Paso[] {
  const pasos: Paso[] = [];
  let anterior = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(anterior); accion !== null && pasos.length < tope;) {
    const { estado, sucesos } = motor.reducir(anterior, accion);
    pasos.push({ anterior, estado, viajan: viajes({ sucesos, anterior, estado }) });
    anterior = estado;
    accion = motor.siguiente(estado);
  }
  return pasos;
}

const buscar = (id: string): ConfiguracionDeMesa => {
  const escena = escenariosDeCache.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena «${id}»`);
  return escena.configuracion;
};

const libre = buscar('libre');

/** La mesa libre con unos ajustes puestos, como los pondría quien lee. */
const con = (...elegidos: readonly (readonly [id: string, valor: string])[]): ConfiguracionDeMesa =>
  elegidos.reduce((mesa, [id, valor]) => {
    const ajuste = ajustes.find((uno) => uno.id === id);
    return ajuste?.clase === 'elegir' ? ajuste.poner(mesa, valor) : mesa;
  }, libre);

const MESAS: readonly (readonly [string, ConfiguracionDeMesa])[] = [
  ...escenariosDeCache.flatMap(({ id, configuracion, comparar }) => [
    [id, configuracion] as const,
    ...(comparar === undefined ? [] : [[`${id}, la otra`, comparar.configuracion] as const]),
  ]),
  ['una L2 exclusiva', con(['programa', 'acumular'], ['segundo', 'exclusiva'], ['lineas', '2'])],
  ['escribiendo de largo', con(['programa', 'acumular'], ['escritura', 'de-largo'])],
  ['de acceso en acceso', con(['programa', 'acumular'], ['ritmo', 'acceso'], ['lineas', '2'])],
];

describe.each(MESAS)('%s', (_, configuracion) => {
  it('todo sale de una pieza que estaba y llega a una que está', () => {
    for (const { anterior, estado, viajan } of pasosDe(configuracion, 60)) {
      for (const { desde, hacia, que } of viajan) {
        expect(motor.examinar(anterior, desde), `sale de «${desde}»`).not.toBeNull();
        expect(motor.examinar(estado, hacia), `llega a «${hacia}»`).not.toBeNull();
        expect(que).not.toBe('');
      }
    }
  });

  it('el núcleo recibe lo que ha leído', () => {
    for (const { estado, viajan } of pasosDe(configuracion, 60)) {
      const recibido = viajan.find(({ hacia }) => hacia.endsWith('nucleo'));
      if (recibido === undefined || configuracion.carriles.length > 1) continue;
      const leido = estado.carriles[0]?.ultimo?.leido ?? null;
      expect(Number(recibido.que)).toBe(leido);
    }
  });
});

it('cuenta un fallo en su orden: la dirección, la línea que llega y el dato', () => {
  const primeros = pasosDe(buscar('partir-una-direccion'), 5).map(({ viajan }) =>
    viajan.map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`),
  );
  expect(primeros).toEqual([
    ['programa/linea-2 → direccion: 0x018'],
    [],
    [],
    ['memoria/linea-0 → nivel-1/copia-0: línea 0'],
    ['dato-pedido → nucleo: 3'],
  ]);
});

it('al echar una línea sucia, baja a la memoria antes de que suba la que la echa', () => {
  const [ultimo] = pasosDe(buscar('escribir-sin-prisa'), 26).slice(-1);
  expect(ultimo?.viajan).toEqual([
    { desde: 'nivel-1/copia-0', hacia: 'memoria/linea-0', que: 'línea 0', tramo: [0, 0.45] },
    { desde: 'memoria/linea-4', hacia: 'nivel-1/copia-4', que: 'línea 4', tramo: [0, 0.5] },
    { desde: 'nivel-1/conjunto-0/via-0', hacia: 'nucleo', que: '60', tramo: [0.5, 0.9] },
  ]);
});
