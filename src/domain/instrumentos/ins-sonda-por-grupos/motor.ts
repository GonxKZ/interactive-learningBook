import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cabeOtra, conOtra, grupoCon, grupoEn, GRUPOS, vaciasDe } from './corro.ts';
import type { Grupo, Paso } from './corro.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';

export type Accion =
  | { readonly tipo: 'meter' | 'buscar'; readonly clave: string; readonly desde: number }
  /** Saltar al grupo que toca y mirarlo. */
  | { readonly tipo: 'seguir' }
  /** Llenar un grupo en el que cabe otra, o vaciar unas cuantas casillas de uno lleno. */
  | { readonly tipo: 'cambiar'; readonly grupo: number };

/** Una clave que se sigue y el grupo por el que empieza su camino. */
export interface Conocida {
  readonly clave: string;
  readonly desde: number;
}

export interface Configuracion {
  readonly paso: Paso;
  readonly grupos: readonly Grupo[];
  readonly conocidas: readonly Conocida[];
  /** Se ha vaciado una casilla de un grupo por el que habían pasado otras claves. */
  readonly trucada: boolean;
  readonly guion: readonly Accion[];
}

export interface EnCurso {
  readonly hace: 'meter' | 'buscar';
  readonly clave: string;
  readonly desde: number;
}

/** Cómo acabó de buscar una clave: en qué grupo, o `null` si no la encontró. */
export interface Acabada {
  readonly hace: 'meter' | 'buscar';
  readonly clave: string;
  readonly donde: number | null;
}

export interface Estado extends Configuracion {
  readonly enCurso: EnCurso | null;
  /** Los grupos que ha mirado la clave de ahora, o la última que hubo. */
  readonly camino: readonly number[];
  readonly acabadas: readonly Acabada[];
  /** Los que se han mirado entre todas. */
  readonly miradas: number;
}

/** Lo que se encuentra en un grupo: está lleno, hay sitio, está la clave, hay una vacía que corta, o ya no quedan más. */
export type Hallazgo = 'lleno' | 'entra' | 'esta' | 'corta' | 'no-quedan';

export type Hecho =
  | {
      readonly tipo: 'mira';
      readonly hace: 'meter' | 'buscar';
      readonly clave: string;
      readonly grupo: number;
      /** Cuántos grupos se ha saltado para llegar. En el primero, 0. */
      readonly salto: number;
      readonly halla: Hallazgo;
      /** El grupo en el que está de verdad, si la búsqueda la da por perdida estando. */
      readonly perdidaEn: number | null;
    }
  | { readonly tipo: 'cambia'; readonly grupo: number; readonly lleno: boolean }
  | { readonly tipo: 'a-medias' | 'nada-en-marcha' | 'no-hay-grupo' }
  | { readonly tipo: 'ya-dentro'; readonly clave: string };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

export const dondeEsta = ({ grupos }: Pick<Estado, 'grupos'>, clave: string): number | null => {
  const lugar = grupos.findIndex(({ claves }) => claves.includes(clave));
  return lugar === -1 ? null : lugar;
};

function hallar(grupo: Grupo, { hace, clave }: EnCurso, intento: number): Hallazgo {
  if (hace === 'meter' && cabeOtra(grupo)) return 'entra';
  if (hace === 'buscar' && grupo.claves.includes(clave)) return 'esta';
  if (hace === 'buscar' && vaciasDe(grupo) > 0) return 'corta';
  return intento === GRUPOS - 1 ? 'no-quedan' : 'lleno';
}

/** Si una búsqueda desde el principio da con la clave. */
function seEncuentra(estado: Estado, { clave, desde }: Conocida): boolean {
  const enCurso = { hace: 'buscar', clave, desde } as const;
  for (let intento = 0; intento < GRUPOS; intento++) {
    const grupo = estado.grupos[grupoEn(estado.paso, desde, intento)] ?? grupoCon(0);
    const halla = hallar(grupo, enCurso, intento);
    if (halla !== 'lleno') return halla === 'esta';
  }
  return false;
}

interface Dado {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

function mirar(antes: Estado, enCurso: EnCurso, camino: readonly number[]): Dado {
  const { hace, clave, desde } = enCurso;
  const intento = camino.length;
  const lugar = grupoEn(antes.paso, desde, intento);
  const grupo = antes.grupos[lugar] ?? grupoCon(0);
  const halla = hallar(grupo, enCurso, intento);
  const donde = halla === 'entra' || halla === 'esta' ? lugar : null;
  const estaEn = dondeEsta(antes, clave);
  return {
    estado: {
      ...antes,
      grupos:
        halla === 'entra'
          ? antes.grupos.map((uno, cual) => (cual === lugar ? conOtra(uno, clave) : uno))
          : antes.grupos,
      conocidas: halla === 'entra' ? [...antes.conocidas, { clave, desde }] : antes.conocidas,
      enCurso: halla === 'lleno' ? enCurso : null,
      camino: [...camino, lugar],
      acabadas: halla === 'lleno' ? antes.acabadas : [...antes.acabadas, { hace, clave, donde }],
      miradas: antes.miradas + 1,
    },
    hecho: {
      ...{ tipo: 'mira', hace, clave, grupo: lugar, halla },
      salto: intento === 0 ? 0 : antes.paso === 'creciente' ? intento : 1,
      perdidaEn: hace === 'buscar' && (halla === 'corta' || halla === 'no-quedan') ? estaEn : null,
    },
  };
}

function cambiar(estado: Estado, lugar: number): Dado {
  const grupo = estado.grupos[lugar];
  if (grupo === undefined) return { estado, hecho: { tipo: 'no-hay-grupo' } };
  const lleno = cabeOtra(grupo);
  const claves = grupo.claves.length;
  const otro = grupoCon(lleno ? 16 - claves : Math.max(0, 10 - claves), 0, grupo.claves);
  return {
    estado: {
      ...estado,
      grupos: estado.grupos.map((uno, cual) => (cual === lugar ? otro : uno)),
      // Vaciar a mano puede dejar perdidas a las que pasaron de largo.
      trucada: estado.trucada || !lleno,
    },
    hecho: { tipo: 'cambia', grupo: lugar, lleno },
  };
}

function aplicar(estado: Estado, accion: Accion): Dado {
  if (accion.tipo === 'seguir') {
    return estado.enCurso === null
      ? { estado, hecho: { tipo: 'nada-en-marcha' } }
      : mirar(estado, estado.enCurso, estado.camino);
  }
  if (estado.enCurso !== null) return { estado, hecho: { tipo: 'a-medias' } };
  if (accion.tipo === 'cambiar') return cambiar(estado, accion.grupo);
  const { tipo: hace, clave, desde } = accion;
  if (estado.grupos[desde] === undefined) return { estado, hecho: { tipo: 'no-hay-grupo' } };
  if (hace === 'meter' && dondeEsta(estado, clave) !== null) {
    return { estado, hecho: { tipo: 'ya-dentro', clave } };
  }
  return mirar(estado, { hace, clave, desde }, []);
}

const esLoMismo = (una: Accion, otra: Accion | undefined): boolean =>
  JSON.stringify(una) === JSON.stringify(otra);

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado: ahora, hecho } = aplicar(estado, accion);
  const cambian = piezas().filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  const sucesos: readonly Suceso[] = [
    {
      ...hecho,
      piezas: hecho.tipo === 'mira' ? [...new Set([`grupo-${hecho.grupo}`, ...cambian])] : cambian,
    },
  ];
  if (ahora === estado || accion.tipo === 'seguir') return { estado: ahora, sucesos };
  // Quien hace lo que tocaba sigue el guion, y quien hace otra cosa lo abandona.
  const guion = esLoMismo(accion, estado.guion[0]) ? estado.guion.slice(1) : [];
  return { estado: { ...ahora, guion }, sucesos };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-sonda-por-grupos',
  iniciar: (configuracion) => ({
    ...configuracion,
    ...{ enCurso: null, camino: [], acabadas: [], miradas: 0 },
  }),
  reducir,
  siguiente: ({ enCurso, guion }) => (enCurso === null ? (guion[0] ?? null) : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'ninguna clave mira dos veces el mismo grupo',
      seCumple: ({ camino }) => new Set(camino).size === camino.length,
    },
    {
      nombre: 'toda clave que está en la tabla se encuentra al buscarla',
      seCumple: (estado) =>
        estado.conocidas.every(
          (conocida) => dondeEsta(estado, conocida.clave) === null || seEncuentra(estado, conocida),
        ),
      exigible: ({ trucada }) => !trucada,
    },
    {
      nombre: 'en un grupo no hay más de dieciséis casillas',
      seCumple: ({ grupos }) => grupos.every((grupo) => vaciasDe(grupo) >= 0 && grupo.borradas >= 0),
    },
  ],
};
