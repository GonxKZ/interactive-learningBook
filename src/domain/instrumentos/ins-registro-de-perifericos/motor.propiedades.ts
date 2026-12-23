import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { byte, programa, programaDe, sentenciaSobre } from './_pruebas/arbitrarias.ts';
import { accesosHechos, ordenActual } from './estado.ts';
import { mesaDelRegistro } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Externo } from './motor.ts';
import { compilar } from './programa.ts';
import type { Sentencia } from './programa.ts';

const conMargen = fc.integer({ min: -1, max: 256 });
const externo: fc.Arbitrary<Externo> = fc.oneof(
  fc.record({ tipo: fc.constant('enciende' as const), bits: conMargen }),
  fc.record({ tipo: fc.constant('avisa' as const), pata: fc.integer({ min: -1, max: 8 }) }),
  fc.record({ tipo: fc.constant('letra' as const), letra: conMargen }),
);
const PROGRAMA: Accion = { tipo: 'programa' };
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant(PROGRAMA),
  fc.record({ tipo: fc.constant('fuera' as const), suceso: externo }),
);
const acciones = fc.array(accion, { maxLength: 30 });

probarAccionesDelLector(mesaDelRegistro, accion);

const configuracion = (sentencias: fc.Arbitrary<Sentencia[]>): fc.Arbitrary<Configuracion> =>
  fc.record({
    programa: sentencias,
    conVolatile: fc.boolean(),
    luces: byte,
    avisos: byte,
    letra: fc.option(byte),
    fuera: fc.constant([]),
  });

const seguir = (inicial: Estado, pasos: readonly Accion[]): Estado =>
  pasos.reduce((previo, paso) => motor.reducir(previo, paso).estado, inicial);

test.prop([configuracion(programa), acciones])('ningún número se sale de 8 bits', (partida, pasos) => {
  const { bus, luces, avisos, letra } = seguir(motor.iniciar(partida), pasos);
  for (const valor of [luces, avisos, letra, ...bus.map((acceso) => acceso.valor)])
    expect(valor).toBe(valor & 0xff);
});

const sinHuecos = sentenciaSobre(['PONER', 'AVISOS']).filter(
  ({ tipo, registro }) => tipo === 'escribir' || registro === 'PONER',
);

test.prop([configuracion(programaDe(sinHuecos)), acciones])(
  'escribiendo solo con PONER y con = en AVISOS, no se pisa nada en ningún orden',
  (partida, pasos) => {
    const { bus } = seguir(motor.iniciar(partida), pasos);
    expect(bus.filter(({ pisa }) => pisa !== 0)).toEqual([]);
  },
);

const sinEsperas = sentenciaSobre(['LUCES', 'AVISOS', 'PONER', 'ESTADO', 'DATO']).filter(
  ({ tipo }) => tipo !== 'esperar',
);
const HASTA_EL_FINAL = Array.from({ length: 16 }, () => PROGRAMA);

test.prop([configuracion(programaDe(sinEsperas))])(
  'con volatile salen por el bus exactamente los accesos escritos',
  (partida) => {
    const final = seguir(motor.iniciar({ ...partida, conVolatile: true }), HASTA_EL_FINAL);
    expect(ordenActual(final)).toBeUndefined();
    expect(accesosHechos(final)).toBe(compilar(partida.programa, true).length);
  },
);

test.prop([configuracion(programaDe(sentenciaSobre(['LUCES']).filter(({ tipo }) => tipo !== 'esperar')))])(
  'si nadie más toca un registro que se porta como memoria, quitar accesos no se nota al final',
  (partida) => {
    const final = (conVolatile: boolean) =>
      seguir(motor.iniciar({ ...partida, conVolatile }), HASTA_EL_FINAL).luces;
    expect(final(false)).toBe(final(true));
  },
);
