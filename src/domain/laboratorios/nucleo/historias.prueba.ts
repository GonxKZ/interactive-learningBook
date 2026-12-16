import { describe, expect, it } from 'vitest';
import { ambosLeenCero, escenario, limites, motor, pregunta } from './_pruebas/buferes.ts';
import type { Accion, Estado } from './_pruebas/buferes.ts';
import {
  buscarHistorias,
  escenaComparada,
  historiaPropia,
  historiasPosibles,
  partidaDe,
  responder,
} from './historias.ts';
import type { Escenario, Motor } from './motor.ts';

describe('la partida de un escenario', () => {
  it('es el estado inicial con su preparación ya aplicada', () => {
    const preparacion = [
      { tipo: 'ejecutar', hilo: 1 },
      { tipo: 'vaciar', hilo: 1 },
    ] as const;
    expect(partidaDe(motor, escenario(8))).toEqual(motor.iniciar(null));
    expect(partidaDe(motor, escenario(8, { preparacion })).memoria).toEqual({ x: 0, y: 1 });
  });
});

describe('la historia que ocurre si nadie interviene', () => {
  it('acaba cuando el motor no propone nada más', () => {
    const { terminada, camino, estado } = historiaPropia(motor, escenario(8));
    expect(terminada).toBe(true);
    expect(camino).toHaveLength(6);
    expect(estado.hilos.map(({ leido }) => leido)).toEqual([0, 1]);
  });

  it('llegar al horizonte justo al terminar no es quedarse a medias', () => {
    expect(historiaPropia(motor, escenario(6)).terminada).toBe(true);
    expect(historiaPropia(motor, escenario(5))).toMatchObject({ terminada: false, camino: { length: 5 } });
  });
});

describe('todas las historias', () => {
  it('dan los cuatro resultados de dos hilos con búfer de escritura', () => {
    const historias = historiasPosibles(motor, escenario(8), limites) ?? [];
    expect(historias.every(({ terminada }) => terminada)).toBe(true);
    expect(historias.map(({ estado }) => estado.hilos.map(({ leido }) => leido).join()).sort()).toEqual([
      '0,0',
      '0,1',
      '1,0',
      '1,1',
    ]);
  });

  it('cada una dice cómo llegar hasta su final', () => {
    const historias = historiasPosibles(motor, escenario(8), limites) ?? [];
    const sorprendente = historias.find(({ estado }) => ambosLeenCero(estado));
    let estado = partidaDe(motor, escenario(8));
    for (const accion of sorprendente?.camino ?? []) ({ estado } = motor.reducir(estado, accion));
    expect(ambosLeenCero(estado)).toBe(true);
    expect(estado).toEqual(sorprendente?.estado);
  });

  it('las que llegan al horizonte sin acabar quedan marcadas', () => {
    const historias = historiasPosibles(motor, escenario(3), limites) ?? [];
    expect(historias.length).toBeGreaterThan(0);
    expect(historias.every(({ terminada, camino }) => !terminada && camino.length === 3)).toBe(true);
  });

  it('un estado al que se vuelve sigue vivo al llegar al horizonte', () => {
    // Un semáforo de dos colores: a los cuatro pasos vuelve a estar en rojo, y eso también es un final.
    const semaforo: Motor<null, string, 'cambiar', string> = {
      id: 'ins-semaforo',
      iniciar: () => 'rojo',
      reducir: (color) => ({ estado: color === 'rojo' ? 'verde' : 'rojo', sucesos: [] }),
      siguiente: () => 'cambiar',
      alternativas: () => ['cambiar'],
      describir: () => 'Cambia de color',
      narrar: (texto) => ({ texto }),
      piezas: () => [],
      examinar: () => null,
      invariantes: [],
    };
    const cruce: Escenario<null, string, 'cambiar'> = {
      id: 'cruce',
      titulo: 'Un cruce',
      invitacion: 'Cuenta los cambios.',
      configuracion: null,
      horizonte: 4,
      fotogramas: [0],
    };
    expect(historiasPosibles(semaforo, cruce, { claveDe: (color) => color, maximo: 10 })).toEqual([
      { estado: 'rojo', terminada: false, camino: ['cambiar', 'cambiar', 'cambiar', 'cambiar'] },
    ]);
  });

  it('un horizonte imposible corta en la partida en lugar de no acabar nunca', () => {
    for (const horizonte of [0, -1, Number.NaN]) {
      const historias = historiasPosibles(motor, escenario(horizonte), limites);
      expect(historias).toEqual([{ estado: motor.iniciar(null), terminada: false, camino: [] }]);
    }
  });

  it('se pueden buscar a ratos, sabiendo cuántos estados se llevan mirados', () => {
    const busqueda = buscarHistorias(motor, escenario(8), limites);
    expect([busqueda.next().value, busqueda.next().value]).toEqual([1, 2]);
    let tramo = busqueda.next();
    while (tramo.done !== true) tramo = busqueda.next();
    expect(tramo.value).toEqual(historiasPosibles(motor, escenario(8), limites));
  });

  it('si hay demasiadas no devuelve solo una parte', () => {
    const estados = (maximo: number) => historiasPosibles(motor, escenario(8), { ...limites, maximo });
    const justo = Array.from({ length: 60 }, (_, i) => i + 1).find((maximo) => estados(maximo) !== null);
    expect(justo).toBeGreaterThan(10);
    expect(estados((justo ?? 0) - 1)).toBeNull();
    expect(estados(justo ?? 0)).toHaveLength(4);
  });
});

describe('la respuesta de una predicción', () => {
  const motivo = (situacion: Escenario<null, Estado, Accion>, maximo = 1000) => {
    const respuesta = responder(motor, situacion, { ...limites, maximo });
    return respuesta?.clase === 'sin-respuesta' ? respuesta.motivo : null;
  };

  it('sale de mirar cómo acaban todas las historias', () => {
    const respuesta = responder(motor, escenario(8), limites);
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion: 0, explicacion: 'Hay 4 finales.' });
  });

  it('con historias a medias no se da ninguna, aunque parezca que la hay', () => {
    expect(motivo(escenario(3))).toBe(
      '«sb» no termina siempre en 3 pasos: alarga su horizonte o limita la pregunta con «hastaElHorizonte»',
    );
  });

  it('tampoco si unas terminan y otras se quedan a medias', () => {
    // Desde «salida» se puede parar enseguida o seguir cuatro pasos más hasta «largo».
    interface Viaje {
      readonly fase: 'salida' | 'corto' | 'largo';
      readonly pasos: number;
    }
    const viaje: Motor<null, Viaje, 'parar' | 'seguir', string> = {
      id: 'ins-viaje',
      iniciar: () => ({ fase: 'salida', pasos: 0 }),
      reducir: ({ pasos }, accion) =>
        accion === 'parar'
          ? { estado: { fase: 'corto', pasos }, sucesos: ['para'] }
          : { estado: { fase: pasos === 3 ? 'largo' : 'salida', pasos: pasos + 1 }, sucesos: ['sigue'] },
      siguiente: ({ fase }) => (fase === 'salida' ? 'seguir' : null),
      describir: (accion) => (accion === 'parar' ? 'Para' : 'Sigue'),
      alternativas: ({ fase, pasos }) => {
        if (fase !== 'salida') return [];
        return pasos === 0 ? ['parar', 'seguir'] : ['seguir'];
      },
      narrar: (texto) => ({ texto }),
      piezas: () => [],
      examinar: () => null,
      invariantes: [],
    };
    const hastaElPaso = (horizonte: number): Escenario<null, Viaje, 'parar' | 'seguir'> => ({
      id: 'viaje',
      titulo: 'Un viaje',
      invitacion: 'Elige si paras.',
      configuracion: null,
      horizonte,
      fotogramas: [0],
      prediccion: {
        pregunta: '¿Se puede llegar a «largo»?',
        opciones: ['Sí', 'No'],
        segun: 'todas-las-historias',
        correcta: (finales) => (finales.some(({ estado }) => estado.fase === 'largo') ? 0 : 1),
        explicacion: () => 'Siguiendo cuatro veces.',
      },
    });
    const contestar = (horizonte: number) =>
      responder(viaje, hastaElPaso(horizonte), { claveDe: JSON.stringify, maximo: 100 });
    expect(contestar(2)).toMatchObject({ clase: 'sin-respuesta' });
    expect(contestar(4)).toMatchObject({ clase: 'respondida', opcion: 0 });
  });

  it('si la pregunta se limita al horizonte, se contesta hasta ahí', () => {
    const limitada = escenario(3, { prediccion: pregunta({ hastaElHorizonte: true }) });
    expect(responder(motor, limitada, limites)).toMatchObject({ clase: 'respondida', opcion: 1 });
  });

  it('no se limita una pregunta que se puede contestar del todo', () => {
    expect(motivo(escenario(8, { prediccion: pregunta({ hastaElHorizonte: true }) }))).toBe(
      'Todas las historias de «sb» terminan antes del horizonte: sobra «hastaElHorizonte»',
    );
  });

  it('una pregunta sobre esta historia mira solo cómo acaba si nadie interviene', () => {
    const prediccion = pregunta({ segun: 'esta-historia' });
    expect(responder(motor, escenario(8, { prediccion }), limites)).toMatchObject({
      clase: 'respondida',
      opcion: 1,
      explicacion: 'Hay 1 finales.',
    });
    expect(motivo(escenario(5, { prediccion }))).toContain('no termina siempre en 5 pasos');
  });

  it('no hay respuesta si no caben todos los estados, si el motor no da a elegir o si la opción no existe', () => {
    expect(motivo(escenario(8), 5)).toBe(
      '«sb» pasa por más de 5 estados: acórtalo para poder mirarlos todos',
    );
    expect(motivo(escenario(8, { prediccion: pregunta({ correcta: () => 2 }) }))).toBe(
      '«sb» contesta con la opción 2 y solo hay 2, contando desde cero',
    );
    const { alternativas: _, ...sinElegir } = motor;
    expect(responder(sinElegir, escenario(8), limites)).toEqual({
      clase: 'sin-respuesta',
      motivo: '«sb» pregunta por todas las historias, y su motor solo conoce una',
    });
  });

  it('un escenario que no pregunta nada no tiene respuesta que dar', () => {
    const { prediccion: _, ...mudo } = escenario(8);
    expect(responder(motor, mudo, limites)).toBeNull();
  });
});

describe('las dos historias de una comparación', () => {
  const yaEscrita = [
    { tipo: 'ejecutar', hilo: 1 },
    { tipo: 'vaciar', hilo: 1 },
  ] as const;
  const leeLoMismo = pregunta({
    pregunta: '¿Lee lo mismo el primer hilo en las dos historias?',
    segun: 'las-dos-historias',
    correcta: ([a, b]) => (a.estado.hilos[0].leido === b?.estado.hilos[0].leido ? 0 : 1),
    explicacion: (finales) => `Hay ${finales.length} finales.`,
  });
  const comparacion = (horizonte: number, cambios: Partial<Escenario<null, Estado, Accion>> = {}) =>
    escenario(horizonte, {
      prediccion: leeLoMismo,
      comparar: {
        rotulos: ['Las dos a la vez', 'Con «y» ya escrita'],
        configuracion: null,
        preparacion: yaEscrita,
      },
      ...cambios,
    });

  it('la otra es la misma escena con la configuración y la preparación de la comparación', () => {
    const otra = escenaComparada(comparacion(8));
    expect(otra?.preparacion).toEqual(yaEscrita);
    expect(otra === null ? null : partidaDe(motor, otra).memoria).toEqual({ x: 0, y: 1 });
    expect(otra?.comparar).toBeUndefined();
    expect(escenaComparada(escenario(8))).toBeNull();
  });

  it('sin preparación propia, la otra se prepara igual que la escena', () => {
    const otra = escenaComparada(
      escenario(8, { preparacion: yaEscrita, comparar: { rotulos: ['A', 'B'], configuracion: null } }),
    );
    expect(otra?.preparacion).toEqual(yaEscrita);
    const sinNinguna = escenaComparada(
      escenario(8, { comparar: { rotulos: ['A', 'B'], configuracion: null } }),
    );
    expect(sinNinguna).not.toHaveProperty('preparacion');
  });

  it('la respuesta sale de cómo acaba cada una si nadie interviene, primero la de la escena', () => {
    const respuesta = responder(motor, comparacion(8), limites);
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion: 1, explicacion: 'Hay 2 finales.' });
    const historias = respuesta?.clase === 'respondida' ? respuesta.historias : [];
    expect(historias.map(({ camino }) => camino.length)).toEqual([6, 4]);
    expect(historias.map(({ estado }) => estado.hilos[0].leido)).toEqual([0, 1]);
  });

  it('si una de las dos queda a medias, solo se contesta limitando la pregunta al horizonte', () => {
    const motivo = responder(motor, comparacion(5), limites);
    expect(motivo).toEqual({
      clase: 'sin-respuesta',
      motivo:
        '«sb» no termina siempre en 5 pasos: alarga su horizonte o limita la pregunta con «hastaElHorizonte»',
    });
    const limitada = comparacion(5, { prediccion: { ...leeLoMismo, hastaElHorizonte: true } });
    expect(responder(motor, limitada, limites)).toMatchObject({ clase: 'respondida' });
  });

  it('sin una comparación no hay dos historias que mirar', () => {
    expect(responder(motor, escenario(8, { prediccion: leeLoMismo }), limites)).toEqual({
      clase: 'sin-respuesta',
      motivo: '«sb» pregunta por las dos historias de una comparación, pero no tiene ninguna',
    });
  });
});
