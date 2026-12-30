/**
 * La misma llamada cuatro veces, una con cada semántica de evaluación. `descontar(saldo, gasto)` lleva `pre(gasto <= saldo)`,
 * y lo que cambia de una a otra es si se mira, si se avisa y si el programa sigue.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, PiezaViva, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '../../texto/numeros.ts';

export const SEMANTICAS = ['ignore', 'observe', 'enforce', 'quick-enforce'] as const;
export type Semantica = (typeof SEMANTICAS)[number];

/** Lo que hace el manejador del programa: escribir y volver, o lanzar una excepción, que atrapa quien ha llamado. */
export type Manejador = 'avisa' | 'lanza';

/** Por dónde va una llamada. Las tres últimas son un final. */
export type Parada = 'llama' | 'mira' | 'manejador' | 'cuerpo' | 'atrapa' | 'sigue' | 'acaba' | 'cae';

export interface Configuracion {
  readonly saldo: number;
  readonly gasto: number;
  readonly manejador: Manejador;
}
export interface Estado extends Configuracion {
  /** Por dónde ha pasado cada una, desde la llamada. */
  readonly caminos: Readonly<Record<Semantica, readonly Parada[]>>;
}
export type Accion =
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'pedir'; readonly gasto: number }
  | { readonly tipo: 'cambiar-manejador'; readonly manejador: Manejador };

export type Suceso =
  | {
      readonly tipo: 'paso';
      readonly parada: Parada;
      readonly semanticas: readonly Semantica[];
      readonly con: Configuracion;
    }
  | { readonly tipo: 'terminadas' }
  | { readonly tipo: 'otra-llamada'; readonly con: Configuracion; readonly cambian: readonly IdPieza[] }
  | { readonly tipo: 'otro-manejador'; readonly con: Configuracion; readonly cambian: readonly IdPieza[] }
  | { readonly tipo: 'no-vale'; readonly gasto: number };

/** Con cuatro cifras se prueba todo lo que hay que probar, y la salida cabe en un renglón. */
export const GASTO_MAYOR = 9_999;
export const valeComoGasto = (gasto: number): boolean =>
  Number.isInteger(gasto) && Math.abs(gasto) <= GASTO_MAYOR;

export const seCumple = ({ saldo, gasto }: Pick<Configuracion, 'saldo' | 'gasto'>): boolean => gasto <= saldo;

/* Lo que hace cada una ---------------------------------------------------------------------------------- */

const ultima = (camino: readonly Parada[]): Parada => camino.at(-1) ?? 'llama';

/** Lo que viene detrás, o `null` si ya ha acabado. Es el esquema de `comprobar`, en `a-mano.cpp`. */
export function despuesDe(semantica: Semantica, parada: Parada, con: Configuracion): Parada | null {
  switch (parada) {
    case 'llama':
      return semantica === 'ignore' ? 'cuerpo' : 'mira';
    case 'mira':
      if (seCumple(con)) return 'cuerpo';
      return semantica === 'quick-enforce' ? 'cae' : 'manejador';
    case 'manejador':
      if (con.manejador === 'lanza') return 'atrapa';
      return semantica === 'enforce' ? 'acaba' : 'cuerpo';
    case 'cuerpo':
    case 'atrapa':
      return 'sigue';
    case 'sigue':
    case 'acaba':
    case 'cae':
      return null;
  }
}

/** Lo que ha escrito el programa hasta ahí, tal como sale en la terminal. */
export const salidaDe = (camino: readonly Parada[], { saldo, gasto }: Configuracion): readonly string[] =>
  camino.flatMap((parada, i): readonly string[] => {
    switch (parada) {
      case 'manejador':
        // Si lanza, no escribe nada: lo que se ve es lo que escribe quien la atrapa.
        return camino[i + 1] === 'atrapa' ? [] : ['no se cumple: gasto <= saldo'];
      case 'cuerpo':
        return [`quedan ${saldo - gasto}`];
      case 'atrapa':
        return ['atrapada: gasto <= saldo'];
      case 'sigue':
        return ['el programa sigue'];
      case 'llama':
      case 'mira':
      case 'acaba':
      case 'cae':
        return [];
    }
  });

const SIN_EMPEZAR: Estado['caminos'] = {
  ignore: ['llama'],
  observe: ['llama'],
  enforce: ['llama'],
  'quick-enforce': ['llama'],
};
const empezar = ({ saldo, gasto, manejador }: Configuracion): Estado => ({
  saldo,
  gasto,
  manejador,
  caminos: SIN_EMPEZAR,
});

const siguientes = (estado: Estado): readonly { readonly semantica: Semantica; readonly parada: Parada }[] =>
  SEMANTICAS.flatMap((semantica) => {
    const parada = despuesDe(semantica, ultima(estado.caminos[semantica]), estado);
    return parada === null ? [] : [{ semantica, parada }];
  });

/** Todas dan un paso a la vez. Las que hacen lo mismo se cuentan juntas. */
function avanzar(estado: Estado): Transicion<Estado, Suceso> {
  const pasos = siguientes(estado);
  if (pasos.length === 0) return { estado, sucesos: [{ tipo: 'terminadas' }] };
  const con: Configuracion = { saldo: estado.saldo, gasto: estado.gasto, manejador: estado.manejador };
  const camino = (semantica: Semantica): readonly Parada[] => {
    const paso = pasos.find((uno) => uno.semantica === semantica);
    return paso === undefined ? estado.caminos[semantica] : [...estado.caminos[semantica], paso.parada];
  };
  return {
    estado: {
      ...estado,
      caminos: {
        ignore: camino('ignore'),
        observe: camino('observe'),
        enforce: camino('enforce'),
        'quick-enforce': camino('quick-enforce'),
      },
    },
    sucesos: [...new Set(pasos.map(({ parada }) => parada))].map((parada) => ({
      tipo: 'paso',
      parada,
      semanticas: pasos.filter((uno) => uno.parada === parada).map(({ semantica }) => semantica),
      con,
    })),
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'seguir') return avanzar(estado);
  if (accion.tipo === 'pedir' && !valeComoGasto(accion.gasto))
    return { estado, sucesos: [{ tipo: 'no-vale', gasto: accion.gasto }] };
  const { saldo, gasto, manejador } = estado;
  const con: Configuracion =
    accion.tipo === 'pedir'
      ? { saldo, gasto: accion.gasto, manejador }
      : { saldo, gasto, manejador: accion.manejador };
  const despues = empezar(con);
  const cambian = TODAS.filter((id) => haCambiado(examinar(estado, id), examinar(despues, id)));
  return {
    estado: despues,
    sucesos: [{ tipo: accion.tipo === 'pedir' ? 'otra-llamada' : 'otro-manejador', con, cambian }],
  };
}

/* Lo que se cuenta ------------------------------------------------------------------------------------- */

/** «*observe*», «*observe* y *enforce*», «*observe*, *enforce* y *quick-enforce*». */
function enLista(semanticas: readonly Semantica[]): string {
  const nombres = semanticas.map((una) => `*${una}*`);
  const [final] = nombres.slice(-1);
  return nombres.length < 2 ? (final ?? '') : `${nombres.slice(0, -1).join(', ')} y ${final ?? ''}`;
}

function contarPaso({ parada, semanticas, con }: Extract<Suceso, { tipo: 'paso' }>): string {
  const donde = `Con ${enLista(semanticas)}`;
  const comparacion = `\`${con.gasto} <= ${con.saldo}\``;
  const queda = numeroEscrito(con.saldo - con.gasto);
  const varias = semanticas.length > 1;
  switch (parada) {
    case 'llama':
      return `${donde} se llama a la función.`;
    case 'mira':
      return `${donde} se mira la condición, ${comparacion}, y ${seCumple(con) ? 'se cumple' : 'es falsa'}.`;
    case 'cuerpo':
      return `${donde} ${semanticas.includes('ignore') ? 'no se mira nada y se hace la resta' : 'se hace la resta'}. Quedan ${queda}.`;
    case 'manejador':
      return con.manejador === 'avisa'
        ? `${donde} se llama al manejador, que escribe el aviso y vuelve.`
        : `${donde} se llama al manejador, que lanza una excepción y no vuelve.`;
    case 'atrapa':
      return `${donde} la excepción llega hasta quien había llamado, que la atrapa. No se ha restado nada.`;
    case 'sigue':
      return `${donde} el programa sigue con lo que venía detrás.`;
    case 'acaba':
      return `${donde}, al volver del manejador, el programa se acaba. No ha llegado a restar.`;
    case 'cae':
      return `${donde} el programa se acaba${varias ? '' : ' ahí mismo'}, sin avisar a nadie.`;
  }
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'paso':
      return {
        texto: contarPaso(suceso),
        piezas: suceso.semanticas.flatMap((una) => [
          una,
          ...(['cuerpo', 'atrapa', 'sigue'].includes(suceso.parada) ||
          (suceso.parada === 'manejador' && suceso.con.manejador === 'avisa')
            ? [idDeSalida(una)]
            : []),
        ]),
      };
    case 'terminadas':
      return { texto: 'Las cuatro han llegado ya a su final.' };
    case 'otra-llamada':
      return {
        texto: `Se vuelve a llamar, y ahora se pide ${numeroEscrito(suceso.con.gasto)} con un saldo de ${numeroEscrito(suceso.con.saldo)}.`,
        piezas: suceso.cambian,
      };
    case 'otro-manejador':
      return {
        texto:
          suceso.con.manejador === 'avisa'
            ? 'Ahora el manejador escribe un aviso y vuelve. Las cuatro empiezan otra vez.'
            : 'Ahora el manejador lanza una excepción. Las cuatro empiezan otra vez.',
        piezas: suceso.cambian,
      };
    case 'no-vale':
      return { texto: 'Aquí va un número entero, de cuatro cifras como mucho.' };
  }
}

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'seguir':
      return siguientes(estado).length === 0
        ? 'Sigue, aunque ya han acabado las cuatro'
        : 'Las que no han acabado dan un paso';
    case 'pedir':
      return valeComoGasto(accion.gasto) ? `Pide ${numeroEscrito(accion.gasto)}` : 'Pide algo que no vale';
    case 'cambiar-manejador':
      return accion.manejador === 'avisa'
        ? 'Que el manejador avise y vuelva'
        : 'Que el manejador lance una excepción';
  }
}

/* Lo que se examina -------------------------------------------------------------------------------------- */

export const idDeSalida = (semantica: Semantica): IdPieza => `${semantica}/salida`;
const TODAS: readonly IdPieza[] = [
  'llamada',
  'condicion',
  'manejador',
  ...SEMANTICAS.flatMap((una) => [una, idDeSalida(una)]),
];

const QUE_HACE: Readonly<Record<Semantica, string>> = {
  ignore: 'No mira la condición, y el programa sigue.',
  observe: 'Mira la condición, avisa al manejador si es falsa y sigue.',
  enforce: 'Mira la condición, avisa al manejador si es falsa y acaba el programa.',
  'quick-enforce': 'Mira la condición y, si es falsa, acaba el programa sin avisar a nadie.',
};
const DONDE: Readonly<Record<Parada, string>> = {
  llama: 'acaba de llamar',
  mira: 'mirando la condición',
  manejador: 'en el manejador',
  cuerpo: 'dentro de la función',
  atrapa: 'atrapando la excepción',
  sigue: 'ha seguido',
  acaba: 'se ha acabado',
  cae: 'se ha acabado en el acto',
};
/** En pocas palabras, dónde está una de las cuatro. */
export const dondeEsta = (camino: readonly Parada[]): string => DONDE[ultima(camino)];

function examinarSemantica(estado: Estado, semantica: Semantica): PiezaViva {
  return {
    id: semantica,
    padre: null,
    nombre: `Con *${semantica}*`,
    valor: dondeEsta(estado.caminos[semantica]),
    explicacion: QUE_HACE[semantica],
    termino: 'semantica-de-evaluacion',
    partes: [idDeSalida(semantica)],
    relaciones: [
      ...(semantica === 'ignore'
        ? []
        : [{ tipo: 'necesita', hacia: 'condicion', explicacion: 'Con ella la condición se mira.' } as const]),
      ...(semantica === 'observe' || semantica === 'enforce'
        ? [{ tipo: 'necesita', hacia: 'manejador', explicacion: 'Si es falsa, se le llama.' } as const]
        : []),
    ],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { saldo, gasto, manejador } = estado;
  switch (id) {
    case 'llamada':
      return {
        id,
        padre: null,
        nombre: 'La llamada',
        valor: `\`descontar(${saldo}, ${gasto})\``,
        explicacion: `Quiere gastar ${numeroEscrito(gasto)} de una cuenta en la que hay ${numeroEscrito(saldo)}.`,
        partes: [],
        relaciones: [{ tipo: 'alimenta', hacia: 'condicion', explicacion: 'Con esos dos números se mira.' }],
      };
    case 'condicion':
      return {
        id,
        padre: null,
        nombre: '`pre(gasto <= saldo)`',
        valor: `\`${gasto} <= ${saldo}\`, ${seCumple(estado) ? 'cierta' : 'falsa'}`,
        explicacion: 'Lo que tiene que cumplir quien llama. Está escrita en la declaración de la función.',
        termino: 'asercion-de-contrato',
        partes: [],
        relaciones: [],
      };
    case 'manejador':
      return {
        id,
        padre: null,
        nombre: 'El manejador',
        valor: manejador === 'avisa' ? 'avisa y vuelve' : 'lanza una excepción',
        explicacion:
          manejador === 'avisa'
            ? 'Hay uno para todo el programa. Este escribe un mensaje y vuelve.'
            : 'Hay uno para todo el programa. Este lanza una excepción, y no se vuelve de él.',
        termino: 'manejador-de-violaciones',
        partes: [],
        relaciones: [],
      };
    default: {
      const semantica = SEMANTICAS.find((una) => una === id || idDeSalida(una) === id);
      if (semantica === undefined) return null;
      if (semantica === id) return examinarSemantica(estado, semantica);
      const salida = salidaDe(estado.caminos[semantica], estado);
      return {
        id,
        padre: semantica,
        nombre: `Lo que escribe con *${semantica}*`,
        valor: salida.length === 0 ? 'nada' : salida.join(' · '),
        explicacion: 'Lo que ha salido por la terminal hasta ahora.',
        partes: [],
        relaciones: [],
      };
    }
  }
}

const haPasadoPor = ({ caminos }: Estado, semantica: Semantica, parada: Parada): boolean =>
  caminos[semantica].includes(parada);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-semanticas-de-evaluacion',
  iniciar: empezar,
  reducir,
  siguiente: (estado) => (siguientes(estado).length === 0 ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas: () => ['llamada', 'condicion', 'manejador', ...SEMANTICAS],
  examinar,
  invariantes: [
    {
      nombre: 'nadie resta con una condición falsa que ha mirado y no puede dejar pasar',
      seCumple: (estado) =>
        seCumple(estado) ||
        (['enforce', 'quick-enforce'] as const).every((una) => !haPasadoPor(estado, una, 'cuerpo')),
    },
    {
      nombre: '*ignore* no mira y *quick-enforce* no avisa',
      seCumple: (estado) =>
        !haPasadoPor(estado, 'ignore', 'mira') && !haPasadoPor(estado, 'quick-enforce', 'manejador'),
    },
  ],
};
