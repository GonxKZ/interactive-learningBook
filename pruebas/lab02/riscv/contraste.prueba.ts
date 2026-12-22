import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ensamblar } from '#dominio/laboratorios/lab02/comun/riscv/ensamblador.ts';
import { crearMaquina, ejecutar } from '#dominio/laboratorios/lab02/comun/riscv/maquina.ts';
import { BYTES_DE_DATOS, LIMITE_DE_PASOS, generarCaso } from './generador.ts';
import { ejecutarBinario } from './interprete-independiente.ts';

const esquemaResumen = z.object({
  semilla: z.number(),
  herramientas: z.object({
    clang: z.string(),
    llvmObjdump: z.string(),
  }),
  interpreteIndependiente: z.object({
    casos: z.number(),
    instruccionesEjecutadas: z.number(),
    diferencias: z.number(),
  }),
  codificacionClang: z.object({
    casos: z.number(),
    instruccionesComparadas: z.number(),
    diferencias: z.number(),
    nota: z.string(),
  }),
  muestras: z.array(
    z.object({
      indice: z.number(),
      instrucciones: z.number(),
      retiradas: z.number(),
      causaDeParada: z.string().nullable(),
      huella: z.string(),
    }),
  ),
});

function huellaDeEstado(
  pc: number,
  x: readonly number[],
  f: readonly number[],
  memoria: readonly number[],
  retiradas: number,
  causa: string | null,
): string {
  const hash = createHash('sha256');
  hash.update(JSON.stringify({ pc, x, f, memoria, retiradas, causa }));
  return hash.digest('hex').slice(0, 16);
}

describe('contraste del subconjunto RISC-V', () => {
  const bruto: unknown = JSON.parse(readFileSync(new URL('./resultados.json', import.meta.url), 'utf8'));
  const resumen = esquemaResumen.parse(bruto);

  it('el contraste registrado con clang y el intérprete independiente tiene cero diferencias', () => {
    expect(resumen.herramientas.clang).not.toBe('');
    expect(resumen.interpreteIndependiente.casos).toBeGreaterThanOrEqual(2000);
    expect(resumen.interpreteIndependiente.diferencias).toBe(0);
    expect(resumen.codificacionClang.casos).toBeGreaterThanOrEqual(500);
    expect(resumen.codificacionClang.instruccionesComparadas).toBeGreaterThan(40_000);
    expect(resumen.codificacionClang.diferencias).toBe(0);
  });

  it('reproduce exactamente las huellas guardadas de las muestras', () => {
    expect(resumen.muestras.length).toBeGreaterThanOrEqual(25);
    for (const muestra of resumen.muestras) {
      const caso = generarCaso(resumen.semilla, muestra.indice);
      const resultado = ensamblar(caso.fuente);
      expect(resultado.correcto).toBe(true);
      if (!resultado.correcto) continue;
      const estado = ejecutar(
        resultado.programa,
        crearMaquina(resultado.programa, { bytesDeDatos: BYTES_DE_DATOS, datos: caso.datos }),
        LIMITE_DE_PASOS,
      );
      const mem = estado.memoria.paginas.flatMap((p) => [...p]);
      const huella = huellaDeEstado(
        estado.pc,
        estado.x,
        estado.f,
        mem,
        estado.retiradas,
        estado.parada?.causa ?? null,
      );
      expect(resultado.programa.instrucciones.length).toBe(muestra.instrucciones);
      expect(estado.retiradas).toBe(muestra.retiradas);
      expect(estado.parada?.causa ?? null).toBe(muestra.causaDeParada);
      expect(huella).toBe(muestra.huella);
    }
  });

  it('coincide con el segundo intérprete binario en 200 programas al azar', () => {
    for (let indice = 0; indice < 200; indice += 1) {
      const caso = generarCaso(resumen.semilla, indice);
      const resultado = ensamblar(caso.fuente);
      expect(resultado.correcto).toBe(true);
      if (!resultado.correcto) continue;
      const estadoDom = ejecutar(
        resultado.programa,
        crearMaquina(resultado.programa, { bytesDeDatos: BYTES_DE_DATOS, datos: caso.datos }),
        LIMITE_DE_PASOS,
      );
      const palabras = resultado.programa.instrucciones.map((i) => i.palabra);
      const estadoInd = ejecutarBinario(palabras, caso.datos, BYTES_DE_DATOS, LIMITE_DE_PASOS);
      expect(estadoDom.pc).toBe(estadoInd.pc);
      expect(estadoDom.retiradas).toBe(estadoInd.retiradas);
      expect(estadoDom.parada).toEqual(estadoInd.parada);
      expect(estadoDom.x).toEqual(estadoInd.x);
      expect(estadoDom.f).toEqual(estadoInd.f);
      expect(estadoDom.memoria.paginas.flatMap((p) => [...p])).toEqual(estadoInd.memoria);
    }
  });
});
