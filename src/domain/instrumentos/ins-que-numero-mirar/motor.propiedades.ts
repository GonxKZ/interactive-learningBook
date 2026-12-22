import { fc, it } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeQueNumeroMirar } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('abrir' as const) }),
  fc.record({ tipo: fc.constant('cerrar' as const), proceso: fc.integer({ min: 0, max: 8 }) }),
  fc.record({
    tipo: fc.constant('escribir' as const),
    proceso: fc.integer({ min: 0, max: 8 }),
    trozo: fc.integer({ min: -1, max: 10 }),
  }),
  fc.record({ tipo: fc.constant('leer' as const), mib: fc.integer({ min: -10, max: 900 }) }),
  fc.record({
    tipo: fc.constant('maximo' as const),
    mib: fc.oneof(fc.constant(null), fc.integer({ min: 0, max: 600 })),
  }),
);

probarAccionesDelLector(mesaDeQueNumeroMirar, accion);

/** Lo que se lee de cada pieza que se puede señalar. */
function valores(estado: Estado): ReadonlyMap<string, string> {
  const { motor } = mesaDeQueNumeroMirar;
  const vistos = new Map<string, string>();
  const cola = [...motor.piezas(estado)];
  for (const id of cola) {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) continue;
    const cifras = (pieza.cifras ?? []).map(({ valor }) => valor);
    vistos.set(id, [pieza.valor, ...cifras, ...pieza.partes].join(' · '));
    cola.push(...pieza.partes);
  }
  return vistos;
}

it.prop([fc.constantFrom(...mesaDeQueNumeroMirar.escenarios), fc.array(accion, { maxLength: 15 })])(
  'cada pieza que cambia de valor está citada',
  ({ configuracion }, acciones) => {
    const { motor } = mesaDeQueNumeroMirar;
    let estado = motor.iniciar(configuracion);
    for (const una of acciones) {
      const { estado: despues, sucesos } = motor.reducir(estado, una);
      const citadas = sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? []);
      const [antes, ahora] = [valores(estado), valores(despues)];
      const cambiadas = [...new Set([...antes.keys(), ...ahora.keys()])].filter(
        (id) => antes.get(id) !== ahora.get(id),
      );
      expect(citadas).toEqual(expect.arrayContaining(cambiadas));
      estado = despues;
    }
  },
);
