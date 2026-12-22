/**
 * La cobertura de toda la batería sin ejecutarla entera: junta la de las pruebas que corren ahora con la
 * que dejaron guardada las que no hace falta repetir. Convertirla y exigir los umbrales lo sigue haciendo
 * el proveedor de Vitest.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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

export const archivoDeCobertura = (carpeta: string, clave: string): string =>
  join(carpeta, `${resumir([clave])}.json`);

/** El archivo que se escribe cuando ya no queda ninguna prueba: lo que se lea después es para medirlas. */
export const archivoDeAcabadas = (carpeta: string): string => join(carpeta, 'acabadas');

const leer = (archivo: string): z.infer<typeof esquemaDeCobertura> =>
  esquemaDeCobertura.parse(JSON.parse(readFileSync(archivo, 'utf8')));

class CoberturaConMemoria extends V8CoverageProvider {
  readonly #encargo = esquemaDeEncargo.parse(
    JSON.parse(readFileSync(process.env['ESTRATOS_COBERTURA'] ?? '', 'utf8')),
  );
  readonly #ejecutadas = new Set<string>();

  /** Se guarda con rutas relativas, para que sirva también en otro árbol de trabajo. */
  override onAfterSuiteRun(informe: Parameters<V8CoverageProvider['onAfterSuiteRun']>[0]): void {
    super.onAfterSuiteRun(informe);
    if (typeof informe.coverage !== 'string') return;
    const raiz = this.ctx.config.root;
    const { result, ...resto } = leer(informe.coverage);
    const suyos = result
      .filter(({ url }) => url.startsWith('file:') && this.isIncluded(fileURLToPath(url)))
      .map((modulo) => ({ ...modulo, url: relative(raiz, fileURLToPath(modulo.url)) }));
    for (const archivo of informe.testFiles) {
      const prueba = relative(raiz, resolve(raiz, archivo));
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
    const { carpeta, guardadas } = this.#encargo;
    writeFileSync(archivoDeAcabadas(carpeta), '');
    for (const { prueba, archivo } of guardadas) {
      if (this.#ejecutadas.has(prueba)) continue;
      const { result, ...resto } = leer(archivo);
      const aqui = result.map((modulo) => ({
        ...modulo,
        url: pathToFileURL(resolve(this.ctx.config.root, modulo.url)).href,
      }));
      const coverage = archivoDeCobertura(carpeta, `guardada ${prueba}`);
      writeFileSync(coverage, JSON.stringify({ ...resto, result: aqui }));
      super.onAfterSuiteRun({ coverage, environment: 'ssr', projectName: '', testFiles: [prueba] });
    }
    return super.generateCoverage({ ...contexto, allTestsRun: true });
  }
}

export default { ...v8, getProvider: () => new CoberturaConMemoria() };
