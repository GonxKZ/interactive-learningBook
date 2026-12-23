import { claveDe } from '#aplicacion/laboratorio/datos.ts';
import { describe, expect, it } from 'vitest';
import { caminoMasCorto } from '#dominio/laboratorios/nucleo/historias.ts';
import { SIN_HORA } from '../comun/red.ts';
import { configuracion, contado, deTres, el, hacer, lider, seguidor, seguirHasta } from './_pruebas/apoyo.ts';
import type { Recorrido } from './_pruebas/apoyo.ts';
import type { AccionDeRaft } from './acciones.ts';
import { comienzoSin, escenariosDeRaft } from './escenarios.ts';
import { iniciar, leer, letraDe } from './estado.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft } from './estado.ts';
import { COINCIDEN, COMPLETO, IGUALES, SOLO_ANADE, UN_LIDER } from './invariantes.ts';
import { motorDeRaft } from './motor.ts';
import { REGLAS } from './reglas.ts';
import type { Servidor } from './reglas.ts';

const seguir: AccionDeRaft = { tipo: 'seguir' };

const rotas = (estado: EstadoDeRaft): readonly string[] =>
  motorDeRaft.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

describe('iniciar', () => {
  it('pone al líder al frente y a los demás con su plazo en marcha', () => {
    const estado = iniciar(configuracion());
    expect(el(estado, 's1')).toMatchObject({ papel: 'lider', vence: 0, confirmado: 1, letrero: [0] });
    expect(el(estado, 's1').cuentas).toEqual(
      ['s2', 's3', 's4', 's5'].map((id) => ({ id, siguiente: 2, coincide: 0 })),
    );
    for (const { vence } of estado.servidores.slice(1)) {
      expect(vence).toBeGreaterThanOrEqual(150);
      expect(vence).toBeLessThanOrEqual(300);
    }
    expect(estado).toMatchObject({ ahora: 0, ordenes: 1, reinicios: 0, discosVacios: 0 });
    expect(estado.historia).toEqual({
      lideres: [{ mandato: 1, quienes: ['s1'] }],
      confirmadas: [{ mandato: 1, orden: 0, en: 1 }],
      contestadas: [0],
      choques: [],
      borro: null,
    });
  });

  it('sin reloj nadie tiene plazo', () => {
    const estado = iniciar(configuracion({ grano: 'ronda' }));
    expect(estado.ahora).toBe(SIN_HORA);
    expect(estado.servidores.every(({ vence, plazos }) => vence === SIN_HORA && plazos === 0)).toBe(true);
  });

  it('en la misma posición y el mismo mandato hay la misma orden, y en las demás, otra', () => {
    const estado = iniciar(
      configuracion({
        servidores: [lider('s1', 4, [1, 2, 3]), seguidor('s2', 4, [1, 2]), seguidor('s3', 4, [1, 3])],
        confirmadas: 1,
      }),
    );
    const letras = estado.servidores.map(({ registro }) => leer(registro.map(({ orden }) => orden)));
    expect(letras).toEqual(['ABD', 'AB', 'AC']);
    expect(estado.ordenes).toBe(4);
  });

  it('las confirmadas salen de quien más tiene, aunque a otros les falten', () => {
    const estado = iniciar(
      configuracion({ servidores: [seguidor('s1', 1, []), lider('s2', 1, [1, 1])], confirmadas: 2 }),
    );
    expect(estado.historia.confirmadas).toHaveLength(2);
    expect(el(estado, 's1').letrero).toEqual([]);
  });

  it('las letras siguen después de la Z, y no hay Y para no decir «X y Y»', () => {
    expect([0, 23, 24, 25, 26, 49, 50, 649, 650].map(letraDe)).toEqual([
      'A',
      'X',
      'Z',
      'AA',
      'AB',
      'AZ',
      'BA',
      'ZZ',
      'AAA',
    ]);
  });
});

describe('seguir', () => {
  it('manda el primer latido nada más empezar y el siguiente 75 ms después', () => {
    const primero = hacer(configuracion(), seguir);
    expect(primero.estado.ahora).toBe(0);
    expect(contado(primero)).toBe('S1 manda su latido a S2, S3, S4 y S5.');
    const segundo = hacer(primero.estado, seguir);
    expect(segundo.estado.ahora).toBe(75);
    expect(contado(segundo)).toBe(
      'S2, S3, S4 y S5 reciben el latido y vuelven a poner en marcha su plazo. S1 manda su latido a S2, S3, S4 y S5.',
    );
  });

  it('mientras llegan latidos nadie se presenta', () => {
    let estado = iniciar(configuracion());
    for (let paso = 0; paso < 40; paso += 1) ({ estado } = hacer(estado, seguir));
    expect(estado.ahora).toBe(39 * 75);
    expect(estado.historia.lideres).toEqual([{ mandato: 1, quienes: ['s1'] }]);
  });

  it('si el líder se apaga, se presenta el primero al que le vence el plazo y gana', () => {
    const apagado = hacer(configuracion(), seguir, seguir, { tipo: 'apagar', servidor: 's1' }).estado;
    const primero = seguirHasta(apagado, ({ sucesos }) => sucesos.some(({ tipo }) => tipo === 'se-presenta'));
    const candidato = primero.estado.servidores.find(({ papel }) => papel === 'candidato');
    expect(candidato?.mandato).toBe(2);
    const gana = seguirHasta(primero.estado, ({ estado }) =>
      estado.servidores.some(({ papel }) => papel === 'lider'),
    );
    expect(gana.estado.historia.lideres.at(-1)).toEqual({ mandato: 2, quienes: [candidato?.id] });
    // El líder nuevo manda su primer latido en el mismo milisegundo.
    const latido = hacer(gana.estado, seguir);
    expect(latido.estado.ahora).toBe(gana.estado.ahora);
    expect(latido.sucesos.at(-1)).toMatchObject({ tipo: 'late', lider: candidato?.id });
  });

  it('una orden se confirma con la tercera copia y los demás se enteran con el siguiente latido', () => {
    const pedida = hacer(configuracion(), seguir, { tipo: 'pedir', servidor: 's1' });
    expect(contado(pedida)).toBe(
      'Un cliente pide B. S1 la apunta en la posición 2 de su registro y la manda a S2, S3, S4 y S5.',
    );
    const confirmada = seguirHasta(pedida.estado, ({ estado }) => estado.historia.confirmadas.length === 2);
    expect(el(confirmada.estado, 's1')).toMatchObject({ confirmado: 2, letrero: [0, 1] });
    expect(el(confirmada.estado, 's1').cuentas.filter(({ coincide }) => coincide === 2)).toHaveLength(2);
    expect(confirmada.estado.servidores.slice(1).every(({ confirmado }) => confirmado === 1)).toBe(true);
    const todos = seguirHasta(confirmada.estado, ({ estado }) =>
      estado.servidores.every(({ letrero }) => letrero.length === 2),
    );
    expect(todos.estado.ahora).toBeLessThanOrEqual(75 + 10);
  });

  it('lo previsto ocurre a su hora, antes que los mensajes y los plazos de ese milisegundo', () => {
    const prevista = configuracion({ guion: [{ en: 0, accion: { tipo: 'apagar', servidor: 's2' } }] });
    const { estado, sucesos } = hacer(prevista, seguir);
    expect(sucesos).toMatchObject([{ tipo: 'se-apaga', servidor: 's2', vuelve: false }]);
    expect(estado).toMatchObject({ ahora: 0, guion: [] });
  });

  it('con todo apagado no queda nada por ocurrir', () => {
    const { estado } = hacer(
      deTres(),
      { tipo: 'apagar', servidor: 's1' },
      { tipo: 'apagar', servidor: 's2' },
      { tipo: 'apagar', servidor: 's3' },
    );
    expect(motorDeRaft.siguiente(estado)).toBeNull();
    expect(motorDeRaft.alternativas?.(estado)).toEqual([]);
    const nada = hacer(estado, seguir);
    expect(nada.estado).toBe(estado);
    expect(contado(nada)).toBe('No hay nada en marcha: todos están apagados.');
  });

  it('si lo que quedaba solo llega a máquinas apagadas, lo dice', () => {
    const { estado } = hacer(
      deTres(),
      seguir,
      { tipo: 'apagar', servidor: 's1' },
      { tipo: 'apagar', servidor: 's2' },
      { tipo: 'apagar', servidor: 's3' },
    );
    const silencio = hacer(estado, seguir);
    expect(silencio.estado.red.mensajes).toEqual([]);
    expect(contado(silencio)).toBe('Pasa el tiempo y no cambia nada.');
  });
});

describe('coger un mensaje', () => {
  const conLatido = hacer(deTres(), seguir).estado;

  it('entregarlo antes de tiempo no adelanta el reloj', () => {
    const { estado, sucesos } = hacer(conLatido, { tipo: 'entregar', mensaje: 's1-s3-1' });
    expect(estado.ahora).toBe(0);
    expect(sucesos).toMatchObject([{ tipo: 'llega', contesta: 's3-s1-1' }]);
    expect(estado.red.mensajes.map(({ id }) => id).toSorted()).toEqual(['s1-s2-1', 's3-s1-1']);
  });

  it('retrasarlo cambia su hora, y un retraso imposible se rechaza', () => {
    const antes = conLatido.red.mensajes.find(({ id }) => id === 's1-s2-1')?.llegada ?? 0;
    const anuncia = (ms: number): string =>
      motorDeRaft.describir({ tipo: 'retrasar', mensaje: 's1-s2-1', ms }, conLatido);
    expect(anuncia(40)).toBe('Retrasar 40 ms el latido de S1 a S2');
    expect(anuncia(Number.NaN)).toBe('Retrasar el latido de S1 a S2');
    const tarde = hacer(conLatido, { tipo: 'retrasar', mensaje: 's1-s2-1', ms: 40 });
    expect(tarde.estado.red.mensajes.at(-1)).toMatchObject({ id: 's1-s2-1', llegada: antes + 40 });
    expect(contado(tarde)).toBe('El latido de S1 a S2 llegará 40 ms más tarde.');
    for (const ms of [0, -1, 1.5, Number.NaN]) {
      const mal = hacer(conLatido, { tipo: 'retrasar', mensaje: 's1-s2-1', ms });
      expect(mal.estado).toBe(conLatido);
      expect(contado(mal)).toBe('El retraso tiene que ser un número entero de milisegundos mayor que cero.');
    }
  });

  it('perderlo y duplicarlo', () => {
    const perdido = hacer(conLatido, { tipo: 'perder', mensaje: 's1-s2-1' });
    expect(perdido.estado.red.mensajes.map(({ id }) => id)).toEqual(['s1-s3-1']);
    expect(contado(perdido)).toBe('Se pierde por el camino el latido de S1 a S2.');
    const doble = hacer(conLatido, { tipo: 'duplicar', mensaje: 's1-s2-1' });
    expect(doble.estado.red.mensajes).toHaveLength(3);
    expect(doble.sucesos).toMatchObject([{ tipo: 'se-duplica', copia: 's1-s2-2' }]);
  });

  it('uno que ya no está de camino no se puede coger', () => {
    for (const tipo of ['entregar', 'perder', 'duplicar'] as const) {
      const { estado, sucesos } = hacer(conLatido, { tipo, mensaje: 's1-s2-9' });
      expect(estado).toBe(conLatido);
      expect(sucesos).toEqual([{ tipo: 'no-procede', motivo: 'no-esta-de-camino', servidor: null }]);
    }
  });

  it('en una red que lo pierde todo no llega nada', () => {
    const { estado, sucesos } = hacer(deTres({ perdida: 1 }), seguir, seguir);
    expect(sucesos).toMatchObject([{ tipo: 'se-pierde', aposta: false }]);
    expect(el(estado, 's2').plazos).toBe(1);
  });
});

describe('cables', () => {
  it('cortar uno pierde lo que llevaba y deja a los demás', () => {
    const cortado = hacer(deTres(), seguir, { tipo: 'cortar', uno: 's2', otro: 's1' });
    expect(cortado.estado.red.cortados).toEqual(['s1-s2']);
    expect(contado(cortado)).toBe('Se corta el cable entre S1 y S2. Se pierde 1 mensaje que iba por ahí.');
    const otraVez = hacer(cortado.estado, { tipo: 'cortar', uno: 's1', otro: 's2' });
    expect(contado(otraVez)).toBe('Ese cable ya estaba cortado.');
    const arreglado = hacer(cortado.estado, { tipo: 'reparar', uno: 's1', otro: 's2' });
    expect(arreglado.estado.red.cortados).toEqual([]);
    expect(contado(arreglado)).toBe('Se arregla el cable entre S1 y S2.');
    expect(contado(hacer(arreglado.estado, { tipo: 'reparar-todo' }))).toBe(
      'No hay ningún cable que arreglar.',
    );
  });

  it('con la red partida, un líder sigue mandando a todos y no sabe a quién no le llega', () => {
    const partida = hacer(configuracion(), { tipo: 'partir', lado: ['s1', 's2'] });
    expect(partida.estado.red.cortados).toEqual(['s1-s3', 's1-s4', 's1-s5', 's2-s3', 's2-s4', 's2-s5']);
    expect(contado(partida)).toBe('La red se parte en dos: S1 y S2 a un lado y S3, S4 y S5 al otro.');
    const latido = hacer(partida.estado, seguir);
    expect(contado(latido)).toBe(
      'S1 manda su latido a S2, S3, S4 y S5. A S3, S4 y S5 no les llega, porque los cables están cortados. S1 no puede saberlo.',
    );
    expect(latido.estado.red.mensajes.map(({ id }) => id)).toEqual(['s1-s2-1']);
    expect(latido.sucesos).toMatchObject([
      {
        noLlegan: ['s3', 's4', 's5'].map((a) => ({
          a,
          porque: 'cable-cortado',
          carga: { tipo: 'entradas' },
        })),
      },
    ]);
    expect(contado(hacer(partida.estado, { tipo: 'reparar-todo' }))).toBe('Se arreglan todos los cables.');
  });

  it('un líder solo sigue intentándolo', () => {
    const solo = hacer(deTres(), { tipo: 'partir', lado: ['s1'] }, seguir);
    expect(contado(solo)).toBe(
      'S1 manda su latido a S2 y S3. No le llega a ninguno, porque los cables están cortados. S1 no puede saberlo.',
    );
    const conOrden = hacer(solo.estado, { tipo: 'pedir', servidor: 's1' });
    expect(contado(conOrden)).toBe(
      'Un cliente pide B. S1 la apunta en la posición 2 de su registro y la manda a S2 y S3. No le llega a ninguno, porque los cables están cortados. S1 no puede saberlo.',
    );
    expect(contado(hacer(conOrden.estado, { tipo: 'adelantar', servidor: 's1' }))).toBe(
      'El reloj de S1 se adelanta. S1 manda su latido a S2 y S3. Con él va lo que puede que les falte: para S2 y S3, B. No le llega a ninguno, porque los cables están cortados. S1 no puede saberlo.',
    );
  });

  it('un candidato aislado pide el voto a todos, y uno al que le falta un cable, también', () => {
    const adelantar: AccionDeRaft = { tipo: 'adelantar', servidor: 's2' };
    expect(contado(hacer(deTres(), { tipo: 'cortar', uno: 's2', otro: 's3' }, adelantar))).toContain(
      'Pide el voto a S1 y S3. A S3 no le llega, porque el cable está cortado. S2 no puede saberlo.',
    );
    expect(contado(hacer(deTres(), { tipo: 'partir', lado: ['s2'] }, adelantar))).toContain(
      'Pide el voto a S1 y S3. No le llega a ninguno,',
    );
  });

  it('nadie tiene un cable consigo mismo', () => {
    const { estado, sucesos } = hacer(deTres(), { tipo: 'cortar', uno: 's1', otro: 's1' });
    expect(estado.red.cortados).toEqual([]);
    expect(sucesos).toEqual([{ tipo: 'no-procede', motivo: 'no-hay-cable', servidor: null }]);
    // Ni con alguien que no es del grupo.
    for (const accion of [
      { tipo: 'cortar', uno: 's1', otro: 's5' },
      { tipo: 'partir', lado: ['s4', 's5'] },
    ] as const) {
      expect(hacer(deTres(), accion).sucesos).toMatchObject([{ motivo: 'no-hay-cable' }]);
    }
  });
});

describe('apagar y encender', () => {
  it('se conserva el disco y se pierde la memoria', () => {
    const { estado } = hacer(deTres(), { tipo: 'apagar', servidor: 's1' });
    expect(el(estado, 's1')).toMatchObject({
      encendido: false,
      papel: 'seguidor',
      mandato: 1,
      voto: 's1',
      confirmado: 0,
      letrero: [],
      vence: SIN_HORA,
    });
    const vuelve = hacer(estado, { tipo: 'encender', servidor: 's1', disco: 'intacto' });
    expect(contado(vuelve)).toBe('S1 se enciende y lee su disco: mandato 1 y 1 entrada.');
    expect(el(vuelve.estado, 's1').vence).toBeGreaterThanOrEqual(150);
    expect(vuelve.estado.discosVacios).toBe(0);
  });

  it('con el disco vacío no recuerda nada, y queda anotado', () => {
    const vuelve = hacer(deTres(), { tipo: 'reiniciar', servidor: 's2', disco: 'vacio' });
    expect(el(vuelve.estado, 's2')).toMatchObject({ mandato: 0, registro: [], voto: null, encendido: true });
    expect(vuelve.estado).toMatchObject({ discosVacios: 1, reinicios: 1 });
    expect(contado(vuelve)).toBe(
      'S2 se apaga. S2 se enciende con el disco vacío. No recuerda ni a quién votó ni lo que tenía apuntado.',
    );
  });

  it('no se puede apagar lo apagado, encender lo encendido ni pedirle nada a quien no manda', () => {
    const { estado } = hacer(deTres(), { tipo: 'apagar', servidor: 's2' });
    const casos: readonly (readonly [AccionDeRaft, string])[] = [
      [{ tipo: 'apagar', servidor: 's2' }, 'S2 está apagado y no puede hacer nada.'],
      [{ tipo: 'reiniciar', servidor: 's2', disco: 'intacto' }, 'S2 está apagado y no puede hacer nada.'],
      [{ tipo: 'encender', servidor: 's3', disco: 'intacto' }, 'S3 ya está encendido.'],
      [{ tipo: 'encender', servidor: 's5', disco: 'intacto' }, 'En esta escena no hay ningún S5.'],
      [{ tipo: 'copiar', de: 's1', a: 's4' }, 'En esta escena no hay ningún S4.'],
      [{ tipo: 'pedir', servidor: 's2' }, 'S2 está apagado y no puede hacer nada.'],
      [{ tipo: 'pedir', servidor: 's3' }, 'S3 no es el líder, y solo el líder apunta órdenes nuevas.'],
      [{ tipo: 'adelantar', servidor: 's2' }, 'S2 está apagado y no puede hacer nada.'],
      [
        { tipo: 'convocar', servidor: 's3', alcanza: ['s1'] },
        'En esta escena los mensajes van de uno en uno.',
      ],
      [{ tipo: 'copiar', de: 's1', a: 's3' }, 'En esta escena los mensajes van de uno en uno.'],
    ];
    for (const [accion, texto] of casos) {
      const resultado = hacer(estado, accion);
      expect(resultado.estado).toBe(estado);
      expect(contado(resultado)).toBe(texto);
    }
  });

  it('un mensaje para una máquina apagada se queda sin respuesta', () => {
    const { estado, sucesos } = hacer(
      deTres(),
      seguir,
      { tipo: 'apagar', servidor: 's2' },
      { tipo: 'entregar', mensaje: 's1-s2-1' },
    );
    expect(sucesos).toMatchObject([{ tipo: 'no-hay-nadie' }]);
    expect(estado.red.mensajes.map(({ id }) => id)).toEqual(['s1-s3-1']);
  });
});

describe('adelantar un reloj', () => {
  it('hace que un seguidor se presente y que el líder mande su latido', () => {
    const presentado = hacer(deTres(), seguir, { tipo: 'adelantar', servidor: 's3' });
    expect(contado(presentado)).toBe(
      'El reloj de S3 se adelanta y le vence el plazo. Pasa al mandato 2 y se vota a sí mismo. Pide el voto a S1 y S2.',
    );
    expect(el(presentado.estado, 's3')).toMatchObject({ papel: 'candidato', plazos: 2 });
    const latido = hacer(deTres(), { tipo: 'adelantar', servidor: 's1' });
    expect(contado(latido)).toBe('El reloj de S1 se adelanta. S1 manda su latido a S2 y S3.');
    expect(el(latido.estado, 's1').vence).toBe(75);
  });
});

describe('sin reloj, mensaje a mensaje', () => {
  const partida = configuracion({
    grano: 'mensaje',
    servidores: [seguidor('s1'), seguidor('s2'), seguidor('s3')],
  });

  it('se puede elegir cuál llega antes, y se acaba cuando no quedan', () => {
    const inicio = hacer(partida, { tipo: 'adelantar', servidor: 's1' }).estado;
    expect(motorDeRaft.alternativas?.(inicio)).toEqual([
      { tipo: 'entregar', mensaje: 's1-s2-1' },
      { tipo: 'entregar', mensaje: 's1-s3-1' },
    ]);
    const { estado } = hacer(
      inicio,
      { tipo: 'entregar', mensaje: 's1-s3-1' },
      { tipo: 'entregar', mensaje: 's3-s1-1' },
      { tipo: 'entregar', mensaje: 's1-s2-1' },
      { tipo: 'entregar', mensaje: 's2-s1-1' },
    );
    expect(el(estado, 's1').papel).toBe('lider');
    expect(motorDeRaft.siguiente(estado)).toBeNull();
    expect(motorDeRaft.reloj?.describir(motorDeRaft.reloj.momento(estado))).toBe('sin reloj');
  });

  it('no hay plazos que correr ni que retrasar', () => {
    const inicio = hacer(partida, { tipo: 'adelantar', servidor: 's1' }).estado;
    const texto = 'En esta escena no hay reloj, y nada ocurre por sí solo.';
    expect(contado(hacer(inicio, seguir))).toBe(texto);
    expect(contado(hacer(inicio, { tipo: 'retrasar', mensaje: 's1-s2-1', ms: 5 }))).toBe(texto);
  });

  it('lo que va a una máquina apagada se pierde nada más salir', () => {
    const latido = hacer(partida, { tipo: 'apagar', servidor: 's2' }, { tipo: 'adelantar', servidor: 's1' });
    expect(latido.estado.red.mensajes.map(({ id }) => id)).toEqual(['s1-s3-1']);
    expect(contado(latido)).toContain('A S2 no le llega, porque está apagado. S1 no puede saberlo.');
  });

  it('tampoco le llega la respuesta a quien se ha apagado mientras tanto', () => {
    const { estado } = hacer(
      partida,
      { tipo: 'adelantar', servidor: 's1' },
      { tipo: 'apagar', servidor: 's1' },
    );
    const llega = hacer(estado, { tipo: 'entregar', mensaje: 's1-s2-1' });
    expect(contado(llega)).toMatch(/ A S1 no le llega (el voto|la respuesta), porque está apagado\.$/u);
    expect(llega.estado.red.mensajes.map(({ id }) => id)).toEqual(['s1-s3-1']);
  });
});

describe('sin reloj, por rondas', () => {
  const nuevos = configuracion({
    grano: 'ronda',
    servidores: [seguidor('s1', 0, []), seguidor('s2', 0, []), seguidor('s3', 0, [])],
    confirmadas: 0,
  });

  it('una votación entera es un paso', () => {
    const votada = hacer(nuevos, { tipo: 'convocar', servidor: 's1', alcanza: ['s2'] });
    expect(contado(votada)).toBe(
      'S1 se presenta para el mandato 1. Le vota S2. S3 no se entera. Contando el suyo tiene 2 votos y es el nuevo líder.',
    );
    expect(votada.estado.red.mensajes).toEqual([]);
    expect(el(votada.estado, 's3').mandato).toBe(0);
  });

  it('insiste mientras lo que le falte sea mandato', () => {
    const { estado } = hacer(
      nuevos,
      { tipo: 'convocar', servidor: 's1', alcanza: ['s2'] },
      { tipo: 'convocar', servidor: 's2', alcanza: ['s1'] },
      { tipo: 'convocar', servidor: 's1', alcanza: ['s2'] },
    );
    expect(el(estado, 's1')).toMatchObject({ mandato: 3, papel: 'lider' });
    const tercero = hacer(estado, { tipo: 'convocar', servidor: 's3', alcanza: ['s2'] });
    expect(tercero.sucesos).toMatchObject([{ tipo: 'eleccion', mandato: 4, intentos: 2, gana: true }]);
    expect(contado(tercero)).toContain(
      'S3 se presenta 2 veces, hasta pasar del mandato de todos los que le oyen: llega al 4.',
    );
  });

  it('un líder viejo al que nadie rechaza se entera por la respuesta, y no lo vuelve a intentar', () => {
    const viejo = (registro: readonly number[]): Recorrido =>
      hacer(
        deTres({
          grano: 'ronda',
          quitadas: ['rechazar-al-lider-viejo'],
          servidores: [lider('s1', 1, [1, 1]), seguidor('s2', 2, registro), lider('s3', 2, [1])],
        }),
        { tipo: 'copiar', de: 's1', a: 's2' },
      );
    const loGuarda = viejo([1, 1]);
    expect(contado(loGuarda)).toMatch(
      /S1 ve en la respuesta que S2 va por el mandato 2, y deja de ser líder\.$/u,
    );
    expect(motorDeRaft.narrar(loGuarda.sucesos[0] ?? { tipo: 'silencio' }).piezas).toContain('s1');
    const noCasa = contado(viejo([]));
    expect(noCasa).toContain('S2 lo rechaza: no tiene nada en la posición 2.');
    expect(noCasa).toMatch(/S1 ve en la respuesta que S2 va por el mandato 2, y deja de ser líder\.$/u);
    expect(noCasa).not.toContain('probará');
  });

  it('un candidato que pierde retira su candidatura al votar a otro o al ver al líder', () => {
    const dosPiden = hacer(
      deTres({ grano: 'ronda', servidores: [seguidor('s1'), seguidor('s2'), seguidor('s3')] }),
      { tipo: 'convocar', servidor: 's2', alcanza: [] },
      { tipo: 'convocar', servidor: 's1', alcanza: ['s3'] },
      { tipo: 'convocar', servidor: 's3', alcanza: ['s1', 's2'] },
    );
    expect(el(dosPiden.estado, 's2').papel).toBe('seguidor');
    expect(contado(dosPiden)).toMatch(/S1 deja de ser líder\. S2 retira su candidatura\.$/u);
    expect(motorDeRaft.narrar(dosPiden.sucesos[0] ?? { tipo: 'silencio' }).piezas).toEqual(
      expect.arrayContaining(['s1', 's2', 's3']),
    );
    const otraVez = hacer(
      deTres({ grano: 'ronda', servidores: [seguidor('s1'), seguidor('s2'), seguidor('s3')] }),
      { tipo: 'convocar', servidor: 's2', alcanza: [] },
      { tipo: 'convocar', servidor: 's1', alcanza: ['s3'] },
      { tipo: 'copiar', de: 's1', a: 's2' },
    );
    expect(contado(otraVez)).toContain('S2 ve que el mandato 2 ya tiene líder, y retira su candidatura.');
  });

  it('con dos líderes en el mismo mandato, el que recibe algo del otro deja de serlo y se dice', () => {
    const dos = (grano: 'ronda' | 'mensaje'): ConfiguracionDeRaft =>
      deTres({
        grano,
        quitadas: ['esperar-a-la-mayoria'],
        servidores: [lider('s1', 2, [1]), seguidor('s2', 2, [1]), lider('s3', 2, [1])],
      });
    const ve = 'S3 ve que no es el único líder del mandato 2, y deja de serlo.';
    const ronda = hacer(dos('ronda'), { tipo: 'copiar', de: 's1', a: 's3' });
    expect(contado(ronda)).toBe(
      `S1 manda un latido a S3. ${ve} Los dos registros coinciden hasta la posición 1.`,
    );
    const mensaje = hacer(
      dos('mensaje'),
      { tipo: 'adelantar', servidor: 's1' },
      { tipo: 'entregar', mensaje: 's1-s3-1' },
    );
    expect(contado(mensaje)).toContain(ve);
    expect([ronda, mensaje].map(({ estado }) => el(estado, 's3').papel)).toEqual(['seguidor', 'seguidor']);
  });

  it('no insiste si le falta gente o si le falta registro', () => {
    const solo = hacer(nuevos, { tipo: 'convocar', servidor: 's1', alcanza: [] });
    expect(solo.sucesos).toMatchObject([{ intentos: 1, gana: false, callan: ['s2', 's3'], necesita: 2 }]);
    const { estado } = hacer(
      nuevos,
      { tipo: 'convocar', servidor: 's1', alcanza: ['s2'] },
      { tipo: 'pedir', servidor: 's1' },
      { tipo: 'copiar', de: 's1', a: 's2' },
    );
    const atrasado = hacer(estado, { tipo: 'convocar', servidor: 's3', alcanza: ['s1', 's2'] });
    expect(atrasado.sucesos).toMatchObject([
      {
        intentos: 2,
        gana: false,
        votan: [],
        niegan: [
          { de: 's1', motivo: 'registro-atrasado' },
          { de: 's2', motivo: 'registro-atrasado' },
        ],
        depuestos: ['s1'],
      },
    ]);
    expect(contado(atrasado)).toContain('S1 deja de ser líder.');
  });

  it('copiar lleva lo que falta, y el líder y el seguidor aprenden algo cada vez', () => {
    const { estado } = hacer(
      nuevos,
      { tipo: 'convocar', servidor: 's1', alcanza: ['s2', 's3'] },
      { tipo: 'pedir', servidor: 's1' },
    );
    const copiada = hacer(estado, { tipo: 'copiar', de: 's1', a: 's2' });
    expect(contado(copiada)).toBe(
      'S1 manda a S2 la entrada A. S2 apunta A en su registro. S1 da por confirmada A y contesta al cliente.',
    );
    const latido = hacer(copiada.estado, { tipo: 'copiar', de: 's1', a: 's2' });
    expect(contado(latido)).toBe(
      'S1 manda un latido a S2. Los dos registros coinciden hasta la posición 1. S2 se entera de que A está confirmada y la aplica.',
    );
  });

  it('un líder viejo se entera al copiar', () => {
    const { estado } = hacer(
      nuevos,
      { tipo: 'convocar', servidor: 's1', alcanza: ['s2'] },
      { tipo: 'convocar', servidor: 's3', alcanza: ['s2'] },
    );
    const viejo = hacer(estado, { tipo: 'copiar', de: 's1', a: 's2' });
    expect(contado(viejo)).toBe(
      'S1 manda un latido a S2. S2 lo rechaza, porque ya va por el mandato 2. S1 deja de ser líder.',
    );
    const nuevo = hacer(estado, { tipo: 'copiar', de: 's3', a: 's1' });
    expect(contado(nuevo)).toContain('S1 ve el mandato 2 y deja de ser líder.');
  });

  it('lo que no se puede hacer se explica', () => {
    const { estado } = hacer(
      nuevos,
      { tipo: 'convocar', servidor: 's1', alcanza: ['s2'] },
      { tipo: 'cortar', uno: 's1', otro: 's3' },
    );
    const casos: readonly (readonly [AccionDeRaft, string])[] = [
      [{ tipo: 'convocar', servidor: 's1', alcanza: ['s2'] }, 'S1 ya se tiene por líder y no se presenta.'],
      [{ tipo: 'copiar', de: 's2', a: 's1' }, 'S2 no es el líder, y solo el líder apunta órdenes nuevas.'],
      [{ tipo: 'copiar', de: 's1', a: 's1' }, 'S1 no puede mandarse mensajes a sí mismo.'],
      [
        { tipo: 'copiar', de: 's1', a: 's3' },
        'No se puede llegar a S3: está apagado o tiene el cable cortado.',
      ],
    ];
    for (const [accion, texto] of casos) {
      const resultado = hacer(estado, accion);
      expect(resultado.estado).toBe(estado);
      expect(contado(resultado)).toBe(texto);
    }
  });

  it('adelantar un reloj convoca a todos los que alcanza', () => {
    const { sucesos } = hacer(nuevos, { tipo: 'adelantar', servidor: 's2' });
    expect(sucesos).toMatchObject([{ tipo: 'eleccion', votan: ['s1', 's3'], gana: true }]);
  });

  it('con alcance justo se ofrece cada mayoría posible, y con todos, una sola votación', () => {
    const convocatorias = (alcance: 'justos' | 'todos'): readonly unknown[] =>
      motorDeRaft.alternativas?.(iniciar({ ...nuevos, alcance })) ?? [];
    expect(convocatorias('todos')).toHaveLength(3);
    expect(convocatorias('justos')).toEqual(
      [
        ['s1', 's2'],
        ['s1', 's3'],
        ['s2', 's1'],
        ['s2', 's3'],
        ['s3', 's1'],
        ['s3', 's2'],
      ].map(([servidor, a]) => ({ tipo: 'convocar', servidor, alcanza: [a] })),
    );
  });

  it('los topes ponen fin a la escena', () => {
    let estado = iniciar({ ...nuevos, topes: { mandato: 1, ordenes: 1, reinicios: 0 } });
    const hechas: string[] = [];
    for (
      let accion = motorDeRaft.siguiente(estado);
      accion !== null;
      accion = motorDeRaft.siguiente(estado)
    ) {
      hechas.push(accion.tipo);
      ({ estado } = motorDeRaft.reducir(estado, accion));
    }
    expect(hechas).toEqual(['convocar', 'pedir', 'copiar', 'copiar', 'copiar']);
    expect(estado.servidores.map(({ letrero }) => leer(letrero))).toEqual(['A', 'A', 'A']);
  });

  it('se salta lo previsto que ya no se puede hacer', () => {
    const { estado } = hacer({
      ...nuevos,
      guion: [
        { en: 0, accion: { tipo: 'pedir', servidor: 's2' } },
        { en: 0, accion: { tipo: 'convocar', servidor: 's1', alcanza: ['s2'] } },
        { en: 0, accion: { tipo: 'pedir', servidor: 's1' } },
      ],
    });
    const despues = motorDeRaft.reducir(estado, { tipo: 'convocar', servidor: 's1', alcanza: ['s2'] }).estado;
    expect(despues.guion).toEqual([{ en: 0, accion: { tipo: 'pedir', servidor: 's1' } }]);
    expect(motorDeRaft.siguiente(despues)).toEqual({ tipo: 'pedir', servidor: 's1' });
  });
});

describe('las cinco garantías', () => {
  const sano = iniciar(deTres());

  it('se cumplen al empezar cualquier escena', () => {
    for (const { configuracion: suya, preparacion = [] } of escenariosDeRaft) {
      expect(rotas(hacer(suya, ...preparacion).estado)).toEqual([]);
    }
  });

  it('notan cada estado estropeado', () => {
    const [s1, s2, s3] = sano.servidores;
    if (s1 === undefined || s2 === undefined || s3 === undefined) throw new Error('Faltan servidores');
    const { historia } = sano;
    const dosLideres: EstadoDeRaft['historia']['lideres'] = [{ mandato: 1, quienes: ['s1', 's2'] }];
    expect(rotas({ ...sano, historia: { ...historia, lideres: dosLideres } })).toEqual([UN_LIDER]);
    expect(rotas({ ...sano, historia: { ...historia, borro: 's1' } })).toEqual([SOLO_ANADE]);
    const distinta = { ...s2, registro: [{ mandato: 1, orden: 9 }] };
    expect(rotas({ ...sano, servidores: [s1, distinta, s3] })).toEqual([COINCIDEN]);
    const sinNada: Servidor = { ...s2, papel: 'lider', mandato: 2, registro: [] };
    expect(rotas({ ...sano, servidores: [s1, sinNada, s3] })).toEqual([COMPLETO]);
    const choques: EstadoDeRaft['historia']['choques'] = [{ servidor: 's2', posicion: 1, orden: 4 }];
    expect(rotas({ ...sano, historia: { ...historia, choques } })).toEqual([IGUALES]);
  });

  it('dos registros distintos pueden convivir si no comparten mandato en ninguna posición', () => {
    const estado = iniciar(
      deTres({ servidores: [lider('s1', 3, [1, 3]), seguidor('s2', 3, [1, 2, 2]), seguidor('s3', 3, [1])] }),
    );
    expect(rotas(estado)).toEqual([]);
  });
});

describe('quitar una regla', () => {
  const busqueda = (quitadas: Parameters<typeof comienzoSin>[0], maximo = 10_000) =>
    caminoMasCorto(
      motorDeRaft,
      {
        id: 'busqueda',
        titulo: '',
        invitacion: '',
        configuracion: comienzoSin(quitadas),
        horizonte: 20,
        fotogramas: [0],
      },
      (estado) => rotas(estado).length > 0,
      { claveDe, maximo },
    );

  it.each(REGLAS)(
    'sin «%s» se encuentra una historia que rompe alguna garantía',
    { timeout: 60_000 },
    (regla) => {
      const encontrada = busqueda([regla]);
      expect(encontrada.clase).toBe('encontrado');
    },
  );

  it('con todas, se mira todo lo posible y no la hay', { timeout: 120_000 }, () => {
    expect(busqueda([]).clase).toBe('no-existe');
  });

  it('la escena cuenta la más corta', () => {
    const encontrada = busqueda(['votar-al-que-esta-al-dia']);
    const escena = escenariosDeRaft.find(({ id }) => id === 'quitar-una-regla');
    if (encontrada.clase !== 'encontrado') throw new Error('No se ha encontrado');
    if (escena === undefined) throw new Error('Falta la escena');
    expect(encontrada.historia.camino).toHaveLength(3);
    const acciones = escena.configuracion.guion.map(({ accion }) => accion);
    const trasCada = acciones.map(
      (_, orden) => hacer(escena.configuracion, ...acciones.slice(0, orden + 1)).estado,
    );
    expect(trasCada.map(rotas)).toEqual([[], [], [COMPLETO], [COMPLETO], [COMPLETO, IGUALES]]);
  });
});

describe('un líder con el registro vacío', () => {
  it('no tiene nada que comparar con lo que le contestan', () => {
    const servidores = [lider('s1', 1, []), seguidor('s2', 1, []), seguidor('s3', 1, [])];
    const contestado = hacer(
      deTres({ grano: 'mensaje', servidores, confirmadas: 0 }),
      { tipo: 'adelantar', servidor: 's1' },
      { tipo: 'entregar', mensaje: 's1-s2-1' },
      // Una orden mientras la respuesta va de camino: ahora ya tiene algo, pero la respuesta es de antes.
      { tipo: 'pedir', servidor: 's1' },
      { tipo: 'entregar', mensaje: 's2-s1-1' },
    );
    expect(contado(contestado)).toBe(
      'S1 recibe la respuesta de S2. Cuando le escribió, S1 no tenía nada en su registro, así que no hay nada que comparar.',
    );
  });
});
