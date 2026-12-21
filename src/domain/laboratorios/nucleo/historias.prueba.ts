import { describe, expect, it } from 'vitest';
import { ambosLeenCero, escenario, limites, motor, pregunta } from './_pruebas/buferes.ts';
import type { Accion, Estado } from './_pruebas/buferes.ts';
import {
  buscarCamino,
  buscarHistorias,
  buscarRespuesta,
  caminoMasCorto,
  escenaComparada,
  historiaPropia,
  historiasPosibles,
  partidaDe,
  responder,
} from './historias.ts';
import type { Busqueda } from './historias.ts';
import type { Escenario, Motor } from './motor.ts';

/** Los finales de una búsqueda completa; ninguno si no lo es. */
const finales = <E, A>(busqueda: Busqueda<E, A>) => (busqueda.clase === 'completa' ? busqueda.historias : []);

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
    const propia = historiaPropia(motor, escenario(8), 1000);
    expect(propia?.terminada).toBe(true);
    expect(propia?.camino).toHaveLength(6);
    expect(propia?.estado.hilos.map(({ leido }) => leido)).toEqual([0, 1]);
  });

  it('llegar al horizonte justo al terminar no es quedarse a medias', () => {
    expect(historiaPropia(motor, escenario(6), 1000)?.terminada).toBe(true);
    expect(historiaPropia(motor, escenario(5), 1000)).toMatchObject({
      terminada: false,
      camino: { length: 5 },
    });
    expect(historiaPropia(motor, escenario(8), 0)).toBeNull();
  });
});

describe('todas las historias', () => {
  it('dan los cuatro resultados de dos hilos con búfer de escritura', () => {
    const historias = finales(historiasPosibles(motor, escenario(8), limites));
    expect(historias.every(({ terminada }) => terminada)).toBe(true);
    expect(historias.map(({ estado }) => estado.hilos.map(({ leido }) => leido).join()).sort()).toEqual([
      '0,0',
      '0,1',
      '1,0',
      '1,1',
    ]);
  });

  it('cada una dice cómo llegar hasta su final', () => {
    const historias = finales(historiasPosibles(motor, escenario(8), limites));
    const sorprendente = historias.find(({ estado }) => ambosLeenCero(estado));
    let estado = partidaDe(motor, escenario(8));
    for (const accion of sorprendente?.camino ?? []) ({ estado } = motor.reducir(estado, accion));
    expect(ambosLeenCero(estado)).toBe(true);
    expect(estado).toEqual(sorprendente?.estado);
  });

  it('las que llegan al horizonte sin acabar quedan marcadas', () => {
    const historias = finales(historiasPosibles(motor, escenario(3), limites));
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
    expect(finales(historiasPosibles(semaforo, cruce, { claveDe: (color) => color, maximo: 10 }))).toEqual([
      { estado: 'rojo', terminada: false, camino: ['cambiar', 'cambiar', 'cambiar', 'cambiar'] },
    ]);
    // Y si nunca acaba, la historia que ocurre sola tampoco mira más estados de los permitidos.
    expect(historiaPropia(semaforo, { ...cruce, horizonte: 1_000_000_000 }, 100)).toBeNull();
    expect(historiaPropia(semaforo, cruce, 5)).toMatchObject({ terminada: false, camino: { length: 4 } });
    expect(historiaPropia(semaforo, cruce, 4)).toBeNull();
  });

  it('un horizonte imposible corta en la partida en lugar de no acabar nunca', () => {
    for (const horizonte of [0, -1, Number.NaN]) {
      const historias = finales(historiasPosibles(motor, escenario(horizonte), limites));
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
    const justo = Array.from({ length: 60 }, (_, i) => i + 1).find(
      (maximo) => estados(maximo).clase === 'completa',
    );
    expect(justo).toBeGreaterThan(10);
    expect(estados((justo ?? 0) - 1)).toEqual({
      clase: 'incompleta',
      motivo: `pasa por más de ${(justo ?? 0) - 1} estados: acorta su horizonte o quita del estado lo que crece en cada paso`,
    });
    expect(finales(estados(justo ?? 0))).toHaveLength(4);
  });

  it('mira como mucho el máximo de estados, ni uno más', () => {
    const busqueda = buscarHistorias(motor, escenario(8), { ...limites, maximo: 5 });
    const mirados: number[] = [];
    let tramo = busqueda.next();
    while (tramo.done !== true) {
      mirados.push(tramo.value);
      tramo = busqueda.next();
    }
    expect(Math.max(...mirados)).toBe(5);
    expect(tramo.value).toMatchObject({ clase: 'incompleta' });
  });

  it('un máximo que no es un número entero mayor que cero no deja buscar', () => {
    for (const maximo of [10.5, -1, 0, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(historiasPosibles(motor, escenario(8), { ...limites, maximo })).toEqual({
        clase: 'incompleta',
        motivo: `no se puede mirar con un máximo de ${maximo} estados: tiene que ser un número entero mayor que cero`,
      });
    }
  });

  it('sin alternativas sigue a siguiente, y encuentra la misma historia que ocurre sola', () => {
    const { alternativas: _, ...sinElegir } = motor;
    expect(finales(historiasPosibles(sinElegir, escenario(8), limites))).toEqual([
      historiaPropia(sinElegir, escenario(8), 1000),
    ]);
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
      '«sb» pasa por más de 5 estados: acorta su horizonte o quita del estado lo que crece en cada paso',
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

  it('una pregunta sobre esta historia se contesta aunque el motor no dé a elegir', () => {
    const { alternativas: _, ...sinElegir } = motor;
    const prediccion = pregunta({ segun: 'esta-historia' });
    expect(responder(sinElegir, escenario(8, { prediccion }), limites)).toMatchObject({
      clase: 'respondida',
      opcion: 1,
    });
  });

  it('un horizonte que no es un número entero de pasos no deja contestar, en lugar de no acabar nunca', () => {
    for (const horizonte of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5]) {
      expect(motivo(escenario(horizonte, { prediccion: pregunta({ segun: 'esta-historia' }) }))).toBe(
        'El horizonte de «sb» tiene que ser un número entero de pasos',
      );
    }
    const enCero = escenario(0, { prediccion: pregunta({ segun: 'esta-historia', hastaElHorizonte: true }) });
    expect(responder(motor, enCero, limites)).toMatchObject({ clase: 'respondida' });
  });

  it('un máximo que no es un número entero mayor que cero tampoco', () => {
    expect(motivo(escenario(8, { prediccion: pregunta({ segun: 'esta-historia' }) }), 10.5)).toBe(
      '«sb» no se puede mirar con un máximo de 10.5 estados: tiene que ser un número entero mayor que cero',
    );
  });

  it('la historia que ocurre sola tampoco pasa del máximo', () => {
    expect(motivo(escenario(8, { prediccion: pregunta({ segun: 'esta-historia' }) }), 3)).toBe(
      '«sb» pasa por más de 3 estados: acorta su horizonte o quita del estado lo que crece en cada paso',
    );
  });

  it('se puede buscar a ratos y da lo mismo que de una vez', () => {
    const busqueda = buscarRespuesta(motor, escenario(8), limites);
    let tramos = 0;
    let tramo = busqueda.next();
    while (tramo.done !== true) {
      tramos += 1;
      tramo = busqueda.next();
    }
    expect(tramos).toBeGreaterThan(10);
    expect(tramo.value).toEqual(responder(motor, escenario(8), limites));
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
  const leeLoMismo: NonNullable<Escenario<null, Estado, Accion>['prediccion']> = {
    pregunta: '¿Lee lo mismo el primer hilo en las dos historias?',
    opciones: ['Sí', 'No'],
    segun: 'las-dos-historias',
    correcta: ([a, b]) => (a.estado.hilos[0].leido === b.estado.hilos[0].leido ? 0 : 1),
    explicacion: (finales) => `Hay ${finales.length} finales.`,
  };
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

  it('tampoco hay respuesta si alguna de las dos historias supera el máximo', () => {
    const primeraCorta = responder(motor, comparacion(8), { ...limites, maximo: 5 });
    expect(primeraCorta?.clase).toBe('sin-respuesta');
    if (primeraCorta?.clase === 'sin-respuesta') {
      expect(primeraCorta.motivo).toContain('pasa por más de 5 estados');
    }
    const segundaLarga = escenario(8, {
      preparacion: yaEscrita,
      prediccion: leeLoMismo,
      comparar: { rotulos: ['Corta', 'Larga'], configuracion: null, preparacion: [] },
    });
    const segundaCortada = responder(motor, segundaLarga, { ...limites, maximo: 6 });
    expect(segundaCortada?.clase).toBe('sin-respuesta');
    if (segundaCortada?.clase === 'sin-respuesta') {
      expect(segundaCortada.motivo).toContain('pasa por más de 6 estados');
    }
  });
});

describe('la búsqueda no se deja engañar', () => {
  /** Suma 1 o 2 mientras la cuenta no llegue a 2. */
  const contador = (
    cambios: Partial<Motor<null, number, number, string>> = {},
  ): Motor<null, number, number, string> => ({
    id: 'ins-contador',
    iniciar: () => 0,
    reducir: (cuenta, suma) => ({ estado: cuenta + suma, sucesos: ['suma'] }),
    siguiente: (cuenta) => (cuenta < 2 ? 1 : null),
    alternativas: (cuenta) => (cuenta < 2 ? [1, 2] : []),
    describir: (suma) => `Suma ${suma}`,
    narrar: (texto) => ({ texto }),
    piezas: () => [],
    examinar: () => null,
    invariantes: [],
    ...cambios,
  });
  const cuentas: Escenario<null, number, number> = {
    id: 'cuentas',
    titulo: 'Cuentas',
    invitacion: 'Suma.',
    configuracion: null,
    horizonte: 5,
    fotogramas: [0],
  };
  const limitesDeCuentas = { claveDe: String, maximo: 100 };
  const buscar = (cambios: Partial<Motor<null, number, number, string>>) =>
    historiasPosibles(contador(cambios), cuentas, limitesDeCuentas);

  it('un motor coherente da todos sus finales', () => {
    expect(finales(buscar({})).map(({ estado }) => estado)).toEqual([2, 3]);
  });

  it('comprueba que siguiente lleve a uno de los estados de las alternativas', () => {
    expect(buscar({ siguiente: (cuenta) => (cuenta < 2 ? 5 : null) })).toEqual({
      clase: 'incompleta',
      motivo: 'tiene un estado en el que siguiente propone «Suma 5», que no es ninguna de las alternativas',
    });
  });

  it('y que no proponga nada solo cuando no queda ninguna alternativa', () => {
    expect(buscar({ siguiente: () => null })).toEqual({
      clase: 'incompleta',
      motivo: 'tiene un estado en el que siguiente no propone nada y quedan alternativas',
    });
    expect(buscar({ siguiente: () => 1 })).toEqual({
      clase: 'incompleta',
      motivo: 'tiene un estado en el que siguiente propone «Suma 1» y no queda ninguna alternativa',
    });
  });

  it('no junta dos estados distintos aunque su clave coincida', () => {
    expect(historiasPosibles(motor, escenario(8), { claveDe: String, maximo: 1000 })).toEqual({
      clase: 'incompleta',
      motivo:
        'tiene dos estados distintos con la misma clave, «[object Object]»: la búsqueda los tomaría por uno',
    });
    interface Cifra {
      readonly x: number;
    }
    const cifras: Motor<null, Cifra, number, string> = {
      id: 'ins-cifras',
      iniciar: () => ({ x: 0 }),
      reducir: ({ x }, valor) => ({ estado: { x: x === 0 ? valor : x }, sucesos: ['pone'] }),
      siguiente: ({ x }) => (x === 0 ? Number.POSITIVE_INFINITY : null),
      alternativas: ({ x }) => (x === 0 ? [Number.POSITIVE_INFINITY, Number.NaN] : []),
      describir: (valor) => `Pone ${valor}`,
      narrar: (texto) => ({ texto }),
      piezas: () => [],
      examinar: () => null,
      invariantes: [],
    };
    const nan: Escenario<null, Cifra, number> = {
      id: 'nan',
      titulo: 'NaN',
      invitacion: 'Mira.',
      configuracion: null,
      horizonte: 2,
      fotogramas: [0],
      prediccion: {
        pregunta: '¿Puede salir NaN?',
        opciones: ['Sí', 'No'],
        segun: 'todas-las-historias',
        correcta: (todos) => (todos.some(({ estado }) => Number.isNaN(estado.x)) ? 0 : 1),
        explicacion: () => 'Mira los finales.',
      },
    };
    expect(responder(cifras, nan, { claveDe: (cifra) => JSON.stringify(cifra), maximo: 100 })).toEqual({
      clase: 'sin-respuesta',
      motivo:
        '«nan» tiene dos estados distintos con la misma clave, «{"x":null}»: la búsqueda los tomaría por uno',
    });
    expect(
      responder(cifras, nan, { claveDe: ({ x }) => (Number.isNaN(x) ? 'NaN' : String(x)), maximo: 100 }),
    ).toMatchObject({
      clase: 'respondida',
      opcion: 0,
    });

    // Dos estados terminados distintos alcanzados en pasos distintos con la misma clave.
    const escalonado: Motor<
      null,
      { readonly paso: number; readonly fin: boolean },
      'parar' | 'seguir',
      string
    > = {
      id: 'ins-escalonado',
      iniciar: () => ({ paso: 0, fin: false }),
      reducir: ({ paso }, accion) =>
        accion === 'parar'
          ? { estado: { paso, fin: true }, sucesos: ['para'] }
          : { estado: { paso: paso + 1, fin: false }, sucesos: ['sigue'] },
      siguiente: ({ fin }) => (fin ? null : 'parar'),
      alternativas: ({ paso, fin }) => (fin ? [] : paso === 0 ? ['parar', 'seguir'] : ['parar']),
      describir: (accion) => (accion === 'parar' ? 'Para' : 'Sigue'),
      narrar: (texto) => ({ texto }),
      piezas: () => [],
      examinar: () => null,
      invariantes: [],
    };
    const escenaEscalonada: Escenario<
      null,
      { readonly paso: number; readonly fin: boolean },
      'parar' | 'seguir'
    > = {
      id: 'escalonado',
      titulo: 'Escalonado',
      invitacion: 'Mira.',
      configuracion: null,
      horizonte: 3,
      fotogramas: [0],
    };
    expect(
      historiasPosibles(escalonado, escenaEscalonada, {
        claveDe: ({ fin }) => (fin ? 'FIN' : 'VIVO'),
        maximo: 100,
      }),
    ).toEqual({
      clase: 'incompleta',
      motivo: 'tiene dos estados distintos con la misma clave, «FIN»: la búsqueda los tomaría por uno',
    });
  });
});

describe('buscar el camino más corto hasta una condición', () => {
  it('encuentra un estado intermedio por el camino más corto, sin esperar al final', () => {
    const ambosPendientes = ({ hilos }: Estado): boolean => hilos.every(({ pendiente }) => pendiente);
    const resultado = caminoMasCorto(motor, escenario(8), ambosPendientes, limites);
    expect(resultado.clase).toBe('encontrado');
    if (resultado.clase !== 'encontrado') return;
    expect(resultado.historia.camino).toHaveLength(2);
    expect(resultado.historia.terminada).toBe(false);
    let estado = partidaDe(motor, escenario(8));
    for (const accion of resultado.historia.camino) ({ estado } = motor.reducir(estado, accion));
    expect(estado).toEqual(resultado.historia.estado);
    expect(ambosPendientes(estado)).toBe(true);
  });

  it('si la partida ya cumple la condición, la encuentra en cero pasos', () => {
    const resultado = caminoMasCorto(motor, escenario(8), () => true, limites);
    expect(resultado).toEqual({
      clase: 'encontrado',
      historia: { estado: motor.iniciar(null), terminada: false, camino: [] },
    });
  });

  it('marca como terminada la historia encontrada cuando no quedan acciones', () => {
    const resultado = caminoMasCorto(motor, escenario(8), ambosLeenCero, limites);
    expect(resultado.clase).toBe('encontrado');
    if (resultado.clase !== 'encontrado') return;
    expect(resultado.historia.terminada).toBe(false);
    const final = caminoMasCorto(
      motor,
      escenario(8),
      (estado) => ambosLeenCero(estado) && (motor.alternativas?.(estado).length ?? 0) === 0,
      limites,
    );
    expect(final.clase).toBe('encontrado');
    if (final.clase !== 'encontrado') return;
    expect(final.historia.terminada).toBe(true);
    expect(final.historia.camino).toHaveLength(6);
  });

  it('no vuelve a mirar estados ya visitados, así que los ciclos no agotan el límite', () => {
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
      horizonte: 200,
      fotogramas: [0],
    };
    const busqueda = buscarCamino(semaforo, cruce, (color) => color === 'azul', {
      claveDe: (color) => color,
      maximo: 2,
    });
    const mirados: number[] = [];
    let tramo = busqueda.next();
    while (tramo.done !== true) {
      mirados.push(tramo.value);
      tramo = busqueda.next();
    }
    expect(mirados).toEqual([1, 2]);
    expect(tramo.value).toEqual({ clase: 'no-existe' });
  });

  it('se queda en incompleta si supera el máximo, si el máximo no vale o si la clave choca', () => {
    expect(caminoMasCorto(motor, escenario(8), ambosLeenCero, { ...limites, maximo: 3 })).toEqual({
      clase: 'incompleta',
      motivo: 'pasa por más de 3 estados: acorta su horizonte o quita del estado lo que crece en cada paso',
    });
    expect(caminoMasCorto(motor, escenario(8), ambosLeenCero, { ...limites, maximo: 0 })).toEqual({
      clase: 'incompleta',
      motivo: 'no se puede mirar con un máximo de 0 estados: tiene que ser un número entero mayor que cero',
    });
    expect(caminoMasCorto(motor, escenario(8), () => false, { claveDe: String, maximo: 100 })).toEqual({
      clase: 'incompleta',
      motivo:
        'tiene dos estados distintos con la misma clave, «[object Object]»: la búsqueda los tomaría por uno',
    });
  });

  it('sin alternativas sigue a siguiente y comprueba la coherencia del motor', () => {
    const { alternativas: _, ...sinElegir } = motor;
    const encontrado = caminoMasCorto(
      sinElegir,
      escenario(8),
      ({ hilos }) => hilos[0].leido === 0 && hilos[1].leido === 1,
      limites,
    );
    expect(encontrado.clase).toBe('encontrado');
    const incoherente: Motor<null, Estado, Accion, string> = { ...motor, siguiente: () => null };
    expect(caminoMasCorto(incoherente, escenario(8), () => false, limites)).toEqual({
      clase: 'incompleta',
      motivo: 'tiene un estado en el que siguiente no propone nada y quedan alternativas',
    });
    const fuera: Motor<null, Estado, Accion, string> = {
      ...motor,
      siguiente: () => ({ tipo: 'vaciar', hilo: 0 }),
    };
    expect(caminoMasCorto(fuera, escenario(8), () => false, limites)).toEqual({
      clase: 'incompleta',
      motivo:
        'tiene un estado en el que siguiente propone «El búfer del hilo 0 llega a memoria», que no es ninguna de las alternativas',
    });
  });
});
