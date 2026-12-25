import { describe, expect, it } from 'vitest';
import {
  acabaEn,
  anchoDe,
  buferDe,
  buferesDe,
  bytesDe,
  gastadoEn,
  iniciar,
  lotesDe,
  reducir,
  siguiente,
} from './motor.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const MIB = 2 ** 20;

/** Cien nanosegundos de arranque, y un lote de 1300 bytes que por este cable tarda 82,5. */
const BASE: Configuracion = {
  total: 3900,
  lote: 1300,
  enlace: { generacion: 4, carriles: 8 },
  arranque: 100,
  calculo: 10,
  solapar: false,
};

const con = (otros: Partial<Configuracion> = {}): Estado => iniciar({ ...BASE, ...otros });

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => reducir(actual, accion).estado, estado);

/** Lo que hace el instrumento solo, paso a paso. */
function historia(estado: Estado): readonly { readonly accion: string; readonly momento: number }[] {
  const pasos: { accion: string; momento: number }[] = [];
  let actual = estado;
  for (let turno = siguiente(actual); turno !== null; turno = siguiente(actual)) {
    actual = reducir(actual, turno).estado;
    pasos.push({ accion: turno.tipo, momento: actual.momento });
    if (pasos.length > 1000) throw new Error('No acaba');
  }
  return pasos;
}

const duracion = (estado: Estado): number => historia(estado).at(-1)?.momento ?? 0;

function motivo(estado: Estado, accion: Accion): string | undefined {
  const { estado: despues, sucesos } = reducir(estado, accion);
  expect(despues).toBe(estado);
  expect(sucesos).toHaveLength(1);
  const [suceso] = sucesos;
  return suceso?.tipo === 'no-procede' ? suceso.motivo : suceso?.tipo;
}

describe('lo que da un enlace', () => {
  it('da las cifras de NVIDIA con dieciséis carriles', () => {
    expect(anchoDe({ generacion: 4, carriles: 16 })).toBe(31.5);
    expect(anchoDe({ generacion: 3, carriles: 16 })).toBe(15.75);
  });

  it('la mitad de carriles de la generación siguiente dan lo mismo', () => {
    expect(anchoDe({ generacion: 4, carriles: 8 })).toBe(anchoDe({ generacion: 3, carriles: 16 }));
    expect(anchoDe({ generacion: 3, carriles: 4 })).toBe(3.9375);
  });
});

describe('el reparto en lotes', () => {
  it('el último lleva lo que queda', () => {
    const configuracion = { ...BASE, total: 3000 };
    expect(lotesDe(configuracion)).toBe(3);
    expect([1, 2, 3].map((lote) => bytesDe(configuracion, lote))).toEqual([1300, 1300, 400]);
  });

  it('un lote mayor que el total lo lleva todo', () => {
    const configuracion = { ...BASE, lote: 5000 };
    expect(lotesDe(configuracion)).toBe(1);
    expect(bytesDe(configuracion, 1)).toBe(3900);
  });

  it('los búferes se usan por turnos', () => {
    expect(buferesDe({ ...BASE, solapar: false })).toBe(1);
    expect(buferesDe({ ...BASE, solapar: true })).toBe(2);
    expect([1, 2, 3, 4].map((lote) => buferDe({ ...BASE, solapar: true }, lote))).toEqual([1, 2, 1, 2]);
    expect([1, 2, 3].map((lote) => buferDe({ ...BASE, solapar: false }, lote))).toEqual([1, 1, 1]);
  });
});

describe('llevar sin calcular', () => {
  it('cada envío paga el arranque y el viaje', () => {
    // 1300 / 15,75 son 82,5 ns, que se redondean hacia arriba.
    expect(historia(con({ calculo: null }))).toEqual([
      { accion: 'copiar', momento: 0 },
      { accion: 'esperar', momento: 183 },
      { accion: 'copiar', momento: 183 },
      { accion: 'esperar', momento: 366 },
      { accion: 'copiar', momento: 366 },
      { accion: 'esperar', momento: 549 },
    ]);
  });

  it('cuenta aparte lo que se va en preparar los envíos y lo que se va en llevarlos', () => {
    const final = hacer(con({ calculo: null }), { tipo: 'copiar' }, { tipo: 'esperar' });
    expect(final.ocupado).toEqual({ arranque: 100, viaje: 83, calculo: 0 });
    expect(final.copiados).toBe(1);
    expect(final.copiando).toBeNull();
    const dos = hacer(final, { tipo: 'copiar' }, { tipo: 'esperar' });
    expect(dos.ocupado).toEqual({ arranque: 200, viaje: 166, calculo: 0 });
  });

  it('a mitad de un envío dice cuánto lleva de cada cosa', () => {
    const copia = { lote: 1, empezo: 1000, viaja: 1100, acaba: 1183 };
    expect([1000, 1040, 1100, 1150, 1183].map((momento) => gastadoEn(copia, momento))).toEqual([
      { arranque: 0, viaje: 0 },
      { arranque: 40, viaje: 0 },
      { arranque: 100, viaje: 0 },
      { arranque: 100, viaje: 50 },
      { arranque: 100, viaje: 83 },
    ]);
  });
});

describe('lo que ya ha pasado', () => {
  const cadaCosa = { tipo: 'copiar' } as const;
  const espera = { tipo: 'esperar' } as const;

  it('se apunta cada envío al salir, con lo que va a durar', () => {
    const uno = hacer(con({ calculo: null }), cadaCosa);
    expect(uno.envios).toEqual([{ lote: 1, empezo: 0, viaja: 100, acaba: 183 }]);
    expect(uno.calculos).toEqual([]);
    // Al llegar no cambia: ya se sabía cuándo iba a ser.
    expect(hacer(uno, espera).envios).toEqual(uno.envios);
  });

  it('quedan los envíos y los cálculos, cada uno en su orden', () => {
    const final = hacer(
      con({ total: 2600, solapar: true }),
      ...historia(con({ total: 2600, solapar: true })).map(({ accion }): Accion => ({
        tipo: accion === 'copiar' ? 'copiar' : accion === 'calcular' ? 'calcular' : 'esperar',
      })),
    );
    expect(final.envios).toEqual([
      { lote: 1, empezo: 0, viaja: 100, acaba: 183 },
      { lote: 2, empezo: 183, viaja: 283, acaba: 366 },
    ]);
    expect(final.calculos).toEqual([
      { lote: 1, empezo: 183, acaba: 313 },
      { lote: 2, empezo: 366, acaba: 496 },
    ]);
  });

  it('se sabe de antemano cuándo se acaba, si nadie se entretiene', () => {
    for (const solapar of [false, true]) {
      const partida = con({ solapar });
      expect(acabaEn(partida.configuracion)).toBe(duracion(partida));
    }
  });
});

describe('copiar y calcular por turnos', () => {
  it('con un búfer, el cable espera a que acabe el cálculo', () => {
    expect(historia(con({ total: 2600 }))).toEqual([
      { accion: 'copiar', momento: 0 },
      { accion: 'esperar', momento: 183 },
      { accion: 'calcular', momento: 183 },
      { accion: 'esperar', momento: 313 },
      { accion: 'copiar', momento: 313 },
      { accion: 'esperar', momento: 496 },
      { accion: 'calcular', momento: 496 },
      { accion: 'esperar', momento: 626 },
    ]);
  });
});

describe('solapar', () => {
  it('mientras calcula con un lote llega el siguiente', () => {
    expect(historia(con({ total: 2600, solapar: true }))).toEqual([
      { accion: 'copiar', momento: 0 },
      { accion: 'esperar', momento: 183 },
      { accion: 'copiar', momento: 183 },
      { accion: 'calcular', momento: 183 },
      { accion: 'esperar', momento: 313 },
      { accion: 'esperar', momento: 366 },
      { accion: 'calcular', momento: 366 },
      { accion: 'esperar', momento: 496 },
    ]);
  });

  it('con los dos búferes llenos, el cable espera a que se vacíe uno', () => {
    const lento = con({ calculo: 1, solapar: true });
    const llenos = hacer(
      lento,
      { tipo: 'copiar' },
      { tipo: 'esperar' },
      { tipo: 'calcular' },
      { tipo: 'copiar' },
      { tipo: 'esperar' },
    );
    expect(llenos).toMatchObject({ momento: 366, copiados: 2, calculados: 0, copiando: null });
    expect(motivo(llenos, { tipo: 'copiar' })).toBe('sin-bufer');
    expect(siguiente(llenos)).toEqual({ tipo: 'esperar' });
    const vacio = hacer(llenos, { tipo: 'esperar' });
    expect(vacio).toMatchObject({ momento: 183 + 1300, calculados: 1 });
    expect(siguiente(vacio)).toEqual({ tipo: 'copiar' });
  });

  it('si las dos cosas acaban a la vez, se cuentan las dos en el mismo paso', () => {
    // 47 de arranque y 83 de viaje son los mismos 130 que dura el cálculo.
    const estado = hacer(
      con({ arranque: 47, solapar: true }),
      { tipo: 'copiar' },
      { tipo: 'esperar' },
      { tipo: 'copiar' },
      { tipo: 'calcular' },
    );
    const { estado: despues, sucesos } = reducir(estado, { tipo: 'esperar' });
    expect(despues).toMatchObject({
      momento: 260,
      copiados: 2,
      calculados: 1,
      copiando: null,
      calculando: null,
    });
    expect(sucesos).toEqual([
      { tipo: 'llega', lote: 2, quedan: 1 },
      { tipo: 'calculado', lote: 1, bufer: 1 },
    ]);
  });

  it('con un solo lote no se gana nada', () => {
    expect(duracion(con({ lote: 3900, solapar: true }))).toBe(duracion(con({ lote: 3900 })));
  });
});

describe('lo que se cuenta de cada paso', () => {
  it('el envío dice cuánto se va en empezar y cuánto en el cable', () => {
    expect(reducir(con(), { tipo: 'copiar' }).sucesos).toEqual([
      { tipo: 'sale', lote: 1, bytes: 1300, arranque: 100, viaje: 83 },
    ]);
  });

  it('el cálculo dice con qué lote y cuánto dura', () => {
    const estado = hacer(con(), { tipo: 'copiar' }, { tipo: 'esperar' });
    expect(reducir(estado, { tipo: 'calcular' }).sucesos).toEqual([
      { tipo: 'empieza-el-calculo', lote: 1, dura: 130 },
    ]);
  });
});

describe('lo que no se puede hacer', () => {
  it('no se puede empezar otra copia con el cable ocupado', () => {
    expect(motivo(hacer(con({ solapar: true }), { tipo: 'copiar' }), { tipo: 'copiar' })).toBe(
      'cable-ocupado',
    );
  });

  it('no se puede calcular con lo que no ha llegado', () => {
    expect(motivo(con(), { tipo: 'calcular' })).toBe('no-ha-llegado');
    expect(motivo(hacer(con(), { tipo: 'copiar' }), { tipo: 'calcular' })).toBe('no-ha-llegado');
  });

  it('la tarjeta calcula con un lote cada vez', () => {
    const estado = hacer(
      con({ calculo: 1, solapar: true }),
      { tipo: 'copiar' },
      { tipo: 'esperar' },
      { tipo: 'calcular' },
    );
    expect(motivo(estado, { tipo: 'calcular' })).toBe('tarjeta-ocupada');
  });

  it('si solo se trata de llevar, no hay nada que calcular', () => {
    expect(motivo(con({ calculo: null }), { tipo: 'calcular' })).toBe('solo-llevar');
  });

  it('no se puede esperar a nada', () => {
    expect(motivo(con(), { tipo: 'esperar' })).toBe('nada-en-marcha');
  });

  it('cuando no quedan lotes, se acaba', () => {
    const uno = con({ calculo: null, lote: 3900 });
    const final = hacer(uno, { tipo: 'copiar' }, { tipo: 'esperar' });
    expect(siguiente(final)).toBeNull();
    expect(motivo(final, { tipo: 'copiar' })).toBe('no-quedan-lotes');
  });
});

describe('las cuentas del capítulo', () => {
  const REAL: Configuracion = {
    total: 16 * MIB,
    lote: 16 * MIB,
    enlace: { generacion: 4, carriles: 8 },
    arranque: 5_000,
    calculo: 15.75,
    solapar: true,
  };

  it('ni un lote entero ni sesenta y cuatro: lo mejor está en medio', () => {
    const conLotes = (cuantos: number): number => duracion(con({ ...REAL, lote: REAL.total / cuantos }));
    const tiempos = [1, 2, 4, 8, 16, 32, 64].map(conLotes);
    expect(tiempos.map((ns) => Math.round(ns / 10_000))).toEqual([214, 161, 135, 124, 121, 126, 140]);
  });
});
