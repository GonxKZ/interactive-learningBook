/** Lo que guarda cada contraste en su `resultados.json`. */
import { z } from 'zod';

export const esquemaDeContraste = z.object({
  compilador: z.string().startsWith('g++'),
  herramienta: z.string().startsWith('valgrind'),
  opciones: z.string(),
  semilla: z.number().int(),
  casos: z.number().int().min(1000),
  operaciones: z.number().int().positive(),
  accesos: z.number().int().positive(),
  distintas: z.literal(0),
  huellas: z.array(z.string().regex(/^[0-9a-f]{8}$/u)),
});
