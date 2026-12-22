/**
 * Las acciones que puede hacer el lector y que ninguna alternativa propone. El resto del contrato lo comprueba
 * `pruebas/laboratorio/mesas.propiedades.ts` con todas las mesas.
 */
import fc from 'fast-check';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { DESTINOS } from './carga/tipos.ts';
import { SERVICIOS } from './compra/tipos.ts';
import { mesaDeFallos } from './mesa.ts';
import type { AccionDeFallos } from './tipos.ts';

const mensaje = fc.oneof(
  fc
    .tuple(
      fc.constantFrom('haz', 'deshaz', 'hecho', 'no-puedo', 'deshecho'),
      fc.constantFrom(...SERVICIOS),
      fc.integer({ min: 0, max: 3 }),
    )
    .map(([clase, servicio, numero]) => `${clase}-${servicio}-${numero}`),
  fc.string(),
);

const acciones: fc.Arbitrary<AccionDeFallos> = fc.oneof(
  fc.record({ tipo: fc.constantFrom('entrega', 'pierde', 'duplica'), mensaje }),
  fc.record({ tipo: fc.constantFrom('enciende', 'apaga'), servicio: fc.constantFrom(...SERVICIOS) }),
  fc.record({ tipo: fc.constantFrom('compra', 'vence', 'sigue') }),
  fc.record({ tipo: fc.constant('adelanta'), ms: fc.oneof(fc.integer({ min: -5, max: 500 }), fc.double()) }),
  fc.record({
    tipo: fc.constant('cambia'),
    destino: fc.constantFrom(...DESTINOS),
    salud: fc.constantFrom('bien', 'lento', 'apagado'),
  }),
);

probarAccionesDelLector(mesaDeFallos, acciones);
