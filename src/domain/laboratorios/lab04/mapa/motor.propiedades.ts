import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeMapa } from './mesa.ts';
import type { AccionDeMapa, Cambio } from './motor.ts';

const nombre = fc.constantFrom(
  'limite',
  'suma',
  'saludo',
  'paso',
  'veces',
  'copia',
  'linea',
  'total',
  'nadie',
);
const cambio: fc.Arbitrary<Cambio> = fc.oneof(
  fc.boolean().map((constante) => ({ que: 'constante', constante }) as const),
  fc.constantFrom('static', 'hilo', null).map((almacen) => ({ que: 'almacen', almacen }) as const),
  fc.constantFrom('ninguno', 'cero', 'otro').map((valor) => ({ que: 'valor', valor }) as const),
  fc.constantFrom('archivo', 'main', 'contar', 'otra').map((donde) => ({ que: 'donde', donde }) as const),
  fc
    .constantFrom(null, 0, 1, 3, 16, 40, 2 ** 20, 2 ** 20 + 1, 1.5)
    .map((cuantos) => ({ que: 'cuantos', cuantos }) as const),
);
const acciones: fc.Arbitrary<AccionDeMapa> = fc.oneof(
  fc.constant<AccionDeMapa>({ tipo: 'avanzar' }),
  fc.record({ tipo: fc.constant('cambiar' as const), nombre, cambio }),
);

probarAccionesDelLector(mesaDeMapa, acciones);
