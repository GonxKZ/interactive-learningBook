/**
 * Contraste en CI del motor de caché contra Valgrind 3.26 (lackey + cachegrind).
 *
 * Lee las trazas grabadas por `generar.ts` en `resultados.json`, las pasa por `recorrer` con la
 * misma geometría que `cachegrind --cache-sim=yes` y exige coincidencia uno a uno en accesos totales,
 * lecturas, escrituras y fallos de primer nivel (totales, de lectura/modificación y de escritura).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { crearCache, recorrer } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { ConfiguracionDeCache } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { decodificarTraza } from './generar.ts';

const esquemaGeometria = z.object({
  nombre: z.string(),
  bytes: z.number().int().positive(),
  vias: z.number().int().positive(),
  bytesPorLinea: z.number().int().positive(),
});

const esquemaMedidas = z.object({
  geometria: z.string(),
  dRefs: z.number().int().nonnegative(),
  dr: z.number().int().nonnegative(),
  dw: z.number().int().nonnegative(),
  d1Misses: z.number().int().nonnegative(),
  d1mr: z.number().int().nonnegative(),
  d1mw: z.number().int().nonnegative(),
});

const esquemaPrograma = z.object({
  nombre: z.string(),
  descripcion: z.string(),
  traza: z.array(z.string()).min(1),
  medidas: z.array(esquemaMedidas).min(1),
});

const esquemaContraste = z.object({
  herramienta: z.string(),
  compilador: z.string(),
  opcionesCompilacion: z.string(),
  notaCruces: z.string(),
  geometrias: z.array(esquemaGeometria).min(1),
  programas: z.array(esquemaPrograma).length(6),
});

const CARPETA = dirname(fileURLToPath(import.meta.url));
const datos = esquemaContraste.parse(JSON.parse(readFileSync(join(CARPETA, 'resultados.json'), 'utf8')));
const geometriaPorNombre = new Map(datos.geometrias.map((geometria) => [geometria.nombre, geometria]));

describe(`contraste de cache.ts contra ${datos.herramienta} (lackey + cachegrind)`, () => {
  it('incluye accesos que cruzan bordes de línea y modificaciones en memoria', () => {
    const cruces = datos.programas.find(({ nombre }) => nombre === 'cruces');
    expect(cruces).toBeDefined();
    const accesos = decodificarTraza(cruces?.traza ?? []);
    const modifican = accesos.filter(({ tipo }) => tipo === 'modificacion');
    const cruzan64 = accesos.filter(
      ({ direccion, bytes }) => Math.floor(direccion / 64) !== Math.floor((direccion + bytes - 1) / 64),
    );
    expect(modifican.length).toBeGreaterThan(0);
    expect(cruzan64.length).toBeGreaterThan(0);
  });

  for (const programa of datos.programas) {
    const accesos = decodificarTraza(programa.traza);

    describe(programa.nombre, () => {
      for (const esperada of programa.medidas) {
        it(`coincide uno a uno con cachegrind en ${esperada.geometria}`, () => {
          const geometria = geometriaPorNombre.get(esperada.geometria);
          expect(geometria).toBeDefined();
          if (geometria === undefined) return;
          const configuracion: ConfiguracionDeCache = {
            niveles: [
              {
                nombre: 'D1',
                bytes: geometria.bytes,
                vias: geometria.vias,
                bytesPorLinea: geometria.bytesPorLinea,
                reemplazo: 'lru',
                escritura: 'diferida',
                reservaEnEscritura: true,
              },
            ],
            semilla: 1,
            clasificar: false,
          };
          const { estado, ocurridos } = recorrer(configuracion, crearCache(configuracion), accesos);
          let dr = 0;
          let dw = 0;
          let d1mr = 0;
          let d1mw = 0;
          accesos.forEach((acceso, indice) => {
            const fallo = ocurridos[indice]?.fallo === true;
            if (acceso.tipo === 'escritura') {
              dw += 1;
              if (fallo) d1mw += 1;
            } else {
              dr += 1;
              if (fallo) d1mr += 1;
            }
          });
          expect({
            geometria: esperada.geometria,
            dRefs: estado.cuentas.accesos,
            dr,
            dw,
            d1Misses: estado.cuentas.fallos,
            d1mr,
            d1mw,
          }).toEqual(esperada);
        });
      }
    });
  }
});
