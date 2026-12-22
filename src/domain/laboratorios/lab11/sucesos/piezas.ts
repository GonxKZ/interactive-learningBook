/**
 * Lo que se puede señalar en el servidor. Los datos de un cliente pasan por dos sitios distintos, y cada uno
 * es una pieza: el búfer que guarda el sistema y el que pone el programa. Quién pone el segundo, y cuándo,
 * es lo que separa a un reactor de un proactor.
 */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import {
  ElHilo,
  contar,
  contarHechas,
  enCifras,
  enTiempo,
  idDeBufer,
  idDeBuzon,
  idDeConexion,
  idDeHilo,
  laConexion,
} from './narrar.ts';
import type { Hecha } from './nucleo.ts';
import { buzonDe, copiadosSinRecoger, hayAlgo } from './nucleo.ts';
import { conexionDe, despiertos, loQueFalta } from './reducir.ts';
import type { EstadoDeSucesos, Hilo, Tarea } from './tipos.ts';

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
const indices = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);

const esPara = (tarea: Tarea, conexion: number): boolean =>
  'conexion' in tarea && tarea.conexion === conexion;

/** El hilo que se ocupa de una conexión: el suyo, o el que tiene algo que hacer con ella. */
export const quienLaAtiende = ({ hilos }: EstadoDeSucesos, conexion: number): number =>
  hilos.findIndex(
    (hilo) => hilo.conexion === conexion || hilo.tareas.some((tarea) => esPara(tarea, conexion)),
  );

/**
 * Si esta conexión tiene algo sin leer de lo que nadie se va a enterar: no hay aviso apuntado, ni un hilo que
 * vaya a mirar, ni una lectura en camino. Las de la puerta no cuentan, porque algún hilo llegará a ellas.
 */
function seOlvida(estado: EstadoDeSucesos, conexion: number): boolean {
  const { nucleo, pedidas, puerta, hilos } = estado;
  if (!hayAlgo(nucleo, conexion) || nucleo.lista.includes(conexion) || puerta.includes(conexion))
    return false;
  if ([...pedidas, ...nucleo.hechas].some((una) => una.conexion === conexion)) return false;
  const suyo = hilos[quienLaAtiende(estado, conexion)];
  return suyo === undefined || (suyo.fase.tipo === 'dormido' && suyo.fase.espera !== 'disco');
}

export const olvidadas = (estado: EstadoDeSucesos): readonly number[] =>
  indices(estado.conexiones.length).filter((conexion) => seOlvida(estado, conexion));

/** Si el programa tiene ahora un búfer apartado para esa conexión. */
export function tieneBufer(estado: EstadoDeSucesos, conexion: number): boolean {
  const { cerrada, recibidos } = conexionDe(estado, conexion);
  if (cerrada) return false;
  switch (estado.configuracion.modo) {
    case 'proactor':
      return true;
    case 'reactor':
      return recibidos > 0;
    case 'hilo-por-cliente':
      return !estado.puerta.includes(conexion);
  }
}

export const buferes = (estado: EstadoDeSucesos): number =>
  indices(estado.conexiones.length).filter((conexion) => tieneBufer(estado, conexion)).length;

export const contestadas = ({ conexiones }: EstadoDeSucesos): number =>
  conexiones.filter(({ contestada }) => contestada !== null).length;

/** Conexiones en las que el cliente ya lo ha pedido todo y no tiene respuesta. */
export const sinRespuesta = ({ conexiones }: EstadoDeSucesos): number =>
  conexiones.filter(({ completa, contestada }) => completa !== null && contestada === null).length;

type Cola = 'lista' | 'pedidas' | 'hechas' | 'encargos' | 'puerta';

function colasDe({ configuracion }: EstadoDeSucesos): readonly Cola[] {
  const { modo, grupo, hilos, conexiones } = configuracion;
  return [
    ...(modo === 'reactor' ? (['lista'] as const) : []),
    ...(modo === 'proactor' ? (['pedidas', 'hechas'] as const) : []),
    ...(modo !== 'hilo-por-cliente' && grupo > 0 ? (['encargos'] as const) : []),
    ...(modo === 'hilo-por-cliente' && hilos < conexiones ? (['puerta'] as const) : []),
  ];
}

export const piezas = (estado: EstadoDeSucesos): readonly IdPieza[] => [
  'cuentas',
  ...colasDe(estado),
  ...indices(estado.hilos.length).map(idDeHilo),
  ...indices(estado.conexiones.length).map(idDeConexion),
];

function cuentas(estado: EstadoDeSucesos): PiezaViva {
  const { configuracion, llamadas, despertares, despiertosALaVez, hilos } = estado;
  const cuantos = buferes(estado);
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Cuentas del servidor',
    valor: contar(contestadas(estado), 'contestada', 'contestadas'),
    explicacion:
      'Lo que ha costado contestar a esos clientes. Las llamadas son las que hace el programa para saber si hay algo, leer lo que mandan los clientes y contestarles, y se cuentan cuando vuelven.',
    cifras: [
      cifra('Clientes sin respuesta', enCifras(sinRespuesta(estado))),
      cifra('Llamadas al sistema', enCifras(llamadas)),
      cifra('Veces que se despierta un hilo', enCifras(despertares)),
      cifra('Hilos despiertos ahora', `${enCifras(despiertos(estado))} de ${enCifras(hilos.length)}`),
      cifra('Hilos despiertos a la vez, como mucho', enCifras(despiertosALaVez)),
      cifra(
        'Búferes apartados por el programa',
        `${enCifras(cuantos)}, ${contar(cuantos * configuracion.bufer, 'byte', 'bytes')}`,
      ),
    ],
    partes: [],
    relaciones: [],
  };
}

/** Lo que reserva Linux para la pila de cada hilo si nadie dice otra cosa. */
export const MIB_POR_PILA = 8;

function valorDeHilo({ fase, tareas, conexion }: Hilo): string {
  switch (fase.tipo) {
    case 'acabado':
      return 'ha terminado';
    case 'en-turno':
      return 'espera un núcleo libre';
    case 'dormido': {
      const que = {
        cliente: conexion === null ? 'un cliente' : laConexion(conexion),
        avisos: 'un aviso',
        encargos: 'un encargo',
        disco: 'el disco',
      };
      return `duerme, espera ${que[fase.espera].replace(/^el /u, 'al ')}`;
    }
    case 'ocupado': {
      const [tarea] = tareas;
      switch (tarea?.tipo) {
        case 'leer':
          return `lee ${laConexion(tarea.conexion)}`;
        case 'calcular':
          return `calcula para ${laConexion(tarea.conexion)}`;
        case 'escribir':
          return `contesta a ${laConexion(tarea.conexion)}`;
        case 'encargar':
          return `encarga ${laConexion(tarea.conexion)}`;
        case 'recoger':
          return 'recoge las novedades';
        case 'despertar':
        case 'disco':
        case undefined:
          return 'se pone en marcha';
      }
    }
  }
}

function relacionesDeHilo(
  estado: EstadoDeSucesos,
  { fase, conexion, tareas }: Hilo,
): readonly RelacionViva[] {
  if (fase.tipo === 'dormido' && fase.espera !== 'disco') {
    const { modo } = estado.configuracion;
    if (fase.espera === 'cliente') {
      return conexion === null
        ? []
        : [
            {
              tipo: 'espera',
              hacia: idDeConexion(conexion),
              explicacion: 'Se durmió leyéndola. Hasta que su cliente hable, no sirve para nada más.',
            },
          ];
    }
    const hacia = fase.espera === 'encargos' ? 'encargos' : modo === 'proactor' ? 'hechas' : 'lista';
    return [{ tipo: 'espera', hacia, explicacion: 'Se despierta en cuanto entre algo en esta cola.' }];
  }
  const suyas = [...new Set(tareas.flatMap((tarea) => ('conexion' in tarea ? [tarea.conexion] : [])))];
  return suyas.map((una, i) => ({
    tipo: 'alimenta',
    hacia: idDeConexion(una),
    explicacion: i === 0 ? 'Es con la que está ahora.' : 'Le toca después: hace una cosa detrás de otra.',
  }));
}

function hilo(estado: EstadoDeSucesos, indice: number, uno: Hilo): PiezaViva {
  const { papel, fase } = uno;
  const explicaciones = {
    cliente:
      'Atiende a un solo cliente. Cuando le toca leer y no hay nada, el sistema lo duerme hasta que llegue algo.',
    avisos:
      'Atiende él solo a todas las conexiones, y hace una cosa detrás de otra. Mientras está con una, las demás esperan.',
    grupo: 'Hace lo que tarda, para que el hilo de los avisos no se quede parado.',
  };
  const desde =
    fase.tipo === 'dormido' && estado.ahora > fase.desde
      ? ` Lleva dormido ${enTiempo(estado.ahora - fase.desde)}.`
      : '';
  return {
    id: idDeHilo(indice),
    padre: null,
    nombre:
      papel === 'grupo'
        ? `Trabajador ${indice}`
        : papel === 'avisos'
          ? 'El hilo'
          : ElHilo(indice, papel).slice(3).replace(/^h/u, 'H'),
    ingles: papel === 'avisos' ? 'event loop' : papel === 'grupo' ? 'worker thread' : 'thread',
    valor: valorDeHilo(uno),
    explicacion: `${explicaciones[papel]}${desde}`,
    cifras: [
      {
        nombre: 'Memoria reservada para su pila',
        valor: `${MIB_POR_PILA} MiB`,
        categoria: 'implementacion',
        matiz:
          'en Linux con glibc, si no se pide otra cosa; solo ocupa la parte que usa. Kegel, en 1999, hablaba de 2',
        cita: {
          recurso: '16_gui_1999_kegel_the_c10k_problem',
          lugar: '§ 4. Serve one client with each server thread',
        },
      },
    ],
    partes: [],
    relaciones: relacionesDeHilo(estado, uno),
  };
}

function valorDeConexion(estado: EstadoDeSucesos, indice: number): string {
  const una = conexionDe(estado, indice);
  const { cerrada, pide, recibidos, enviados, completa, contestada } = una;
  if (contestada !== null) return `contestada en ${enTiempo(contestada - (completa ?? contestada))}`;
  if (cerrada) return 'cerrada, porque el cliente colgó';
  if (seOlvida(estado, indice)) return 'olvidada, con datos sin leer';
  if (buzonDe(estado.nucleo, indice).colgado) return 'el cliente ha colgado';
  if (pide === 0) return 'callada';
  if (estado.discos.some((disco) => disco.conexion === indice)) return 'espera al disco';
  if (loQueFalta(una) === 0) return 'el programa tiene toda la petición';
  if (enviados === 0) return 'callada';
  const tiene = `el programa tiene ${enCifras(recibidos)} de ${contar(pide, 'byte', 'bytes')}`;
  return completa === null ? `${tiene}, y el cliente no los ha mandado todos` : tiene;
}

function relacionesDeConexion(estado: EstadoDeSucesos, indice: number): readonly RelacionViva[] {
  const { completa, contestada, cerrada } = conexionDe(estado, indice);
  if (cerrada || completa === null || contestada !== null) return [];
  if (estado.puerta.includes(indice)) {
    return [{ tipo: 'espera', hacia: 'puerta', explicacion: 'No hay ningún hilo libre que la atienda.' }];
  }
  const suyo = quienLaAtiende(estado, indice);
  return suyo === -1
    ? []
    : [
        {
          tipo: 'espera',
          hacia: idDeHilo(suyo),
          explicacion: 'Su respuesta saldrá cuando este hilo llegue a ella.',
        },
      ];
}

function conexion(estado: EstadoDeSucesos, indice: number): PiezaViva {
  const { cerrada, completa, contestada } = conexionDe(estado, indice);
  const espera =
    completa !== null && contestada === null
      ? ` Su cliente lleva ${enTiempo(estado.ahora - completa)} esperando la respuesta.`
      : '';
  return {
    id: idDeConexion(indice),
    padre: null,
    nombre: `Conexión ${indice + 1}`,
    valor: valorDeConexion(estado, indice),
    explicacion: `Un cliente al otro lado de la red. Puede estar callado todo el tiempo que quiera.${espera}`,
    partes: cerrada ? [] : [idDeBuzon(indice), ...(tieneBufer(estado, indice) ? [idDeBufer(indice)] : [])],
    relaciones: relacionesDeConexion(estado, indice),
  };
}

function buzon(estado: EstadoDeSucesos, indice: number): PiezaViva {
  const { bytes, colgado, pedida } = buzonDe(estado.nucleo, indice);
  const fin = colgado ? ', y el cliente ha colgado' : '';
  return {
    id: idDeBuzon(indice),
    padre: idDeConexion(indice),
    nombre: `Búfer del sistema, conexión ${indice + 1}`,
    ingles: 'socket receive buffer',
    valor: `${bytes === 0 ? 'vacío' : contar(bytes, 'byte', 'bytes')}${fin}`,
    explicacion:
      'Lo que ha llegado por la red y el programa todavía no tiene. Lo guarda el sistema operativo, y el programa no puede verlo sin pedírselo.',
    partes: [],
    relaciones: pedida
      ? [
          {
            tipo: 'alimenta',
            hacia: idDeBufer(indice),
            explicacion: 'Lo que llegue pasará a este búfer sin que el programa haga nada.',
          },
        ]
      : [],
  };
}

function bufer(estado: EstadoDeSucesos, indice: number): PiezaViva {
  const { modo, bufer: caben } = estado.configuracion;
  const sinRecoger = copiadosSinRecoger(estado.nucleo, indice);
  const dentro = conexionDe(estado, indice).recibidos + sinRecoger;
  const porque = {
    proactor:
      'El programa lo entregó al pedir la lectura, y no puede usarlo para otra cosa hasta que esté hecha, aunque el cliente tarde horas en hablar.',
    reactor: 'El programa lo aparta cuando el cliente ya ha hablado. Los callados no gastan ninguno.',
    'hilo-por-cliente': 'Está en la pila del hilo que atiende esta conexión.',
  };
  return {
    id: idDeBufer(indice),
    padre: idDeConexion(indice),
    nombre: `Búfer del programa, conexión ${indice + 1}`,
    valor: dentro === 0 ? 'vacío' : contar(dentro, 'byte', 'bytes'),
    explicacion:
      sinRecoger === 0
        ? porque[modo]
        : 'El sistema ya ha copiado aquí lo que ha llegado. El programa se enterará cuando mire la cola.',
    cifras: [cifra('Mide', contar(caben, 'byte', 'bytes'))],
    partes: [],
    relaciones: [],
  };
}

const NOMBRE_DE_COLA: Readonly<
  Record<Cola, { readonly nombre: string; readonly ingles?: string; readonly explicacion: string }>
> = {
  lista: {
    nombre: 'Lista de avisos',
    ingles: 'ready list',
    explicacion:
      'Conexiones en las que hay algo que leer. La lleva el sistema. El programa pregunta por ella con una sola llamada, por muchas conexiones que haya.',
  },
  pedidas: {
    nombre: 'Cola de pedidos',
    ingles: 'submission queue',
    explicacion:
      'Lo que el programa quiere que haga el sistema: leer, escribir, traer algo del disco. Lo apunta sin llamarlo, y se lo entrega todo junto en la próxima llamada.',
  },
  hechas: {
    nombre: 'Cola de lo que está hecho',
    ingles: 'completion queue',
    explicacion:
      'El sistema apunta aquí cada cosa que termina. La memoria la comparten los dos, así que el programa puede mirarla sin llamar a nadie.',
  },
  encargos: {
    nombre: 'Cola del grupo de trabajo',
    explicacion: 'Peticiones que tardan, a la espera de un trabajador libre.',
  },
  puerta: {
    nombre: 'Conexiones sin hilo',
    explicacion:
      'Están abiertas y pueden recibir datos, pero nadie los lee. Cada hilo que queda libre coge la primera, haya hablado o no.',
  },
};

const loHecho = ({ que, conexion: una }: Omit<Hecha, 'bytes'>): string => {
  const nombres = { lectura: 'lectura de', disco: 'lectura de disco para', respuesta: 'respuesta a' };
  return `${nombres[que]} ${laConexion(una)}`;
};

function cola(estado: EstadoDeSucesos, id: Cola): PiezaViva {
  const { nucleo, pedidas, encargos, puerta } = estado;
  const deQuien: Readonly<Record<Cola, readonly { readonly conexion: number; readonly texto: string }[]>> = {
    lista: nucleo.lista.map((una) => ({ conexion: una, texto: 'Hay que avisar de ella.' })),
    pedidas: pedidas.map((una) => ({ conexion: una.conexion, texto: `Pedido: ${loHecho(una)}.` })),
    hechas: nucleo.hechas.map((una) => ({ conexion: una.conexion, texto: `Hecho: ${loHecho(una)}.` })),
    encargos: encargos.map((una) => ({ conexion: una, texto: 'Espera a un trabajador.' })),
    puerta: puerta.map((una) => ({ conexion: una, texto: 'Espera a un hilo.' })),
  };
  const suyas = deQuien[id];
  const fuentes = {
    lista: {
      recurso: '16_gui_1999_kegel_the_c10k_problem',
      lugar: '§ I/O Strategies, apartado 1, /dev/poll',
    },
    pedidas: { recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar: '§ 4.0, p. 3' },
    hechas: { recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar: '§ 4.0, p. 3' },
  };
  const { nombre, ingles, explicacion } = NOMBRE_DE_COLA[id];
  return {
    id,
    padre: null,
    nombre,
    ...(ingles === undefined ? {} : { ingles }),
    valor:
      suyas.length === 0 ? 'vacía' : id === 'hechas' ? contarHechas(nucleo.hechas) : enCifras(suyas.length),
    explicacion,
    partes: [],
    relaciones: suyas.map(({ conexion: una, texto }) => ({
      tipo: 'apunta',
      hacia: idDeConexion(una),
      explicacion: texto,
    })),
    ...(id === 'encargos' || id === 'puerta' ? {} : { cita: fuentes[id] }),
  };
}

/** El índice que hay detrás de un identificador como «conexion-14», o `null` si no es de esa clase. */
function indiceDe(id: IdPieza, clase: string, cuantos: number): number | null {
  if (!id.startsWith(`${clase}-`)) return null;
  const numero = Number(id.slice(clase.length + 1));
  const existe = Number.isInteger(numero) && numero >= 1 && numero <= cuantos;
  return existe && id === `${clase}-${numero}` ? numero - 1 : null;
}

export function examinar(estado: EstadoDeSucesos, id: IdPieza): PiezaViva | null {
  if (id === 'cuentas') return cuentas(estado);
  const suya = colasDe(estado).find((una) => una === id);
  if (suya !== undefined) return cola(estado, suya);
  const numeroDeHilo = indiceDe(id, 'hilo', estado.hilos.length);
  const uno = numeroDeHilo === null ? undefined : estado.hilos[numeroDeHilo];
  if (numeroDeHilo !== null && uno !== undefined) return hilo(estado, numeroDeHilo, uno);
  const cuantas = estado.conexiones.length;
  const deConexion = indiceDe(id, 'conexion', cuantas);
  if (deConexion !== null) return conexion(estado, deConexion);
  const deBuzon = indiceDe(id, 'sistema', cuantas);
  if (deBuzon !== null) return conexionDe(estado, deBuzon).cerrada ? null : buzon(estado, deBuzon);
  const deBufer = indiceDe(id, 'bufer', cuantas);
  return deBufer !== null && tieneBufer(estado, deBufer) ? bufer(estado, deBufer) : null;
}
