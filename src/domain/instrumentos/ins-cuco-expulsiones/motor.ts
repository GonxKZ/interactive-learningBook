import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './palabras.ts';
import { deClave, examinar, piezas, todasLasPiezas } from './piezas.ts';
import {
  casillaDe,
  clavesDentro,
  dejar,
  dondeEsta,
  esClave,
  grupoDe,
  laOtra,
  loQueHay,
  sinNada,
  TOPE,
} from './tablas.ts';
import type { Tabla, Tablas } from './tablas.ts';

export type Accion =
  | { readonly tipo: 'meter'; readonly clave: number }
  /** La que está en el aire va a su casilla. */
  | { readonly tipo: 'posar' };

export interface Configuracion {
  /** Cuántas casillas de cada tabla se ven. */
  readonly casillas: number;
  /** Las que ya están metidas al empezar, en el orden en que llegaron. */
  readonly dentro: readonly number[];
  /** Las que llegan después si nadie toca nada. */
  readonly guion: readonly number[];
}

export interface EnElAire {
  readonly clave: number;
  /** La tabla a la que va. */
  readonly hacia: Tabla;
}

export interface Estado {
  readonly tablas: Tablas;
  readonly enElAire: EnElAire | null;
  /** Las que van en la inserción que está en marcha o en la última que hubo. */
  readonly expulsiones: number;
  /** Se ha llegado al tope, y la que está en el aire se queda sin sitio. */
  readonly rendido: boolean;
  readonly guion: readonly number[];
}

export type Hecho =
  | { readonly tipo: 'llega'; readonly clave: number }
  | {
      readonly tipo: 'se-posa';
      readonly clave: number;
      readonly tabla: Tabla;
      readonly casilla: number;
      /** La que estaba ahí, si había alguna. */
      readonly sale: number | null;
    }
  | {
      readonly tipo: 'se-rinde';
      readonly clave: number;
      readonly claves: number;
      readonly casillas: number;
    }
  | { readonly tipo: 'ya-esta' | 'no-vale'; readonly clave: number }
  | { readonly tipo: 'hay-una-en-el-aire'; readonly clave: number }
  | { readonly tipo: 'nada-en-el-aire' | 'hay-que-rehacer' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

interface Paso {
  readonly estado: Estado;
  readonly hechos: readonly Hecho[];
}

const nada = (estado: Estado, hecho: Hecho): Paso => ({ estado, hechos: [hecho] });

function meter(estado: Estado, clave: number): Paso {
  if (estado.rendido) return nada(estado, { tipo: 'hay-que-rehacer' });
  if (estado.enElAire !== null) {
    return nada(estado, { tipo: 'hay-una-en-el-aire', clave: estado.enElAire.clave });
  }
  if (!esClave(estado.tablas, clave)) return nada(estado, { tipo: 'no-vale', clave });
  if (dondeEsta(estado.tablas, clave) !== null) return nada(estado, { tipo: 'ya-esta', clave });
  return {
    estado: { ...estado, enElAire: { clave, hacia: 0 }, expulsiones: 0 },
    hechos: [{ tipo: 'llega', clave }],
  };
}

function posar(estado: Estado): Paso {
  const { enElAire, tablas } = estado;
  if (estado.rendido) return nada(estado, { tipo: 'hay-que-rehacer' });
  if (enElAire === null) return nada(estado, { tipo: 'nada-en-el-aire' });
  const { clave, hacia: tabla } = enElAire;
  const casilla = casillaDe(clave, tabla);
  const sale = loQueHay(tablas, { tabla, casilla });
  const quedan = dejar(tablas, clave, tabla);
  const sePosa: Hecho = { tipo: 'se-posa', clave, tabla, casilla, sale };
  if (sale === null) {
    return { estado: { ...estado, tablas: quedan, enElAire: null }, hechos: [sePosa] };
  }
  const expulsiones = estado.expulsiones + 1;
  const rendido = expulsiones === TOPE;
  const grupo = grupoDe(clavesDentro(quedan), sale);
  return {
    estado: {
      ...estado,
      ...{ tablas: quedan, enElAire: { clave: sale, hacia: laOtra(tabla) }, expulsiones, rendido },
    },
    hechos: [
      sePosa,
      ...(rendido
        ? [
            {
              ...({ tipo: 'se-rinde', clave: sale } as const),
              ...{ claves: grupo.claves.length, casillas: grupo.casillas.length },
            },
          ]
        : []),
    ],
  };
}

/** Lo que cambia y, además, las claves de las que habla el suceso. */
function afectadas(antes: Estado, ahora: Estado, hecho: Hecho): readonly string[] {
  const cambian = [...new Set([...todasLasPiezas(antes), ...todasLasPiezas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );
  return hecho.tipo === 'se-rinde' ? [deClave(hecho.clave), 'grupo'] : cambian;
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado: ahora, hechos } = accion.tipo === 'meter' ? meter(estado, accion.clave) : posar(estado);
  const sucesos = hechos.map((hecho): Suceso => ({ ...hecho, piezas: afectadas(estado, ahora, hecho) }));
  if (ahora === estado || accion.tipo === 'posar') return { estado: ahora, sucesos };
  // Quien mete la que tocaba sigue el guion, y quien mete otra lo abandona.
  const guion = accion.clave === estado.guion[0] ? estado.guion.slice(1) : [];
  return { estado: { ...ahora, guion }, sucesos };
}

function siguiente({ enElAire, rendido, guion }: Estado): Accion | null {
  if (rendido) return null;
  if (enElAire !== null) return { tipo: 'posar' };
  const [clave] = guion;
  return clave === undefined ? null : { tipo: 'meter', clave };
}

/** Las tablas con unas cuantas claves ya metidas, como las dejaría el programa. */
function conTodas({ casillas, dentro }: Configuracion): Tablas {
  let estado: Estado = {
    ...{ tablas: sinNada(casillas), enElAire: null, expulsiones: 0 },
    ...{ rendido: false, guion: dentro },
  };
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    ({ estado } = reducir(estado, accion));
  }
  return estado.tablas;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cuco-expulsiones',
  iniciar: (configuracion) => ({
    ...{ tablas: conTodas(configuracion), enElAire: null, expulsiones: 0 },
    ...{ rendido: false, guion: configuracion.guion },
  }),
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cada clave está en una de sus dos casillas',
      seCumple: ({ tablas }) =>
        ([0, 1] as const).every((tabla) =>
          tablas[tabla].every((clave, casilla) => clave === null || casillaDe(clave, tabla) === casilla),
        ),
    },
    {
      nombre: 'ninguna clave está en dos sitios a la vez',
      seCumple: ({ tablas, enElAire }) => {
        const claves = [...clavesDentro(tablas), ...(enElAire === null ? [] : [enElAire.clave])];
        return new Set(claves).size === claves.length;
      },
    },
    {
      nombre: 'no hay más expulsiones que las que aguanta el programa',
      seCumple: ({ expulsiones, rendido }) => expulsiones <= TOPE && rendido === (expulsiones === TOPE),
    },
  ],
};
