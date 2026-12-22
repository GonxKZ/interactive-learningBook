/**
 * El grafo de `grafo.ts` solo lee texto. Aquí se contrasta, archivo por archivo del proyecto, con lo que
 * resuelve TypeScript: cada importación que TypeScript encuentra tiene que estar también en el grafo. Si
 * faltara una, `pnpm rapido` dejaría sin comprobar a quien depende de un archivo cambiado.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import paquete from '../../../package.json' with { type: 'json' };
import { especificadoresDe, leerAlias, resolver } from './grafo.ts';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const archivos = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
  cwd: RAIZ,
  encoding: 'utf8',
})
  .split('\0')
  .filter((ruta) => ruta !== '');
const existentes = new Set(archivos);
const alias = leerAlias(paquete.imports);

function opcionesDeTypeScript(): ts.CompilerOptions {
  const configuracion = ts.getParsedCommandLineOfConfigFile(join(RAIZ, 'tsconfig.json'), undefined, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostico) => {
      throw new Error(ts.flattenDiagnosticMessageText(diagnostico.messageText, '\n'));
    },
  });
  if (configuracion === undefined) throw new Error('No se puede leer tsconfig.json');
  return configuracion.options;
}

describe('el grafo ve todo lo que ve TypeScript', () => {
  const opciones = opcionesDeTypeScript();
  const codigo = archivos.filter((ruta) => /\.(?:ts|tsx)$/u.test(ruta));

  it('hay archivos que contrastar', () => {
    expect(codigo.length).toBeGreaterThan(50);
  });

  it.each(codigo)('%s', (ruta) => {
    const texto = readFileSync(join(RAIZ, ruta), 'utf8');
    const { importedFiles, referencedFiles } = ts.preProcessFile(texto, true, true);
    const segunTypeScript = importedFiles
      .map(
        ({ fileName }) => ts.resolveModuleName(fileName, join(RAIZ, ruta), opciones, ts.sys).resolvedModule,
      )
      .map((resuelto) => resuelto?.resolvedFileName)
      .filter((destino) => destino !== undefined)
      .map((destino) => relative(RAIZ, destino))
      .concat(referencedFiles.map(({ fileName }) => join(ruta, '..', fileName)))
      .filter((destino) => existentes.has(destino));
    const segunElGrafo = especificadoresDe(texto).map((especificador) =>
      resolver(especificador, ruta, (candidata) => existentes.has(candidata), alias),
    );
    for (const destino of segunTypeScript) expect(segunElGrafo).toContain(destino);
  });
});
