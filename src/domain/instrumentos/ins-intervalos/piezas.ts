/** Lo que se puede señalar: lo que se ha pedido, cada estructura y cada una de sus casillas. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Casilla, Estructura, Operacion } from './estructuras.ts';
import { casillasDe, salenDe, valorDe } from './estructuras.ts';
import type { Estado, Trabajo } from './motor.ts';
import { tramoDe } from './motor.ts';
import { escribirTramo, NOMBRES, ordinal } from './texto.ts';

export const idDe = ({ estructura, de, hasta }: Casilla): string => `${estructura}/del-${de + 1}-al-${hasta}`;

export type Toque = 'leida' | 'quitada' | 'escrita';

/** Qué se le ha hecho a cada casilla en la última tarea. */
export const toquesDe = (trabajo: Trabajo | undefined): ReadonlyMap<string, Toque> =>
  new Map([
    ...(trabajo?.leidas ?? []).map(({ casilla, quita }): [string, Toque] => [
      idDe(casilla),
      quita ? 'quitada' : 'leida',
    ]),
    ...(trabajo?.escritas ?? []).map((casilla): [string, Toque] => [idDe(casilla), 'escrita']),
  ]);

const QUE_GUARDA: Readonly<Record<Estructura, string>> = {
  lista: 'Los números, sin nada más. Para contestar hay que mirarlos todos.',
  totales:
    'En cada casilla, el resumen desde el principio hasta ahí. Un intervalo sale de quitarle un total a otro.',
  fenwick:
    'Cada casilla resume un tramo que acaba en ella y mide lo que vale el último uno de su número. Hay tantas como números.',
  segmentos: 'Un nodo por cada número, otro por cada pareja, otro por cada cuatro, y así hasta el de todos.',
  dispersa:
    'Desde cada sitio, el resumen de los 2, 4, 8 y 16 siguientes. Con dos trozos se tapa cualquier intervalo.',
};

const QUE_ES: Readonly<Record<Operacion, string>> = { suma: 'La suma', minimo: 'El menor' };

const HECHO: Readonly<Record<Toque, string>> = {
  leida: ' Se acaba de leer.',
  quitada: ' Se acaba de leer, para quitarlo.',
  escrita: ' Se acaba de corregir.',
};

function examinarCasilla(estado: Estado, casilla: Casilla): PiezaViva {
  const { operacion, numeros, ultimo } = estado;
  const { estructura, hasta } = casilla;
  const toque = toquesDe(ultimo?.trabajos.find((trabajo) => trabajo.estructura === estructura)).get(
    idDe(casilla),
  );
  const suelta = casilla.hasta - casilla.de === 1;
  const nombre = {
    lista: `El ${ordinal(hasta)} número`,
    totales: `El total hasta el ${ordinal(hasta)}`,
    fenwick: `La casilla ${hasta} de Fenwick`,
    segmentos: `El nodo de ${suelta ? `solo el ${ordinal(hasta)}` : `los ${hasta - casilla.de} que acaban en el ${ordinal(hasta)}`}`,
    dispersa: `Los ${hasta - casilla.de} que empiezan en el ${ordinal(casilla.de + 1)}`,
  }[estructura];
  return {
    id: idDe(casilla),
    padre: estructura,
    nombre,
    valor: String(valorDe(operacion, numeros, casilla)),
    explicacion: `${
      estructura === 'lista'
        ? 'Un número de la lista.'
        : suelta
          ? `Guarda lo mismo que el ${ordinal(hasta)} de la lista.`
          : `${QUE_ES[operacion]} ${escribirTramo(casilla)}.`
    }${toque === undefined ? '' : HECHO[toque]}`,
    partes: [],
    relaciones: salenDe(casilla)
      // La lista siempre está, pero la dispersa se apoya en ella y no en las demás.
      .filter((otra) => estado.estructuras.includes(otra.estructura))
      .map((otra) => ({
        tipo: 'necesita' as const,
        hacia: idDe(otra),
        explicacion: `Al construirla se junta lo que hay ${escribirTramo(otra).replace(/^el /u, 'en el ')}.`,
      })),
  };
}

function examinarTarea(estado: Estado): PiezaViva {
  const { ultimo, marcado, operacion } = estado;
  const base = { id: 'tarea', padre: null, partes: [], relaciones: [] };
  if (marcado !== null) {
    return {
      ...base,
      nombre: 'La pregunta',
      valor: `desde el ${ordinal(marcado)}`,
      explicacion: 'Falta decir dónde acaba. Toca otro sitio de la regla.',
    };
  }
  if (ultimo === null) {
    return {
      ...base,
      nombre: 'La pregunta',
      valor: 'ninguna todavía',
      explicacion:
        'Arrastra los tiradores de la regla, o toca dos sitios, para preguntar por lo que hay entre ellos.',
    };
  }
  const { tarea, buena } = ultimo;
  return tarea.tipo === 'cambiar'
    ? {
        ...base,
        nombre: 'El cambio',
        valor: `el ${ordinal(tarea.sitio)} vale ${tarea.pone}`,
        explicacion: 'Cada estructura tiene que corregir todas las casillas que lo tienen dentro.',
      }
    : {
        ...base,
        nombre: 'La pregunta',
        valor: `${escribirTramo(tramoDe(tarea))}, ${buena ?? ''}`,
        explicacion: `${QUE_ES[operacion]}, mirando los números uno a uno. Con esto se compara lo que contesta cada estructura.`,
      };
}

export function resumenDe(estado: Estado, estructura: Estructura): string {
  const trabajo = estado.ultimo?.trabajos.find((suyo) => suyo.estructura === estructura);
  if (trabajo === undefined || estado.ultimo === null) return 'sin tocar';
  const { leidas, escritas, sale } = trabajo;
  if (estado.ultimo.tarea.tipo === 'cambiar') {
    return escritas.length === 1 ? 'corrige 1' : `corrige ${escritas.length}`;
  }
  const dice =
    sale === null ? 'no puede' : sale === estado.ultimo.buena ? `da ${sale}` : `da ${sale}, y está mal`;
  return `lee ${leidas.length}, ${dice}`;
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'tarea') return examinarTarea(estado);
  for (const estructura of estado.estructuras) {
    if (id === estructura) {
      return {
        id,
        padre: null,
        nombre: NOMBRES[estructura],
        valor: resumenDe(estado, estructura),
        explicacion: QUE_GUARDA[estructura],
        cifras: [
          {
            nombre: 'Casillas que tiene',
            valor: String(casillasDe(estructura).length),
            categoria: 'ilustracion',
          },
          {
            nombre: 'Tocadas hasta ahora',
            valor: String(estado.tocadas[estructura]),
            categoria: 'ilustracion',
          },
        ],
        partes: casillasDe(estructura).map(idDe),
        relaciones: [],
      };
    }
    const casilla = casillasDe(estructura).find((suya) => idDe(suya) === id);
    if (casilla !== undefined) return examinarCasilla(estado, casilla);
  }
  return null;
}
