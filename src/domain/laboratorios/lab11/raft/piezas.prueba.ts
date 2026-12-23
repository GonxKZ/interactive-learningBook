import { describe, expect, it } from 'vitest';
import { enRenglones } from '../_pruebas/pieza.ts';
import { configuracion, contado, deTres, el, hacer, lider, seguidor, seguirHasta } from './_pruebas/apoyo.ts';
import type { AccionDeRaft } from './acciones.ts';
import { comienzoSin } from './escenarios.ts';
import { iniciar } from './estado.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft } from './estado.ts';
import { motorDeRaft } from './motor.ts';
import type { Carga, Regla } from './reglas.ts';

const seguir: AccionDeRaft = { tipo: 'seguir' };

const ver = (estado: EstadoDeRaft, id: string): string => enRenglones(motorDeRaft.examinar(estado, id));

/** El primer mensaje en vuelo que cumpla algo, visto como pieza. */
function verMensaje(estado: EstadoDeRaft, cumple: (carga: Carga) => boolean): string {
  const mensaje = estado.red.mensajes.find(({ carga }) => cumple(carga));
  if (mensaje === undefined) throw new Error('No hay ningún mensaje así');
  return ver(estado, `mensaje-${mensaje.id}`);
}

/** Sigue hasta que haya en vuelo un mensaje que cumpla algo. */
const hastaQueViaje = (estado: EstadoDeRaft, cumple: (carga: Carga) => boolean): EstadoDeRaft =>
  seguirHasta(estado, (recorrido) => recorrido.estado.red.mensajes.some(({ carga }) => cumple(carga))).estado;

const reposo = iniciar(deTres());

describe('lo que se puede señalar', () => {
  it('los servidores, los cables que los unen y los clientes', () => {
    expect(motorDeRaft.piezas(reposo)).toEqual([
      's1',
      's2',
      's3',
      'cable-s1-s2',
      'cable-s1-s3',
      'cable-s2-s3',
      'cliente',
    ]);
  });

  it('lo que no hay no contesta', () => {
    const nadie = [
      's4',
      's9',
      's1-entrada-0',
      's1-entrada-2',
      's1-cuenta-s1',
      's2-cuenta-s1',
      's1-otra',
      'cable-s1-s4',
      'cable-s2-s1',
      'mensaje-s1-s2-1',
      'otra',
      'xs1',
      's1-disco-x',
    ];
    expect(nadie.filter((id) => motorDeRaft.examinar(reposo, id) !== null)).toEqual([]);
  });
});

describe('un servidor', () => {
  it('que manda', () => {
    expect(ver(reposo, 's1')).toMatchInlineSnapshot(`
      "s1, dentro de nada
      norma | raft | server | eleccion-de-lider
      S1: líder, mandato 1
      Apunta las órdenes de los clientes y se encarga de que los demás copien su registro.
      + s1-disco
      + s1-letrero
      + s1-plazo
      + s1-cuenta-s2
      + s1-cuenta-s3"
    `);
    expect(ver(reposo, 's1-letrero')).toMatchInlineSnapshot(`
      "s1-letrero, dentro de s1
      ilustracion | raft | state machine | sin término
      Letrero de S1: A
      Cada orden confirmada enciende una letra más. Todos los letreros tienen que decir lo mismo, aunque unos vayan por detrás de otros."
    `);
    expect(ver(reposo, 's1-plazo')).toMatchInlineSnapshot(`
      "s1-plazo, dentro de s1
      norma | raft | heartbeat interval | eleccion-de-lider
      Próximo latido de S1: vence en el ms 0
      Cuando venza, mandará otro latido para que nadie se presente.
      # Le quedan: 0 ms |  | ilustracion"
    `);
  });

  it('que obedece', () => {
    expect(ver(reposo, 's2')).toMatchInlineSnapshot(`
      "s2, dentro de nada
      norma | raft | server | eleccion-de-lider
      S2: seguidor, mandato 1
      Contesta a lo que le piden. Si pasa demasiado tiempo sin noticias de un líder, se presenta.
      + s2-disco
      + s2-letrero
      + s2-plazo"
    `);
    expect(ver(reposo, 's2-plazo')).toMatchInlineSnapshot(`
      "s2-plazo, dentro de s2
      norma | raft | election timeout | eleccion-de-lider
      Plazo de S2: vence en el ms 278
      Si vence sin que llegue un latido o dé su voto a alguien, se presentará. Cada vez que empieza de nuevo, su duración se sortea.
      # Le quedan: 278 ms |  | ilustracion"
    `);
    expect(ver(reposo, 's2-letrero')).toMatchInlineSnapshot(`
      "s2-letrero, dentro de s2
      ilustracion | raft | state machine | sin término
      Letrero de S2: A
      Cada orden confirmada enciende una letra más. Todos los letreros tienen que decir lo mismo, aunque unos vayan por detrás de otros."
    `);
  });

  it('que se presenta', () => {
    const { estado } = hacer(
      reposo,
      { tipo: 'apagar', servidor: 's1' },
      { tipo: 'adelantar', servidor: 's2' },
    );
    expect(ver(estado, 's2')).toMatchInlineSnapshot(`
      "s2, dentro de nada
      norma | raft | server | eleccion-de-lider
      S2: candidato, mandato 2
      Ha pedido el voto a los demás y espera a tener los que hacen falta.
      # Votos: 1 de 2 |  | norma
      + s2-disco
      + s2-letrero
      + s2-plazo
      -> espera s1: Todavía no tiene su voto.
      -> espera s3: Todavía no tiene su voto."
    `);
  });

  it('con todos los plazos iguales no hay sorteo', () => {
    const iguales = iniciar(deTres({ plazo: { minimo: 150, maximo: 150 } }));
    expect(ver(iguales, 's2-plazo')).toContain('Cada vez que empieza de nuevo dura lo mismo: 150 ms.');
  });

  it('apagado', () => {
    const { estado } = hacer(reposo, { tipo: 'apagar', servidor: 's2' });
    expect(ver(estado, 's2')).toMatchInlineSnapshot(`
      "s2, dentro de nada
      norma | raft | server | eleccion-de-lider
      S2: apagado
      No recibe ni manda nada. Al encenderse solo sabrá lo que haya en su disco.
      + s2-disco"
    `);
    expect([ver(estado, 's2-letrero'), ver(estado, 's2-plazo')]).toEqual(['no existe', 'no existe']);
    expect(ver(estado, 's2-disco')).toContain('Disco de S2: mandato 1, 1 entrada');
    expect(ver(estado, 's2-entrada-1')).toContain('No sabe si está confirmada');
  });

  it('sin reloj no tiene plazo', () => {
    const estado = iniciar(deTres({ grano: 'mensaje' }));
    expect(ver(estado, 's1-plazo')).toBe('no existe');
    expect(motorDeRaft.examinar(estado, 's1')?.partes).not.toContain('s1-plazo');
  });

  it('con un plazo que ya ha pasado no le quedan milisegundos negativos', () => {
    const [primero, ...otros] = reposo.servidores;
    if (primero === undefined) throw new Error('No hay servidores');
    const tarde: EstadoDeRaft = { ...reposo, ahora: 900, servidores: [{ ...primero, vence: 700 }, ...otros] };
    expect(ver(tarde, 's1-plazo')).toContain('# Le quedan: 0 ms |');
  });
});

describe('su disco', () => {
  it('guarda el mandato, el voto y el registro', () => {
    expect(ver(reposo, 's1-disco')).toMatchInlineSnapshot(`
      "s1-disco, dentro de s1
      norma | raft | persistent state | registro-replicado
      Disco de S1: mandato 1, 1 entrada
      Aquí escribe el mandato, su voto y el registro antes de contestar a nadie. Es lo único que conserva si se apaga.
      + s1-voto
      + s1-entrada-1"
    `);
  });

  it('un voto sin usar, uno a sí mismo y uno a otro', () => {
    const { estado } = hacer(reposo, { tipo: 'adelantar', servidor: 's2' });
    const conVoto = seguirHasta(estado, (recorrido) =>
      recorrido.estado.servidores.some(({ id, voto }) => id === 's3' && voto === 's2'),
    ).estado;
    expect(ver(reposo, 's3-voto')).toMatchInlineSnapshot(`
      "s3-voto, dentro de s3-disco
      norma | raft | votedFor | mandato
      Voto de S3: sin usar
      En el mandato 1 todavía no ha votado a nadie."
    `);
    expect(ver(conVoto, 's2-voto')).toMatchInlineSnapshot(`
      "s2-voto, dentro de s2-disco
      norma | raft | votedFor | mandato
      Voto de S2: S2
      Es su voto del mandato 2. No puede votar a otro hasta que empiece el siguiente."
    `);
    expect(ver(conVoto, 's3-voto')).toMatchInlineSnapshot(`
      "s3-voto, dentro de s3-disco
      norma | raft | votedFor | mandato
      Voto de S3: S2
      Es su voto del mandato 2. No puede votar a otro hasta que empiece el siguiente.
      -> apunta s2: Votó a S2."
    `);
  });

  it('una entrada confirmada, una sin confirmar y una que solo tiene el líder', () => {
    const { estado } = hacer(reposo, { tipo: 'pedir', servidor: 's1' });
    expect(ver(estado, 's1-entrada-1')).toMatchInlineSnapshot(`
      "s1-entrada-1, dentro de s1-disco
      norma | raft | log entry | registro-replicado
      Posición 1 del registro de S1: A, mandato 1
      Sabe que está confirmada, y ya la ha aplicado.
      # La tienen: 3 de 3 |  | norma
      # Confirmada: sí |  | norma
      -> equivale s2-entrada-1: S2 tiene la misma.
      -> equivale s3-entrada-1: S3 tiene la misma.
      -> precede s1-entrada-2: Se aplica antes que la siguiente."
    `);
    expect(ver(estado, 's2-entrada-1')).toMatchInlineSnapshot(`
      "s2-entrada-1, dentro de s2-disco
      norma | raft | log entry | registro-replicado
      Posición 1 del registro de S2: A, mandato 1
      Sabe que está confirmada, y ya la ha aplicado.
      # La tienen: 3 de 3 |  | norma
      # Confirmada: sí |  | norma
      -> equivale s1-entrada-1: S1 tiene la misma.
      -> equivale s3-entrada-1: S3 tiene la misma."
    `);
    expect(ver(estado, 's1-entrada-2')).toMatchInlineSnapshot(`
      "s1-entrada-2, dentro de s1-disco
      norma | raft | log entry | registro-replicado
      Posición 2 del registro de S1: B, mandato 1
      No sabe si está confirmada, así que todavía no la aplica.
      # La tienen: 1 de 3 |  | norma
      # Confirmada: no lo sabe |  | norma"
    `);
  });
});

describe('con reglas quitadas', () => {
  const sin = (...quitadas: readonly Regla[]): EstadoDeRaft => iniciar(deTres({ quitadas }));

  it('el disco solo promete lo que se guarda', () => {
    const guarda = (...quitadas: readonly Regla[]): string =>
      motorDeRaft.examinar(sin(...quitadas), 's1-disco')?.explicacion ?? '';
    expect([
      guarda('guardar-el-voto'),
      guarda('guardar-el-registro'),
      guarda('guardar-el-voto', 'guardar-el-registro'),
    ]).toMatchInlineSnapshot(`
      [
        "Aquí escribe el registro antes de contestar a nadie. Falta la regla de guardar el mandato y el voto, y si se apaga los olvida.",
        "Aquí escribe el mandato y su voto antes de contestar a nadie. Falta la regla de guardar el registro, y si se apaga lo olvida.",
        "Tendría que escribir aquí el mandato, su voto y el registro antes de contestar a nadie. Faltan esas reglas, y si se apaga lo olvida todo.",
      ]
    `);
  });

  it('sin la regla de un voto por mandato, el voto no ata', () => {
    expect(ver(sin('un-voto-por-mandato'), 's1-voto')).toContain(
      'Falta la regla de votar una sola vez, así que todavía puede votar a otro.',
    );
  });

  it('sin esperar a la mayoría, se dice con cuántos votos gana', () => {
    const cinco = iniciar(configuracion({ quitadas: ['esperar-a-la-mayoria'] }));
    const { estado } = hacer(cinco, { tipo: 'adelantar', servidor: 's2' });
    expect(ver(estado, 's2')).toContain('# Votos: 1 de 2 |');
    const conTodas = hacer(configuracion(), { tipo: 'adelantar', servidor: 's2' }).estado;
    expect(ver(conTodas, 's2')).toContain('# Votos: 1 de 3 |');
  });
});

describe('una entrada', () => {
  const porRondas = (cambios: Partial<ConfiguracionDeRaft>): EstadoDeRaft =>
    iniciar(deTres({ grano: 'ronda', ...cambios }));

  it('de otro mandato no se confirma aunque la tenga la mayoría', () => {
    const heredada = {
      servidores: [lider('s1', 3, [1, 2]), seguidor('s2', 3, [1, 2]), seguidor('s3', 3, [1])],
    };
    const dice = 'La tiene la mayoría, pero es de un mandato anterior. S1 no puede darla por confirmada';
    expect(ver(porRondas(heredada), 's2-entrada-2')).toContain(dice);
    expect(ver(porRondas(heredada), 's1-entrada-2')).toContain(dice);
    const sinRegla = porRondas({ ...heredada, quitadas: ['contar-solo-lo-de-su-mandato'] });
    expect(ver(sinRegla, 's2-entrada-2')).toContain('No sabe si está confirmada');
    const sola = porRondas({
      servidores: [lider('s1', 3, [1, 2]), seguidor('s2', 3, [1]), seguidor('s3', 3, [1])],
    });
    expect(ver(sola, 's1-entrada-2')).toContain('No sabe si está confirmada');
    const { estado: confirmada } = hacer(
      porRondas(heredada),
      { tipo: 'pedir', servidor: 's1' },
      { tipo: 'copiar', de: 's1', a: 's2' },
    );
    expect(ver(confirmada, 's2-entrada-2')).toContain('No sabe si está confirmada');
  });

  it('escrita encima de otra que ya había aplicado', () => {
    const { estado } = hacer(
      comienzoSin(['votar-al-que-esta-al-dia']),
      { tipo: 'pedir', servidor: 's3' },
      { tipo: 'copiar', de: 's3', a: 's1' },
      { tipo: 'convocar', servidor: 's2', alcanza: ['s1'] },
      { tipo: 'pedir', servidor: 's2' },
      { tipo: 'copiar', de: 's2', a: 's3' },
    );
    expect(ver(estado, 's3-entrada-1')).toContain(
      'S3 ya había aplicado B en esta posición cuando le hicieron escribir C encima. Lo aplicado no se deshace, y su letrero sigue diciendo B.',
    );
    expect(ver(estado, 'cliente')).toMatchInlineSnapshot(`
      "cliente, dentro de nada
      norma | raft | clients | sin término
      Los clientes: 3 órdenes, 2 contestadas
      Les han dicho que B y C están confirmadas. En la posición 1 se han aplicado B y C, y solo puede quedar una."
    `);
    const { estado: borrada } = hacer(estado, { tipo: 'copiar', de: 's2', a: 's1' });
    expect(ver(borrada, 'cliente')).toContain('De B ya no queda nada en ningún registro.');
  });
});

describe('lo que el líder sabe de los demás', () => {
  it('antes y después de su primera respuesta', () => {
    const hecho = seguirHasta(reposo, ({ estado }) =>
      estado.servidores.some(({ cuentas }) =>
        cuentas.some(({ id, coincide }) => id === 's2' && coincide === 1),
      ),
    ).estado;
    expect(ver(reposo, 's1-cuenta-s2')).toMatchInlineSnapshot(`
      "s1-cuenta-s2, dentro de s1
      norma | raft | nextIndex, matchIndex | sin término
      Lo que S1 tiene apuntado de S2: nada confirmado, le mandará desde la 2
      S2 todavía no le ha confirmado nada. Si no le casa lo que le manda, S1 probará con una posición menos.
      -> controla s2: Decide qué le manda S1 la próxima vez."
    `);
    expect(ver(hecho, 's1-cuenta-s2')).toMatchInlineSnapshot(`
      "s1-cuenta-s2, dentro de s1
      norma | raft | nextIndex, matchIndex | sin término
      Lo que S1 tiene apuntado de S2: iguales hasta la 1, le mandará desde la 2
      S2 le ha confirmado que tiene todo el registro de S1.
      -> controla s2: Decide qué le manda S1 la próxima vez."
    `);
  });
});

describe('qué hará el líder si le rechazan lo que manda', () => {
  const { estado } = hacer(deTres({ grano: 'mensaje' }), { tipo: 'pedir', servidor: 's1' });

  it.each([
    [
      3,
      0,
      'S2 todavía no le ha confirmado nada. Si no le casa lo que le manda, S1 probará con una posición menos.',
    ],
    [1, 0, 'S2 todavía no le ha confirmado nada, y S1 le mandará el registro desde el principio.'],
    [3, 1, 'Si a S2 no le casa lo que le manda, S1 probará con una posición menos.'],
    [2, 1, 'Hasta la 1 ya se lo ha confirmado, y de ahí no retrocede. Le falta por confirmar desde la 2.'],
  ])('si le toca mandar desde la %i y le han confirmado %i', (siguiente, coincide, dice) => {
    const servidores = estado.servidores.map((servidor) => ({
      ...servidor,
      cuentas: servidor.cuentas.map((cuenta) =>
        cuenta.id === 's2' ? { ...cuenta, siguiente, coincide } : cuenta,
      ),
    }));
    expect(motorDeRaft.examinar({ ...estado, servidores }, 's1-cuenta-s2')?.explicacion).toBe(dice);
  });
});

describe('lo que el líder cree y ya no es verdad', () => {
  it('a quien vuelve con el disco vacío no le vuelve a mandar lo que ya le confirmó', () => {
    const { estado } = hacer(deTres({ grano: 'mensaje' }), { tipo: 'pedir', servidor: 's1' });
    const { estado: vacio } = hacer(
      estado,
      { tipo: 'entregar', mensaje: 's1-s2-1' },
      { tipo: 'entregar', mensaje: 's2-s1-1' },
      { tipo: 'reiniciar', servidor: 's2', disco: 'vacio' },
    );
    expect(ver(vacio, 's1-cuenta-s2')).toContain(
      'S2 se lo confirmó, pero ya no lo tiene. S1 no puede saberlo, y mientras siga mandando no se lo volverá a mandar.',
    );
    expect(ver(vacio, 'cliente')).toContain(
      'Les han dicho que A y B están confirmadas, y con todas las reglas y los discos en su sitio ya no se podrían perder.',
    );
    const rechaza = hacer(
      vacio,
      { tipo: 'adelantar', servidor: 's1' },
      { tipo: 'entregar', mensaje: 's1-s2-2' },
      { tipo: 'entregar', mensaje: 's2-s1-2' },
    );
    expect(contado(rechaza)).toBe(
      'S1 no hace caso del rechazo de S2, que ya le había dicho que tenía lo mismo que él hasta la posición 2.',
    );
    // Con otro líder se empieza la cuenta de cero, y entonces sí lo recupera.
    const { estado: otro } = hacer(
      rechaza.estado,
      { tipo: 'entregar', mensaje: 's1-s3-1' },
      { tipo: 'adelantar', servidor: 's3' },
      { tipo: 'entregar', mensaje: 's3-s2-1' },
      { tipo: 'entregar', mensaje: 's2-s3-1' },
      { tipo: 'adelantar', servidor: 's3' },
      { tipo: 'entregar', mensaje: 's3-s2-2' },
      { tipo: 'entregar', mensaje: 's2-s3-2' },
      { tipo: 'entregar', mensaje: 's3-s2-3' },
      { tipo: 'entregar', mensaje: 's2-s3-3' },
      { tipo: 'entregar', mensaje: 's3-s2-4' },
    );
    expect(el(otro, 's2').registro).toEqual(el(otro, 's3').registro);
  });
});

describe('los mensajes', () => {
  it('un latido, su respuesta y el cable por el que van', () => {
    const conLatido = hacer(reposo, seguir).estado;
    expect(ver(conLatido, 'mensaje-s1-s2-1')).toMatchInlineSnapshot(`
      "mensaje-s1-s2-1, dentro de cable-s1-s2
      norma | raft | AppendEntries | sin término
      Mensaje 1 de S1 a S2: el latido, mandato 1
      No lleva ninguna entrada: es para que se sepa que el líder sigue ahí. Va detrás de la posición 1, que en el líder es del mandato 1. Dice que está confirmado hasta la posición 1.
      # Salió: 0 ms |  | ilustracion
      # Tendría que llegar: 8 ms |  | ilustracion
      -> describe s1: Cuenta cómo estaba S1 cuando salió.
      -> apunta s2: Es su destino."
    `);
    expect(ver(conLatido, 'cable-s1-s2')).toMatchInlineSnapshot(`
      "cable-s1-s2, dentro de nada
      ilustracion | raft | sin inglés | sin término
      Cable entre S1 y S2: entero
      Lo que sale por él llega unos milisegundos después, y no siempre en el orden en que salió.
      + mensaje-s1-s2-1"
    `);
    expect(ver(conLatido, 'cable-s2-s3')).not.toContain('+ ');
    const conRespuesta = hacer(conLatido, { tipo: 'entregar', mensaje: 's1-s3-1' }).estado;
    expect(verMensaje(conRespuesta, ({ tipo }) => tipo === 'acuse')).toMatchInlineSnapshot(`
      "mensaje-s3-s1-1, dentro de cable-s1-s3
      norma | raft | AppendEntries reply | sin término
      Mensaje 1 de S3 a S1: la respuesta, mandato 1
      Dice que los dos registros son iguales hasta la posición 1.
      # Salió: 0 ms |  | ilustracion
      # Tendría que llegar: 6 ms |  | ilustracion
      -> describe s3: Cuenta cómo estaba S3 cuando salió.
      -> apunta s1: Es su destino."
    `);
  });

  it('un cable cortado', () => {
    const { estado } = hacer(reposo, { tipo: 'cortar', uno: 's1', otro: 's2' });
    expect(ver(estado, 'cable-s1-s2')).toMatchInlineSnapshot(`
      "cable-s1-s2, dentro de nada
      ilustracion | raft | sin inglés | sin término
      Cable entre S1 y S2: cortado
      Nada de lo que se mandan llega. Ninguno de los dos sabe si el otro está apagado o es el cable."
    `);
  });

  it('una petición de voto, un sí y un no', () => {
    const presentado = hacer(reposo, { tipo: 'adelantar', servidor: 's2' }).estado;
    expect(verMensaje(presentado, ({ tipo }) => tipo === 'pide-voto')).toMatchInlineSnapshot(`
      "mensaje-s2-s1-1, dentro de cable-s1-s2
      norma | raft | RequestVote | sin término
      Mensaje 1 de S2 a S1: la petición de voto, mandato 2
      Pide el voto para el mandato 2. Dice que su registro acaba en la posición 1, con una entrada del mandato 1.
      # Salió: 0 ms |  | ilustracion
      # Tendría que llegar: 5 ms |  | ilustracion
      -> describe s2: Cuenta cómo estaba S2 cuando salió.
      -> apunta s1: Es su destino."
    `);
    const conSi = hastaQueViaje(presentado, (carga) => carga.tipo === 'voto' && carga.concedido);
    expect(verMensaje(conSi, ({ tipo }) => tipo === 'voto')).toMatchInlineSnapshot(`
      "mensaje-s1-s2-2, dentro de cable-s1-s2
      norma | raft | RequestVote reply | sin término
      Mensaje 2 de S1 a S2: el voto, mandato 2
      Es un voto para el mandato 2.
      # Salió: 5 ms |  | ilustracion
      # Tendría que llegar: 11 ms |  | ilustracion
      -> describe s1: Cuenta cómo estaba S1 cuando salió.
      -> apunta s2: Es su destino."
    `);
    const viejo = iniciar(
      deTres({ servidores: [lider('s1', 1, [1, 1]), seguidor('s2'), seguidor('s3', 1, [1, 1])] }),
    );
    const sinRegistro = hacer(
      viejo,
      { tipo: 'apagar', servidor: 's1' },
      { tipo: 'adelantar', servidor: 's2' },
    );
    const conNo = hastaQueViaje(sinRegistro.estado, (carga) => carga.tipo === 'voto' && !carga.concedido);
    expect(verMensaje(conNo, ({ tipo }) => tipo === 'voto')).toMatchInlineSnapshot(`
      "mensaje-s3-s2-1, dentro de cable-s2-s3
      norma | raft | RequestVote reply | sin término
      Mensaje 1 de S3 a S2: la negativa, mandato 2
      Es un no. Quien contesta va por el mandato 2.
      # Salió: 10 ms |  | ilustracion
      # Tendría que llegar: 15 ms |  | ilustracion
      -> describe s3: Cuenta cómo estaba S3 cuando salió.
      -> apunta s2: Es su destino."
    `);
  });

  it('una petición de quien tiene el registro vacío', () => {
    const vacio = iniciar(
      deTres({
        servidores: [lider('s1', 1, []), seguidor('s2', 1, []), seguidor('s3', 1, [])],
        confirmadas: 0,
      }),
    );
    const { estado } = hacer(vacio, { tipo: 'adelantar', servidor: 's2' });
    expect(verMensaje(estado, ({ tipo }) => tipo === 'pide-voto')).toContain(
      'Pide el voto para el mandato 2. Dice que su registro está vacío.',
    );
  });

  it('unas entradas, un rechazo y unas entradas desde el principio', () => {
    const conOrden = hacer(reposo, { tipo: 'pedir', servidor: 's1' }).estado;
    const lleva = (carga: Carga): boolean => carga.tipo === 'entradas' && carga.entradas.length > 0;
    expect(verMensaje(hastaQueViaje(conOrden, lleva), lleva)).toMatchInlineSnapshot(`
      "mensaje-s1-s3-1, dentro de cable-s1-s3
      norma | raft | AppendEntries | sin término
      Mensaje 1 de S1 a S3: la entrada B, mandato 1
      Lleva B. Va detrás de la posición 1, que en el líder es del mandato 1. Dice que está confirmado hasta la posición 1.
      # Salió: 0 ms |  | ilustracion
      # Tendría que llegar: 9 ms |  | ilustracion
      -> describe s1: Cuenta cómo estaba S1 cuando salió.
      -> apunta s3: Es su destino."
    `);
    const atrasado = iniciar(deTres({ servidores: [lider('s1'), seguidor('s2', 1, []), seguidor('s3')] }));
    const noCasa = (carga: Carga): boolean => carga.tipo === 'acuse' && !carga.aceptadas;
    const conRechazo = hastaQueViaje(atrasado, noCasa);
    expect(verMensaje(conRechazo, noCasa)).toMatchInlineSnapshot(`
      "mensaje-s2-s1-1, dentro de cable-s1-s2
      norma | raft | AppendEntries reply | sin término
      Mensaje 1 de S2 a S1: el rechazo, mandato 1
      Es un no a lo que iba detrás de la posición 1. Quien contesta va por el mandato 1.
      # Salió: 8 ms |  | ilustracion
      # Tendría que llegar: 13 ms |  | ilustracion
      -> describe s2: Cuenta cómo estaba S2 cuando salió.
      -> apunta s1: Es su destino."
    `);
    expect(verMensaje(hastaQueViaje(conRechazo, lleva), lleva)).toContain(
      'Lleva A. Va desde el principio del registro.',
    );
  });

  it('sin reloj no dicen a qué hora salen', () => {
    const { estado } = hacer(iniciar(deTres({ grano: 'mensaje' })), { tipo: 'adelantar', servidor: 's2' });
    expect(verMensaje(estado, ({ tipo }) => tipo === 'pide-voto')).not.toContain('# ');
  });
});

describe('los clientes', () => {
  it('sin nada confirmado, con una orden y con varias', () => {
    const vacio = iniciar(
      deTres({
        servidores: [lider('s1', 1, []), seguidor('s2', 1, []), seguidor('s3', 1, [])],
        confirmadas: 0,
      }),
    );
    expect(ver(vacio, 'cliente')).toMatchInlineSnapshot(`
      "cliente, dentro de nada
      norma | raft | clients | sin término
      Los clientes: 0 órdenes, 0 contestadas
      Todavía no les han dicho que ninguna de sus órdenes esté confirmada."
    `);
    expect(ver(reposo, 'cliente')).toMatchInlineSnapshot(`
      "cliente, dentro de nada
      norma | raft | clients | sin término
      Los clientes: 1 orden, 1 contestada
      Les han dicho que A está confirmada: pase lo que pase, ya no se puede perder."
    `);
    const { estado } = hacer(reposo, { tipo: 'pedir', servidor: 's1' });
    const dos = seguirHasta(estado, (recorrido) => recorrido.estado.historia.confirmadas.length === 2).estado;
    expect(ver(dos, 'cliente')).toMatchInlineSnapshot(`
      "cliente, dentro de nada
      norma | raft | clients | sin término
      Los clientes: 2 órdenes, 2 contestadas
      Les han dicho que A y B están confirmadas: pase lo que pase, ya no se pueden perder."
    `);
  });
});
