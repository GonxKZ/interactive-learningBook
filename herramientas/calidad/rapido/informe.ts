/** Lo que `pnpm rapido` necesita saber de una pasada de Vitest: qué archivos han pasado. */
import { writeFileSync } from 'node:fs';
import type { Reporter, SerializedError, TestModule } from 'vitest/node';
import { z } from 'zod';

export const esquemaDeInforme = z.object({
  ejecutadas: z.array(z.string()),
  pasan: z.array(z.string()),
  /** Errores que no son de ninguna prueba. Con uno solo no se puede dar nada por bueno. */
  erroresSueltos: z.number(),
});

export default class Informe implements Reporter {
  onTestRunEnd(modulos: readonly TestModule[], errores: readonly SerializedError[]): void {
    const informe: z.infer<typeof esquemaDeInforme> = {
      ejecutadas: modulos.map((modulo) => modulo.relativeModuleId),
      pasan: modulos.filter((modulo) => modulo.ok()).map((modulo) => modulo.relativeModuleId),
      erroresSueltos: errores.length,
    };
    writeFileSync(process.env['ESTRATOS_INFORME'] ?? '', JSON.stringify(informe));
  }
}
