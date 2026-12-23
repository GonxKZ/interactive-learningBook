/**
 * Una máquina de estados jerárquica atendiendo eventos. Cada paso es una sola cosa: coger un evento de la
 * cola, preguntarle a un estado, salir de uno o entrar en otro. Mientras dura, los demás eventos esperan.
 */
import { bajada, cambio, eventosDe, linaje, nombreDe, transicionDe, type Maquina } from './maquina.ts';

export interface Configuracion {
  readonly maquina: Maquina;
  readonly llegan: readonly string[];
}

export type Fase =
  | { readonly tipo: 'quieta' }
  | { readonly tipo: 'pregunta'; readonly evento: string; readonly quien: string }
  | {
      readonly tipo: 'cambia';
      readonly evento: string;
      readonly salen: readonly string[];
      readonly entran: readonly string[];
    };

export interface Atendido {
  readonly evento: string;
  /** Quién se hizo cargo, o `null` si no lo quiso nadie. */
  readonly por: string | null;
}

export interface Estado {
  readonly maquina: Maquina;
  /** En qué estados está, de fuera adentro. Si no hay nada a medias, el último no contiene a ninguno. */
  readonly activos: readonly string[];
  readonly cola: readonly string[];
  readonly fase: Fase;
  readonly atendidos: readonly Atendido[];
  readonly recibidos: number;
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'mandar'; readonly evento: string };

/** Un estado, con el nombre que se lee. */
export interface Quien {
  readonly id: string;
  readonly nombre: string;
}

export type Suceso =
  | { readonly tipo: 'coge' | 'se-olvida'; readonly evento: string; readonly quien: Quien }
  | { readonly tipo: 'sube' | 'trata'; readonly evento: string; readonly quien: Quien; readonly hacia: Quien }
  | { readonly tipo: 'sale' | 'entra'; readonly quien: Quien }
  | { readonly tipo: 'llega'; readonly evento: string; readonly espera: boolean }
  | { readonly tipo: 'cola-llena' | 'no-existe'; readonly evento: string }
  | { readonly tipo: 'nada-que-hacer' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export const SITIOS = 8;
const QUIETA: Fase = { tipo: 'quieta' };

export function iniciar({ maquina, llegan }: Configuracion): Estado {
  const cola = llegan.slice(0, SITIOS);
  return {
    maquina,
    activos: [...linaje(maquina, maquina.inicial).toReversed(), ...bajada(maquina, maquina.inicial).slice(1)],
    cola,
    fase: QUIETA,
    atendidos: [],
    recibidos: cola.length,
  };
}

/** Los eventos que han llegado, del primero al último, y en qué han quedado. */
export type Recibido =
  | (Atendido & { readonly como: 'atendido' })
  | { readonly como: 'pregunta' | 'espera'; readonly evento: string };

export const recibidosDe = ({ atendidos, fase, cola }: Estado): readonly Recibido[] => [
  ...atendidos.map((atendido): Recibido => ({ ...atendido, como: 'atendido' })),
  ...(fase.tipo === 'pregunta' ? [{ como: 'pregunta', evento: fase.evento } as const] : []),
  ...cola.map((evento): Recibido => ({ como: 'espera', evento })),
];

/** El de más adentro, que es al primero al que se pregunta. */
export const hojaActiva = ({ activos }: Estado): string => activos.at(-1) ?? '';

function coger(estado: Estado): Paso {
  const [evento, ...cola] = estado.cola;
  if (evento === undefined) return { estado, sucesos: [{ tipo: 'nada-que-hacer' }] };
  const id = hojaActiva(estado);
  return {
    estado: { ...estado, cola, fase: { tipo: 'pregunta', evento, quien: id } },
    sucesos: [{ tipo: 'coge', evento, quien: { id, nombre: nombreDe(estado.maquina, id) } }],
  };
}

const anotar = (estado: Estado, atendido: Atendido, fase: Fase): Estado => ({
  ...estado,
  fase,
  atendidos: [...estado.atendidos, atendido],
});

function preguntar(estado: Estado, evento: string, id: string): Paso {
  const { maquina } = estado;
  const llamar = (cual: string): Quien => ({ id: cual, nombre: nombreDe(maquina, cual) });
  const quien = llamar(id);

  const transicion = transicionDe(maquina, id, evento);
  if (transicion !== undefined) {
    const { salen, entran } = cambio(maquina, hojaActiva(estado), transicion.hacia);
    const fase: Fase =
      salen.length + entran.length === 0 ? QUIETA : { tipo: 'cambia', evento, salen, entran };
    return {
      estado: anotar(estado, { evento, por: id }, fase),
      sucesos: [{ tipo: 'trata', evento, quien, hacia: llamar(transicion.hacia) }],
    };
  }

  const [, madre] = linaje(maquina, id);
  return madre === undefined
    ? {
        estado: anotar(estado, { evento, por: null }, QUIETA),
        sucesos: [{ tipo: 'se-olvida', evento, quien }],
      }
    : {
        estado: { ...estado, fase: { tipo: 'pregunta', evento, quien: madre } },
        sucesos: [{ tipo: 'sube', evento, quien, hacia: llamar(madre) }],
      };
}

function cambiar(estado: Estado, fase: Fase & { readonly tipo: 'cambia' }): Paso {
  const { maquina, activos } = estado;
  const { salen, entran } = fase;
  const sale = salen[0];
  const id = sale ?? entran[0] ?? '';
  const faltan =
    sale === undefined ? { ...fase, entran: entran.slice(1) } : { ...fase, salen: salen.slice(1) };
  return {
    estado: {
      ...estado,
      activos: sale === undefined ? [...activos, id] : activos.filter((activo) => activo !== id),
      fase: faltan.salen.length + faltan.entran.length === 0 ? QUIETA : faltan,
    },
    sucesos: [{ tipo: sale === undefined ? 'entra' : 'sale', quien: { id, nombre: nombreDe(maquina, id) } }],
  };
}

function mandar(estado: Estado, evento: string): Paso {
  const { maquina, cola, fase, recibidos } = estado;
  if (!eventosDe(maquina).includes(evento)) return { estado, sucesos: [{ tipo: 'no-existe', evento }] };
  if (cola.length >= SITIOS) return { estado, sucesos: [{ tipo: 'cola-llena', evento }] };
  return {
    estado: { ...estado, cola: [...cola, evento], recibidos: recibidos + 1 },
    sucesos: [{ tipo: 'llega', evento, espera: fase.tipo !== 'quieta' }],
  };
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'mandar') return mandar(estado, accion.evento);
  const { fase } = estado;
  switch (fase.tipo) {
    case 'quieta':
      return coger(estado);
    case 'pregunta':
      return preguntar(estado, fase.evento, fase.quien);
    case 'cambia':
      return cambiar(estado, fase);
  }
}

export const siguiente = ({ cola, fase }: Estado): Accion | null =>
  fase.tipo === 'quieta' && cola.length === 0 ? null : { tipo: 'seguir' };
