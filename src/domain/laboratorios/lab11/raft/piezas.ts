/** Lo que se puede señalar en la mesa: servidores, discos, registros, letreros, plazos, cables y mensajes. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cableDe, cablesDe } from '../comun/red.ts';
import { cuantos, enumerar, numero } from '../comun/texto.ts';
import {
  buscarServidor,
  condicionesDe,
  continua,
  grupoDe,
  hayReloj,
  leer,
  letraDe,
  lideres,
  mayoria,
} from './estado.ts';
import type { EstadoDeRaft, MensajeDeRaft } from './estado.ts';
import { faltan } from './invariantes.ts';
import {
  idDeCable,
  idDeEntrada,
  idDeMensaje,
  letras,
  nombre,
  nombres,
  numeroDeMensaje,
  queEs,
} from './narracion.ts';
import { GRUPO, cuantosHacenFalta } from './reglas.ts';
import type { Carga, Cuenta, Entrada, IdServidor, Servidor } from './reglas.ts';

const PAPELES = { seguidor: 'seguidor', candidato: 'candidato', lider: 'líder' } as const;

const EXPLICA = {
  seguidor: 'Contesta a lo que le piden. Si pasa demasiado tiempo sin noticias de un líder, se presenta.',
  candidato: 'Ha pedido el voto a los demás y espera a tener los que hacen falta.',
  lider: 'Apunta las órdenes de los clientes y se encarga de que los demás copien su registro.',
} as const;

const idDeCuenta = (id: IdServidor, otro: IdServidor): string => `${id}-cuenta-${otro}`;

const quienesLaTienen = (estado: EstadoDeRaft, posicion: number, orden: number): readonly IdServidor[] =>
  estado.servidores.filter(({ registro }) => registro[posicion - 1]?.orden === orden).map(({ id }) => id);

function examinarServidor(estado: EstadoDeRaft, servidor: Servidor): PiezaViva {
  const { id, encendido, papel, mandato, cuentas, votos } = servidor;
  const relaciones: RelacionViva[] = [];
  if (papel === 'candidato') {
    for (const otro of grupoDe(estado)) {
      if (otro === id || votos.includes(otro)) continue;
      relaciones.push({ tipo: 'espera', hacia: otro, explicacion: 'Todavía no tiene su voto.' });
    }
  }
  return {
    id,
    padre: null,
    nombre: nombre(id),
    ingles: 'server',
    valor: encendido ? `${PAPELES[papel]}, mandato ${mandato}` : 'apagado',
    explicacion: encendido
      ? EXPLICA[papel]
      : 'No recibe ni manda nada. Al encenderse solo sabrá lo que haya en su disco.',
    categoria: 'norma',
    termino: 'eleccion-de-lider',
    capitulo: 'raft',
    cifras:
      papel === 'candidato'
        ? [
            {
              nombre: 'Votos',
              valor: `${votos.length} de ${cuantosHacenFalta(condicionesDe(estado))}`,
              categoria: 'norma',
            },
          ]
        : [],
    partes: [
      `${id}-disco`,
      ...(encendido ? [`${id}-letrero`] : []),
      ...(encendido && hayReloj(estado) ? [`${id}-plazo`] : []),
      ...cuentas.map((cuenta) => idDeCuenta(id, cuenta.id)),
    ],
    relaciones,
  };
}

/** Lo que promete el disco, según las reglas que haya puestas. */
function queGuarda({ escena: { quitadas } }: EstadoDeRaft): string {
  const sinVoto = quitadas.includes('guardar-el-voto');
  const sinRegistro = quitadas.includes('guardar-el-registro');
  if (sinVoto && sinRegistro) {
    return 'Tendría que escribir aquí el mandato, su voto y el registro antes de contestar a nadie. Faltan esas reglas, y si se apaga lo olvida todo.';
  }
  if (sinVoto) {
    return 'Aquí escribe el registro antes de contestar a nadie. Falta la regla de guardar el mandato y el voto, y si se apaga los olvida.';
  }
  return sinRegistro
    ? 'Aquí escribe el mandato y su voto antes de contestar a nadie. Falta la regla de guardar el registro, y si se apaga lo olvida.'
    : 'Aquí escribe el mandato, su voto y el registro antes de contestar a nadie. Es lo único que conserva si se apaga.';
}

const examinarDisco = (estado: EstadoDeRaft, { id, mandato, registro }: Servidor): PiezaViva => ({
  id: `${id}-disco`,
  padre: id,
  nombre: `Disco de ${nombre(id)}`,
  ingles: 'persistent state',
  valor: `mandato ${mandato}, ${cuantos(registro.length, 'entrada')}`,
  explicacion: queGuarda(estado),
  categoria: 'norma',
  termino: 'registro-replicado',
  capitulo: 'raft',
  partes: [`${id}-voto`, ...registro.map((_, indice) => idDeEntrada(id, indice + 1))],
  relaciones: [],
});

const examinarVoto = (
  { escena: { quitadas } }: EstadoDeRaft,
  { id, voto, mandato }: Servidor,
): PiezaViva => ({
  id: `${id}-voto`,
  padre: `${id}-disco`,
  nombre: `Voto de ${nombre(id)}`,
  ingles: 'votedFor',
  valor: voto === null ? 'sin usar' : nombre(voto),
  explicacion:
    voto === null
      ? `En el mandato ${mandato} todavía no ha votado a nadie.`
      : `Es su voto del mandato ${mandato}. ${quitadas.includes('un-voto-por-mandato') ? 'Falta la regla de votar una sola vez, así que todavía puede votar a otro.' : 'No puede votar a otro hasta que empiece el siguiente.'}`,
  categoria: 'norma',
  termino: 'mandato',
  capitulo: 'raft',
  partes: [],
  relaciones:
    voto === null || voto === id
      ? []
      : [{ tipo: 'apunta', hacia: voto, explicacion: `Votó a ${nombre(voto)}.` }],
});

/** Qué sabe un servidor de una de sus entradas, y qué ha hecho con ella. */
function queSabeDeElla(
  estado: EstadoDeRaft,
  { id, encendido, confirmado, letrero }: Servidor,
  posicion: number,
  { orden, mandato }: Entrada,
  copias: number,
): string {
  if (encendido && posicion <= confirmado) {
    const aplicada = letrero[posicion - 1];
    return aplicada === undefined || aplicada === orden
      ? 'Sabe que está confirmada, y ya la ha aplicado.'
      : `${nombre(id)} ya había aplicado ${letraDe(aplicada)} en esta posición cuando le hicieron escribir ${letraDe(orden)} encima. Lo aplicado no se deshace, y su letrero sigue diciendo ${letraDe(aplicada)}.`;
  }
  const [lider] = lideres(estado);
  const esDeAntes =
    lider !== undefined &&
    lider.mandato > mandato &&
    lider.confirmado < posicion &&
    lider.registro[posicion - 1]?.orden === orden &&
    !estado.escena.quitadas.includes('contar-solo-lo-de-su-mandato');
  return esDeAntes && copias >= mayoria(estado)
    ? `La tiene la mayoría, pero es de un mandato anterior. ${nombre(lider.id)} no puede darla por confirmada hasta que lo esté alguna que haya apuntado él.`
    : 'No sabe si está confirmada, así que todavía no la aplica.';
}

function examinarEntrada(estado: EstadoDeRaft, servidor: Servidor, posicion: number): PiezaViva | null {
  const entrada = servidor.registro[posicion - 1];
  if (entrada === undefined) return null;
  const { id, confirmado, encendido } = servidor;
  const laTienen = quienesLaTienen(estado, posicion, entrada.orden);
  const relaciones: RelacionViva[] = laTienen
    .filter((otro) => otro !== id)
    .map((otro) => ({
      tipo: 'equivale',
      hacia: idDeEntrada(otro, posicion),
      explicacion: `${nombre(otro)} tiene la misma.`,
    }));
  if (posicion < servidor.registro.length) {
    relaciones.push({
      tipo: 'precede',
      hacia: idDeEntrada(id, posicion + 1),
      explicacion: 'Se aplica antes que la siguiente.',
    });
  }
  const sabe = encendido && posicion <= confirmado;
  return {
    id: idDeEntrada(id, posicion),
    padre: `${id}-disco`,
    nombre: `Posición ${posicion} del registro de ${nombre(id)}`,
    ingles: 'log entry',
    valor: `${letraDe(entrada.orden)}, mandato ${entrada.mandato}`,
    explicacion: queSabeDeElla(estado, servidor, posicion, entrada, laTienen.length),
    categoria: 'norma',
    termino: 'registro-replicado',
    capitulo: 'raft',
    cifras: [
      {
        nombre: 'La tienen',
        valor: `${laTienen.length} de ${estado.servidores.length}`,
        categoria: 'norma',
      },
      { nombre: 'Confirmada', valor: sabe ? 'sí' : 'no lo sabe', categoria: 'norma' },
    ],
    partes: [],
    relaciones,
  };
}

const examinarLetrero = ({ id, letrero }: Servidor): PiezaViva => ({
  id: `${id}-letrero`,
  padre: id,
  nombre: `Letrero de ${nombre(id)}`,
  ingles: 'state machine',
  valor: letrero.length === 0 ? 'apagado' : leer(letrero),
  explicacion:
    'Cada orden confirmada enciende una letra más. Todos los letreros tienen que decir lo mismo, aunque unos vayan por detrás de otros.',
  categoria: 'ilustracion',
  capitulo: 'raft',
  partes: [],
  relaciones: [],
});

const examinarPlazo = (
  { ahora, escena: { plazo } }: EstadoDeRaft,
  { id, papel, vence }: Servidor,
): PiezaViva => ({
  id: `${id}-plazo`,
  padre: id,
  nombre: papel === 'lider' ? `Próximo latido de ${nombre(id)}` : `Plazo de ${nombre(id)}`,
  ingles: papel === 'lider' ? 'heartbeat interval' : 'election timeout',
  valor: `vence en el ms ${numero(vence)}`,
  explicacion:
    papel === 'lider'
      ? 'Cuando venza, mandará otro latido para que nadie se presente.'
      : `Si vence sin que llegue un latido o dé su voto a alguien, se presentará. ${plazo.minimo === plazo.maximo ? `Cada vez que empieza de nuevo dura lo mismo: ${numero(plazo.minimo)} ms.` : 'Cada vez que empieza de nuevo, su duración se sortea.'}`,
  categoria: 'norma',
  termino: 'eleccion-de-lider',
  capitulo: 'raft',
  cifras: [
    { nombre: 'Le quedan', valor: `${numero(Math.max(0, vence - ahora))} ms`, categoria: 'ilustracion' },
  ],
  partes: [],
  relaciones: [],
});

/** La cuenta es lo que el líder cree, y puede no ser verdad: solo se fía de lo que el otro le contestó. */
function queCreeDe(
  estado: EstadoDeRaft,
  { id, registro }: Servidor,
  { id: otro, siguiente, coincide }: Cuenta,
): string {
  const [yo, suNombre] = [nombre(id), nombre(otro)];
  // De lo confirmado no retrocede. Si ya va por la siguiente, un rechazo no le hace probar con otra.
  const sigueBuscando = siguiente > coincide + 1;
  if (coincide === 0) {
    return sigueBuscando
      ? `${suNombre} todavía no le ha confirmado nada. Si no le casa lo que le manda, ${yo} probará con una posición menos.`
      : `${suNombre} todavía no le ha confirmado nada, y ${yo} le mandará el registro desde el principio.`;
  }
  const suyo = buscarServidor(estado, otro)?.registro ?? [];
  if (!continua(suyo, registro.slice(0, coincide))) {
    return `${suNombre} se lo confirmó, pero ya no lo tiene. ${yo} no puede saberlo, y mientras siga mandando no se lo volverá a mandar.`;
  }
  if (coincide === registro.length)
    return `${suNombre} le ha confirmado que tiene todo el registro de ${yo}.`;
  return sigueBuscando
    ? `Si a ${suNombre} no le casa lo que le manda, ${yo} probará con una posición menos.`
    : `Hasta la ${coincide} ya se lo ha confirmado, y de ahí no retrocede. Le falta por confirmar desde la ${siguiente}.`;
}

const examinarCuenta = (estado: EstadoDeRaft, servidor: Servidor, cuenta: Cuenta): PiezaViva => {
  const { id } = servidor;
  const { id: otro, siguiente, coincide } = cuenta;
  return {
    id: idDeCuenta(id, otro),
    padre: id,
    nombre: `Lo que ${nombre(id)} tiene apuntado de ${nombre(otro)}`,
    ingles: 'nextIndex, matchIndex',
    valor: `${coincide === 0 ? 'nada confirmado' : `iguales hasta la ${coincide}`}, le mandará desde la ${siguiente}`,
    explicacion: queCreeDe(estado, servidor, cuenta),
    categoria: 'norma',
    capitulo: 'raft',
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: otro, explicacion: `Decide qué le manda ${nombre(id)} la próxima vez.` },
    ],
  };
};

function queLleva(carga: Carga): string {
  switch (carga.tipo) {
    case 'pide-voto':
      return carga.ultimaPosicion === 0
        ? `Pide el voto para el mandato ${carga.mandato}. Dice que su registro está vacío.`
        : `Pide el voto para el mandato ${carga.mandato}. Dice que su registro acaba en la posición ${carga.ultimaPosicion}, con una entrada del mandato ${carga.ultimoMandato}.`;
    case 'voto':
      return carga.concedido
        ? `Es un voto para el mandato ${carga.mandato}.`
        : `Es un no. Quien contesta va por el mandato ${carga.mandato}.`;
    case 'entradas': {
      const lleva =
        carga.entradas.length === 0
          ? 'No lleva ninguna entrada: es para que se sepa que el líder sigue ahí.'
          : `Lleva ${letras(carga.entradas)}.`;
      const detras =
        carga.posicionAnterior === 0
          ? 'Va desde el principio del registro.'
          : `Va detrás de la posición ${carga.posicionAnterior}, que en el líder es del mandato ${carga.mandatoAnterior}.`;
      const confirmado =
        carga.confirmado === 0
          ? 'Dice que todavía no hay nada confirmado.'
          : `Dice que está confirmado hasta la posición ${carga.confirmado}.`;
      return `${lleva} ${detras} ${confirmado}`;
    }
    case 'acuse':
      return carga.aceptadas
        ? `Dice que los dos registros son iguales hasta la posición ${carga.posicion}.`
        : `Es un no a lo que iba detrás de la posición ${carga.posicion}. Quien contesta va por el mandato ${carga.mandato}.`;
  }
}

const EN_INGLES = {
  'pide-voto': 'RequestVote',
  voto: 'RequestVote reply',
  entradas: 'AppendEntries',
  acuse: 'AppendEntries reply',
} as const;

const examinarMensaje = (
  estado: EstadoDeRaft,
  { id, de, a, salida, llegada, carga }: MensajeDeRaft,
): PiezaViva => ({
  id: idDeMensaje(id),
  padre: idDeCable(cableDe(de, a)),
  nombre: `Mensaje ${numeroDeMensaje(id)} de ${nombre(de)} a ${nombre(a)}`,
  ingles: EN_INGLES[carga.tipo],
  valor: `${queEs(carga)}, mandato ${carga.mandato}`,
  explicacion: queLleva(carga),
  categoria: 'norma',
  capitulo: 'raft',
  cifras: hayReloj(estado)
    ? [
        { nombre: 'Salió', valor: `${numero(salida)} ms`, categoria: 'ilustracion' },
        { nombre: 'Tendría que llegar', valor: `${numero(llegada)} ms`, categoria: 'ilustracion' },
      ]
    : [],
  partes: [],
  relaciones: [
    { tipo: 'describe', hacia: de, explicacion: `Cuenta cómo estaba ${nombre(de)} cuando salió.` },
    { tipo: 'apunta', hacia: a, explicacion: 'Es su destino.' },
  ],
});

function examinarCable(estado: EstadoDeRaft, cable: string): PiezaViva {
  const extremos = grupoDe(estado).filter((id) => cable.split('-').includes(id));
  const entero = !estado.red.cortados.includes(cable);
  return {
    id: idDeCable(cable),
    padre: null,
    nombre: `Cable entre ${nombres(extremos)}`,
    valor: entero ? 'entero' : 'cortado',
    explicacion: entero
      ? 'Lo que sale por él llega unos milisegundos después, y no siempre en el orden en que salió.'
      : 'Nada de lo que se mandan llega. Ninguno de los dos sabe si el otro está apagado o es el cable.',
    categoria: 'ilustracion',
    capitulo: 'raft',
    partes: estado.red.mensajes
      .filter(({ de, a }) => cableDe(de, a) === cable)
      .map(({ id }) => idDeMensaje(id)),
    relaciones: [],
  };
}

/** Lo que se les ha dicho a los clientes y, si no se ha cumplido, qué ha pasado con ello. */
function queLesHanDicho(estado: EstadoDeRaft): string {
  const { contestadas, confirmadas, choques } = estado.historia;
  const lista = (ordenes: readonly number[]): string => enumerar(ordenes.map(letraDe));
  const una = contestadas.length === 1;
  const quedan = new Set(estado.servidores.flatMap(({ registro }) => registro.map(({ orden }) => orden)));
  const sinRastro = contestadas.filter((orden) => !quedan.has(orden));
  const promesa = (() => {
    if (choques.length + sinRastro.length > 0) return '';
    return faltan(estado).length === 0
      ? `: pase lo que pase, ya no se ${una ? 'puede' : 'pueden'} perder`
      : `, y con todas las reglas y los discos en su sitio ya no se ${una ? 'podría' : 'podrían'} perder`;
  })();
  const frases: string[] = [
    contestadas.length === 0
      ? 'Todavía no les han dicho que ninguna de sus órdenes esté confirmada'
      : `Les han dicho que ${lista(contestadas)} ${una ? 'está confirmada' : 'están confirmadas'}${promesa}`,
  ];
  for (const posicion of [...new Set(choques.map((choque) => choque.posicion))].toSorted((x, y) => x - y)) {
    const primera = confirmadas[posicion - 1]?.orden;
    const otras = choques.filter((choque) => choque.posicion === posicion).map(({ orden }) => orden);
    const aplicadas = [...new Set(primera === undefined ? otras : [primera, ...otras])];
    frases.push(`En la posición ${posicion} se han aplicado ${lista(aplicadas)}, y solo puede quedar una`);
  }
  if (sinRastro.length > 0) {
    frases.push(`De ${lista(sinRastro)} ya no queda nada en ningún registro`);
  }
  return `${frases.join('. ')}.`;
}

function examinarCliente(estado: EstadoDeRaft): PiezaViva {
  const { ordenes, historia } = estado;
  return {
    id: 'cliente',
    padre: null,
    nombre: 'Los clientes',
    ingles: 'clients',
    valor: `${cuantos(ordenes, 'orden', 'órdenes')}, ${cuantos(historia.contestadas.length, 'contestada')}`,
    explicacion: queLesHanDicho(estado),
    categoria: 'norma',
    capitulo: 'raft',
    partes: [],
    relaciones: [],
  };
}

export const piezasDeRaft = (estado: EstadoDeRaft): readonly string[] => [
  ...grupoDe(estado),
  ...cablesDe(grupoDe(estado)).map(idDeCable),
  'cliente',
];

const comoServidor = (texto: string | undefined): IdServidor | undefined => GRUPO.find((id) => id === texto);

const DE_SERVIDOR = /^(s\d)(?:-(disco|voto|letrero|plazo)|-entrada-([1-9]\d*)|-cuenta-(s\d))?$/u;

export function examinarPieza(estado: EstadoDeRaft, id: string): PiezaViva | null {
  if (id === 'cliente') return examinarCliente(estado);
  if (id.startsWith('mensaje-')) {
    const mensaje = estado.red.mensajes.find((uno) => idDeMensaje(uno.id) === id);
    return mensaje === undefined ? null : examinarMensaje(estado, mensaje);
  }
  if (id.startsWith('cable-')) {
    const cable = id.slice('cable-'.length);
    return cablesDe(grupoDe(estado)).includes(cable) ? examinarCable(estado, cable) : null;
  }
  const partes = DE_SERVIDOR.exec(id);
  const suyo = comoServidor(partes?.[1]);
  const servidor = suyo === undefined ? undefined : buscarServidor(estado, suyo);
  if (partes === null || servidor === undefined) return null;
  const [, , apartado, posicion, otro] = partes;
  if (posicion !== undefined) return examinarEntrada(estado, servidor, Number(posicion));
  if (otro !== undefined) {
    const cuenta = servidor.cuentas.find((una) => una.id === otro);
    return cuenta === undefined ? null : examinarCuenta(estado, servidor, cuenta);
  }
  switch (apartado) {
    case undefined:
      return examinarServidor(estado, servidor);
    case 'disco':
      return examinarDisco(estado, servidor);
    case 'voto':
      return examinarVoto(estado, servidor);
    case 'letrero':
      return servidor.encendido ? examinarLetrero(servidor) : null;
    case 'plazo':
      return servidor.encendido && hayReloj(estado) ? examinarPlazo(estado, servidor) : null;
    default:
      return null;
  }
}
