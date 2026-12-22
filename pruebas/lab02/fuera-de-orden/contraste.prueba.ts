import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { motorDeNucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/motor.ts';
import { BYTES_DE_DATOS, generarCaso } from '../riscv/generador.ts';
import { BUCLES } from './bucles.ts';
import { CONFIGURACIONES, SEMILLA, compararCaso, configuracionNumero, enElModelo } from './contrastar.ts';
import { CUADROS, diferenciasDelCuadro } from './cuadros.ts';

const Resumen = z.object({
  semilla: z.number(),
  casos: z.number(),
  configuraciones: z.number(),
  distintos: z.array(z.string()),
  bucles: z.array(
    z.object({
      id: z.string(),
      modelo: z.number(),
      llvm: z.number(),
      maquina: z.number(),
      seAparta: z.boolean(),
      porque: z.string().optional(),
    }),
  ),
});

describe('la mesa `fuera-de-orden` frente a lo que no hemos escrito nosotros', () => {
  const resumen = Resumen.parse(
    JSON.parse(readFileSync(new URL('./resultados.json', import.meta.url), 'utf8')),
  );

  it('el último contraste completo no encontró diferencias', () => {
    expect(resumen).toMatchObject({ semilla: SEMILLA, configuraciones: CONFIGURACIONES, distintos: [] });
    expect(resumen.casos).toBeGreaterThanOrEqual(1000);
    expect(resumen.bucles.map(({ id }) => id)).toEqual(BUCLES.map(({ id }) => id));
  });

  it('donde se aparta más de un 10 %, hay una explicación', () => {
    for (const { id, seAparta, porque } of resumen.bucles)
      expect([id, seAparta && porque === undefined]).toEqual([id, false]);
  });

  it.each(BUCLES)('$que: los ciclos guardados son los de ahora', (bucle) => {
    const guardado = resumen.bucles.find(({ id }) => id === bucle.id);
    expect(enElModelo(bucle)).toBeCloseTo(guardado?.modelo ?? 0, 2);
  });

  it('en cada configuración, un programa al azar acaba como en el otro intérprete', () => {
    for (let indice = 0; indice < CONFIGURACIONES; indice += 1)
      expect([indice, ...compararCaso(SEMILLA, indice).diferencias]).toEqual([indice]);
  });

  it('y por el camino no se rompe ninguna promesa', () => {
    const [, ...promesas] = motorDeNucleo.invariantes;
    for (let indice = 0; indice < CONFIGURACIONES; indice += 5) {
      const { fuente, datos } = generarCaso(SEMILLA, indice);
      const nucleo = {
        ...configuracionNumero(indice),
        programa: fuente,
        datos,
        bytesDeDatos: BYTES_DE_DATOS,
      };
      let estado = motorDeNucleo.iniciar(nucleo);
      for (let ciclo = 0; ciclo < 300 && motorDeNucleo.siguiente(estado) !== null; ciclo += 1) {
        ({ estado } = motorDeNucleo.reducir(estado, { tipo: 'ciclo' }));
        const rotas = promesas.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
        expect([indice, estado.ciclo, ...rotas]).toEqual([indice, estado.ciclo]);
      }
    }
  });

  it.each(CUADROS)('$fuente', (cuadro) => {
    expect(diferenciasDelCuadro(cuadro)).toEqual([]);
  });
});
