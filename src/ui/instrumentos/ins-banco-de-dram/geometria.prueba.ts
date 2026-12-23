import { describe, expect, it } from 'vitest';
import { mesaDelBanco } from '#dominio/instrumentos/ins-banco-de-dram/instrumento.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-banco-de-dram/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { acciones, altoDe, bloquesDe, golpeadas, nombreDelBufer, repasoDe, tramosDe } from './geometria.ts';
import { viajes } from './viajes.ts';

const { motor, escenarios } = mesaDelBanco;

function configuracionDe(id: string, cual: 'primera' | 'segunda' = 'primera'): Configuracion {
  const escena = escenarios.find((una) => una.id === id);
  const suya = cual === 'primera' ? escena?.configuracion : escena?.comparar?.configuracion;
  if (suya === undefined) throw new Error(`No hay escena «${id}»`);
  return suya;
}

interface Dado {
  readonly estado: Estado;
  readonly viajan: readonly Viaje[];
}

/** La historia que se cuenta sola, paso a paso, hasta `pasos` o hasta el final. */
function recorrer(configuracion: Configuracion, pasos = Infinity): readonly Dado[] {
  const historia: Dado[] = [{ estado: motor.iniciar(configuracion), viajan: [] }];
  while (historia.length <= pasos) {
    const anterior = historia.at(-1)?.estado;
    const accion = anterior === undefined ? null : motor.siguiente(anterior);
    if (anterior === undefined || accion === null) break;
    const { estado, sucesos } = motor.reducir(anterior, accion);
    historia.push({ estado, viajan: viajes({ sucesos, estado }) });
  }
  return historia;
}

const ultimo = (historia: readonly Dado[]): Estado => {
  const estado = historia.at(-1)?.estado;
  if (estado === undefined) throw new Error('No hay historia');
  return estado;
};

const escritos = (viajan: readonly Viaje[]): readonly string[] =>
  viajan.map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`);

describe('las filas que se dibujan', () => {
  it('son todas las que el motor enseña, una vez cada una y de menor a mayor', () => {
    for (const { configuracion } of escenarios) {
      const estado = motor.iniciar(configuracion);
      const dibujadas = bloquesDe(estado).flatMap(({ filas, bufer }) => [
        ...filas.map(({ id }) => id),
        bufer,
      ]);
      expect([...dibujadas].sort()).toEqual([...(motor.examinar(estado, 'banco')?.partes ?? [])].sort());
      const numeros = bloquesDe(estado).flatMap(({ filas }) => filas.map(({ fila }) => fila));
      expect(numeros).toEqual([...numeros].sort((una, otra) => una - otra));
    }
  });

  it('llevan un corte donde se saltan otras, y no entre dos seguidas', () => {
    const [banco] = bloquesDe(motor.iniciar(configuracionDe('golpear-una-fila')));
    expect(banco?.filas.map(({ fila, corte }) => [fila, corte])).toEqual([
      [99, true],
      [100, false],
      [101, false],
      [299, true],
      [300, false],
      [301, false],
    ]);
    expect(banco?.corte).toBe(true);
  });

  it('no llevan corte antes de la fila 0 ni después de la última', () => {
    const [banco] = bloquesDe(motor.iniciar({ ...configuracionDe('ordena-la-cola'), cola: [0, 32_767] }));
    expect(banco?.filas.map(({ fila, corte }) => [fila, corte])).toEqual([
      [0, false],
      [100, true],
      [32_767, true],
    ]);
    expect(banco?.corte).toBe(false);
  });

  it('van con el búfer de su subarray, si cada uno tiene el suyo', () => {
    const una = bloquesDe(motor.iniciar(configuracionDe('un-bufer-por-subarray')));
    const varias = bloquesDe(motor.iniciar(configuracionDe('un-bufer-por-subarray', 'segunda')));
    expect(una.map(({ bufer }) => bufer)).toEqual(['bufer']);
    expect(varias.map(({ bufer, filas }) => [bufer, filas.map(({ fila }) => fila)])).toEqual([
      ['bufer-0', [100, 200]],
      ['bufer-1', [700]],
    ]);
    expect(nombreDelBufer({ bufer: 'uno-por-subarray' }, 512)).toBe('bufer-1');
  });
});

describe('los golpes', () => {
  it('llegan a las dos de al lado, y nunca a las que se abren', () => {
    expect(golpeadas([100, 300])).toEqual([
      [100, 99],
      [100, 101],
      [300, 299],
      [300, 301],
    ]);
    expect(golpeadas([100, 101])).toEqual([
      [100, 99],
      [101, 102],
    ]);
    expect(golpeadas([0, 32_767])).toEqual([
      [0, 1],
      [32_767, 32_766],
    ]);
  });

  it('llenan la barra justo cuando la fila se estropea', () => {
    for (const cual of ['primera', 'segunda'] as const) {
      for (const { estado } of recorrer(configuracionDe('golpear-una-fila', cual))) {
        for (const { golpes, golpea } of bloquesDe(estado).flatMap(({ filas }) => filas)) {
          expect(golpes === null).toBe(golpea);
        }
      }
    }
    const rotas = bloquesDe(ultimo(recorrer(configuracionDe('golpear-una-fila')))).flatMap(({ filas }) =>
      filas.filter(({ rota }) => rota),
    );
    expect(rotas.length).toBeGreaterThan(0);
    expect(rotas.some(({ golpea }) => golpea)).toBe(false);
  });

  it('en las otras escenas no hay barra', () => {
    const [banco] = bloquesDe(motor.iniciar(configuracionDe('acertar-o-chocar')));
    expect(banco?.filas.every(({ golpes }) => golpes === null)).toBe(true);
  });
});

describe('lo que miden las barras', () => {
  it('lo que ha tardado cada petición, sin pasar nunca del tope', () => {
    for (const { configuracion } of escenarios) {
      const estado = ultimo(recorrer(configuracion));
      for (const atendida of estado.atendidas) {
        expect(altoDe(estado, atendida)).toBeGreaterThan(0);
        expect(altoDe(estado, atendida)).toBeLessThanOrEqual(1);
      }
    }
    const estado = ultimo(recorrer(configuracionDe('ordena-la-cola')));
    const [primera, segunda] = estado.atendidas;
    if (primera === undefined || segunda === undefined) throw new Error('Faltan peticiones');
    expect(altoDe(estado, segunda) / altoDe(estado, primera)).toBeCloseTo(segunda.tardo / primera.tardo);
  });

  it('los tramos de una barra suman lo que ha tardado, y solo sale lo que hizo falta', () => {
    for (const { configuracion } of escenarios) {
      const estado = ultimo(recorrer(configuracion));
      for (const atendida of estado.atendidas) {
        const suma = tramosDe(estado, atendida).reduce((total, { ns }) => total + ns, 0);
        expect(suma).toBe(atendida.tardo);
      }
    }
    const alternadas = ultimo(recorrer(configuracionDe('acertar-o-chocar', 'segunda')));
    const seguidas = ultimo(recorrer(configuracionDe('acertar-o-chocar')));
    const deCada = (estado: Estado, lugar: number) =>
      estado.atendidas.slice(lugar, lugar + 1).flatMap((una) => tramosDe(estado, una));
    expect(deCada(seguidas, 0)).toEqual([
      { que: 'abre', ns: 15 },
      { que: 'lee', ns: 15 },
    ]);
    expect(deCada(seguidas, 1)).toEqual([{ que: 'lee', ns: 15 }]);
    expect(deCada(alternadas, 1)).toEqual([
      { que: 'espera', ns: 5 },
      { que: 'cierra', ns: 15 },
      { que: 'abre', ns: 15 },
      { que: 'lee', ns: 15 },
    ]);
  });

  it('la espera hasta el próximo repaso va de vacía a llena, y sin repasos no hay barra', () => {
    expect(repasoDe(motor.iniciar(configuracionDe('acertar-o-chocar')))).toBeNull();
    const [inicio, despues] = recorrer(configuracionDe('golpear-una-fila'), 1).map(({ estado }) =>
      repasoDe(estado),
    );
    expect(inicio?.pasado).toBeCloseTo(0);
    expect(despues?.pasado).toBeGreaterThan(0);
    expect(despues?.falta).toBeLessThan(inicio?.falta ?? 0);
  });
});

describe('lo que viaja', () => {
  it('una fila entera va a su búfer y vuelve, y al procesador solo llegan 64 bytes', () => {
    const historia = recorrer(configuracionDe('acertar-o-chocar'));
    expect(escritos(historia[1]?.viajan ?? [])).toEqual(['fila-7 → bufer: fila 7']);
    expect(escritos(historia[2]?.viajan ?? [])).toEqual(['bufer → peticion-1: 64 bytes']);
    expect(historia.flatMap(({ viajan }) => escritos(viajan))).toContain('bufer → fila-7: fila 7');
  });

  it('los golpes salen de las filas que se abren', () => {
    const [, primero] = recorrer(configuracionDe('golpear-una-fila'), 1);
    expect(escritos(primero?.viajan ?? [])).toEqual([
      'fila-100 → fila-99: 10\u202f000 golpes',
      'fila-100 → fila-101: 10\u202f000 golpes',
      'fila-300 → fila-299: 10\u202f000 golpes',
      'fila-300 → fila-301: 10\u202f000 golpes',
    ]);
  });

  it('en ningún paso sale de una pieza que no estaba ni llega a una que no está', () => {
    for (const { configuracion } of escenarios) {
      const historia = recorrer(configuracion);
      for (const [paso, { estado, viajan }] of historia.entries()) {
        const antes = historia[paso - 1]?.estado;
        for (const { desde, hacia } of viajan) {
          expect(antes === undefined ? null : motor.examinar(antes, desde)).not.toBeNull();
          expect(motor.examinar(estado, hacia)).not.toBeNull();
        }
      }
    }
  });
});

describe('lo que se puede pedir', () => {
  const filas = (estado: Estado): readonly (number | null)[] =>
    acciones(estado).map((accion: Accion) => (accion.tipo === 'pedir' ? accion.fila : null));

  it('otra línea de las filas en juego y una más del subarray de la primera', () => {
    expect(filas(motor.iniciar(configuracionDe('acertar-o-chocar')))).toEqual([7, 12, 107]);
    expect(filas(motor.iniciar(configuracionDe('un-bufer-por-subarray')))).toEqual([100, 200, 700]);
  });

  it('se dibujan todas desde el principio, y así pedir una no mueve el dibujo', () => {
    for (const { configuracion } of escenarios) {
      const estado = motor.iniciar(configuracion);
      const antes = bloquesDe(estado).flatMap(({ filas: suyas }) => suyas.map(({ fila }) => fila));
      for (const accion of acciones(estado)) {
        const despues = bloquesDe(motor.reducir(estado, accion).estado);
        expect(despues.flatMap(({ filas: suyas }) => suyas.map(({ fila }) => fila))).toEqual(antes);
      }
    }
  });

  it('nada, si la cola es larga o si no hay cola', () => {
    expect(acciones(motor.iniciar(configuracionDe('ordena-la-cola')))).toEqual([]);
    expect(acciones(motor.iniciar(configuracionDe('golpear-una-fila')))).toEqual([]);
  });
});
