/**
 * Propiedades de la mesa de reemplazo de páginas:
 * - Contrato completo del arnés con acciones arbitrarias del lector (incluidas las inválidas).
 * - Propiedad de pila (inclusión) de LRU y de la política óptima: más marcos nunca dan más fallos.
 * - Optimalidad de Belady: ninguna política hace menos fallos que la óptima en una traza fija.
 * - Equivalencia exacta entre `detalle: 'pasos'` y `detalle: 'peticiones'`.
 * - Contraste contra implementaciones independientes de FIFO, LRU, óptima, reloj y reloj con escritura.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector, probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeReemplazo } from './mesa.ts';
import {
  configurar,
  motorDeReemplazo,
  type AccionDeReemplazo,
  type ConfiguracionDeReemplazo,
  type EstadoDeReemplazo,
  type Peticion,
  type Politica,
} from './motor.ts';

const accionesDelLector: fc.Arbitrary<AccionDeReemplazo> = fc.oneof(
  fc.constant({ tipo: 'siguiente-peticion' } as const),
  fc.constant({ tipo: 'elegir' } as const),
  fc.constant({ tipo: 'cargar' } as const),
  fc.constant({ tipo: 'peticion-entera' } as const),
  fc.record({
    tipo: fc.constant('pedir' as const),
    proceso: fc.constantFrom('A', 'B', 'C', 'Z'),
    pagina: fc.integer({ min: -2, max: 105 }),
    escritura: fc.boolean(),
  }),
  fc.record({
    tipo: fc.constant('suspender' as const),
    proceso: fc.constantFrom('A', 'B', 'Z'),
  }),
  fc.record({
    tipo: fc.constant('reanudar' as const),
    proceso: fc.constantFrom('A', 'B', 'Z'),
  }),
  fc.record({
    tipo: fc.constant('cambiar-ventana' as const),
    ventana: fc.integer({ min: -1, max: 24 }),
  }),
);

probarMesa(mesaDeReemplazo);
probarAccionesDelLector(mesaDeReemplazo, accionesDelLector);

function ejecutar(configuracion: ConfiguracionDeReemplazo): EstadoDeReemplazo {
  let estado = motorDeReemplazo.iniciar(configuracion);
  for (
    let accion = motorDeReemplazo.siguiente(estado);
    accion !== null;
    accion = motorDeReemplazo.siguiente(estado)
  ) {
    estado = motorDeReemplazo.reducir(estado, accion).estado;
  }
  return estado;
}

/** Implementación independiente para contrastar FIFO, LRU, óptima y reloj con y sin bit de escritura. */
function referenciaFallos(
  politica: 'fifo' | 'lru' | 'optima' | 'reloj' | 'reloj-y-escritura',
  marcos: number,
  traza: readonly Peticion[],
): { readonly fallos: number; readonly escriturasEnDisco: number } {
  const ranuras: { pagina: number; uso: boolean; sucia: boolean; orden: number }[] = [];
  let manecilla = 0;
  let fallos = 0;
  let escriturasEnDisco = 0;

  traza.forEach((peticion, paso) => {
    const escritura = peticion.escritura ?? false;
    const encontrada = ranuras.findIndex((r) => r.pagina === peticion.pagina);
    if (encontrada >= 0) {
      const actual = ranuras[encontrada];
      if (actual !== undefined) {
        actual.uso = true;
        if (escritura) actual.sucia = true;
        if (politica === 'lru') actual.orden = paso;
      }
      return;
    }
    fallos += 1;
    if (ranuras.length < marcos) {
      ranuras.push({ pagina: peticion.pagina, uso: true, sucia: escritura, orden: paso });
      return;
    }
    let victima = 0;
    if (politica === 'fifo' || politica === 'lru') {
      for (let i = 1; i < ranuras.length; i += 1) {
        const cand = ranuras[i];
        const mejor = ranuras[victima];
        if (cand !== undefined && mejor !== undefined && cand.orden < mejor.orden) victima = i;
      }
    } else if (politica === 'optima') {
      const siguienteUso = (pagina: number): number => {
        for (let k = paso + 1; k < traza.length; k += 1) {
          if (traza[k]?.pagina === pagina) return k;
        }
        return Number.POSITIVE_INFINITY;
      };
      let peorDistancia = -1;
      for (let i = 0; i < ranuras.length; i += 1) {
        const cand = ranuras[i];
        if (cand === undefined) continue;
        const dist = siguienteUso(cand.pagina);
        const mejor = ranuras[victima];
        if (
          dist > peorDistancia ||
          (dist === peorDistancia && mejor !== undefined && cand.orden > mejor.orden)
        ) {
          peorDistancia = dist;
          victima = i;
        }
      }
    } else if (politica === 'reloj') {
      for (let intentos = 0; intentos <= marcos; intentos += 1) {
        const cand = ranuras[manecilla];
        if (cand !== undefined && !cand.uso) {
          victima = manecilla;
          manecilla = (manecilla + 1) % marcos;
          break;
        }
        if (cand !== undefined) cand.uso = false;
        manecilla = (manecilla + 1) % marcos;
      }
    } else {
      let encontrado = false;
      for (let vuelta = 1; !encontrado; vuelta += 1) {
        const buscaLimpia = vuelta % 2 === 1;
        for (let mirados = 0; mirados < marcos; mirados += 1) {
          const cand = ranuras[manecilla];
          if (cand !== undefined && !cand.uso && cand.sucia !== buscaLimpia) {
            victima = manecilla;
            manecilla = (manecilla + 1) % marcos;
            encontrado = true;
            break;
          }
          if (!buscaLimpia && cand !== undefined) cand.uso = false;
          manecilla = (manecilla + 1) % marcos;
        }
      }
    }
    const saliente = ranuras[victima];
    if (saliente?.sucia === true) escriturasEnDisco += 1;
    ranuras[victima] = { pagina: peticion.pagina, uso: true, sucia: escritura, orden: paso };
  });
  return { fallos, escriturasEnDisco };
}

const arbTraza = fc.array(fc.record({ pagina: fc.integer({ min: 0, max: 8 }), escritura: fc.boolean() }), {
  minLength: 1,
  maxLength: 30,
});

describe('leyes teóricas del reemplazo de páginas', () => {
  test.prop([
    fc.constantFrom<'fifo' | 'lru' | 'optima' | 'reloj' | 'reloj-y-escritura'>(
      'fifo',
      'lru',
      'optima',
      'reloj',
      'reloj-y-escritura',
    ),
    fc.integer({ min: 1, max: 6 }),
    arbTraza,
  ])(
    'el motor coincide con la implementación de referencia en fallos y escrituras al disco',
    (politica, marcos, traza) => {
      const motor = ejecutar(configurar({ politica, marcos, peticiones: traza, detalle: 'peticiones' }));
      const ref = referenciaFallos(politica, marcos, traza);
      expect(motor.cuentas.fallos).toBe(ref.fallos);
      expect(motor.cuentas.escriturasEnDisco).toBe(ref.escriturasEnDisco);
    },
  );

  test.prop([fc.constantFrom<'lru' | 'optima'>('lru', 'optima'), fc.integer({ min: 1, max: 5 }), arbTraza])(
    'propiedad de pila: añadir un marco nunca aumenta los fallos en LRU ni en la óptima',
    (politica, marcos, traza) => {
      const menos = ejecutar(configurar({ politica, marcos, peticiones: traza, detalle: 'peticiones' }));
      const mas = ejecutar(
        configurar({ politica, marcos: marcos + 1, peticiones: traza, detalle: 'peticiones' }),
      );
      expect(mas.cuentas.fallos).toBeLessThanOrEqual(menos.cuentas.fallos);
    },
  );

  test.prop([
    fc.constantFrom<Politica>('fifo', 'lru', 'azar', 'reloj', 'reloj-y-escritura'),
    fc.integer({ min: 1, max: 5 }),
    arbTraza,
  ])('teorema de Belady: ninguna política hace menos fallos que la óptima', (politica, marcos, traza) => {
    const optima = ejecutar(
      configurar({ politica: 'optima', marcos, peticiones: traza, detalle: 'peticiones' }),
    );
    const otra = ejecutar(configurar({ politica, marcos, peticiones: traza, detalle: 'peticiones' }));
    expect(optima.cuentas.fallos).toBeLessThanOrEqual(otra.cuentas.fallos);
  });

  test.prop([
    fc.constantFrom<Politica>(
      'fifo',
      'lru',
      'optima',
      'azar',
      'reloj',
      'reloj-y-escritura',
      'conjunto-de-trabajo',
    ),
    fc.integer({ min: 1, max: 5 }),
    arbTraza,
  ])(
    'ejecutar paso a paso y de petición en petición dejan las mismas cuentas y marcos',
    (politica, marcos, traza) => {
      const pasos = ejecutar(configurar({ politica, marcos, peticiones: traza, detalle: 'pasos' }));
      const peticiones = ejecutar(configurar({ politica, marcos, peticiones: traza, detalle: 'peticiones' }));
      expect(pasos.cuentas).toEqual(peticiones.cuentas);
      expect(pasos.marcos).toEqual(peticiones.marcos);
    },
  );
});
