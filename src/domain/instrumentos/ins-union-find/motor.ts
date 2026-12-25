import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  aplanar,
  caminoDe,
  colgar,
  grupoDe,
  jefeDe,
  losQueSeAplanan,
  profundidadDe,
  sueltos,
} from './conjuntos.ts';
import type { Conjuntos, Motivo } from './conjuntos.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, idDe, piezas } from './piezas.ts';

export type Accion =
  | { readonly tipo: 'unir'; readonly uno: number; readonly otro: number }
  | { readonly tipo: 'buscar'; readonly quien: number };

export interface Configuracion {
  readonly cuantos: number;
  /** Si se mira el rango para decidir quién cuelga de quién. */
  readonly porRango: boolean;
  /** Si cada búsqueda deja a los del camino colgando del jefe. */
  readonly aplanando: boolean;
  /** Lo que hará el programa si nadie toca nada. */
  readonly guion: readonly Accion[];
}

export interface Estado extends Conjuntos {
  readonly porRango: boolean;
  readonly aplanando: boolean;
  /** Los que se han seguido en todas las búsquedas. */
  readonly enlaces: number;
  readonly busquedas: number;
  readonly guion: readonly Accion[];
}

export type Hecho =
  | {
      readonly tipo: 'sube';
      /** Desde el elemento por el que se pregunta hasta su jefe. */
      readonly camino: readonly number[];
      /** Los que a la vuelta quedan colgando del jefe. */
      readonly aplanados: readonly number[];
    }
  | {
      readonly tipo: 'cuelga';
      readonly quien: number;
      readonly de: number;
      readonly motivo: Motivo;
      /** El que tiene ahora el jefe de los dos. */
      readonly rango: number;
    }
  | { readonly tipo: 'ya-juntos'; readonly jefe: number }
  | { readonly tipo: 'no-existe'; readonly quien: number };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

function buscar(estado: Estado, quien: number): Paso {
  const camino = caminoDe(estado.padre, quien);
  return {
    estado: {
      ...estado,
      padre: estado.aplanando ? aplanar(estado.padre, camino) : estado.padre,
      enlaces: estado.enlaces + camino.length - 1,
      busquedas: estado.busquedas + 1,
    },
    hecho: { tipo: 'sube', camino, aplanados: estado.aplanando ? losQueSeAplanan(camino) : [] },
  };
}

function unir(estado: Estado, uno: number, otro: number): readonly Paso[] {
  const primera = buscar(estado, uno);
  const segunda = buscar(primera.estado, otro);
  const actual = segunda.estado;
  const [jefe, delOtro] = [jefeDe(actual.padre, uno), jefeDe(actual.padre, otro)];
  if (jefe === delOtro) return [primera, segunda, { estado: actual, hecho: { tipo: 'ya-juntos', jefe } }];
  const { conjuntos, quien, de, motivo } = colgar(actual, jefe, delOtro, actual.porRango);
  return [
    primera,
    segunda,
    {
      estado: { ...actual, ...conjuntos },
      hecho: { tipo: 'cuelga', quien, de, motivo, rango: conjuntos.rango[de] ?? 0 },
    },
  ];
}

function aplicar(estado: Estado, accion: Accion): readonly Paso[] {
  const pedidos = accion.tipo === 'unir' ? [accion.uno, accion.otro] : [accion.quien];
  const falta = pedidos.find((quien) => estado.padre[quien] === undefined);
  if (falta !== undefined) return [{ estado, hecho: { tipo: 'no-existe', quien: falta } }];
  return accion.tipo === 'unir' ? unir(estado, accion.uno, accion.otro) : [buscar(estado, accion.quien)];
}

/** Las piezas que cambian en un paso y, si se ha subido por un camino, las del camino. */
function afectadas(antes: Estado, { estado, hecho }: Paso): readonly string[] {
  const cambiadas = piezas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  const delCamino = hecho.tipo === 'sube' ? hecho.camino.map(idDe) : [];
  return [...new Set([...delCamino, ...cambiadas])];
}

const esLoMismo = (una: Accion, otra: Accion | undefined): boolean =>
  JSON.stringify(una) === JSON.stringify(otra);

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  let antes = estado;
  const sucesos = aplicar(estado, accion).map((paso): Suceso => {
    const suceso = { ...paso.hecho, piezas: afectadas(antes, paso) };
    antes = paso.estado;
    return suceso;
  });
  if (antes === estado) return { estado, sucesos };
  // Quien hace lo que tocaba sigue el guion, y quien hace otra cosa lo abandona.
  const guion = esLoMismo(accion, estado.guion[0]) ? estado.guion.slice(1) : [];
  return { estado: { ...antes, guion }, sucesos };
}

/** Los jefes con lo que miden sus grupos: cuántos son y a cuántos enlaces está el que más. */
const gruposDe = ({ padre, rango }: Estado) =>
  padre.flatMap((de, jefe) => {
    if (de !== jefe) return [];
    const suyos = grupoDe(padre, jefe);
    const altura = Math.max(...suyos.map((quien) => profundidadDe(padre, quien)));
    return [{ cuantos: suyos.length, altura, rango: rango[jefe] ?? 0 }];
  });

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-union-find',
  iniciar: ({ cuantos, porRango, aplanando, guion }) => ({
    ...sueltos(cuantos),
    porRango,
    aplanando,
    enlaces: 0,
    busquedas: 0,
    guion,
  }),
  reducir,
  siguiente: ({ guion }) => guion[0] ?? null,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'siguiendo los enlaces se llega siempre a uno que se apunta a sí mismo',
      seCumple: ({ padre }) =>
        padre.every((_, quien) => {
          const jefe = jefeDe(padre, quien);
          return padre[jefe] === jefe;
        }),
    },
    {
      nombre: 'el rango de un jefe es un tope de la altura de su árbol',
      seCumple: (estado) => gruposDe(estado).every(({ altura, rango }) => altura <= rango),
      exigible: ({ porRango }) => porRango,
    },
    {
      nombre: 'en un árbol de altura k hay por lo menos 2ᵏ elementos',
      seCumple: (estado) => gruposDe(estado).every(({ altura, cuantos }) => cuantos >= 2 ** altura),
      exigible: ({ porRango }) => porRango,
    },
    {
      nombre: 'ninguna búsqueda sigue tantos enlaces como elementos hay',
      seCumple: ({ padre, enlaces, busquedas }) => enlaces <= busquedas * (padre.length - 1),
    },
  ],
};
