/** Una pila de fichas, una por lenguaje, que se ordena por la fecha que se elija. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { FECHAS, LENGUAJES, esFechada } from './lenguajes.ts';
import type { Fecha, Fechada, IdLenguaje, Marca } from './lenguajes.ts';

export interface Configuracion {
  readonly lenguajes: readonly IdLenguaje[];
  /** Por qué fechas se va a ordenar, una detrás de otra. */
  readonly guion: readonly Fecha[];
}

export interface Estado {
  readonly guion: readonly Fecha[];
  /** De arriba abajo, como están en la pila. */
  readonly orden: readonly IdLenguaje[];
  /** Por qué fecha se ha ordenado, y por cuál antes. */
  readonly por: Fecha | null;
  readonly antes: Fecha | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'ordena'; readonly por: Fecha }
  | { readonly tipo: 'quita'; readonly cual: IdLenguaje }
  | { readonly tipo: 'pone'; readonly cual: IdLenguaje };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

/** Dos lenguajes que con una fecha van en un orden y con la otra, en el contrario. */
export type Cruce = readonly [IdLenguaje, IdLenguaje];

export type Suceso =
  | ({
      readonly tipo: 'ordenados';
      readonly por: Fecha;
      readonly antes: Fecha | null;
      readonly fuera: readonly IdLenguaje[];
      readonly cruces: readonly Cruce[];
    } & ConPiezas)
  | ({ readonly tipo: 'cambia-la-pila'; readonly cual: IdLenguaje; readonly entra: boolean } & ConPiezas)
  | { readonly tipo: 'no-hace-falta'; readonly porque: string };

export const NOMBRE_DE_FECHA: Readonly<Record<Fecha, string>> = {
  invencion: 'cuándo se empezó',
  primera: 'cuándo funcionó',
  norma: 'cuándo tuvo norma',
  adopcion: 'cuándo empezó a usarlo gente de fuera',
};

const marcaDe = (cual: IdLenguaje, fecha: Fecha): Marca => LENGUAJES[cual].marcas[fecha];

/** Lo que va antes. Con el mismo año y algún mes sin saber, no se puede decir. */
function comparar(uno: Fechada, otro: Fechada): number {
  if (uno.ano !== otro.ano) return uno.ano - otro.ano;
  return uno.mes === null || otro.mes === null ? 0 : uno.mes - otro.mes;
}

export function cruces(lenguajes: readonly IdLenguaje[], una: Fecha, otra: Fecha): readonly Cruce[] {
  return lenguajes.flatMap((a, indice) =>
    lenguajes.slice(indice + 1).flatMap((b): readonly Cruce[] => {
      const [a1, b1, a2, b2] = [marcaDe(a, una), marcaDe(b, una), marcaDe(a, otra), marcaDe(b, otra)];
      if (!esFechada(a1) || !esFechada(b1) || !esFechada(a2) || !esFechada(b2)) return [];
      return comparar(a1, b1) * comparar(a2, b2) < 0 ? [[a, b]] : [];
    }),
  );
}

/** Los que no tienen esa fecha se quedan debajo, en el orden en que estaban. */
export function ordenar(orden: readonly IdLenguaje[], por: Fecha): readonly IdLenguaje[] {
  const clave = (cual: IdLenguaje): number => {
    const marca = marcaDe(cual, por);
    return esFechada(marca) ? marca.ano * 12 + (marca.mes ?? 0) : Number.MAX_SAFE_INTEGER;
  };
  return orden.toSorted((a, b) => clave(a) - clave(b));
}

const sinFecha = (orden: readonly IdLenguaje[], por: Fecha): readonly IdLenguaje[] =>
  orden.filter((cual) => !esFechada(marcaDe(cual, por)));

export const TODOS: readonly IdLenguaje[] = [
  'c',
  'cpp',
  'erlang',
  'fortran',
  'go',
  'haskell',
  'java',
  'javascript',
  'ml',
  'python',
  'rust',
  'scheme',
];

const nombre = (cual: IdLenguaje): string => LENGUAJES[cual].nombre;

export function enumerar(cosas: readonly string[]): string {
  const ultima = cosas.at(-1) ?? '';
  return cosas.length < 2 ? ultima : `${cosas.slice(0, -1).join(', ')} y ${ultima}`;
}

const escribirMarca = (marca: Marca): string =>
  esFechada(marca) ? marca.cuando : marca.falta === 'no-hay' ? 'no tiene' : 'no se sabe';

const SUELTA = { padre: null, partes: [], relaciones: [] } as const;

const pares = (lista: readonly Cruce[]): string =>
  lista.length === 0 ? 'ninguna' : lista.length === 1 ? 'una' : String(lista.length);

function crucesDe({ orden, por, antes }: Estado): readonly Cruce[] {
  return por === null || antes === null ? [] : cruces(orden, antes, por);
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { orden, por, antes } = estado;
  const [grupo, cual, fecha] = id.split('/');
  if (cual !== undefined) {
    const suyo = orden.find((uno) => uno === cual);
    if (grupo !== 'pila' || suyo === undefined) return null;
    if (fecha !== undefined) {
      const una = FECHAS.find((posible) => posible === fecha);
      if (una === undefined) return null;
      const marca = marcaDe(suyo, una);
      return {
        id,
        padre: `pila/${suyo}`,
        nombre: `${nombre(suyo)}, ${NOMBRE_DE_FECHA[una]}`,
        valor: escribirMarca(marca),
        explicacion: esFechada(marca)
          ? `${marca.que.charAt(0).toUpperCase()}${marca.que.slice(1)}.`
          : marca.porque,
        partes: [],
        relaciones: [],
      };
    }
    const marca = por === null ? null : marcaDe(suyo, por);
    return {
      id,
      padre: 'pila',
      nombre: nombre(suyo),
      valor: `la ${orden.indexOf(suyo) + 1}.ª de ${orden.length}${marca === null ? '' : `, ${escribirMarca(marca)}`}`,
      explicacion:
        marca === null
          ? 'Lleva sus cuatro fechas. Todavía no se ha ordenado por ninguna.'
          : esFechada(marca)
            ? `${marca.que.charAt(0).toUpperCase()}${marca.que.slice(1)}.`
            : `Está al final porque no tiene esta fecha. ${marca.porque}`,
      partes: FECHAS.map((una): IdPieza => `pila/${suyo}/${una}`),
      relaciones: [],
    };
  }
  switch (id) {
    case 'pila':
      return {
        ...SUELTA,
        id,
        nombre: 'Las fichas',
        valor: por === null ? 'sin ordenar por fecha' : `por ${NOMBRE_DE_FECHA[por]}`,
        explicacion: 'De la más antigua a la más nueva. Las que no tienen esa fecha van debajo.',
        partes: orden.map((uno): IdPieza => `pila/${uno}`),
      };
    case 'cruces': {
      const lista = crucesDe(estado);
      return {
        ...SUELTA,
        id,
        nombre: 'Parejas que se han dado la vuelta',
        valor: por === null || antes === null ? 'nada que comparar' : pares(lista),
        explicacion:
          lista.length === 0
            ? 'Cuentan solo las parejas en las que los dos lenguajes tienen las dos fechas.'
            : `${enumerar(lista.slice(0, 6).map(([a, b]) => `${nombre(a)} con ${nombre(b)}`))}${lista.length > 6 ? `, y otras ${lista.length - 6}` : ''}.`,
        relaciones: [
          { tipo: 'describe', hacia: 'pila', explicacion: 'Compara el orden de ahora con el de antes.' },
        ],
      };
    }
    default:
      return null;
  }
}

const RAICES = ['pila', 'cruces'] as const;

const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id): readonly IdPieza[] => [id, ...(examinar(estado, id)?.partes ?? [])]);

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function poner(estado: Estado, por: Fecha, guion: readonly Fecha[]): Transicion<Estado, Suceso> {
  if (estado.por === por)
    return {
      estado: { ...estado, guion },
      sucesos: [{ tipo: 'no-hace-falta', porque: 'Ya están ordenadas por esa fecha.' }],
    };
  const siguiente: Estado = {
    guion,
    orden: ordenar(estado.orden, por),
    por,
    antes: estado.por,
  };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'ordenados',
        por,
        antes: estado.por,
        fuera: sinFecha(siguiente.orden, por),
        cruces: crucesDe(siguiente),
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function cambiar(estado: Estado, cual: IdLenguaje, entra: boolean): Transicion<Estado, Suceso> {
  if (estado.orden.includes(cual) === entra)
    return {
      estado,
      sucesos: [
        {
          tipo: 'no-hace-falta',
          porque: `La ficha de ${nombre(cual)} ${entra ? 'ya está' : 'no está'} en la pila.`,
        },
      ],
    };
  if (!entra && estado.orden.length === 2)
    return {
      estado,
      sucesos: [{ tipo: 'no-hace-falta', porque: 'Con una ficha sola no hay nada que ordenar.' }],
    };
  const orden = entra ? [...estado.orden, cual] : estado.orden.filter((uno) => uno !== cual);
  const siguiente = { ...estado, orden: estado.por === null ? orden : ordenar(orden, estado.por) };
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'cambia-la-pila', cual, entra, piezas: cambiadas(estado, siguiente) }],
  };
}

const enArticulo = (cuantas: number): string => (cuantas === 1 ? 'la' : 'las');

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cuatro-fechas-de-un-lenguaje',
  iniciar: ({ lenguajes, guion }) => ({ guion, orden: lenguajes, por: null, antes: null }),
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue': {
        const [por, ...guion] = estado.guion;
        return por === undefined
          ? {
              estado,
              sucesos: [
                { tipo: 'no-hace-falta', porque: 'No queda ninguna fecha en la lista. Elige tú una.' },
              ],
            }
          : poner(estado, por, guion);
      }
      case 'ordena':
        return poner(estado, accion.por, estado.guion);
      case 'quita':
        return cambiar(estado, accion.cual, false);
      case 'pone':
        return cambiar(estado, accion.cual, true);
    }
  },
  siguiente: ({ guion }) => (guion.length === 0 ? null : { tipo: 'sigue' }),
  describir: (accion, { guion }) => {
    switch (accion.tipo) {
      case 'sigue': {
        const [por] = guion;
        return por === undefined ? 'No queda ninguna fecha' : `Ordena por ${NOMBRE_DE_FECHA[por]}`;
      }
      case 'ordena':
        return `Ordena por ${NOMBRE_DE_FECHA[accion.por]}`;
      case 'quita':
        return `Quita la ficha de ${nombre(accion.cual)}`;
      case 'pone':
        return `Pone la ficha de ${nombre(accion.cual)}`;
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'ordenados': {
        const { por, antes, fuera, piezas } = suceso;
        const debajo =
          fuera.length === 0
            ? ''
            : ` Debajo ${fuera.length === 1 ? 'queda' : 'quedan'} ${enArticulo(fuera.length)} de ${enumerar(fuera.map(nombre))}, sin fecha.`;
        const cambia =
          antes === null
            ? ''
            : ` ${suceso.cruces.length === 0 ? 'Ninguna pareja se da la vuelta' : suceso.cruces.length === 1 ? 'Se da la vuelta una pareja' : `Se dan la vuelta ${suceso.cruces.length} parejas`} respecto a ordenar por ${NOMBRE_DE_FECHA[antes]}.`;
        return { texto: `Las fichas van por ${NOMBRE_DE_FECHA[por]}.${debajo}${cambia}`, piezas };
      }
      case 'cambia-la-pila':
        return {
          texto: `${suceso.entra ? 'Entra en' : 'Sale de'} la pila la ficha de ${nombre(suceso.cual)}.`,
          piezas: suceso.piezas,
        };
      case 'no-hace-falta':
        return { texto: suceso.porque };
    }
  },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'de arriba abajo, cada ficha es de la misma fecha que la anterior o de una posterior',
      seCumple: ({ orden, por }) =>
        por === null ||
        orden.slice(1).every((cual, indice) => {
          const antes = orden[indice];
          if (antes === undefined) return true;
          const [una, otra] = [marcaDe(antes, por), marcaDe(cual, por)];
          return esFechada(una) ? !esFechada(otra) || comparar(una, otra) <= 0 : !esFechada(otra);
        }),
    },
    {
      nombre: 'ninguna ficha está dos veces',
      seCumple: ({ orden }) => new Set(orden).size === orden.length,
    },
  ],
};
