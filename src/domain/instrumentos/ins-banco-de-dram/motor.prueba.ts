import { describe, expect, it } from 'vitest';
import { DDR3, FILAS, iniciar, reducir, siguiente, subarrayDe, UMBRAL, vecinasDe } from './motor.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const BASE: Configuracion = {
  tiempos: DDR3,
  cola: [],
  bufer: 'uno-por-banco',
  refresco: null,
  golpeo: null,
};

const conCola = (cola: readonly number[], otros: Partial<Configuracion> = {}): Estado =>
  iniciar({ ...BASE, cola, ...otros });

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => reducir(actual, accion).estado, estado);

/** Deja que el banco atienda la cola él solo, y devuelve cómo queda. */
function hastaElFinal(estado: Estado): Estado {
  let actual = estado;
  for (let paso = 0; paso < 1000; paso += 1) {
    const accion = siguiente(actual);
    if (accion === null) return actual;
    actual = reducir(actual, accion).estado;
  }
  throw new Error('No ha terminado en mil pasos');
}

const motivo = (estado: Estado, accion: Accion): unknown => {
  const { estado: despues, sucesos } = reducir(estado, accion);
  expect(despues).toBe(estado);
  const [suceso] = sucesos;
  return suceso?.tipo === 'no-procede' ? suceso.motivo : suceso?.tipo;
};

describe('lo que tarda una petición', () => {
  it('con el banco cerrado, hay que abrir y leer', () => {
    const final = hastaElFinal(conCola([7]));
    expect(final.atendidas).toEqual([{ numero: 1, fila: 7, llego: 0, caso: 'vacio', espero: 0, tardo: 30 }]);
    expect(final.momento).toBe(30);
  });

  it('con su fila abierta, solo hay que leer', () => {
    const final = hastaElFinal(conCola([7, 7]));
    expect(final.atendidas[1]).toEqual({
      numero: 2,
      fila: 7,
      llego: 0,
      caso: 'acierto',
      espero: 30,
      tardo: 15,
    });
    expect(final.aperturas).toBe(1);
  });

  it('con otra fila abierta, espera a que se rellene, la cierra, abre la suya y lee', () => {
    const final = hastaElFinal(conCola([7, 12]));
    // La 7 se abrió en 0 y se podría cerrar en 35; la lectura acabó en 30.
    expect(final.atendidas[1]).toEqual({
      numero: 2,
      fila: 12,
      llego: 0,
      caso: 'conflicto',
      espero: 30,
      tardo: 5 + 45,
    });
    expect(final.ultimoCierre).toBe(35);
  });

  it('no espera nada para cerrar una fila que ya lleva abierta lo suficiente', () => {
    const final = hastaElFinal(conCola([7, 7, 12]));
    expect(final.atendidas[2]?.tardo).toBe(45);
  });

  it('da los números del ejercicio de lápiz', () => {
    expect(hastaElFinal(conCola([1, 1, 1, 1])).momento).toBe(75);
    expect(hastaElFinal(conCola([1, 2, 3, 4])).momento).toBe(180);
    const sinEspera = { tiempos: { ...DDR3, rellenar: 0 } };
    expect(hastaElFinal(conCola([1, 2, 3, 4], sinEspera)).momento).toBe(165);
  });
});

describe('lo que espera una petición antes de que la atiendan', () => {
  it('lo que pasó antes de que le tocara no se le carga a abrir y leer', () => {
    const golpeo = { filas: [100, 300], tanda: 10_000, repasos: 2 } as const;
    const estado = hacer(conCola([], { golpeo }), { tipo: 'pedir', fila: 99 });
    expect(hastaElFinal(estado).atendidas).toEqual([
      { numero: 1, fila: 99, llego: 0, caso: 'vacio', espero: 14_000_000, tardo: 30 },
    ]);
  });

  it('un golpeo entre el cierre y la apertura se espera, no se tarda', () => {
    const golpeo = { filas: [100, 300], tanda: 10_000, repasos: 2 } as const;
    const estado = hacer(
      conCola([], { golpeo }),
      { tipo: 'pedir', fila: 99 },
      { tipo: 'abrir', fila: 7 },
      { tipo: 'cerrar', fila: 7 },
    );
    expect(hastaElFinal(estado).atendidas).toMatchObject([{ fila: 99, caso: 'vacio', tardo: 30 }]);
  });

  it('abrir y cerrar filas de otro subarray a medias tampoco es atenderla', () => {
    const estado = hacer(
      conCola([], { bufer: 'uno-por-subarray' }),
      { tipo: 'abrir', fila: 7 },
      { tipo: 'pedir', fila: 9 },
      { tipo: 'cerrar', fila: 7 },
      { tipo: 'abrir', fila: 600 },
      { tipo: 'cerrar', fila: 600 },
    );
    expect(hastaElFinal(estado).atendidas).toMatchObject([{ fila: 9, caso: 'vacio', tardo: 30 }]);
  });

  it('si el banco estaba cerrado cuando llegó, no ha chocado con nadie', () => {
    const cerrado = hacer(hastaElFinal(conCola([7])), { tipo: 'cerrar', fila: 7 });
    const final = hastaElFinal(hacer(cerrado, { tipo: 'pedir', fila: 9 }));
    expect(final.atendidas[1]).toEqual({
      numero: 2,
      fila: 9,
      llego: 50,
      caso: 'vacio',
      espero: 0,
      tardo: 30,
    });
  });

  it('cerrar su propia fila tampoco es un choque', () => {
    const abierta = hacer(conCola([7]), { tipo: 'abrir', fila: 7 }, { tipo: 'cerrar', fila: 7 });
    expect(hastaElFinal(abierta).atendidas[0]).toMatchObject({ caso: 'vacio', espero: 50, tardo: 30 });
  });

  it('si otra se le adelanta a medias, vuelve a esperar', () => {
    const estado = hacer(conCola([1, 2]), { tipo: 'abrir', fila: 1 }, { tipo: 'adelantar', peticion: 2 });
    expect(hastaElFinal(estado).atendidas).toMatchObject([
      { numero: 2, caso: 'conflicto', espero: 15, tardo: 65 },
      { numero: 1, caso: 'conflicto', espero: 80, tardo: 50 },
    ]);
  });
});

describe('un búfer por subarray', () => {
  it('los subarrays son de 512 filas', () => {
    expect([0, 511, 512, FILAS - 1].map(subarrayDe)).toEqual([0, 0, 1, 63]);
  });

  it('deja abiertas a la vez dos filas de subarrays distintos', () => {
    const final = hastaElFinal(conCola([100, 700, 100, 700], { bufer: 'uno-por-subarray' }));
    expect(final.atendidas.map(({ caso }) => caso)).toEqual(['vacio', 'vacio', 'acierto', 'acierto']);
    expect(final.abiertas.map(({ fila }) => fila)).toEqual([100, 700]);
    expect(final.momento).toBe(90);
  });

  it('no ayuda si las dos filas son del mismo subarray', () => {
    const cola = [100, 200, 100, 200];
    const uno = hastaElFinal(conCola(cola));
    expect(hastaElFinal(conCola(cola, { bufer: 'uno-por-subarray' })).momento).toBe(uno.momento);
  });
});

describe('la cola', () => {
  it('adelantar una petición la pone la primera y conserva el orden de las demás', () => {
    const estado = hacer(conCola([1, 2, 3]), { tipo: 'adelantar', peticion: 3 });
    expect(estado.pendientes.map(({ numero }) => numero)).toEqual([3, 1, 2]);
  });

  it('una petición nueva va al final y lleva su propio número', () => {
    const estado = hacer(hastaElFinal(conCola([1, 2])), { tipo: 'pedir', fila: 9 });
    expect(estado.pendientes).toEqual([{ numero: 3, fila: 9, llego: 80 }]);
  });

  it('juntar las de cada fila abre cada fila una vez', () => {
    const mezclada = hastaElFinal(conCola([1, 2, 1, 2]));
    const ordenada = hastaElFinal(hacer(conCola([1, 2, 1, 2]), { tipo: 'adelantar', peticion: 3 }));
    expect(mezclada.aperturas).toBe(4);
    expect(ordenada.aperturas).toBe(2);
  });

  it('admite 24 peticiones en espera y ni una más', () => {
    const llena = conCola(Array.from({ length: 24 }, () => 1));
    expect(motivo(llena, { tipo: 'pedir', fila: 1 })).toBe('cola-llena');
    const casi = conCola(Array.from({ length: 23 }, () => 1));
    expect(hacer(casi, { tipo: 'pedir', fila: 1 }).pendientes).toHaveLength(24);
  });
});

describe('el repaso', () => {
  const refresco = { cada: 100, dura: 40 };

  it('se hace cuando toca, cierra lo que hubiera abierto y deja al siguiente sin fila', () => {
    const final = hastaElFinal(conCola([1, 1, 1, 1, 1, 1, 1], { refresco }));
    // Seis lecturas acaban en 105. Repasar cuesta cerrar (15) y repasar (40), y luego hay que volver a abrir.
    expect(final.repasos).toBe(1);
    expect(final.atendidas.at(-1)).toMatchObject({
      caso: 'vacio',
      espero: 105 + 15 + 40,
      tardo: 30,
    });
    expect(final.momento).toBe(190);
    expect(final.proximoRepaso).toBe(200);
  });

  it('si se le pasa la hora varias veces, el siguiente queda siempre por delante', () => {
    const estado = conCola([1], { refresco: { cada: 10, dura: 40 } });
    const despues = hacer(estado, { tipo: 'repasar' });
    expect(despues.momento).toBe(40);
    expect(despues.proximoRepaso).toBe(50);
  });

  it('si se adelanta, el siguiente se queda a la hora que tenía', () => {
    const estado = conCola([1], { refresco: { cada: 1000, dura: 40 } });
    const despues = hacer(estado, { tipo: 'repasar' });
    expect(despues.momento).toBe(40);
    expect(despues.proximoRepaso).toBe(1000);
  });

  it('si acaba justo a la hora del siguiente, ese ya no hace falta', () => {
    const estado = conCola([1], { refresco: { cada: 40, dura: 40 } });
    expect(hacer(estado, { tipo: 'repasar' }).proximoRepaso).toBe(80);
  });
});

describe('golpear dos filas', () => {
  const golpeo = { filas: [100, 300], tanda: 10_000, repasos: 2 } as const;
  const CADA_64_MS = { cada: 64_000_000, dura: 1_310_720 };

  it('abre las dos el mismo número de veces, una detrás de otra', () => {
    const estado = hacer(conCola([], { golpeo }), { tipo: 'golpear' });
    expect(estado.aperturas).toBe(20_000);
    // Cada apertura gasta lo que tarda en rellenarse la fila más lo que tarda en cerrarse.
    expect(estado.momento).toBe(20_000 * 50);
  });

  it('cuenta los golpes en las filas de al lado y no en las golpeadas', () => {
    const estado = hacer(conCola([], { golpeo }), { tipo: 'golpear' }, { tipo: 'golpear' });
    expect(estado.golpes).toEqual([99, 101, 299, 301].map((fila) => ({ fila, cuantos: 20_000 })));
  });

  it('solo cuenta como vecinas las de las filas golpeadas, aunque otras hubieran recibido golpes antes', () => {
    const antes = hacer(conCola([], { golpeo }), { tipo: 'abrir', fila: 5 }, { tipo: 'cerrar', fila: 5 });
    expect(reducir(antes, { tipo: 'golpear' }).sucesos).toEqual([
      { tipo: 'golpeadas', filas: [100, 300], veces: 10_000, vecinas: [99, 101, 299, 301] },
    ]);
  });

  it('con un repaso cada 64 ms, las vecinas pierden bits', () => {
    const final = hastaElFinal(conCola([], { golpeo, refresco: CADA_64_MS }));
    expect(final.estropeadas).toEqual([99, 101, 299, 301]);
    expect(final.repasos).toBe(0);
    expect(final.momento).toBe(14_000_000);
  });

  it('con un repaso cada 8,2 ms, no llega a tiempo', () => {
    const final = hastaElFinal(conCola([], { golpeo, refresco: { ...CADA_64_MS, cada: 8_200_000 } }));
    expect(final.estropeadas).toEqual([]);
    expect(final.repasos).toBe(2);
  });

  it('repasar de más al principio tampoco deja que lleguen', () => {
    const estado = conCola([], { golpeo, refresco: { ...CADA_64_MS, cada: 8_200_000 } });
    expect(hastaElFinal(hacer(estado, { tipo: 'repasar' })).estropeadas).toEqual([]);
  });

  it('una fila no golpea a la del subarray de al lado, que tiene en medio los amplificadores', () => {
    expect(vecinasDe(511)).toEqual([510]);
    expect(vecinasDe(512)).toEqual([513]);
    expect(vecinasDe(513)).toEqual([512, 514]);
  });

  it('una fila se estropea al llegar al umbral, y no un golpe antes', () => {
    const justo = { ...golpeo, tanda: UMBRAL };
    const casi = { ...golpeo, tanda: UMBRAL - 1 };
    expect(hacer(conCola([], { golpeo: justo }), { tipo: 'golpear' }).estropeadas).toHaveLength(4);
    expect(hacer(conCola([], { golpeo: casi }), { tipo: 'golpear' }).estropeadas).toHaveLength(0);
  });

  it('en el borde del banco solo hay una vecina', () => {
    const estado = hacer(conCola([], { golpeo: { ...golpeo, filas: [0, FILAS - 1] } }), {
      tipo: 'golpear',
    });
    expect(estado.golpes.map(({ fila }) => fila)).toEqual([1, FILAS - 2]);
  });

  it('un repaso borra los golpes y no arregla lo que ya se ha perdido', () => {
    const rota = hacer(conCola([], { golpeo: { ...golpeo, tanda: UMBRAL }, refresco: CADA_64_MS }), {
      tipo: 'golpear',
    });
    const repasada = hacer(rota, { tipo: 'repasar' });
    expect(repasada.golpes).toEqual([]);
    expect(repasada.estropeadas).toEqual([99, 101, 299, 301]);
  });

  it('abrir una fila la rellena, así que sus propios golpes vuelven a cero', () => {
    const estado = hacer(conCola([]), { tipo: 'abrir', fila: 5 }, { tipo: 'cerrar', fila: 5 });
    expect(estado.golpes.map(({ fila }) => fila)).toEqual([4, 6]);
    expect(hacer(estado, { tipo: 'abrir', fila: 6 }).golpes).toEqual([
      { fila: 4, cuantos: 1 },
      { fila: 5, cuantos: 1 },
      { fila: 7, cuantos: 1 },
    ]);
  });
});

describe('lo que cuenta un repaso', () => {
  const refresco = { cada: 1000, dura: 40 };

  it('las filas que cierra, y las que rellena si había quien golpeara', () => {
    const golpeo = { filas: [100, 300], tanda: 10, repasos: 1 } as const;
    const abierta = hacer(conCola([], { refresco, golpeo }), { tipo: 'abrir', fila: 5 });
    expect(reducir(abierta, { tipo: 'repasar' }).sucesos).toEqual([
      { tipo: 'repasadas', cerradas: [5], rellenadas: [4, 6] },
    ]);
  });

  it('no nombra a las vecinas cuando nadie golpea', () => {
    const abierta = hacer(conCola([], { refresco }), { tipo: 'abrir', fila: 5 });
    expect(reducir(abierta, { tipo: 'repasar' }).sucesos).toEqual([
      { tipo: 'repasadas', cerradas: [5], rellenadas: [] },
    ]);
  });
});

describe('lo que no procede', () => {
  it.each<[string, Estado, Accion]>([
    ['no-esta-abierta', conCola([1]), { tipo: 'cerrar', fila: 1 }],
    ['no-hay-tal-fila', conCola([1]), { tipo: 'abrir', fila: FILAS }],
    ['no-hay-tal-fila', conCola([1]), { tipo: 'abrir', fila: 1.5 }],
    ['no-hay-tal-fila', conCola([1]), { tipo: 'pedir', fila: -1 }],
    ['ya-esta-abierta', hacer(conCola([1]), { tipo: 'abrir', fila: 1 }), { tipo: 'abrir', fila: 1 }],
    ['bufer-ocupado', hacer(conCola([1]), { tipo: 'abrir', fila: 1 }), { tipo: 'abrir', fila: 2 }],
    ['cola-vacia', conCola([]), { tipo: 'leer' }],
    ['fila-sin-abrir', conCola([1]), { tipo: 'leer' }],
    ['nadie-repasa', conCola([1]), { tipo: 'repasar' }],
    ['nadie-golpea', conCola([1]), { tipo: 'golpear' }],
    [
      'bufer-ocupado',
      hacer(conCola([], { golpeo: { filas: [1, 5], tanda: 10, repasos: 1 } }), { tipo: 'abrir', fila: 9 }),
      { tipo: 'golpear' },
    ],
    ['no-esta-en-la-cola', conCola([1]), { tipo: 'adelantar', peticion: 9 }],
    ['ya-es-la-primera', conCola([1]), { tipo: 'adelantar', peticion: 1 }],
  ])('%s', (esperado, estado, accion) => {
    expect(motivo(estado, accion)).toBe(esperado);
  });

  it('golpear cuando no cabe ni un golpe antes del repaso', () => {
    const estado = conCola([], {
      golpeo: { filas: [1, 5], tanda: 10, repasos: 1 },
      refresco: { cada: 99, dura: 1 },
    });
    expect(motivo(estado, { tipo: 'golpear' })).toBe('toca-repasar');
    expect(siguiente(estado)).toEqual({ tipo: 'repasar' });
  });
});
