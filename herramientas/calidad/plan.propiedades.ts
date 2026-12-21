import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { crearGrafo, leerAlias } from './grafo.ts';
import { planificar } from './plan.ts';
import type { Alcance, Plan } from './plan.ts';

const ALIAS = leerAlias({ '#dominio/*': './src/domain/*', '#ui/*': './src/ui/*' });
const GRAFO = crearGrafo(
  new Map([
    ['src/domain/texto/marcado.ts', ''],
    ['src/domain/texto/marcado.prueba.ts', "import { x } from './marcado.ts';"],
    ['src/domain/azar/azar.ts', ''],
    ['src/ui/texto/Marcado.tsx', "import { x } from '#dominio/texto/marcado.ts';"],
    ['src/ui/editorial/Nota.astro', "---\nimport { x } from '#dominio/texto/marcado.ts';\n---"],
    ['src/ui/composicion/componentes.ts', "import Nota from '#ui/editorial/Nota.astro';"],
    [
      'src/pages/libro/[capitulo].astro',
      "---\nimport { componentes } from '#ui/composicion/componentes.ts';\n---",
    ],
    ['src/ui/movimiento/movil.ts', ''],
    ['pruebas/navegador/movil.navegador.ts', "await import('#ui/movimiento/movil.ts');"],
    ['pruebas/construccion/construccion.prueba.ts', "import { construir } from './construir.ts';"],
    ['pruebas/construccion/construir.ts', ''],
    ['pruebas/arquitectura/reglas.prueba.ts', ''],
    ['herramientas/ortografia/comprobar.ts', ''],
    ['herramientas/ortografia/comprobar.prueba.ts', ''],
    ['herramientas/ortografia/datos.prueba.ts', ''],
    ['pruebas/biblioteca/real.prueba.ts', ''],
  ]),
  ALIAS,
  ['src/ui/estilo/tokens.css', 'docs/guias/componentes/README.md', 'docs/adr/0010-estrategia-de-pruebas.md'],
);

const RUTAS = [
  'src/domain/texto/marcado.ts',
  'src/domain/azar/azar.ts',
  'src/ui/texto/Marcado.tsx',
  'src/ui/editorial/Nota.astro',
  'src/ui/movimiento/movil.ts',
  'src/ui/estilo/tokens.css',
  'src/pages/index.astro',
  'src/content.config.ts',
  'integraciones/formulas.ts',
  'contenido/v2/ambito-y-vida.mdx',
  'contenido/v2/_notas.mdx',
  'docs/guias/componentes/README.md',
  'docs/adr/0010-estrategia-de-pruebas.md',
  'pruebas/construccion/construccion.prueba.ts',
  'pruebas/construccion/construir.ts',
  'pruebas/navegador/movil.navegador.ts',
  'eslint.config.js',
  'tsconfig.json',
  '.prettierrc.json',
  'vitest.config.ts',
  'playwright.config.ts',
  'package.json',
  'datos/ortografia/sello.json',
  'datos/instantanea/obras.jsonl',
  'herramientas/ortografia/comprobar.ts',
] as const;

const subconjunto = fc.uniqueArray(fc.constantFrom(...RUTAS), { maxLength: 6 });

const cubreAlcance = (menor: Alcance, mayor: Alcance): boolean => {
  if (mayor.todo) return true;
  if (menor.todo) return false;
  const conjunto = new Set(mayor.archivos);
  return menor.archivos.every((ruta) => conjunto.has(ruta));
};

const estaOrdenadoSinRepetidos = (lista: readonly string[]): boolean => {
  for (let i = 1; i < lista.length; i += 1) {
    const anterior = lista[i - 1] ?? '';
    const actual = lista[i] ?? '';
    if (anterior >= actual) return false;
  }
  return true;
};

const listasDe = (plan: Plan): readonly (readonly string[])[] => [
  plan.guardia,
  plan.capitulos,
  plan.navegador,
  ...(plan.formato.todo ? [] : [plan.formato.archivos]),
  ...(plan.astro.todo ? [] : [plan.astro.archivos]),
  ...(plan.lint.todo ? [] : [plan.lint.archivos]),
  ...(plan.pruebas.todo ? [] : [plan.pruebas.archivos]),
  ...(plan.construccion.todo ? [] : [plan.construccion.archivos]),
];

describe('leyes de la planificación', () => {
  test.prop([subconjunto, subconjunto])(
    'ningún archivo borrado aparece en las listas de archivos que existen, y todas van ordenadas sin repetidos',
    (presentes, borradosCrudos) => {
      const presentesSet = new Set(presentes);
      const borrados = borradosCrudos.filter((ruta) => !presentesSet.has(ruta));
      const plan = planificar({ presentes, borrados }, GRAFO);
      const eliminados: ReadonlySet<string> = new Set(borrados);
      for (const lista of listasDe(plan)) {
        expect(estaOrdenadoSinRepetidos(lista)).toBe(true);
        for (const ruta of lista) expect(eliminados.has(ruta)).toBe(false);
      }
    },
  );

  test.prop([subconjunto, subconjunto])(
    'añadir más archivos modificados nunca encoge el plan',
    (base, extra) => {
      const menor = planificar({ presentes: base, borrados: [] }, GRAFO);
      const mayor = planificar({ presentes: [...base, ...extra], borrados: [] }, GRAFO);
      expect(cubreAlcance(menor.formato, mayor.formato)).toBe(true);
      expect(cubreAlcance(menor.astro, mayor.astro)).toBe(true);
      expect(cubreAlcance(menor.lint, mayor.lint)).toBe(true);
      expect(cubreAlcance(menor.pruebas, mayor.pruebas)).toBe(true);
      expect(cubreAlcance(menor.construccion, mayor.construccion)).toBe(true);
      if (menor.tipos) expect(mayor.tipos).toBe(true);
      if (menor.muestra) expect(mayor.muestra).toBe(true);
      for (const ruta of menor.guardia) expect(mayor.guardia).toContain(ruta);
      for (const ruta of menor.capitulos) expect(mayor.capitulos).toContain(ruta);
      for (const ruta of menor.navegador) expect(mayor.navegador).toContain(ruta);
    },
  );
});
