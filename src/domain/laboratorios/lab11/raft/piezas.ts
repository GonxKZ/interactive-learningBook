/** Lo que se puede señalar en la mesa: servidores, discos, registros, letreros, plazos, cables y mensajes. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cableDe, cablesDe } from '../comun/red.ts';
import { cuantos } from '../comun/texto.ts';
import { buscarServidor, grupoDe, hayReloj, leer, letraDe, mayoria } from './estado.ts';
import type { EstadoDeRaft, MensajeDeRaft } from './estado.ts';
import { idDeCable, idDeMensaje, letras, nombre, nombres, queEs } from './narracion.ts';
import { GRUPO } from './reglas.ts';
import type { Carga, Cuenta, IdServidor, Servidor } from './reglas.ts';

const PAPELES = { seguidor: 'seguidor', candidato: 'candidato', lider: 'líder' } as const;

const EXPLICA = {
  seguidor: 'Contesta a lo que le piden. Si pasa demasiado tiempo sin noticias de un líder, se presenta.',
  candidato: 'Ha pedido el voto a los demás y espera a tener la mayoría.',
  lider: 'Apunta las órdenes de los clientes y se encarga de que los demás copien su registro.',
} as const;

const idDeEntrada = (id: IdServidor, posicion: number): string => `${id}-entrada-${posicion}`;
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
              valor: `${votos.length} de ${mayoria(estado)}`,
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

const examinarDisco = ({ id, mandato, registro }: Servidor): PiezaViva => ({
  id: `${id}-disco`,
  padre: id,
  nombre: `Disco de ${nombre(id)}`,
  ingles: 'persistent state',
  valor: `mandato ${mandato}, ${cuantos(registro.length, 'entrada')}`,
  explicacion:
    'Aquí escribe el mandato, su voto y el registro antes de contestar a nadie. Es lo único que conserva si se apaga.',
  categoria: 'norma',
  termino: 'registro-replicado',
  capitulo: 'raft',
  partes: [`${id}-voto`, ...registro.map((_, indice) => idDeEntrada(id, indice + 1))],
  relaciones: [],
});

const examinarVoto = ({ id, voto, mandato }: Servidor): PiezaViva => ({
  id: `${id}-voto`,
  padre: `${id}-disco`,
  nombre: `Voto de ${nombre(id)}`,
  ingles: 'votedFor',
  valor: voto === null ? 'sin usar' : nombre(voto),
  explicacion:
    voto === null
      ? `En el mandato ${mandato} todavía no ha votado a nadie.`
      : `Es su voto del mandato ${mandato}. No puede votar a otro hasta que empiece el siguiente.`,
  categoria: 'norma',
  termino: 'mandato',
  capitulo: 'raft',
  partes: [],
  relaciones:
    voto === null || voto === id
      ? []
      : [{ tipo: 'apunta', hacia: voto, explicacion: `Votó a ${nombre(voto)}.` }],
});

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
    explicacion: sabe
      ? 'Sabe que está confirmada, y ya la ha aplicado.'
      : 'No sabe si está confirmada, así que todavía no la aplica.',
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

const examinarPlazo = ({ ahora }: EstadoDeRaft, { id, papel, vence }: Servidor): PiezaViva => ({
  id: `${id}-plazo`,
  padre: id,
  nombre: papel === 'lider' ? `Próximo latido de ${nombre(id)}` : `Plazo de ${nombre(id)}`,
  ingles: papel === 'lider' ? 'heartbeat interval' : 'election timeout',
  valor: `vence en el ms ${vence}`,
  explicacion:
    papel === 'lider'
      ? 'Cuando venza, mandará otro latido para que nadie se presente.'
      : 'Si vence sin que llegue un latido o dé su voto a alguien, se presentará. Cada vez que empieza de nuevo, su duración se sortea.',
  categoria: 'norma',
  termino: 'eleccion-de-lider',
  capitulo: 'raft',
  cifras: [{ nombre: 'Le quedan', valor: `${Math.max(0, vence - ahora)} ms`, categoria: 'ilustracion' }],
  partes: [],
  relaciones: [],
});

const examinarCuenta = (
  { id, registro }: Servidor,
  { id: otro, siguiente, coincide }: Cuenta,
): PiezaViva => ({
  id: idDeCuenta(id, otro),
  padre: id,
  nombre: `Lo que ${nombre(id)} sabe de ${nombre(otro)}`,
  ingles: 'nextIndex, matchIndex',
  valor: `iguales hasta la ${coincide}, probará con la ${siguiente}`,
  explicacion:
    coincide === registro.length
      ? `${nombre(otro)} tiene todo el registro de ${nombre(id)}.`
      : `Si ${nombre(otro)} rechaza lo que le manda, probará con una posición menos.`,
  categoria: 'norma',
  capitulo: 'raft',
  partes: [],
  relaciones: [
    { tipo: 'controla', hacia: otro, explicacion: `Decide qué le manda ${nombre(id)} la próxima vez.` },
  ],
});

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
          ? 'No lleva ninguna entrada: solo dice que el líder sigue ahí.'
          : `Lleva ${letras(carga.entradas)}.`;
      const detras =
        carga.posicionAnterior === 0
          ? 'Va desde el principio del registro.'
          : `Va detrás de la posición ${carga.posicionAnterior}, que en el líder es del mandato ${carga.mandatoAnterior}.`;
      return `${lleva} ${detras}`;
    }
    case 'acuse':
      return carga.aceptadas
        ? `Dice que los dos registros son iguales hasta la posición ${carga.posicion}.`
        : `Dice que no: va por el mandato ${carga.mandato} y no le casa la posición ${carga.posicion}.`;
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
  nombre: `De ${nombre(de)} a ${nombre(a)}`,
  ingles: EN_INGLES[carga.tipo],
  valor: `${queEs(carga)}, mandato ${carga.mandato}`,
  explicacion: queLleva(carga),
  categoria: 'norma',
  capitulo: 'raft',
  cifras: hayReloj(estado)
    ? [
        { nombre: 'Salió', valor: `${salida} ms`, categoria: 'ilustracion' },
        { nombre: 'Llegará', valor: `${llegada} ms`, categoria: 'ilustracion' },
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

function examinarCliente({ ordenes, historia }: EstadoDeRaft): PiezaViva {
  const contestadas = historia.confirmadas;
  return {
    id: 'cliente',
    padre: null,
    nombre: 'Los clientes',
    ingles: 'clients',
    valor: `${cuantos(ordenes, 'orden', 'órdenes')}, ${cuantos(contestadas.length, 'confirmada')}`,
    explicacion:
      contestadas.length === 0
        ? 'Todavía no les han dicho que ninguna de sus órdenes esté confirmada.'
        : `Les han dicho que ${letras(contestadas)} ${contestadas.length === 1 ? 'está confirmada' : 'están confirmadas'}: pase lo que pase, ya no se puede perder.`,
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
    return cuenta === undefined ? null : examinarCuenta(servidor, cuenta);
  }
  switch (apartado) {
    case undefined:
      return examinarServidor(estado, servidor);
    case 'disco':
      return examinarDisco(servidor);
    case 'voto':
      return examinarVoto(servidor);
    case 'letrero':
      return servidor.encendido ? examinarLetrero(servidor) : null;
    case 'plazo':
      return servidor.encendido && hayReloj(estado) ? examinarPlazo(estado, servidor) : null;
    default:
      return null;
  }
}
