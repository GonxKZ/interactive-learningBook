/**
 * La mesa frente a los compiladores de verdad. `medir.ts` y `desensamblar.ts` guardan lo que dan; aquí se
 * calcula lo mismo con el modelo y se compara, sin necesidad de tenerlos instalados.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { escenarios } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/escenarios.ts';
import { motor } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/motor.ts';
import { crearMundo } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/mundo/mundo.ts';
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

  /** `movsd QWORD PTR [rsp+0x8],xmm1`: guardar la suma en la pila antes de llamar. */
  const GUARDAR = /^v?movsd QWORD PTR \[rsp.*\],xmm/u;

  it('la suma espera en la pila si hay una llamada, y sigue en su registro si el cuerpo está copiado', () => {
    for (const { modo, familia } of una) {
      const codigo = codigos[`${modo.lenguaje}/${modo.llamada}/${familia}`] ?? {};
      const bucles = Object.entries(codigo).filter(([nombre]) => nombre.startsWith('sumar'));
      expect(bucles.length).toBeGreaterThan(0);
      for (const [nombre, instrucciones] of bucles) {
        const enLaPila = instrucciones.some((instruccion) => GUARDAR.test(instruccion));
        expect(enLaPila, `${modo.llamada} ${familia} ${nombre}`).toBe(nombre === 'sumar');
      }
    }
  });
});

describe('el reparto de Java', () => {
  const medido = z
    .object({ en0: z.string(), en8: z.string(), fueraDelBucle: z.boolean(), compartido: z.boolean() })
    .parse(leer('reparto.json'));
  const { funciones, palabras } = crearMundo(
    'java',
    { lenguaje: 'java', llamada: 'virtual' },
    {
      franjas: [{ lenguaje: 'java', llamada: 'virtual' }],
      figuras: [{ tipo: 'circulo', medidas: [1] }],
      operaciones: 1,
      familia: 'nombrado-y-forma',
      ajuste: true,
    },
  );

  it('es un trozo de código que está fuera del bucle y que comparten todos', () => {
    expect(medido).toMatchObject({ fueraDelBucle: true, compartido: true });
    expect(funciones.filter(({ papel }) => papel === 'reparto')).toHaveLength(1);
  });

  it('busca un par de interfaces: delante la que declara el método, y detrás la de la llamada', () => {
    // En el programa, `Plana` es el tipo de la lista y hereda `area` de `Forma`, que es quien la declara.
    const deCada = { Forma: 'interfaz-que-declara', Plana: 'interfaz-de-la-llamada' };
    expect([medido.en0, medido.en8]).toEqual(['Forma', 'Plana']);
    expect(palabras.filter(({ bloque }) => bloque === 'java/busqueda').map(({ papel }) => papel)).toEqual([
      deCada.Forma,
      deCada.Plana,
    ]);
  });
});
