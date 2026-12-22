import { fc } from '@fast-check/vitest';

/**
 * Los casos de una propiedad que necesita más o menos de los cien de siempre: `numRuns: casos(400)`. Si se piden
 * para todo el proyecto (`CASOS=1000 pnpm pruebas …`), son esos. Un número
 * escrito a mano pesaría más que lo pedido.
 */
export const casos = (porOmision: number): number => fc.readConfigureGlobal().numRuns ?? porOmision;
