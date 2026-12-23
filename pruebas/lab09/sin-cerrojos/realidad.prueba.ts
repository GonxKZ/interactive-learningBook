/** Lo que han dado `explorar.ts` y `ejecutar.ts`, contra lo que la mesa cuenta. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const leer = (archivo: string): unknown =>
  JSON.parse(readFileSync(new URL(`resultados/${archivo}`, import.meta.url), 'utf8'));

describe('todas las maneras de intercalar unos hilos', () => {
  const { recorridos } = z
    .object({
      recorridos: z.array(
        z.object({
          estructura: z.string(),
          recuperacion: z.string(),
          programa: z.string(),
          estados: z.number(),
          enteros: z.boolean(),
          fallos: z.record(z.string(), z.number()),
        }),
      ),
    })
    .parse(leer('exploracion.json'));

  it('están las tres estructuras con las seis maneras, menos el contador en lo publicado, y la cola dos veces', () => {
    const nombres = recorridos.map(({ estructura, recuperacion }) => `${estructura}-${recuperacion}`);
    expect(new Set(nombres).size).toBe(17);
    expect(nombres).not.toContain('publicado-contador');
    expect(recorridos).toHaveLength(23);
    const programas = new Set(recorridos.map(({ estructura, programa }) => `${estructura}: ${programa}`));
    expect([...programas].sort()).toEqual([
      'cola: meter(7) sacar() | meter(8) sacar() meter(9)',
      'cola: sacar() meter(4) | meter(5) sacar() | sacar() sacar()',
      'pila: sacar() meter(4) | sacar() meter(5) | sacar() sacar()',
      'publicado: leer() leer() | publicar(2) publicar(3) | leer() publicar(4)',
    ]);
  });

  it.each(recorridos.filter(({ recuperacion }) => recuperacion !== 'inmediata'))(
    '$estructura con $recuperacion, $programa: se han mirado todas y no falla nada',
    ({ recuperacion, enteros, fallos }) => {
      expect(enteros).toBe(true);
      // Con el contador se leen nodos liberados a sabiendas. Todo lo demás se cumple igual.
      const permitido =
        recuperacion === 'contador' ? ['no se libera un nodo que alguien puede estar mirando'] : [];
      expect(Object.keys(fallos)).toEqual(permitido);
    },
  );

  it.each(recorridos.filter(({ recuperacion }) => recuperacion === 'inmediata'))(
    '$estructura liberando en el acto, $programa: hay quien lee memoria liberada',
    ({ fallos }) => {
      expect(fallos['nadie sigue un puntero a memoria liberada']).toBeGreaterThan(0);
    },
  );
});

describe('compiladas con GCC, con hilos y con `malloc` de verdad', () => {
  const guardado = z
    .object({
      operacionesPedidas: z.number(),
      estructuras: z.array(z.looseObject({ estructura: z.string(), recuperacion: z.string() })),
      inmediata: z.array(z.object({ estructura: z.string(), avisaAddressSanitizer: z.boolean() })),
      todoPareceIgual: z.unknown(),
      codigoDeLaMesa: z.array(z.object({ bienDeUnaEnUna: z.boolean(), mal: z.number() })),
    })
    .parse(leer('ejecuciones.json'));

  it('millones de operaciones sin perder, repetir ni desordenar nada', () => {
    expect(guardado.operacionesPedidas).toBeGreaterThanOrEqual(1_000_000);
    expect(guardado.estructuras).toHaveLength(11);
    for (const { estructura, recuperacion, ...suyos } of guardado.estructuras) {
      const esperado =
        estructura === 'publicado'
          ? { rotas: 0, haciaAtras: 0 }
          : { perdidos: 0, dobles: 0, inventados: 0, desordenados: 0 };
      expect(suyos, `${estructura} ${recuperacion}`).toMatchObject({
        ...esperado,
        avisaAddressSanitizer: false,
        avisaThreadSanitizer: false,
      });
    }
  });

  it('liberando en el acto, AddressSanitizer ve cómo se lee memoria liberada', () => {
    expect(guardado.inmediata.map(({ avisaAddressSanitizer }) => avisaAddressSanitizer)).toEqual([
      true,
      true,
      true,
    ]);
  });

  it('`malloc` da la misma dirección, el CAS acierta y la cabeza queda en un nodo liberado', () => {
    expect(guardado.todoPareceIgual).toEqual({
      mismaDireccion: true,
      elCasAcierta: true,
      laCabezaQuedaEnUnoLiberado: true,
    });
  });

  it('el código que enseña la mesa compila, y con cuatro hilos no pierde ni repite ningún valor', () => {
    expect(guardado.codigoDeLaMesa).toHaveLength(17);
    for (const linea of guardado.codigoDeLaMesa)
      expect(linea).toMatchObject({ bienDeUnaEnUna: true, mal: 0 });
  });
});
