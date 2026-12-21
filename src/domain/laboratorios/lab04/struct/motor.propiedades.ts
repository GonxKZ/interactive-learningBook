import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { crearAzar } from '#dominio/azar/azar.ts';
import { generarCaso } from '../comun/_pruebas/generador.ts';
import type { Caso } from '../comun/_pruebas/generador.ts';
import { disponer } from '../comun/disposicion.ts';
import { mesaDeStruct } from './mesa.ts';
import { motorDeStruct } from './motor.ts';
import type { AccionDeStruct, EstadoDeStruct } from './motor.ts';
import { nudosDe, rellenoFinal } from './piezas.ts';

const { iniciar, reducir, siguiente } = motorDeStruct;

const unCaso: fc.Arbitrary<Caso> = fc.nat().map((semilla) => generarCaso(crearAzar(semilla)).valor);

const acciones: fc.Arbitrary<AccionDeStruct> = fc.oneof(
  fc.record({
    tipo: fc.constant('mover-miembro' as const),
    desde: fc.integer({ min: -1, max: 8 }),
    hacia: fc.integer({ min: -1, max: 8 }),
  }),
  fc.constantFrom<AccionDeStruct>(
    { tipo: 'colocar-todo' },
    { tipo: 'ordenar-optimo' },
    { tipo: 'alternar-empaquetado' },
    { tipo: 'volver-a-empezar' },
  ),
  fc.record({
    tipo: fc.constant('cambiar-elementos' as const),
    cuantos: fc.oneof(fc.integer({ min: -2, max: 200 }), fc.constantFrom(1_000_000, 1e9, 0.5)),
  }),
  unCaso.map(({ agregado }) => ({ tipo: 'cambiar-declaracion', agregado }) as const),
);

const abrir = ({ lenguaje, tipos, agregado }: Caso): EstadoDeStruct =>
  iniciar({ lenguaje, tipos, agregado, elementosEnArray: 10, bytesPorLinea: 64 });

function hastaElFinal(inicial: EstadoDeStruct): EstadoDeStruct {
  let estado = inicial;
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    ({ estado } = reducir(estado, accion));
  }
  return estado;
}

describe('con cualquier declaración', () => {
  test.prop([unCaso])('uno a uno y de golpe sale lo mismo, que es lo que dice el ABI', (caso) => {
    const estado = abrir(caso);
    const despacio = hastaElFinal(estado);
    expect(reducir(estado, { tipo: 'colocar-todo' }).estado).toEqual(despacio);
    expect(despacio.disposicion).toEqual(disponer(caso.agregado, estado));
  });

  test.prop([unCaso])('ordenar nunca hace crecer la struct, y repetirlo no la cambia', (caso) => {
    const antes = hastaElFinal(abrir(caso));
    const despues = reducir(antes, { tipo: 'ordenar-optimo' }).estado;
    expect(despues.disposicion?.bytes).toBeLessThanOrEqual(antes.disposicion?.bytes ?? 0);
    expect(reducir(despues, { tipo: 'ordenar-optimo' }).estado).toEqual(despues);
  });

  test.prop([unCaso])('en una struct de C, las piezas y los huecos cubren la regla sin pisarse', (caso) => {
    const estado = hastaElFinal(abrir(caso));
    if (caso.lenguaje === 'c++' || caso.agregado.clase === 'union') return;
    const cubiertos = nudosDe(estado).filter(({ padre }) => padre === 'regla');
    const bits = cubiertos.reduce((suma, nudo) => suma + nudo.bits, rellenoFinal(estado));
    expect(bits).toBe(8 * (estado.disposicion?.bytes ?? 0));
  });
});

probarAccionesDelLector(mesaDeStruct, acciones);
