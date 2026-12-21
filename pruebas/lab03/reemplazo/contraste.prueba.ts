/**
 * Contraste de `lab03/reemplazo` contra los resultados generados por `referencia.py` (CPython 3.14):
 * trazas publicadas de OSTEP cap. 22, anomalía de Belady y 600 combinaciones aleatorias guardadas
 * (de un total de 12.000 combinaciones evaluadas).
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  configurar,
  motorDeReemplazo,
  type Peticion,
  type Politica,
} from '#dominio/laboratorios/lab03/reemplazo/motor.ts';

const esquemaResultado = z.object({
  fallos: z.number().int(),
  aciertos: z.number().int(),
  escriturasEnDisco: z.number().int(),
  patron: z.string(),
  enMemoria: z.array(z.number().int()),
});

const esquemaPolitica = z.enum([
  'fifo',
  'lru',
  'optima',
  'reloj',
  'reloj-y-escritura',
  'conjunto-de-trabajo',
]);

const esquemaArchivo = z.object({
  herramienta: z.string(),
  semilla: z.number().int(),
  resumen: z.object({
    trazasAleatorias: z.number().int(),
    combinacionesEvaluadas: z.number().int(),
    muestrasParaCI: z.number().int(),
    violacionesPilaLru: z.number().int(),
    violacionesPilaOptima: z.number().int(),
    anomaliasBeladyEnFifo: z.number().int(),
    violacionesOptimalidadBelady: z.number().int(),
  }),
  publicadas: z.array(
    z.object({
      nombre: z.string(),
      fuente: z.string(),
      politica: esquemaPolitica,
      marcos: z.number().int(),
      traza: z.string(),
      esperado: esquemaResultado,
    }),
  ),
  muestras: z.array(
    z.object({
      politica: esquemaPolitica,
      marcos: z.number().int(),
      ventana: z.number().int(),
      traza: z.string(),
      esperado: esquemaResultado,
    }),
  ),
});

function decodificarTraza(codificada: string): readonly Peticion[] {
  return codificada
    .split(',')
    .map((pieza) =>
      pieza.endsWith('w')
        ? { pagina: Number(pieza.slice(0, -1)), escritura: true }
        : { pagina: Number(pieza) },
    );
}

const carpeta = dirname(fileURLToPath(import.meta.url));
const datos = esquemaArchivo.parse(JSON.parse(readFileSync(resolve(carpeta, 'resultados.json'), 'utf8')));

function correrMotor(politica: Politica, marcos: number, traza: string, ventana = 4) {
  let estado = motorDeReemplazo.iniciar(
    configurar({ politica, marcos, peticiones: decodificarTraza(traza), ventana, detalle: 'peticiones' }),
  );
  for (
    let accion = motorDeReemplazo.siguiente(estado);
    accion !== null;
    accion = motorDeReemplazo.siguiente(estado)
  ) {
    estado = motorDeReemplazo.reducir(estado, accion).estado;
  }
  const patron = estado.atendidas.map(({ resultado }) => (resultado === 'fallo' ? 'F' : 'A')).join('');
  const enMemoria = estado.marcos
    .flatMap((marco) => (marco === null ? [] : [marco.pagina]))
    .sort((a, b) => a - b);
  return {
    fallos: estado.cuentas.fallos,
    aciertos: estado.cuentas.aciertos,
    escriturasEnDisco: estado.cuentas.escriturasEnDisco,
    patron,
    enMemoria,
  };
}

describe(`contraste de lab03/reemplazo (${datos.herramienta}, semilla ${datos.semilla})`, () => {
  it('verifica propiedad de pila en LRU/óptima, ausencia en FIFO y optimalidad en 2.000 trazas', () => {
    expect(datos.resumen.violacionesPilaLru).toBe(0);
    expect(datos.resumen.violacionesPilaOptima).toBe(0);
    expect(datos.resumen.violacionesOptimalidadBelady).toBe(0);
    expect(datos.resumen.anomaliasBeladyEnFifo).toBeGreaterThan(0);
  });

  for (const caso of datos.publicadas) {
    it(`coincide con la traza publicada ${caso.nombre}`, () => {
      const real = correrMotor(caso.politica, caso.marcos, caso.traza);
      expect(real).toEqual(caso.esperado);
    });
  }

  it(`coincide con las ${datos.muestras.length} muestras aleatorias en fallos, escrituras, patrón y marcos`, () => {
    let diferencias = 0;
    for (const muestra of datos.muestras) {
      const real = correrMotor(muestra.politica, muestra.marcos, muestra.traza, muestra.ventana);
      if (JSON.stringify(real) !== JSON.stringify(muestra.esperado)) {
        diferencias += 1;
      }
    }
    expect(diferencias).toBe(0);
  });
});
