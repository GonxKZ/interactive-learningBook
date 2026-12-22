/**
 * Lo que tiene que cumplirse con cualquier tienda, cualquier avería y cualquier semilla, en cada paso.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { avanzarCarga, estadoDePlomos, hilosLibres, iniciarCarga, siguienteDeCarga } from './motor.ts';
import type {
  ConfiguracionDeCarga,
  ConfiguracionDeDestino,
  EstadoDeCarga,
  Llegadas,
  SucesoDeCarga,
} from './tipos.ts';
import { CLASES, DESTINOS } from './tipos.ts';

const reparto = fc.constantFrom('fijo', 'exponencial');
const llegadas: fc.Arbitrary<Llegadas> = fc.record({
  cadaMs: fc.integer({ min: 1, max: 60 }),
  reparto,
  cuantas: fc.integer({ min: 1, max: 25 }),
});
const destino: fc.Arbitrary<ConfiguracionDeDestino> = fc.record({
  puestos: fc.integer({ min: 1, max: 4 }),
  mediaMs: fc.integer({ min: 1, max: 80 }),
  reparto,
  cola: fc.option(fc.integer({ min: 0, max: 6 })),
  miraElPlazo: fc.boolean(),
});
const configuracion: fc.Arbitrary<ConfiguracionDeCarga> = fc.record({
  modo: fc.constant('carga'),
  semilla: fc.integer({ min: 0, max: 1_000_000 }),
  llegadas: fc.record({ compra: llegadas, consulta: llegadas }, { requiredKeys: ['compra'] }),
  destinos: fc.record({ pagos: destino, catalogo: destino }),
  hilos: fc.option(fc.integer({ min: 1, max: 8 })),
  compartimentos: fc.option(
    fc.record({ compra: fc.integer({ min: 1, max: 4 }), consulta: fc.integer({ min: 1, max: 4 }) }),
  ),
  plazoMs: fc.option(fc.integer({ min: 5, max: 200 })),
  reintentos: fc.record({
    maximo: fc.integer({ min: 0, max: 3 }),
    esperaMs: fc.integer({ min: 0, max: 50 }),
    crece: fc.boolean(),
    topeMs: fc.integer({ min: 0, max: 200 }),
    alAzar: fc.boolean(),
  }),
  plomos: fc.option(
    fc.record({ umbral: fc.integer({ min: 1, max: 5 }), descansoMs: fc.integer({ min: 1, max: 200 }) }),
  ),
  averias: fc.array(
    fc.record({
      destino: fc.constantFrom(...DESTINOS),
      enMs: fc.integer({ min: 0, max: 800 }),
      salud: fc.constantFrom('bien', 'lento', 'apagado'),
    }),
    { maxLength: 3 },
  ),
  lentitud: fc.integer({ min: 1, max: 8 }),
  tramoMs: fc.option(fc.integer({ min: 20, max: 200 })),
});

interface Paso {
  readonly antes: EstadoDeCarga;
  readonly estado: EstadoDeCarga;
  readonly sucesos: readonly SucesoDeCarga[];
}

function* historia(inicio: ConfiguracionDeCarga): Generator<Paso> {
  let estado = iniciarCarga(inicio);
  for (let accion = siguienteDeCarga(estado); accion !== null; accion = siguienteDeCarga(estado)) {
    const antes = estado;
    const transicion = avanzarCarga(estado, accion);
    ({ estado } = transicion);
    yield { antes, estado, sucesos: transicion.sucesos };
  }
}

/** Comprueba algo en cada paso de cada historia; `algo` devuelve lo que falla, o nada. */
const enCadaPaso = (algo: (paso: Paso) => string | null): void => {
  fc.assert(
    fc.property(configuracion, (una) => {
      for (const paso of historia(una)) expect(algo(paso)).toBeNull();
    }),
    { numRuns: casos(200) },
  );
};

describe('una tienda cualquiera', () => {
  it('no pierde a nadie: cada cliente está servido, fallido o dentro', () => {
    enCadaPaso(({ estado }) => {
      const mal = CLASES.find((clase) => {
        const { llegadas: vinieron, servidas, fallidas } = estado.cuentas[clase];
        const dentro = estado.peticiones.filter((una) => una.clase === clase).length;
        return vinieron !== servidas + fallidas + dentro;
      });
      return mal ?? null;
    });
  });

  // Es la ley de Little. En este motor los dos lados salen de los mismos sucesos, así que no prueba la teoría:
  // lo que descubriría es un cliente perdido o contado dos veces.
  it('no pierde a ningún cliente: el área es la suma de las estancias', () => {
    enCadaPaso(({ estado }) => {
      const deLasDeDentro = estado.peticiones.reduce((suma, { llego }) => suma + estado.ahora - llego, 0);
      return estado.area === estado.estancias + deLasDeDentro ? null : `${estado.area}`;
    });
  });

  it('nunca pasa del límite de la cola ni de los puestos, ni deja un puesto libre con gente esperando', () => {
    enCadaPaso(({ estado }) => {
      const mal = DESTINOS.find((cual) => {
        const { puestos, cola } = estado.configuracion.destinos[cual];
        const { encargos } = estado.destinos[cual];
        const ocupados = encargos.flatMap(({ puesto }) => (puesto === null ? [] : [puesto]));
        const esperando = encargos.length - ocupados.length;
        return (
          new Set(ocupados).size !== ocupados.length ||
          ocupados.some((puesto) => puesto < 1 || puesto > puestos) ||
          (cola !== null && esperando > cola) ||
          (esperando > 0 && ocupados.length < puestos)
        );
      });
      return mal ?? null;
    });
  });

  it('nunca usa más hilos de los que tiene, ni deja uno libre si alguien lo espera', () => {
    enCadaPaso(({ estado }) => {
      const mal = CLASES.find((clase) => {
        const libres = hilosLibres(estado, clase);
        const alguien = estado.peticiones.some((una) => una.clase === clase && una.fase === 'sin-hilo');
        return libres < 0 || (alguien && libres > 0);
      });
      return mal ?? null;
    });
  });

  it('con los plomos saltados no sale ninguna llamada a pagos', () => {
    enCadaPaso(({ antes, estado, sucesos }) => {
      const abiertos = estadoDePlomos({ ...antes, ahora: estado.ahora }) === 'abierto';
      const llama = sucesos.some((suceso) => suceso.tipo === 'llama' && suceso.destino === 'pagos');
      const vuelve = sucesos.some(({ tipo }) => tipo === 'vuelve-la-luz');
      return abiertos && llama && !vuelve ? 'llama con los plomos saltados' : null;
    });
  });

  it('no retrocede en el tiempo y guarda la agenda en orden', () => {
    enCadaPaso(({ antes, estado }) => {
      const horas = estado.agenda.map(({ en }) => en);
      const enOrden = horas.every((en, i) => en >= (horas[i - 1] ?? estado.ahora));
      return estado.ahora >= antes.ahora && enOrden ? null : 'desorden';
    });
  });

  it('acaba siempre, y los clientes que llegan son los que se pidieron', () => {
    fc.assert(
      fc.property(configuracion, (una) => {
        const final = [...historia(una)].at(-1)?.estado;
        expect(final?.agenda).toEqual([]);
        // Sin plazo, una llamada a un servicio apagado se queda esperando para siempre.
        if (una.plazoMs !== null) expect(final?.peticiones).toEqual([]);
        for (const clase of CLASES) {
          expect(final?.cuentas[clase].llegadas).toBe(una.llegadas[clase]?.cuantas ?? 0);
        }
      }),
      { numRuns: casos(200) },
    );
  });

  it('avanzar de golpe da lo mismo que ir cita a cita', () => {
    fc.assert(
      fc.property(configuracion, fc.integer({ min: 1, max: 400 }), (una, salto) => {
        const aPasos = [...historia(una)].at(-1)?.estado;
        let deGolpe = iniciarCarga(una);
        while (deGolpe.agenda.length > 0) {
          deGolpe = avanzarCarga(deGolpe, { tipo: 'adelanta', ms: salto }).estado;
        }
        expect(deGolpe.cuentas).toEqual(aPasos?.cuentas);
        expect(deGolpe.trabajos).toEqual(aPasos?.trabajos);
        expect(deGolpe.cortadas).toBe(aPasos?.cortadas);
      }),
      { numRuns: casos(100) },
    );
  });
});
