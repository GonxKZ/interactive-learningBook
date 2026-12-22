/**
 * La mesa frente a los compiladores de verdad. `medir.ts` y `desensamblar.ts` guardan lo que dan; aquí se
 * calcula lo mismo con el modelo y se compara, sin necesidad de tenerlos instalados.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { escenarios } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/escenarios.ts';
import { motor } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/motor.ts';
import type { Configuracion } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/tipos.ts';
import { casosDe, LISTAS, MODOS, SEMILLA, VARIANTES } from './casos.ts';
import { huellaDe } from './imagen.ts';
import { faltan } from './instrucciones.ts';

const leer = (archivo: string): unknown =>
  JSON.parse(readFileSync(new URL(archivo, import.meta.url), 'utf8'));

const MEDIDAS = z.object({
  semilla: z.number(),
  resumen: z.array(
    z.object({ herramienta: z.string(), listas: z.number(), palabras: z.number(), diferencias: z.number() }),
  ),
  ajuste: z.object({ con: z.number(), sin: z.number(), conReinterpretCast: z.string() }),
  huellas: z.array(z.string()),
});

describe('la memoria de las figuras', () => {
  const medidas = MEDIDAS.parse(leer('medidas.json'));

  it('se midió en todas las variantes sin que ninguna lista saliera distinta', () => {
    expect(medidas.semilla).toBe(SEMILLA);
    expect(medidas.resumen).toHaveLength(MODOS.length);
    for (const { listas, palabras, diferencias } of medidas.resumen) {
      expect(listas).toBe((LISTAS * VARIANTES.length) / MODOS.length);
      expect(palabras).toBeGreaterThan(5000);
      expect(diferencias).toBe(0);
    }
  });

  it('es, palabra por palabra, la que dejaron GCC, `rustc` y HotSpot', () => {
    const delModelo = VARIANTES.flatMap((variante, indice) =>
      casosDe(variante, indice).map((caso) => huellaDe(caso)),
    );
    expect(delModelo.toSorted()).toEqual(medidas.huellas);
  });

  it('sin el ajuste da la misma suma equivocada que G++', () => {
    const escena = escenarios.find(({ id }) => id === 'ajuste-de-this');
    const sumar = (configuracion: Configuracion | undefined): number | undefined => {
      if (configuracion === undefined) return undefined;
      let estado = motor.iniciar(configuracion);
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        ({ estado } = motor.reducir(estado, accion));
      }
      return estado.franjas[0]?.suma;
    };
    expect(sumar(escena?.configuracion)).toBe(medidas.ajuste.con);
    expect(sumar(escena?.comparar?.configuracion)).toBe(medidas.ajuste.sin);
    expect(medidas.ajuste.conReinterpretCast).toBe('codigo');
  });
});

describe('las instrucciones', () => {
  const codigos = z
    .record(z.string(), z.record(z.string(), z.array(z.string())))
    .parse(leer('instrucciones.json'));
  const una = VARIANTES.filter(({ operaciones }) => operaciones === 1);

  it.each(
    una.map(
      (variante) =>
        [`${variante.modo.lenguaje}/${variante.modo.llamada}/${variante.familia}`, variante] as const,
    ),
  )('%s: las que ejecuta el motor están, en ese orden, en el código compilado', (clave, variante) => {
    const codigo = codigos[clave] ?? {};
    expect(Object.keys(codigo).length).toBeGreaterThan(0);
    expect(faltan(variante, codigo)).toEqual([]);
  });
});
