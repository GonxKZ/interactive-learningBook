import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelDecodificador } from './instrumento.ts';
import type { Estado } from './instrumento.ts';

// Todos los estados de sus escenas los recorre ya `mesas.propiedades.ts`. Aquí basta con unas pocas historias.
probarAccionesDelLector(
  mesaDelDecodificador,
  fc.oneof(
    fc.constant({ tipo: 'leer' } as const),
    fc.record({ tipo: fc.constant('empezar-en' as const), lugar: fc.integer({ min: -1, max: 40 }) }),
    fc.record({
      tipo: fc.constant('cambiar-isa' as const),
      isa: fc.constantFrom('x86-64' as const, 'aarch64' as const, 'riscv64' as const),
    }),
  ),
  { historias: 25 },
);

const { motor } = mesaDelDecodificador;
/** Lo que hay a la vista: las piezas de arriba, sus partes y las partes de sus partes. */
function aLaVista(estado: Estado): ReadonlyMap<string, string> {
  const bajar = (id: string): readonly (readonly [string, string])[] => {
    const pieza = motor.examinar(estado, id);
    return pieza === null ? [] : [[id, pieza.nombre], ...pieza.partes.flatMap(bajar)];
  };
  return new Map(motor.piezas(estado).flatMap(bajar));
}
/** Las que se van de la vista mientras llega otra que se llama igual: quien mira cree que no ha cambiado nada. */
function suplentes(estado: Estado): readonly string[] {
  const accion = motor.siguiente(estado);
  if (accion === null) return [];
  const despues = motor.reducir(estado, accion).estado;
  const [viejas, nuevas] = [aLaVista(estado), aLaVista(despues)];
  const llegan = new Map([...nuevas].filter(([id]) => !viejas.has(id)).map(([id, nombre]) => [nombre, id]));
  const suyas = [...viejas].flatMap(([id, nombre]) => {
    const otra = llegan.get(nombre);
    return nuevas.has(id) || otra === undefined ? [] : [`${id} y ${otra}: ${nombre}`];
  });
  return [...suyas, ...suplentes(despues)];
}

// Al azar casi nunca salen dos instrucciones iguales, y es cuando falla: por eso se repite un trozo corto.
const bytes = fc
  .tuple(fc.uint8Array({ minLength: 1, maxLength: 8 }), fc.integer({ min: 1, max: 8 }))
  .map(([trozo, veces]) => Array.from({ length: veces }, () => Buffer.from(trozo).toString('hex')).join(' '));
test.prop([fc.constantFrom('x86-64' as const, 'aarch64' as const, 'riscv64' as const), bytes], {
  examples: [
    ['x86-64', '90 '.repeat(20)],
    ['x86-64', '06 '.repeat(20)],
    ['x86-64', '48 03 04 cf '.repeat(4)],
    ['aarch64', '00 04 00 91 '.repeat(4)],
    ['riscv64', '01 00 '.repeat(8)],
  ],
})('ninguna pieza ocupa el sitio de otra que se llame igual', (isa, escritos) => {
  expect(suplentes(motor.iniciar({ isa, bytes: escritos, desde: 0 }))).toEqual([]);
});
