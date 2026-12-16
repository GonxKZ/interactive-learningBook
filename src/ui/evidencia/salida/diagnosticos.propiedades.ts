import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { leerDiagnosticos } from './diagnosticos.ts';
import type { Diagnostico } from './diagnosticos.ts';

const CARPETA = join(process.cwd(), 'pruebas', 'visores', 'ejemplos', 'muestras');
const esquema = z.object({ pasos: z.array(z.object({ salida: z.string(), errores: z.string() })) });
const manifiesto = z.object({ archivos: z.array(z.string()) });

/** Todo lo que escribieron de verdad los ejemplos de prueba, por su salida normal y por la de errores. */
const salidasReales = readdirSync(CARPETA).flatMap((ejemplo) => {
  const { archivos } = manifiesto.parse(
    JSON.parse(readFileSync(join(CARPETA, ejemplo, 'manifiesto.json'), 'utf8')),
  );
  const { pasos } = esquema.parse(
    JSON.parse(readFileSync(join(CARPETA, ejemplo, 'resultados.json'), 'utf8')),
  );
  return pasos.flatMap(({ salida, errores }) =>
    [salida, errores].filter((texto) => texto !== '').map((texto) => ({ texto, archivos })),
  );
});
const lineasReales = salidasReales.flatMap(({ texto }) => texto.split('\n'));

function comprobarLeyes(texto: string, archivos: readonly string[], bloques: readonly Diagnostico[]): void {
  const lineas = texto.split(/\r?\n/u);
  if (lineas.at(-1) === '') lineas.pop();
  // No se pierde ni se reordena nada.
  expect(bloques.flatMap((bloque) => bloque.lineas.map(({ texto: linea }) => linea))).toEqual(lineas);
  for (const bloque of bloques) {
    expect(bloque.lineas.length).toBeGreaterThan(0);
    const titulares = bloque.lineas.filter(({ clase }) => clase === 'titular');
    expect(bloque.clase === 'diagnostico').toBe(titulares.length > 0 && bloque.clase !== 'resumen');
    expect(bloque.gravedad === null).toBe(bloque.clase !== 'diagnostico');
    expect(bloque.mensaje === null).toBe(bloque.clase !== 'diagnostico');
    if (bloque.clase === 'resumen') expect(bloque.lineas.some(({ clase }) => clase === 'resumen')).toBe(true);
    if (bloque.causa !== null) {
      const { archivo } = bloque.causa;
      expect(archivos.some((propio) => archivo === propio || archivo.endsWith(`/${propio}`))).toBe(true);
    }
    for (const { texto: linea, ubicacion, propia } of bloque.lineas) {
      if (ubicacion === null) {
        expect(propia).toBe(false);
        continue;
      }
      expect(ubicacion.desde).toBeGreaterThanOrEqual(0);
      expect(ubicacion.hasta).toBeLessThanOrEqual(linea.length);
      expect(linea.slice(ubicacion.desde, ubicacion.hasta)).toContain(ubicacion.archivo);
      if (ubicacion.linea !== null)
        expect(linea.slice(ubicacion.desde, ubicacion.hasta)).toContain(String(ubicacion.linea));
    }
  }
}

describe('leyes de la lectura de diagnósticos', () => {
  it(`se cumplen en las ${salidasReales.length} salidas reales de los ejemplos`, () => {
    expect(salidasReales.length).toBeGreaterThan(30);
    for (const { texto, archivos } of salidasReales)
      comprobarLeyes(texto, archivos, leerDiagnosticos(texto, archivos));
  });

  test.prop([
    fc.array(fc.oneof(fc.constantFrom(...lineasReales), fc.string({ maxLength: 30 })), { maxLength: 60 }),
    fc.subarray(['puntos.cpp', 'historial.c', 'inventario.py', 'prestamo.rs', 'Cuenta.java', 'fuga.c']),
  ])('se cumplen también con líneas reales barajadas y texto cualquiera', (lineas, archivos) => {
    const texto = lineas.join('\n');
    comprobarLeyes(texto, archivos, leerDiagnosticos(texto, archivos));
  });
});
