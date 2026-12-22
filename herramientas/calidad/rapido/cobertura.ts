/**
 * La cobertura de toda la batería sin ejecutarla entera: junta la de las pruebas que corren ahora con la
 * que dejaron guardada las que no hace falta repetir. Convertirla y exigir los umbrales lo sigue haciendo
 * el proveedor de Vitest.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import v8 from '@vitest/coverage-v8';
import { V8CoverageProvider } from '@vitest/coverage-v8/dist/provider.js';
import { z } from 'zod';
import { resumir } from './arbol.ts';

export const esquemaDeEncargo = z.object({
  /** Dónde dejar la cobertura de cada prueba que corra. */
  carpeta: z.string(),
  /** Las que no se repiten, con el archivo en que está la suya. */
  guardadas: z.array(z.object({ prueba: z.string(), archivo: z.string() })),
});

const esquemaDeCobertura = z.looseObject({ result: z.array(z.looseObject({ url: z.string() })) });

export const archivoDeCobertura = (carpeta: string, prueba: string): string =>
  join(carpeta, `${resumir([prueba])}.json`);

class CoberturaConMemoria extends V8CoverageProvider {
  readonly #encargo = esquemaDeEncargo.parse(
    JSON.parse(readFileSync(process.env['ESTRATOS_COBERTURA'] ?? '', 'utf8')),
  );
  readonly #ejecutadas = new Set<string>();

  override onAfterSuiteRun(informe: Parameters<V8CoverageProvider['onAfterSuiteRun']>[0]): void {
    super.onAfterSuiteRun(informe);
    if (typeof informe.coverage !== 'string') return;
    const { result, ...resto } = esquemaDeCobertura.parse(JSON.parse(readFileSync(informe.coverage, 'utf8')));
    const suyos = result.filter(({ url }) => url.startsWith('file:') && this.isIncluded(fileURLToPath(url)));
    mkdirSync(this.#encargo.carpeta, { recursive: true });
    for (const archivo of informe.testFiles) {
      const prueba = relative(this.ctx.config.root, join(this.ctx.config.root, archivo));
      this.#ejecutadas.add(prueba);
      writeFileSync(
        archivoDeCobertura(this.#encargo.carpeta, prueba),
        JSON.stringify({ ...resto, result: suyos }),
      );
    }
  }

  override async generateCoverage(
    contexto: Parameters<V8CoverageProvider['generateCoverage']>[0],
  ): ReturnType<V8CoverageProvider['generateCoverage']> {
    for (const { prueba, archivo } of this.#encargo.guardadas) {
      if (this.#ejecutadas.has(prueba)) continue;
      super.onAfterSuiteRun({ coverage: archivo, environment: 'ssr', projectName: '', testFiles: [prueba] });
    }
    return super.generateCoverage({ ...contexto, allTestsRun: true });
  }
}

export default { ...v8, getProvider: () => new CoberturaConMemoria() };
