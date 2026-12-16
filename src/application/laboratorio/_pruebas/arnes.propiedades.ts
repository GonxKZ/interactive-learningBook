import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector, probarMesa } from './arnes.ts';
import { mesaDeCuenta } from './cuenta.ts';

probarMesa(mesaDeCuenta);
probarAccionesDelLector(mesaDeCuenta, fc.record({ hilo: fc.integer({ min: -2, max: 5 }) }));
