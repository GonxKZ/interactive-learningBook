/**
 * La configuración de siempre, más lo que `pnpm rapido` necesita apuntar: qué módulos carga cada prueba (lo
 * anota Vitest), qué lee del disco (`testigo.ts`) y qué líneas ejecuta (`cobertura.ts`).
 */
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import base from '../../../vitest.config.ts';
import { AUDITORIA } from './testigo.ts';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const aqui = (archivo: string): string => fileURLToPath(new URL(archivo, import.meta.url));

export default defineConfig({
  ...base,
  root: RAIZ,
  cacheDir: `${RAIZ}.cache/rapido/vite`,
  test: {
    ...base.test,
    // Un proceso por archivo: así todo lo que se lee en él es de esa prueba.
    pool: 'forks',
    isolate: true,
    execArgv: [...AUDITORIA],
    setupFiles: [aqui('./testigo-de-vitest.ts'), ...[base.test?.setupFiles ?? []].flat()],
    // Como en la CI: ni pruebas elegidas a mano ni instantáneas que se escriben solas.
    allowOnly: false,
    update: false,
    reporters: ['default', aqui('./informe.ts')],
    experimental: { recordDependencies: true },
    coverage: {
      ...base.test?.coverage,
      enabled: true,
      provider: 'custom',
      customProviderModule: aqui('./cobertura.ts'),
      reportsDirectory: '.cache/rapido/informe-de-cobertura',
      reporter: [['text-summary', {}]],
    },
  },
});
