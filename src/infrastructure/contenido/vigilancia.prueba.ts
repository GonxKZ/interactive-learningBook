import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { vigilarContenido } from './vigilancia.ts';
import type { Vigilante } from './vigilancia.ts';

const RAIZ = join('/', 'proyecto');

function preparar(): {
  readonly emitir: (evento: 'add' | 'change' | 'unlink', ruta: string) => void;
  readonly anotado: { olvidos: number; recargas: number; vigiladas: readonly string[] };
} {
  const oyentes = new Map<string, (ruta: string) => void>();
  const anotado: { olvidos: number; recargas: number; vigiladas: readonly string[] } = {
    olvidos: 0,
    recargas: 0,
    vigiladas: [],
  };
  const vigilante: Vigilante = {
    add: (rutas) => {
      anotado.vigiladas = rutas;
    },
    on: (evento, oyente) => {
      oyentes.set(evento, oyente);
    },
  };
  vigilarContenido(RAIZ, vigilante, {
    olvidar: () => {
      anotado.olvidos += 1;
    },
    recargar: () => {
      anotado.recargas += 1;
    },
  });
  return { emitir: (evento, ruta) => oyentes.get(evento)?.(join(RAIZ, ruta)), anotado };
}

describe('vigilarContenido', () => {
  test('vigila las carpetas de las que sale el contenido', () => {
    expect(preparar().anotado.vigiladas).toEqual(
      ['contenido', 'ejemplos', 'rayosx', 'src/domain/laboratorios', 'src/domain/instrumentos'].map(
        (carpeta) => join(RAIZ, carpeta),
      ),
    );
  });

  test.each(['add', 'change', 'unlink'] as const)(
    'al %s un dato, olvida el contenido y recarga la página',
    (evento) => {
      const { emitir, anotado } = preparar();
      emitir(evento, 'contenido/ontologia/pila.ts');
      expect(anotado).toMatchObject({ olvidos: 1, recargas: 1 });
    },
  );

  test('un capítulo lo recarga Astro: solo hay que olvidar', () => {
    const { emitir, anotado } = preparar();
    emitir('change', 'contenido/v2/ambito-y-vida.mdx');
    expect(anotado).toMatchObject({ olvidos: 1, recargas: 0 });
  });

  test.each([
    'ejemplos/ambito/colgante/manifiesto.json',
    'rayosx/rx-nombre/manifiesto.json',
    'src/domain/laboratorios/lab01/registro.ts',
    'src/domain/instrumentos/ins-texto/registro.ts',
  ])('también cuenta %s', (ruta) => {
    const { emitir, anotado } = preparar();
    emitir('change', ruta);
    expect(anotado).toMatchObject({ olvidos: 1, recargas: 1 });
  });

  test.each(['src/ui/Lamina.tsx', 'contenidos/x.ts', 'contenido', 'src/domain/laboratorios-viejos/x.ts'])(
    'no hace nada con %s',
    (ruta) => {
      const { emitir, anotado } = preparar();
      emitir('change', ruta);
      expect(anotado).toMatchObject({ olvidos: 0, recargas: 0 });
    },
  );
});
