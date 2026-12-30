/**
 * Un carrito guardado en tres de seis máquinas. El lector las apaga y las enciende, escribe, lee y hace que las prestadas
 * devuelvan lo que guardan de otra. Con un quórum relajado se puede escribir casi siempre, y a cambio una lectura puede no ver
 * una escritura que ya había terminado.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  alEmpezar,
  cambiar,
  COPIAS,
  devolver,
  escribir,
  leer,
  MAQUINAS,
  porDevolver,
  SUYAS,
} from './almacen.ts';
import type { Devolucion, Escritura, Id, Lectura, Maquina, Reglas } from './almacen.ts';

export type Orden =
  { readonly tipo: 'escribe' | 'lee' | 'devuelve' } | { readonly tipo: 'cambia'; readonly cual: Id };
export type Accion = { readonly tipo: 'sigue' } | Orden;

export interface Configuracion extends Reglas {
  /** Lo que pasa si no toca nadie. */
  readonly guion: readonly Orden[];
}
/** Lo último que se ha pedido, para enseñarlo en el centro. */
export type Pedido =
  | ({ readonly tipo: 'escribe'; readonly libros: number } & Pick<Escritura, 'en' | 'hecha'>)
  | ({
      readonly tipo: 'lee';
      readonly habia: number;
      /** Las que han contestado y tienen lo último en una nota, para otra. */
      readonly apartado: readonly Nota[];
    } & Lectura)
  | { readonly tipo: 'devuelve'; readonly notas: readonly Devolucion[] };
export interface Nota {
  readonly quien: Id;
  readonly para: readonly Id[];
}
export interface Estado extends Configuracion {
  readonly maquinas: readonly Maquina[];
  /** Los libros del último carrito que se terminó de escribir. */
  readonly ultimo: number;
  readonly pedido: Pedido | null;
  /** Las lecturas que no han visto una escritura terminada. */
  readonly noVieron: number;
}

export type Suceso =
  | { readonly tipo: 'pedido'; readonly pedido: Pedido; readonly reglas: Reglas }
  | { readonly tipo: 'cambia'; readonly maquina: Maquina; readonly ultimo: number }
  | { readonly tipo: 'nada' };

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

export const NOMBRE = (id: Id): string => id.toUpperCase();
export const enLibros = (libros: number): string =>
  libros === 0 ? 'nada' : libros === 1 ? '1 libro' : `${libros} libros`;
const lista = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
export const enLista = (cuales: readonly Id[]): string => lista(cuales.map(NOMBRE));
const hacenFalta = (cuantas: number): string => (cuantas === 1 ? 'hace falta 1' : `hacen falta ${cuantas}`);

function narrarEscritura({ libros, en, hecha }: Extract<Pedido, { tipo: 'escribe' }>, { w }: Reglas): string {
  if (!hecha)
    return `No se puede escribir. ${en.length === 0 ? 'No contesta ninguna' : en.length === 1 ? `Solo contesta ${enLista(en.map(({ id }) => id))}` : `Solo contestan ${enLista(en.map(({ id }) => id))}`}, y ${hacenFalta(w)}.`;
  const prestadas = en.flatMap(({ id, para }) =>
    para === null ? [] : [`${NOMBRE(id)} apunta que es para ${NOMBRE(para)}`],
  );
  return `Se escribe un carrito con ${enLibros(libros)}. ${en.length === 1 ? 'Lo guarda' : 'Lo guardan'} ${enLista(en.map(({ id }) => id))}${prestadas.length === 0 ? '' : `, y ${lista(prestadas)}`}.`;
}
/** Por qué no ha salido lo último: unas lo guardan para otra y no lo enseñan, y las demás no lo tienen. */
function porQueNo(de: readonly Id[], apartado: readonly Nota[]): string {
  const sin = de.filter((id) => !apartado.some(({ quien }) => quien === id));
  const guardan = apartado.map(({ quien, para }) => `${NOMBRE(quien)} la guarda para ${enLista(para)}`);
  const suyas =
    guardan.length === 0
      ? ''
      : `${lista(guardan)}, y no ${guardan.length === 1 ? 'la enseña' : 'la enseñan'}`;
  if (sin.length === 0) return suyas;
  if (guardan.length > 0) return `${suyas}. ${NOMBRE(sin[0] ?? 'a')} no la tiene`;
  return sin.length === 1 ? 'esa no la tiene' : 'ninguna de ellas la tiene';
}
function narrarLectura(
  { de, ve, hecha, habia, apartado }: Extract<Pedido, { tipo: 'lee' }>,
  { r }: Reglas,
): string {
  if (!hecha)
    return `No se puede leer. ${de.length === 0 ? 'No contesta ninguna' : de.length === 1 ? `Solo contesta ${enLista(de)}` : `Solo contestan ${enLista(de)}`}, y ${hacenFalta(r)}.`;
  const contestan = `${de.length === 1 ? 'Contesta' : 'Contestan'} ${enLista(de)}`;
  if (ve === habia) return `${contestan}, y el carrito tiene ${enLibros(ve)}. Es lo último que se escribió.`;
  return `${contestan}, y ${ve === 0 ? 'no aparece ningún carrito' : `el carrito tiene ${enLibros(ve)}`}. La escritura de ${enLibros(habia)} había terminado, ${apartado.length === 0 ? 'y' : 'pero'} ${porQueNo(de, apartado)}.`;
}
const narrarDevolucion = (notas: readonly Devolucion[]): string => {
  const [una] = notas;
  if (una === undefined) return 'Ninguna tiene nada que devolver a alguien que esté en pie.';
  const recibe = ({ de, para, libros }: Devolucion): string =>
    `${NOMBRE(para)} recibe de ${NOMBRE(de)} el carrito de ${enLibros(libros)}`;
  return notas.length === 1
    ? `${recibe(una)}, y ${NOMBRE(una.de)} borra su nota.`
    : `${lista(notas.map(recibe))}. Las notas se borran.`;
};

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

const mismaOrden = (una: Orden, otra: Orden): boolean =>
  una.tipo === otra.tipo && (una.tipo !== 'cambia' || otra.tipo !== 'cambia' || una.cual === otra.cual);

function hacer(estado: Estado, orden: Orden): Transicion<Estado, Suceso> {
  const { maquinas, ultimo, relajado, w, r } = estado;
  const reglas: Reglas = { relajado, w, r };
  switch (orden.tipo) {
    case 'cambia': {
      const queda = cambiar(maquinas, orden.cual);
      const maquina = queda.find(({ id }) => id === orden.cual);
      return maquina === undefined
        ? { estado, sucesos: [{ tipo: 'nada' }] }
        : {
            estado: { ...estado, maquinas: queda, pedido: null },
            sucesos: [{ tipo: 'cambia', maquina, ultimo }],
          };
    }
    case 'escribe': {
      const libros = ultimo + 1;
      const { maquinas: queda, en, hecha } = escribir(maquinas, libros, reglas);
      const pedido: Pedido = { tipo: 'escribe', libros, en, hecha };
      return {
        estado: { ...estado, maquinas: queda, ultimo: hecha ? libros : ultimo, pedido },
        sucesos: [{ tipo: 'pedido', pedido, reglas }],
      };
    }
    case 'lee': {
      const lectura = leer(maquinas, reglas);
      const apartado = lectura.de.flatMap((quien): readonly Nota[] => {
        const notas = maquinas.find(({ id }) => id === quien)?.notas ?? [];
        const para = notas.filter(({ libros }) => libros === ultimo).map((nota) => nota.para);
        return para.length === 0 ? [] : [{ quien, para }];
      });
      const pedido: Pedido = { tipo: 'lee', habia: ultimo, apartado, ...lectura };
      const noVio = lectura.hecha && lectura.ve < ultimo;
      return {
        estado: { ...estado, pedido, noVieron: estado.noVieron + (noVio ? 1 : 0) },
        sucesos: [{ tipo: 'pedido', pedido, reglas }],
      };
    }
    case 'devuelve': {
      const pedido: Pedido = { tipo: 'devuelve', notas: porDevolver(maquinas) };
      return {
        estado: { ...estado, maquinas: devolver(maquinas), pedido },
        sucesos: [{ tipo: 'pedido', pedido, reglas }],
      };
    }
  }
}
function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const [toca, ...quedan] = estado.guion;
  const orden = accion.tipo === 'sigue' ? toca : accion;
  if (orden === undefined) return { estado, sucesos: [{ tipo: 'nada' }] };
  const { estado: hecho, sucesos } = hacer(estado, orden);
  // En cuanto se hace otra cosa, el guion ya no sirve.
  return {
    estado: { ...hecho, guion: toca !== undefined && mismaOrden(toca, orden) ? quedan : [] },
    sucesos,
  };
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

export const queGuarda = ({ libros, notas }: Maquina): string =>
  [
    ...(libros === 0 ? [] : [enLibros(libros)]),
    ...notas.map((nota) => `${enLibros(nota.libros)} para ${NOMBRE(nota.para)}`),
  ].join(', y ') || 'nada';

function examinarMaquina(estado: Estado, maquina: Maquina): PiezaViva {
  const { id, viva, libros, notas } = maquina;
  const suya = SUYAS.includes(id);
  const explica = suya
    ? libros === estado.ultimo
      ? 'Es una de las tres que tienen que guardar el carrito, y tiene el último.'
      : 'Es una de las tres que tienen que guardar el carrito, y el suyo se ha quedado viejo.'
    : notas.length > 0
      ? 'El carrito no es suyo. Lo guarda aparte hasta que vuelva su dueña, y cuando le preguntan no lo enseña.'
      : 'El carrito no es suyo. Solo guarda algo si falta alguna de las otras y el quórum es relajado.';
  return {
    id,
    padre: null,
    nombre: `La máquina ${NOMBRE(id)}`,
    valor: `${viva ? 'encendida' : 'apagada'}, ${queGuarda(maquina) === 'nada' ? 'sin nada' : `con ${queGuarda(maquina)}`}`,
    explicacion: viva ? explica : `${explica} Lo que tiene sigue en su disco.`,
    partes: [],
    relaciones: [],
  };
}
function valorDelPedido({ pedido, ultimo }: Estado): string {
  switch (pedido?.tipo) {
    case 'escribe':
      return pedido.hecha ? `escrito, ${enLibros(pedido.libros)}` : 'no se puede escribir';
    case 'lee':
      return pedido.hecha ? `leído, ${enLibros(pedido.ve)}` : 'no se puede leer';
    case 'devuelve':
      return pedido.notas.length === 0 ? 'nada que devolver' : 'devuelto';
    case undefined:
      return `lo último, ${enLibros(ultimo)}`;
  }
}
function examinar(estado: Estado, id: string): PiezaViva | null {
  const maquina = estado.maquinas.find((una) => una.id === id);
  if (maquina !== undefined) return examinarMaquina(estado, maquina);
  if (id !== 'cliente') return null;
  const { relajado, w, r } = estado;
  return {
    id,
    padre: null,
    nombre: 'Quien pide',
    valor: valorDelPedido(estado),
    explicacion: `Una escritura está hecha con ${w} y una lectura vale con ${r}. ${
      relajado
        ? 'Se cuentan las tres primeras que estén en pie, sean o no las del carrito.'
        : 'Solo se cuentan las tres del carrito.'
    }`,
    partes: [],
    relaciones: [],
  };
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const describir = (accion: Accion, estado: Estado): string => {
  const orden = accion.tipo === 'sigue' ? estado.guion[0] : accion;
  switch (orden?.tipo) {
    case undefined:
      return 'La historia ha acabado';
    case 'cambia':
      return `${estado.maquinas.find(({ id }) => id === orden.cual)?.viva === true ? 'Apaga' : 'Enciende'} ${NOMBRE(orden.cual)}`;
    case 'escribe':
      return `Escribe un carrito con ${enLibros(estado.ultimo + 1)}`;
    case 'lee':
      return 'Lee el carrito';
    case 'devuelve':
      return 'Que devuelvan lo que guardan de otra';
  }
};

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-quorum-de-dynamo',
  iniciar: ({ relajado, w, r, guion }) => ({
    relajado,
    w,
    r,
    guion,
    maquinas: alEmpezar,
    ultimo: 1,
    pedido: null,
    noVieron: 0,
  }),
  reducir,
  siguiente: ({ guion }) => (guion.length === 0 ? null : { tipo: 'sigue' }),
  describir,
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'cambia': {
        const { maquina, ultimo } = suceso;
        const nombre = NOMBRE(maquina.id);
        if (!maquina.viva) return { texto: `Se apaga ${nombre}. Lo que tiene sigue en su disco.` };
        const viejo = SUYAS.includes(maquina.id) && maquina.libros < ultimo;
        return {
          texto: `Vuelve ${nombre}, con ${queGuarda(maquina)}.${viejo ? ' No se ha enterado de lo último.' : ''}`,
        };
      }
      case 'pedido': {
        const { pedido, reglas } = suceso;
        return {
          texto:
            pedido.tipo === 'escribe'
              ? narrarEscritura(pedido, reglas)
              : pedido.tipo === 'lee'
                ? narrarLectura(pedido, reglas)
                : narrarDevolucion(pedido.notas),
          categoria: 'ilustracion',
        };
      }
      case 'nada':
        return { texto: 'Aquí eso no cambia nada.' };
    }
  },
  piezas: () => [...MAQUINAS, 'cliente'],
  examinar,
  invariantes: [
    {
      nombre: 'sin relajar y con R + W mayor que N, una lectura ve lo último que se terminó de escribir',
      seCumple: ({ relajado, w, r, pedido }) =>
        relajado || r + w <= COPIAS || pedido?.tipo !== 'lee' || !pedido.hecha || pedido.ve === pedido.habia,
    },
    {
      nombre: 'nadie tiene un carrito que no se haya terminado de escribir',
      seCumple: ({ maquinas, ultimo }) =>
        maquinas.every(
          ({ libros, notas }) => libros <= ultimo && notas.every((nota) => nota.libros <= ultimo),
        ),
    },
    {
      nombre: 'las notas las guardan máquinas que no son del carrito, para otras que sí',
      seCumple: ({ maquinas }) =>
        maquinas.every(({ id, notas }) =>
          notas.every(({ para }) => !SUYAS.includes(id) && SUYAS.includes(para)),
        ),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const cambia = (cual: Id): Orden => ({ tipo: 'cambia', cual });
const ESCRIBE: Orden = { tipo: 'escribe' };
const LEE: Orden = { tipo: 'lee' };
const DEVUELVE: Orden = { tipo: 'devuelve' };

const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => {
  const pasos = datos.configuracion.guion.length;
  return { ...datos, horizonte: pasos, fotogramas: [1, Math.ceil(pasos * 0.6), pasos] };
};

/** El carrito por el que se pregunta, que puede no haberse llegado a escribir. */
const conTresLibros = ({ maquinas }: Estado): readonly Id[] =>
  maquinas.filter(({ libros }) => libros === 3).map(({ id }) => id);

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'una-apagada',
    titulo: 'Se apaga una de las tres',
    invitacion: 'El carrito es de A, B y C. Apaga y enciende las que quieras, y después escribe y lee.',
    configuracion: {
      relajado: true,
      w: 2,
      r: 2,
      guion: [ESCRIBE, cambia('b'), ESCRIBE, cambia('b'), LEE, DEVUELVE],
    },
    prediccion: {
      pregunta: '¿Cuántas máquinas tendrán al final el carrito de tres libros?',
      opciones: ['Ninguna', 'Dos', 'Tres'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const tienen = conTresLibros(estado).length;
        return tienen === 0 ? 0 : tienen === 2 ? 1 : 2;
      },
      explicacion: ([{ estado }]) => {
        const tienen = conTresLibros(estado);
        if (tienen.length === 0)
          return 'Ninguna. Sin B solo contestan A y C, y hacían falta las tres para darlo por escrito.';
        return estado.relajado
          ? `${enLista(tienen)}. Mientras B estaba apagada lo guardó D en su lugar. Al volver B se lo ha dado, y ha borrado el suyo.`
          : `${enLista(tienen)}. Sin relajar no lo guarda nadie en el lugar de B, y cuando vuelve no se lo da nadie.`;
      },
    },
  }),
  escena({
    id: 'dejarselo-al-vecino',
    titulo: 'Dos apagadas, y luego la otra',
    invitacion: 'Es la historia del programa. Fíjate en quién contesta a la primera lectura.',
    configuracion: {
      relajado: true,
      w: 2,
      r: 2,
      guion: [cambia('a'), cambia('b'), ESCRIBE, cambia('a'), cambia('b'), cambia('c'), LEE, DEVUELVE, LEE],
    },
  }),
];

export const mesaDelQuorum: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-quorum-de-dynamo',
    titulo: 'Un carrito en tres máquinas de seis',
    resumen: 'Escribir y leer con dos respuestas, mientras se apagan y se encienden máquinas.',
    representa: [
      'Las tres funciones del capítulo, escribir, leer y devolver, con el quórum relajado o sin relajar.',
      'Que con el quórum relajado las que confirman pueden no ser las del carrito.',
      'Que a una máquina prestada también se le pregunta, y no enseña lo que guarda para otra.',
    ],
    omite: [
      'Los mensajes por el camino. Aquí una escritura llega a todas a la vez, y no se puede leer a medias.',
      'Dos escrituras a la vez. Dynamo guarda las dos versiones, y el programa las junta.',
      'Lo que queda de una escritura que no llega a W. Aquí no deja nada, y en un sistema de verdad se la queda quien la haya recibido.',
      'Reparar al leer. Aquí una copia atrasada solo se arregla con las notas o con otra escritura.',
      'Que devolver es cosa de cada máquina. Lo intenta de vez en cuando, y aquí lo hacen todas cuando se pide.',
    ],
    fuentes: [{ recurso: '16_pap_2007_decandia_dynamo_amazon_sosp', lugar: '§4.5 y §4.6, pp. 7 y 8' }],
  },
  motor,
  escenarios,
};

export default registrar(mesaDelQuorum);
