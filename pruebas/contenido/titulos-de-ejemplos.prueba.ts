/**
 * Los títulos de los ejemplos y de sus pasos llevan las marcas del libro. Una sin cerrar detiene la construcción del
 * sitio, y solo se sabe de la primera: aquí salen todas.
 */
import { globSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { analizarMarcado } from '#dominio/texto/marcado.ts';

function titulosDe(valor: unknown): readonly string[] {
  if (typeof valor !== 'object' || valor === null) return [];
  return Object.entries(valor).flatMap(([clave, suyo]) =>
    clave === 'titulo' && typeof suyo === 'string' ? [suyo] : titulosDe(suyo),
  );
}

it('ningún título lleva una marca sin cerrar', () => {
  const malos = globSync('ejemplos/**/manifiesto.json').flatMap((ruta) =>
    titulosDe(JSON.parse(readFileSync(ruta, 'utf8'))).flatMap((titulo) =>
      analizarMarcado(titulo).errores.map((error) => `${ruta} · ${titulo} · ${error}`),
    ),
  );
  expect(malos).toEqual([]);
});
