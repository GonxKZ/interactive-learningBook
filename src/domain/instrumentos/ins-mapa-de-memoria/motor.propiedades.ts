import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { aliasDelBit } from '#dominio/cortex-m/mapa.ts';
import type { Accion, Estado, Pedido } from './estado.ts';
import { mesaDelMapa } from './instrumento.ts';
import { motor } from './motor.ts';

const direccion = fc.oneof(
  fc.integer({ min: 0, max: 0xffffffff }),
  fc.integer({ min: 0x20000000, max: 0x20000200 }),
  fc.integer({ min: 0x22002000, max: 0x22002100 }),
  fc.constantFrom(-1, 2 ** 32, 0.5),
);
const pedido: fc.Arbitrary<Pedido> = fc.record({
  clase: fc.constantFrom('leer', 'escribir', 'ejecutar'),
  direccion,
  valor: fc.oneof(fc.integer({ min: 0, max: 0xffffffff }), fc.constantFrom(-1, 2 ** 32)),
});

probarAccionesDelLector(
  mesaDelMapa,
  fc.oneof(
    fc.constant<Accion>({ tipo: 'avanzar' }),
    pedido.map((suyo): Accion => ({ tipo: 'pedir', pedido: suyo })),
  ),
);

function hacer(accesos: readonly Pedido[], valor: number): Estado {
  let estado = motor.iniciar({ accesos, palabras: [{ direccion: 0x20000100, valor }] });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

test.prop([
  fc.integer({ min: 0, max: 0xffffffff }),
  fc.integer({ min: 0, max: 31 }),
  fc.nat({ max: 0xffffffff }),
])('escribir en el alias equivale a leer, cambiar un bit y escribir la palabra', (inicial, bit, valor) => {
  const alias = aliasDelBit(0x20000100, bit) ?? 0;
  const peso = 2 ** bit;
  const encendido = Math.floor(inicial / peso) % 2;
  const esperado = inicial + ((valor % 2) - encendido) * peso;
  const { palabras } = hacer([{ clase: 'escribir', direccion: alias, valor }], inicial);
  expect(palabras).toEqual([{ direccion: 0x20000100, valor: esperado, conocidos: 0xffffffff }]);
});
