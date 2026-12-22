import { describe, expect, it } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import * as cambio from '#contenido/laminas/lam-cambio-de-tarea-cortex-m/montaje.ts';
import laminaDelCambio from '#contenido/laminas/lam-cambio-de-tarea-cortex-m/lamina.ts';
import * as estados from '#contenido/laminas/lam-estados-de-una-tarea/montaje.ts';
import laminaDeEstados from '#contenido/laminas/lam-estados-de-una-tarea/lamina.ts';

interface Paso {
  readonly nombre: string;
  /** La pieza que señala el texto del paso. En reposo, ninguna. */
  readonly pieza: string | null;
  readonly solidos: readonly Solido[];
}

function pasosDe<R extends string>(
  lamina: Lamina,
  recorridos: readonly R[],
  montar: (recorrido: R, paso: number | null) => Montaje,
): readonly Paso[] {
  return recorridos.flatMap((recorrido) => {
    const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
    return [
      { nombre: `${recorrido}, en reposo`, pieza: null, solidos: montar(recorrido, null).solidos },
      ...pasos.map(({ pieza }, paso) => ({
        nombre: `${recorrido}, paso ${String(paso + 1)}`,
        pieza,
        solidos: montar(recorrido, paso).solidos,
      })),
    ];
  });
}

const DEL_CAMBIO = pasosDe(laminaDelCambio, ['tercer-tic', 'sin-cambio'], (recorrido, paso) =>
  cambio.montaje({ recorrido, paso }),
);
const DE_ESTADOS = pasosDe(laminaDeEstados, ['un-parpadeo', 'expropiada'], (recorrido, paso) =>
  estados.montaje({ recorrido, paso }),
);

const solido = (solidos: readonly Solido[], id: string): Solido => {
  const uno = solidos.find((otro) => otro.id === id);
  if (uno === undefined) throw new Error(`No hay ningún sólido «${id}»`);
  return uno;
};
const enElPaso = (recorrido: 'tercer-tic' | 'sin-cambio', paso: number) =>
  cambio.montaje({ recorrido, paso }).solidos;

/** Cuántas fotos tiene cada recorrido. */
const cuantas = (fotos: Readonly<Record<string, readonly unknown[]>>) =>
  Object.entries(fotos).map(([id, suyas]) => [id, suyas.length]);

describe.each([
  ['un cambio de tarea', laminaDelCambio, cuantas(cambio.FOTOS), DEL_CAMBIO],
  ['los estados de una tarea', laminaDeEstados, cuantas(estados.REPARTOS), DE_ESTADOS],
])('%s', (_, lamina, fotos, pasos) => {
  it('tiene una foto por cada paso de sus recorridos', () => {
    const escritos = lamina.recorridos.map(({ id, pasos: suyos }) => [id, suyos.length]);
    expect(fotos).toEqual(escritos);
  });

  it.each(pasos)('$nombre: están todas las piezas, sin repetir ningún nombre', ({ pieza, solidos }) => {
    const montadas = new Set(solidos.map((uno) => uno.pieza));
    expect(lamina.piezas.map(({ id }) => id).filter((id) => !montadas.has(id))).toEqual([]);
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
    if (pieza !== null) expect(montadas).toContain(pieza);
  });
});

describe('un cambio de tarea', () => {
  it('escribe en cada palabra el valor que da la ficha de su pieza', () => {
    const valores = laminaDelCambio.piezas.flatMap(({ id, cifras }) => {
      const valor = cifras?.find(({ nombre }) => nombre === 'Valor')?.valor;
      return valor !== undefined && /^[ab]-/u.test(id) ? [{ id, valor }] : [];
    });
    expect(valores).toHaveLength(34);
    // En el paso 8 de `tercer-tic` están las dos tareas aparcadas, con sus 17 palabras en la pila.
    const aparcadas = enElPaso('tercer-tic', 7);
    for (const { id, valor } of valores) {
      expect(solido(aparcadas, id).impresos?.[0]?.texto.split(' ').at(-1), id).toBe(valor);
    }
  });

  it('una interrupción que no cambia de tarea levanta su manejador, y no el que elige', () => {
    const alto = (solidos: readonly Solido[], id: string) => {
      const uno = solido(solidos, id);
      return 'mide' in uno ? uno.mide[1] : undefined;
    };
    const cualquiera = enElPaso('sin-cambio', 2);
    const eligiendo = enElPaso('tercer-tic', 7);
    expect([alto(cualquiera, 'otro'), alto(cualquiera, 'elegir')]).toEqual([0.8, 0.4]);
    expect([alto(eligiendo, 'otro'), alto(eligiendo, 'elegir')]).toEqual([0.4, 0.8]);
  });

  it('al separar las piezas, cada hilo sube con el bloque del que sale', () => {
    const solidos = enElPaso('tercer-tic', 7);
    for (const id of ['psp', 'actual', 'ficha-a', 'ficha-b']) {
      const { aparte, turno } = solido(solidos, id);
      expect(solido(solidos, `hilo-${id}`)).toMatchObject({ aparte, turno });
    }
  });
});

describe('los estados de una tarea', () => {
  it('siempre están las cuatro tareas, y el procesador es de una sola', () => {
    for (const { nombre, solidos } of DE_ESTADOS) {
      const tarjetas = solidos.filter(({ id }) => id.startsWith('tarea-'));
      expect(tarjetas, nombre).toHaveLength(4);
      expect(tarjetas.filter(({ pieza }) => pieza === 'en-ejecucion').length, nombre).toBe(
        nombre === 'expropiada, paso 4' ? 0 : 1,
      );
    }
  });

  it('hay un camino para que se lo quiten: del procesador a la lista', () => {
    const [{ solidos } = { solidos: [] }] = DE_ESTADOS;
    const quitar = solido(solidos, 'camino-quitar');
    expect(quitar.en[0]).toBeGreaterThan(-4);
    expect(quitar.forma === 'hilo' ? quitar.hasta[0] : 0).toBeLessThan(-7);
  });
});
