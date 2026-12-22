import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { escenarios } from './escenas.ts';
import { insQuienLibera } from './instrumento.ts';
import { aplicar, compilar, empezar } from './maquina.ts';
import type { Accion, Estado } from './maquina.ts';

const variable = fc.constantFrom('a', 'b', 'c', 'z');
const poner = fc.record({
  tipo: fc.constant('poner' as const),
  hueco: fc.constantFrom('1', '2', '3', '9'),
  variable,
});
const camino = fc.record({ tipo: fc.constant('camino' as const), falla: fc.boolean() });
const accion: fc.Arbitrary<Accion> = fc.oneof(fc.constant({ tipo: 'seguir' as const }), poner, camino);

probarAccionesDelLector(insQuienLibera, accion);

/** Un programa de las escenas después de que el lector haya cambiado lo que ha querido. */
const tocado = fc
  .record({
    escena: fc.constantFrom(...escenarios),
    cambios: fc.array(fc.oneof(poner, camino), { maxLength: 8 }),
  })
  .map(({ escena, cambios }) =>
    cambios.reduce<Estado>((estado, cambio) => aplicar(estado, cambio).estado, empezar(escena.configuracion)),
  );

const correr = (estado: Estado): Estado =>
  estado.fin === null ? correr(aplicar(estado, { tipo: 'seguir' }).estado) : estado;

describe('las leyes de quien libera', () => {
  test.prop([tocado])(
    'cada petición acaba liberada, perdida o en un programa que se ha detenido',
    (estado) => {
      const { fin, trozos } = correr(estado);
      const pendientes = trozos.filter(({ liberado }) => !liberado).map(({ nombre }) => nombre);
      if (fin?.como === 'limpio') expect(pendientes).toEqual([]);
      if (fin?.como === 'fuga') expect(fin.trozos).toEqual(pendientes);
      if (fin !== null && 'trozo' in fin) expect(pendientes).not.toContain(fin.trozo);
    },
  );

  test.prop([tocado, poner])('poner lo mismo dos veces deja el programa como estaba', (estado, uno) => {
    const puesto = aplicar(estado, uno);
    const { puestos } = aplicar(puesto.estado, uno).estado.configuracion;
    const enOrden = (lista: typeof puestos) =>
      lista.map(({ hueco, variable: v }) => `${hueco}${v}`).toSorted();
    expect(enOrden(puestos)).toEqual(enOrden(estado.configuracion.puestos));
  });

  test.prop([tocado])('el programa compilado lleva un free por cada uno que se ha puesto', (estado) => {
    const liberan = compilar(estado.configuracion).filter(({ hace }) => hace === 'liberar');
    expect(liberan).toHaveLength(estado.configuracion.puestos.length);
  });
});
