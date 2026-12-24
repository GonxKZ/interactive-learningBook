/**
 * La galería de las piezas comunes: buscar un número en una lista ordenada, partiéndola por la mitad, dibujado de
 * cuatro maneras. Entre las cuatro sale todo lo que hay en `src/ui/instrumentos/formas`.
 */
import type { Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export type Dibujo = 'casillas' | 'arbol' | 'tiempo' | 'curvas';

export interface Configuracion {
  readonly dibujo: Dibujo;
  readonly buscado: number;
}

/** Quince, para que el árbol de lo que se compara quede lleno. */
export const LISTA: readonly number[] = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
/** Lo más que se mira partiendo por la mitad. */
export const MIRADAS = 4;

export interface Estado extends Configuracion {
  /** Lo que queda por mirar: de `desde` a `hasta`, los dos incluidos. */
  readonly desde: number;
  readonly hasta: number;
  /** Los sitios de la lista que se han mirado, en orden. */
  readonly miradas: readonly number[];
}

export type Suceso =
  | { readonly tipo: 'nada' }
  | {
      readonly tipo: 'mira';
      readonly lugar: number;
      readonly visto: number;
      readonly sale: 'es' | 'menor' | 'mayor';
    };

export const vistoEn = (lugar: number): number => LISTA[lugar] ?? 0;
export const ultimaMirada = ({ miradas }: Estado): number | null => miradas.at(-1) ?? null;
export const encontrado = (estado: Estado): boolean => {
  const lugar = ultimaMirada(estado);
  return lugar !== null && vistoEn(lugar) === estado.buscado;
};
const haAcabado = (estado: Estado): boolean => encontrado(estado) || estado.desde > estado.hasta;
const medioDe = ({ desde, hasta }: Pick<Estado, 'desde' | 'hasta'>): number =>
  desde + Math.floor((hasta - desde) / 2);

/** Lo que se mira yendo de uno en uno hasta dar con él. */
export const mirandoUnaAUna = ({ buscado, miradas }: Estado): number =>
  Math.min(miradas.length, LISTA.filter((numero) => numero < buscado).length + 1);

/** El árbol de lo que se compara: en cada nodo, el sitio de la lista que se mira. */
export interface Rama {
  readonly lugar: number;
  readonly menores: Rama | null;
  readonly mayores: Rama | null;
}
const ramaDe = (desde: number, hasta: number): Rama | null => {
  if (desde > hasta) return null;
  const lugar = medioDe({ desde, hasta });
  return { lugar, menores: ramaDe(desde, lugar - 1), mayores: ramaDe(lugar + 1, hasta) };
};
export const ARBOL = ramaDe(0, LISTA.length - 1);

const hijosDe = (lugar: number, rama = ARBOL): readonly number[] => {
  if (rama === null) return [];
  const suyos = [rama.menores, rama.mayores].flatMap((hija) => (hija === null ? [] : [hija]));
  if (rama.lugar === lugar) return suyos.map((hija) => hija.lugar);
  return suyos.flatMap((hija) => hijosDe(lugar, hija));
};

export const RENGLONES: readonly { readonly id?: string; readonly texto: string }[] = [
  { texto: 'while (desde <= hasta) {' },
  { texto: '  int medio = desde + (hasta - desde) / 2;' },
  { id: 'renglon/es', texto: '  if (lista[medio] == x) return medio;' },
  { id: 'renglon/menor', texto: '  if (lista[medio] < x) desde = medio + 1;' },
  { id: 'renglon/mayor', texto: '  else hasta = medio - 1;' },
  { texto: '}' },
];

/** Qué renglón ha decidido lo que se ve. */
export const renglonDe = (estado: Estado): number | null => {
  const lugar = ultimaMirada(estado);
  if (lugar === null) return null;
  return encontrado(estado) ? 2 : vistoEn(lugar) < estado.buscado ? 3 : 4;
};

const POR_DIBUJO: Record<Dibujo, readonly string[]> = {
  casillas: [
    ...LISTA.map((_, lugar) => `lista/${lugar}`),
    'desde',
    'hasta',
    ...RENGLONES.flatMap(({ id }) => id ?? []),
    'buscado',
    'quedan',
  ],
  arbol: LISTA.map((_, lugar) => `nodo/${lugar}`),
  tiempo: ['carril/mitades', 'carril/una', 'barra/mitades', 'barra/una'],
  curvas: ['fase/mira', 'fase/menores', 'fase/mayores', 'fase/es', 'curva/mitades', 'curva/una', 'punto'],
};

const piezasDe = ({ dibujo, miradas }: Estado): readonly string[] => [
  ...POR_DIBUJO[dibujo],
  ...(dibujo === 'arbol' ? miradas.map((_, orden) => `mirada/${orden}`) : []),
];

type Ficha = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> & Partial<Pick<PiezaViva, 'relaciones'>>;

const quedaDentro = ({ desde, hasta }: Estado, lugar: number): boolean => lugar >= desde && lugar <= hasta;

const DE_RENGLON: Readonly<Record<string, string>> = {
  es: 'Si es el que se busca, ya está.',
  menor: 'Si el del medio se queda corto, todo lo que va antes también. Se sigue por la derecha.',
  mayor: 'Si el del medio se pasa, todo lo que va detrás también. Se sigue por la izquierda.',
};

const DE_FASE: Readonly<Record<string, string>> = {
  mira: 'Compara el del medio de lo que queda.',
  menores: 'Era demasiado grande: se queda con la mitad de la izquierda.',
  mayores: 'Era demasiado pequeño: se queda con la mitad de la derecha.',
  es: 'Lo ha encontrado.',
};
const LUGAR_DE_FASE: Readonly<Record<string, number | null>> = { mira: null, es: 2, mayores: 3, menores: 4 };
export const enLaFase = (estado: Estado, fase: string): boolean => renglonDe(estado) === LUGAR_DE_FASE[fase];
/** De qué fase viene: la primera, o el lado por el que siguió la mirada anterior. */
export const veniaDe = ({ miradas, buscado }: Estado): string | null => {
  if (miradas.length < 2) return miradas.length === 0 ? null : 'mira';
  return vistoEn(miradas.at(-2) ?? 0) < buscado ? 'mayores' : 'menores';
};
/** De cada una, a cuáles se puede pasar al mirar el siguiente. */
export const PASOS_DE_FASE = ['mira', 'menores', 'mayores'].flatMap((desde) =>
  ['menores', 'mayores', 'es'].map((hacia) => ({ desde, hacia })),
);
const NOMBRE_DE_FASE: Readonly<Record<string, string>> = {
  mira: 'Mirar el del medio',
  menores: 'Seguir por la izquierda',
  mayores: 'Seguir por la derecha',
  es: 'Encontrado',
};

const MANERA: Readonly<Record<string, string>> = { mitades: 'Por mitades', una: 'De una en una' };
export const mirados = (estado: Estado, manera: string): number =>
  manera === 'una' ? mirandoUnaAUna(estado) : estado.miradas.length;

/** Cuántos se sabe ya que no son, o que sí. Al dar con el que se busca se acaba con todos. */
export const descartados = (estado: Estado, manera: string): number => {
  if (manera === 'una') return mirandoUnaAUna(estado);
  return encontrado(estado) ? LISTA.length : LISTA.length - (estado.hasta - estado.desde + 1);
};

function fichaDe(estado: Estado, clase: string, cual: string): Ficha {
  const lugar = Number(cual);
  switch (clase) {
    case 'lista':
      return {
        nombre: `Sitio ${lugar}`,
        valor: `${vistoEn(lugar)}${estado.miradas.includes(lugar) ? ', mirado' : quedaDentro(estado, lugar) ? '' : ', descartado'}`,
        explicacion:
          'La lista está ordenada. Por eso al mirar uno se sabe algo de todos los que tiene al lado.',
      };
    case 'desde':
    case 'hasta':
      return {
        nombre: clase === 'desde' ? 'La primera que queda' : 'La última que queda',
        valor: String(estado[clase]),
        explicacion: 'Lo que hay fuera de las dos señales ya no puede ser.',
      };
    case 'renglon':
      return {
        nombre: `El renglón ${RENGLONES.findIndex(({ id }) => id === `renglon/${cual}`) + 1}`,
        valor:
          RENGLONES[renglonDe(estado) ?? -1]?.id === `renglon/${cual}`
            ? 'es el que ha decidido'
            : 'no ha hecho falta',
        explicacion: DE_RENGLON[cual] ?? '',
      };
    case 'buscado':
      return {
        nombre: 'Lo que se busca',
        valor: String(estado.buscado),
        explicacion: 'Está en la lista una sola vez.',
      };
    case 'quedan':
      return {
        nombre: 'Los que quedan',
        valor: String(encontrado(estado) ? 1 : Math.max(0, estado.hasta - estado.desde + 1)),
        explicacion: 'Cada vez se queda en menos de la mitad.',
      };
    case 'nodo':
      return {
        nombre: `Comparar con ${vistoEn(lugar)}`,
        valor: estado.miradas.includes(lugar)
          ? 'comparado'
          : quedaDentro(estado, lugar)
            ? 'sin comparar'
            : 'descartado',
        explicacion: 'Si el buscado es menor, se baja por la izquierda. Si es mayor, por la derecha.',
        relaciones: hijosDe(lugar).map((hijo) => ({
          tipo: 'precede' as const,
          hacia: `nodo/${hijo}`,
          explicacion: 'Es el siguiente que se compara si se va por ese lado.',
        })),
      };
    case 'mirada':
      return {
        nombre: `Comparación ${lugar + 1}`,
        valor: String(vistoEn(estado.miradas[lugar] ?? 0)),
        explicacion: 'Con quince en la lista nunca hacen falta más de cuatro.',
      };
    case 'barra':
      return {
        nombre: MANERA[cual] ?? '',
        valor: `${descartados(estado, cual)} descartados`,
        explicacion: 'Los que ya no hace falta mirar.',
      };
    case 'carril':
    case 'curva':
      return {
        nombre: MANERA[cual] ?? '',
        valor: `${mirados(estado, cual)} ${mirados(estado, cual) === 1 ? 'mirado' : 'mirados'}`,
        explicacion:
          cual === 'una'
            ? 'Mira el primero, el segundo, el tercero… En el peor caso, todos.'
            : 'Cada mirada descarta la mitad de lo que queda.',
      };
    case 'fase':
      return {
        nombre: NOMBRE_DE_FASE[cual] ?? '',
        valor: enLaFase(estado, cual) ? 'está aquí' : 'no está aquí',
        explicacion: DE_FASE[cual] ?? '',
        relaciones: PASOS_DE_FASE.filter(({ desde, hacia }) => desde === cual && hacia !== cual).map(
          ({ hacia }) => ({
            tipo: 'precede' as const,
            hacia: `fase/${hacia}`,
            explicacion: 'Depende de lo que haya en el sitio del medio.',
          }),
        ),
      };
    default:
      return {
        nombre: 'Lo que se lleva mirado',
        valor: String(estado.miradas.length),
        explicacion: 'Se mueve por la curva de abajo según se mira.',
      };
  }
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (!piezasDe(estado).includes(id)) return null;
  const [clase = '', cual = ''] = id.split('/');
  return { id, padre: null, partes: [], relaciones: [], ...fichaDe(estado, clase, cual) };
}

const motor: Motor<Configuracion, Estado, 'mira', Suceso> = {
  id: 'ins-formas',
  iniciar: (configuracion) => ({ ...configuracion, desde: 0, hasta: LISTA.length - 1, miradas: [] }),
  reducir: (estado) => {
    if (haAcabado(estado)) return { estado, sucesos: [{ tipo: 'nada' }] };
    const lugar = medioDe(estado);
    const visto = vistoEn(lugar);
    const sale = visto === estado.buscado ? 'es' : visto < estado.buscado ? 'menor' : 'mayor';
    return {
      estado: {
        ...estado,
        desde: sale === 'menor' ? lugar + 1 : estado.desde,
        hasta: sale === 'mayor' ? lugar - 1 : estado.hasta,
        miradas: [...estado.miradas, lugar],
      },
      sucesos: [{ tipo: 'mira', lugar, visto, sale }],
    };
  },
  siguiente: (estado) => (haAcabado(estado) ? null : 'mira'),
  describir: (_, estado) => `Mira el sitio ${medioDe(estado)}`,
  narrar: (suceso) => {
    if (suceso.tipo === 'nada') return { texto: 'Ya no queda nada que mirar.' };
    const sigue = {
      es: 'Es el que se busca.',
      menor: 'Se queda corto: sigue por la derecha.',
      mayor: 'Se pasa: sigue por la izquierda.',
    }[suceso.sale];
    return { texto: `En el sitio ${suceso.lugar} hay un ${suceso.visto}. ${sigue}` };
  },
  piezas: piezasDe,
  examinar,
  invariantes: [
    {
      nombre: 'lo que se busca nunca se descarta',
      seCumple: (estado) => {
        const suyo = LISTA.indexOf(estado.buscado);
        return suyo === -1 || quedaDentro(estado, suyo);
      },
    },
  ],
};

export const mesaDeFormas: Mesa<Configuracion, Estado, 'mira', Suceso> = {
  ficha: {
    id: 'ins-formas',
    titulo: 'Buscar por mitades',
    resumen: 'Un número en una lista ordenada, encontrado partiendo por la mitad lo que queda.',
    representa: ['Cada mirada descarta la mitad de lo que queda.'],
    omite: ['Lo que tarda cada mirada, que depende de si ese trozo de la lista está en la caché.'],
    fuentes: [{ recurso: 'ostep', lugar: 'cap. 19' }],
  },
  motor,
  escenarios: [
    {
      id: 'casillas',
      titulo: 'En la lista',
      invitacion: 'Mira cómo se cierran las dos señales sobre el que se busca.',
      configuracion: { dibujo: 'casillas', buscado: 31 },
      horizonte: MIRADAS,
      fotogramas: [0, 2, 4],
    },
    {
      id: 'arbol',
      titulo: 'En un árbol',
      invitacion: 'Cada comparación baja un piso. Sigue el camino hasta el que se busca.',
      configuracion: { dibujo: 'arbol', buscado: 31 },
      horizonte: MIRADAS,
      fotogramas: [0, 2, 4],
    },
    {
      id: 'tiempo',
      titulo: 'Contra ir de uno en uno',
      invitacion: 'Los dos miran a la vez. Compara lo que lleva descartado cada uno.',
      configuracion: { dibujo: 'tiempo', buscado: 31 },
      horizonte: MIRADAS,
      fotogramas: [0, 2, 4],
    },
    {
      id: 'curvas',
      titulo: 'Cuando la lista crece',
      invitacion: 'Las dos curvas dicen cuántos hay que mirar, en el peor caso, para cada largo de lista.',
      configuracion: { dibujo: 'curvas', buscado: 31 },
      horizonte: MIRADAS,
      fotogramas: [0, 2, 4],
    },
  ],
};
