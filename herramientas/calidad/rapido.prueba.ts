import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import paquete from '../../package.json' with { type: 'json' };
import deNavegador from '../../playwright.config.ts';
import unitarias from '../../vitest.config.ts';
import deConstruccion from '../../vitest.construccion.config.ts';
import { formatearDuracion } from './rapido.ts';
import { enCuantasFilas, FILAS } from './rapido/pasos.ts';

const guiones = new Map<string, string>(Object.entries(paquete.scripts));

/** Los guiones que acaba ejecutando otro, si solo llama a otros con `pnpm`. */
function desplegar(guion: string): readonly string[] {
  const llamados = (guiones.get(guion) ?? '')
    .split(' && ')
    .map((orden) => /^pnpm (?:run )?(\S+)$/u.exec(orden)?.[1])
    .filter((nombre) => nombre !== undefined && guiones.has(nombre));
  return llamados.length === 0 ? [guion] : llamados.flatMap((nombre) => desplegar(nombre ?? ''));
}

describe('hace todo lo que hace la comprobación entera', () => {
  it('los pasos de `pnpm verificar`, los hilos sueltos y la construcción del libro', () => {
    expect([...FILAS.flat()].sort()).toEqual(
      [...desplegar('verificar'), 'contenido:comprobar', 'build'].sort(),
    );
  });

  it('y los mismos si van en una sola fila, porque hay pocos procesadores', () => {
    expect(enCuantasFilas(4)).toHaveLength(1);
    expect(enCuantasFilas(4).flat()).toEqual(enCuantasFilas(16).flat());
  });

  // Si esta falla, cambia también cómo lo hace `pnpm rapido`: lanza las herramientas sin pasar por aquí.
  it('con las mismas órdenes', () => {
    expect(Object.fromEntries(FILAS.flat().map((paso) => [paso, guiones.get(paso)]))).toEqual({
      guardia: 'node herramientas/repo/guardia-publicacion.ts',
      'formato:comprobar': 'prettier --check .',
      'tipos:dominio': 'tsc --noEmit -p tsconfig.dominio.json',
      'tipos:app': 'tsc --noEmit -p tsconfig.json',
      'tipos:astro': 'astro check --minimumFailingSeverity warning',
      lint: 'eslint . --max-warnings 0',
      'pruebas:cobertura': 'vitest run --coverage',
      'pruebas:construccion': 'vitest run --config vitest.construccion.config.ts',
      'contenido:comprobar': 'node herramientas/contenido/comprobar.ts',
      build: 'astro build && node herramientas/busqueda/indexar.ts',
      navegador: 'NODE_OPTIONS=--disable-warning=ExperimentalWarning playwright test',
    });
  });

  // Y si falla esta, cambia cómo busca las pruebas `herramientas/calidad/rapido/proyecto.ts`.
  it('con las mismas pruebas', () => {
    expect(unitarias.test?.include).toEqual([
      '{src,herramientas,integraciones,servidor,pruebas}/**/*.{prueba,propiedades}.{ts,tsx}',
    ]);
    expect(unitarias.test?.exclude).toEqual([
      '**/node_modules/**',
      '.worktrees/**',
      '.stryker-tmp/**',
      'dist/**',
      'pruebas/construccion/**',
    ]);
    expect(deConstruccion.test?.include).toEqual(['pruebas/construccion/**/*.prueba.ts']);
    expect([deNavegador.testDir, deNavegador.testMatch]).toEqual(['pruebas/navegador', '**/*.navegador.ts']);
  });

  it('y la CI no comprueba nada más, salvo lo que solo tiene sentido allí', () => {
    const flujo = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');
    // Una orden de varias líneas va debajo de `run: |`, con más sangría.
    const ordenes = [...flujo.matchAll(/\brun: (?:\|\n)?(.+(?:\n {10}.+)*)$/gmu)].map(
      ([, orden = '']) => orden,
    );
    const conocidas = new Set(FILAS.flat().map((paso) => `pnpm ${paso}`));
    expect(ordenes.filter((orden) => !conocidas.has(orden) && orden !== 'pnpm tipos')).toEqual([
      // Qué falta por comprobar en este commit y en cuántas partes va la mutación.
      expect.stringContaining('check-runs'),
      expect.stringContaining('partes-de-mutacion.ts'),
      // El nombre de la rama y los mensajes: aquí los miran los ganchos de git.
      expect.stringContaining('verificar-rama.ts'),
      expect.stringContaining('verificar-mensajes.ts'),
      expect.stringContaining('partes-de-mutacion.ts'),
      // Las propiedades que cambian, con más casos.
      expect.stringContaining('pnpm exec vitest run --testTimeout=120000'),
      // Los tiempos, que en una máquina ocupada no dicen nada.
      expect.stringContaining('pruebas/explorador/medidas.prueba.ts'),
      expect.stringContaining('pruebas/contenido/medidas.prueba.ts'),
      // La mutación, que tarda minutos.
      expect.stringContaining('herramientas/calidad/mutacion.ts'),
      // El resumen de todo lo anterior.
      expect.stringContaining('PRIMERAS'),
    ]);
  });
});

it.each([
  [999, '999 ms'],
  [1000, '1,0 s'],
  [12_345, '12,3 s'],
])('%i ms se escribe «%s»', (ms, texto) => {
  expect(formatearDuracion(ms)).toBe(texto);
});
