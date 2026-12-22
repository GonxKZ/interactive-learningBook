import { describe, expect, it } from 'vitest';
import { enRenglones } from '../_pruebas/pieza.ts';
import { deTres, hacer, lider, seguidor, seguirHasta } from './_pruebas/apoyo.ts';
import type { AccionDeRaft } from './acciones.ts';
import { iniciar } from './estado.ts';
import type { EstadoDeRaft } from './estado.ts';
import { motorDeRaft } from './motor.ts';
import type { Carga } from './reglas.ts';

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
      Ha pedido el voto a los demás y espera a tener la mayoría.
      # Votos: 1 de 2 |  | norma
      + s2-disco
      + s2-letrero
      + s2-plazo
      -> espera s1: Todavía no tiene su voto.
      -> espera s3: Todavía no tiene su voto."
    `);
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
      Lo que S1 sabe de S2: iguales hasta la 0, probará con la 2
      Si S2 rechaza lo que le manda, probará con una posición menos.
      -> controla s2: Decide qué le manda S1 la próxima vez."
    `);
    expect(ver(hecho, 's1-cuenta-s2')).toMatchInlineSnapshot(`
      "s1-cuenta-s2, dentro de s1
      norma | raft | nextIndex, matchIndex | sin término
      Lo que S1 sabe de S2: iguales hasta la 1, probará con la 2
      S2 tiene todo el registro de S1.
      -> controla s2: Decide qué le manda S1 la próxima vez."
    `);
  });
});

describe('los mensajes', () => {
  it('un latido, su respuesta y el cable por el que van', () => {
    const conLatido = hacer(reposo, seguir).estado;
    expect(ver(conLatido, 'mensaje-s1-s2-1')).toMatchInlineSnapshot(`
      "mensaje-s1-s2-1, dentro de cable-s1-s2
      norma | raft | AppendEntries | sin término
      Mensaje 1 de S1 a S2: el latido, mandato 1
      No lleva ninguna entrada: solo dice que el líder sigue ahí. Va detrás de la posición 1, que en el líder es del mandato 1.
      # Salió: 0 ms |  | ilustracion
      # Llegará: 8 ms |  | ilustracion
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
      # Llegará: 6 ms |  | ilustracion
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
      # Llegará: 5 ms |  | ilustracion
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
      # Llegará: 11 ms |  | ilustracion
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
      # Llegará: 15 ms |  | ilustracion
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
      Lleva B. Va detrás de la posición 1, que en el líder es del mandato 1.
      # Salió: 0 ms |  | ilustracion
      # Llegará: 9 ms |  | ilustracion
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
      Dice que no: va por el mandato 1 y no le casa la posición 1.
      # Salió: 8 ms |  | ilustracion
      # Llegará: 13 ms |  | ilustracion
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
      Los clientes: 0 órdenes, 0 confirmadas
      Todavía no les han dicho que ninguna de sus órdenes esté confirmada."
    `);
    expect(ver(reposo, 'cliente')).toMatchInlineSnapshot(`
      "cliente, dentro de nada
      norma | raft | clients | sin término
      Los clientes: 1 orden, 1 confirmada
      Les han dicho que A está confirmada: pase lo que pase, ya no se puede perder."
    `);
    const { estado } = hacer(reposo, { tipo: 'pedir', servidor: 's1' });
    const dos = seguirHasta(estado, (recorrido) => recorrido.estado.historia.confirmadas.length === 2).estado;
    expect(ver(dos, 'cliente')).toMatchInlineSnapshot(`
      "cliente, dentro de nada
      norma | raft | clients | sin término
      Los clientes: 2 órdenes, 2 confirmadas
      Les han dicho que A y B están confirmadas: pase lo que pase, ya no se puede perder."
    `);
  });
});
