/** Se llama a una operación con cosas de varios tipos y se mira qué trozo de programa se ejecuta en cada una. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  OPERACIONES,
  POR_QUE,
  SEGUN_CARDELLI_Y_WEGNER,
  SEGUN_STRACHEY,
  clasificar,
  nombreDe,
} from './operaciones.ts';
import type { Clase, Dato, IdOperacion, Respuesta } from './operaciones.ts';

export interface Configuracion {
  readonly operacion: IdOperacion;
  readonly guion: readonly Dato[];
}

export interface Estado extends Configuracion {
  readonly hechas: readonly Dato[];
  /** Se dice al final, cuando ya se ha visto lo que hace. */
  readonly clasificada: boolean;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'llama'; readonly dato: Dato }
  | { readonly tipo: 'cambia-la-operacion'; readonly operacion: IdOperacion };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({
      readonly tipo: 'llamada';
      readonly operacion: IdOperacion;
      readonly dato: Dato;
      /** Si ese trozo ya se había ejecutado con otro dato. */
      readonly repetido: boolean;
    } & ConPiezas)
  | ({ readonly tipo: 'clasifica'; readonly clase: Clase } & ConPiezas)
  | ({ readonly tipo: 'cambia'; readonly operacion: IdOperacion } & ConPiezas)
  | { readonly tipo: 'repetido'; readonly dato: Dato }
  | { readonly tipo: 'ya-esta' };

const empezar = ({ operacion, guion }: Configuracion): Estado => ({
  operacion,
  guion,
  hechas: [],
  clasificada: false,
});

const responder = ({ operacion }: Estado, dato: Dato): Respuesta => OPERACIONES[operacion].responder(dato);

/** Los trozos de programa distintos que se han ejecutado, por orden. */
export const cuerposDe = (estado: Estado): readonly string[] => [
  ...new Set(
    estado.hechas.flatMap((dato) => {
      const respuesta = responder(estado, dato);
      return respuesta.vale ? [respuesta.cuerpo] : [];
    }),
  ),
];

/** Cuántas veces ha habido que convertir lo que se daba. */
export const conversionesDe = (estado: Estado): number =>
  estado.hechas.filter((dato) => {
    const respuesta = responder(estado, dato);
    return respuesta.vale && respuesta.conversion !== null;
  }).length;

const SUELTA = { padre: null, partes: [], relaciones: [] } as const;

const veces = (cuantas: number): string => (cuantas === 1 ? 'una llamada' : `${cuantas} llamadas`);

function piezaDeLlamada(estado: Estado, dato: Dato, id: IdPieza): PiezaViva {
  const respuesta = responder(estado, dato);
  const comun = {
    id,
    padre: 'llamadas',
    nombre: `\`${OPERACIONES[estado.operacion].llamada(dato)}\``,
    partes: [],
  };
  if (!respuesta.vale)
    return {
      ...comun,
      valor: 'no compila',
      explicacion: `Se le da ${nombreDe(dato)}, y ${respuesta.porque}.`,
      relaciones: [],
    };
  const { cuerpo, conversion, deLaTabla } = respuesta;
  const antes = conversion ?? 'Lo que se le da llega tal cual';
  return {
    ...comun,
    valor: `ejecuta ${cuerpo}`,
    explicacion: `${antes}.${deLaTabla === null ? '' : ` Dentro usa ${deLaTabla}.`}`,
    relaciones: [
      {
        tipo: 'controla',
        hacia: `cuerpos/${cuerposDe(estado).indexOf(cuerpo) + 1}`,
        explicacion: 'Es el trozo de programa que se ejecuta.',
      },
    ],
  };
}

function piezaDeCuerpo(estado: Estado, cuerpo: string, id: IdPieza): PiezaViva {
  const suyas = estado.hechas.filter((dato) => {
    const respuesta = responder(estado, dato);
    return respuesta.vale && respuesta.cuerpo === cuerpo;
  });
  return {
    id,
    padre: 'cuerpos',
    nombre: cuerpo.charAt(0).toUpperCase() + cuerpo.slice(1),
    valor: veces(suyas.length),
    explicacion: `Lo ha escrito alguien una vez. Se ha ejecutado con ${suyas.map(nombreDe).join(', ')}.`,
    partes: [],
    relaciones: [],
  };
}

const RAICES = ['operacion', 'llamadas', 'cuerpos'] as const;

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { operacion, guion, hechas, clasificada } = estado;
  const cuerpos = cuerposDe(estado);
  const [grupo, cual] = id.split('/');
  if (cual !== undefined) {
    const indice = Number(cual) - 1;
    if (grupo === 'llamadas') {
      const dato = hechas[indice];
      return dato === undefined ? null : piezaDeLlamada(estado, dato, id);
    }
    const cuerpo = grupo === 'cuerpos' ? cuerpos[indice] : undefined;
    return cuerpo === undefined ? null : piezaDeCuerpo(estado, cuerpo, id);
  }
  const { nombre, lenguaje, escrita } = OPERACIONES[operacion];
  switch (id) {
    case 'operacion':
      return { ...SUELTA, id, nombre, valor: lenguaje, explicacion: escrita };
    case 'llamadas':
      return {
        ...SUELTA,
        id,
        nombre: 'Lo que se le ha dado',
        valor: hechas.length === 0 ? 'nada todavía' : veces(hechas.length),
        explicacion:
          guion.length === 0
            ? 'Puedes darle más cosas.'
            : `Queda por darle ${guion.map(nombreDe).join(', ')}.`,
        partes: hechas.map((_, indice): IdPieza => `llamadas/${indice + 1}`),
      };
    case 'cuerpos':
      return {
        ...SUELTA,
        id,
        nombre: 'Los trozos de programa que se han ejecutado',
        valor:
          cuerpos.length === 0
            ? 'ninguno todavía'
            : cuerpos.length === 1
              ? 'uno'
              : `${cuerpos.length} distintos`,
        explicacion: 'Cada uno se ha escrito aparte, y alguien ha tenido que escribirlo.',
        partes: cuerpos.map((_, indice): IdPieza => `cuerpos/${indice + 1}`),
      };
    case 'clase': {
      if (!clasificada) return null;
      const clase = clasificar(operacion);
      return {
        ...SUELTA,
        id,
        nombre: 'Qué clase de polimorfismo es',
        valor: `Para Strachey, ${SEGUN_STRACHEY[clase]}. Para Cardelli y Wegner, ${SEGUN_CARDELLI_Y_WEGNER[clase]}`,
        explicacion: POR_QUE[clase],
        relaciones: [
          { tipo: 'describe', hacia: 'operacion', explicacion: 'Se decide por lo que hace con cada tipo.' },
        ],
      };
    }
    default:
      return null;
  }
}

const raicesDe = ({ clasificada }: Estado): readonly IdPieza[] =>
  clasificada ? [...RAICES, 'clase'] : RAICES;

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  raicesDe(ahora)
    .flatMap((id): readonly IdPieza[] => [id, ...(examinar(ahora, id)?.partes ?? [])])
    .filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function llamar(estado: Estado, dato: Dato, guion: readonly Dato[]): Transicion<Estado, Suceso> {
  const siguiente = { ...estado, guion, hechas: [...estado.hechas, dato] };
  const respuesta = responder(estado, dato);
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'llamada',
        operacion: estado.operacion,
        dato,
        repetido: respuesta.vale && cuerposDe(estado).includes(respuesta.cuerpo),
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const [dato, ...resto] = estado.guion;
  if (dato !== undefined) return llamar(estado, dato, resto);
  if (estado.clasificada) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const siguiente = { ...estado, clasificada: true };
  return {
    estado: siguiente,
    sucesos: [
      { tipo: 'clasifica', clase: clasificar(estado.operacion), piezas: cambiadas(estado, siguiente) },
    ],
  };
}

function contarLlamada(operacion: IdOperacion, dato: Dato, repetido: boolean): string {
  const { llamada, responder: contestar } = OPERACIONES[operacion];
  const respuesta = contestar(dato);
  const que = `\`${llamada(dato)}\``;
  if (!respuesta.vale) return `${que} no compila, porque ${respuesta.porque}.`;
  const { cuerpo, conversion, deLaTabla } = respuesta;
  return [
    conversion === null ? '' : `${conversion}. `,
    `${que} ejecuta ${cuerpo}${repetido ? ', el mismo de antes' : ''}.`,
    deLaTabla === null ? '' : ` Dentro usa ${deLaTabla}.`,
  ].join('');
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-polimorfismo-segun-strachey',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'llama': {
        const { dato } = accion;
        return estado.hechas.includes(dato)
          ? { estado, sucesos: [{ tipo: 'repetido', dato }] }
          : llamar(
              estado,
              dato,
              estado.guion.filter((uno) => uno !== dato),
            );
      }
      case 'cambia-la-operacion': {
        // Se le dan las mismas cosas a la otra, para poder comparar.
        const guion = [...estado.hechas, ...estado.guion];
        const siguiente = empezar({ operacion: accion.operacion, guion });
        return {
          estado: siguiente,
          sucesos: [{ tipo: 'cambia', operacion: accion.operacion, piezas: cambiadas(estado, siguiente) }],
        };
      }
    }
  },
  siguiente: ({ guion, clasificada }) => (guion.length === 0 && clasificada ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue': {
        const [dato] = estado.guion;
        if (dato !== undefined) return `Le da ${nombreDe(dato)}`;
        return estado.clasificada ? 'No queda nada que darle' : 'Dice qué clase de polimorfismo es';
      }
      case 'llama':
        return `Le da ${nombreDe(accion.dato)}`;
      case 'cambia-la-operacion':
        return `Prueba con ${OPERACIONES[accion.operacion].nombre}`;
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'llamada':
        return {
          texto: contarLlamada(suceso.operacion, suceso.dato, suceso.repetido),
          piezas: suceso.piezas,
        };
      case 'clasifica':
        return {
          texto: `${POR_QUE[suceso.clase]} Para Strachey, ${SEGUN_STRACHEY[suceso.clase]}. Para Cardelli y Wegner, ${SEGUN_CARDELLI_Y_WEGNER[suceso.clase]}.`,
          piezas: suceso.piezas,
        };
      case 'cambia':
        return {
          texto: `Ahora se le dan las mismas cosas a ${OPERACIONES[suceso.operacion].nombre}, de ${OPERACIONES[suceso.operacion].lenguaje}.`,
          piezas: suceso.piezas,
        };
      case 'repetido':
        return {
          texto: `Ya se le había dado ${nombreDe(suceso.dato)}, y volvería a hacer lo mismo.`,
        };
      case 'ya-esta':
        return { texto: 'Ya se ha visto todo lo que había en la lista. Puedes darle otra cosa.' };
    }
  },
  piezas: raicesDe,
  examinar,
  invariantes: [
    {
      nombre: 'no se dice de qué clase es hasta haberle dado todo lo de la lista',
      seCumple: ({ clasificada, guion }) => !clasificada || guion.length === 0,
    },
    {
      nombre: 'si no es sobrecarga, hay un trozo como mucho',
      seCumple: (estado) => clasificar(estado.operacion) === 'sobrecarga' || cuerposDe(estado).length <= 1,
    },
  ],
};
