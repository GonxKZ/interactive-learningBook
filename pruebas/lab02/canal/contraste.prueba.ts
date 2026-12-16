import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ensamblar } from '#dominio/laboratorios/lab02/comun/riscv/ensamblador.ts';
import { motorDeCanal } from '#dominio/laboratorios/lab02/canal/motor.ts';
import { BYTES_DE_DATOS, LIMITE_DE_PASOS, generarCaso } from '../riscv/generador.ts';
import { ejecutarBinario } from '../riscv/interprete-independiente.ts';

const esquemaResumen = z.object({
  semilla: z.number(),
  casosAlAzar: z.object({
    total: z.number(),
    instruccionesRetiradas: z.number(),
    ciclosSimulados: z.number(),
    diferencias: z.number(),
  }),
  cuadrosDeFuentes: z.array(
    z.object({
      nombre: z.string(),
      fuente: z.string(),
      ciclos: z.number(),
      retiradas: z.number(),
      burbujas: z.number(),
      coincideCicloACiclo: z.boolean(),
    }),
  ),
});

describe('contraste de la mesa canal', () => {
  const bruto: unknown = JSON.parse(readFileSync(new URL('./resultados.json', import.meta.url), 'utf8'));
  const resumen = esquemaResumen.parse(bruto);

  it('el resumen registrado tiene cero diferencias en 500 programas y cinco cuadros exactos', () => {
    expect(resumen.casosAlAzar.total).toBeGreaterThanOrEqual(500);
    expect(resumen.casosAlAzar.diferencias).toBe(0);
    expect(resumen.cuadrosDeFuentes.length).toBeGreaterThanOrEqual(5);
    expect(resumen.cuadrosDeFuentes.every((c) => c.coincideCicloACiclo)).toBe(true);
  });

  it('coincide con el segundo intérprete independiente en 80 programas al azar y ocho configuraciones', () => {
    for (let indice = 0; indice < 80; indice += 1) {
      const caso = generarCaso(resumen.semilla, indice);
      const ens = ensamblar(caso.fuente);
      expect(ens.correcto).toBe(true);
      if (!ens.correcto) continue;
      const palabras = ens.programa.instrucciones.map((i) => i.palabra);
      const ref = ejecutarBinario(palabras, caso.datos, BYTES_DE_DATOS, LIMITE_DE_PASOS);

      let estado = motorDeCanal.iniciar({
        programa: caso.fuente,
        datos: caso.datos,
        bytesDeDatos: BYTES_DE_DATOS,
        segmentado: true,
        adelantamiento: (indice & 1) === 0,
        resolucionDeSalto: (indice & 2) === 0 ? 'ex' : 'id',
        puertoUnicoDeMemoria: (indice & 4) !== 0,
      });
      for (let ciclo = 0; ciclo < 30_000 && estado.parada === null; ciclo += 1) {
        estado = motorDeCanal.reducir(estado, { tipo: 'ciclo' }).estado;
      }
      expect(estado.contadores.retiradas).toBe(ref.retiradas);
      expect(estado.parada).toEqual(ref.parada);
      expect(estado.x).toEqual(ref.x);
      expect(estado.f).toEqual(ref.f);
      expect(estado.memoria.paginas.flatMap((p) => [...p])).toEqual(ref.memoria);
    }
  });
});
