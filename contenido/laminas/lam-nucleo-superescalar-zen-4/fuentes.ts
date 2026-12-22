import type { Caso, Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

/** La guía de optimización de AMD para Zen 4, revisión 1.00, de abril de 2023. Casi todo sale de ella. */
export const amd = (lugar: string): Cita => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });
/** La misma guía para Zen 5, revisión 1.00, de agosto de 2024. */
export const zen5 = (lugar: string): Cita => ({ recurso: 'amd-2024-sog-zen5-58455', lugar });
/** Lo que Agner Fog ha medido y lo que explica de cada procesador. */
export const agner = (lugar: string): Cita => ({ recurso: 'agner-fog-2026-microarchitecture', lugar });
export const tablas = (lugar: string): Cita => ({ recurso: 'agner-fog-2025-instruction-tables', lugar });

/** Una cantidad que da la guía de AMD. */
export const cifra = (nombre: string, valor: string, lugar: string, matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria: 'implementacion',
  ...(matiz !== undefined && { matiz }),
  cita: amd(lugar),
});

/** Sin lugar, se deduce de lo que ya se ha dicho. */
export const caso = (cuando: string, pasa: string, lugar?: string): Caso => ({
  cuando,
  pasa,
  ...(lugar !== undefined && { cita: amd(lugar) }),
});
