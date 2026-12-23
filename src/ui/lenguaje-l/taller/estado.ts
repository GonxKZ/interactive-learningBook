/** Lo que se ve en el taller, y cómo cambia con lo que hace el lector. */
import { analizar, type Analisis } from '#dominio/lenguaje-l/analisis.ts';
import { aplicarArreglo, type ErrorDeL } from '#dominio/lenguaje-l/errores.ts';
import type { Posicion, Tramo } from '#dominio/lenguaje-l/posicion.ts';
import type { NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import {
  haciaFuera,
  nodoEn,
  ponerEnHojas,
  type ProgramaEnHojas,
  type Renglon,
} from '#dominio/lenguaje-l/taller/hojas.ts';

export interface EstadoDeTaller {
  /** Lo que hay escrito, con sus errores si los tiene. */
  readonly analisis: Analisis;
  /** El último programa sin errores: el que mueve las partículas. */
  readonly programa: ProgramaEnHojas;
  /** El trozo elegido de ese programa. */
  readonly elegido: number;
  /** Una línea que se señala con el dedo o con el ratón. */
  readonly senalado: Renglon | null;
  /** La hoja que ocupa toda la página, si hay alguna. */
  readonly abierta: NombreDeHoja | null;
  readonly siguiendo: number;
  readonly cuantas: number;
  readonly enMarcha: boolean;
  /** Cambia cuando hay que empezar otra vez con las partículas en su sitio. */
  readonly partida: number;
}

export type AccionDeTaller =
  | { readonly tipo: 'escribir'; readonly texto: string; readonly cursor: number }
  | { readonly tipo: 'poner-programa'; readonly fuente: string; readonly elegido: string }
  | { readonly tipo: 'arreglar'; readonly error: ErrorDeL }
  | { readonly tipo: 'elegir-letra'; readonly indice: number }
  | { readonly tipo: 'elegir'; readonly nodo: number }
  | { readonly tipo: 'senalar'; readonly renglon: Renglon | null }
  | { readonly tipo: 'abrir'; readonly hoja: NombreDeHoja | null }
  | { readonly tipo: 'seguir'; readonly cual: number }
  | { readonly tipo: 'cuantas'; readonly cuantas: number }
  | { readonly tipo: 'marcha'; readonly enMarcha: boolean }
  | { readonly tipo: 'reiniciar' };

/** Un tramo que solo sirve para buscar: del texto entero, sin líneas ni columnas. */
const tramoEntre = (desde: number, hasta: number): Tramo => {
  const en = (indice: number): Posicion => ({ linea: 0, columna: 0, desplazamiento: 0, indice });
  return { inicio: en(desde), fin: en(hasta) };
};

/**
 * El trozo que se elige al tocar una letra: el más pequeño que la contiene y que hace algo. Un tipo o el
 * nombre de un campo no dan nada por su cuenta, así que se elige aquello de lo que forman parte.
 */
export function trozoEn(programa: ProgramaEnHojas, indice: number): number {
  const nodo = nodoEn(programa, tramoEntre(indice, indice));
  for (const { nodo: suyo } of haciaFuera(programa.arbol, nodo)) {
    const { clase, id } = suyo;
    if (
      !clase.startsWith('tipo-') &&
      clase !== 'parametro' &&
      clase !== 'inicializador' &&
      clase !== 'bloque'
    )
      return id;
  }
  return nodo;
}

function buscarTrozo(programa: ProgramaEnHojas, elegido: string): number {
  const desde = programa.texto.indexOf(elegido);
  return desde === -1
    ? programa.comprobado.programa.id
    : nodoEn(programa, tramoEntre(desde, desde + elegido.length));
}

function enHojas({ texto, comprobado, fichas }: Analisis): ProgramaEnHojas | null {
  return comprobado === null ? null : ponerEnHojas(texto, comprobado, fichas);
}

export function empezar(fuente: string, elegido: string, cuantas = 2000): EstadoDeTaller {
  const analisis = analizar(fuente);
  const programa = enHojas(analisis);
  if (programa === null)
    throw new TypeError(`El taller tiene que empezar con un programa sin errores:\n${fuente}`);
  return {
    analisis,
    programa,
    elegido: buscarTrozo(programa, elegido),
    senalado: null,
    abierta: null,
    siguiendo: 7 % cuantas,
    cuantas,
    enMarcha: false,
    partida: 0,
  };
}

function escribir(estado: EstadoDeTaller, texto: string, cursor: number): EstadoDeTaller {
  const analisis = analizar(texto);
  const programa = enHojas(analisis);
  if (programa === null) return { ...estado, analisis, senalado: null };
  return { ...estado, analisis, programa, elegido: trozoEn(programa, cursor), senalado: null };
}

export function reducir(estado: EstadoDeTaller, accion: AccionDeTaller): EstadoDeTaller {
  switch (accion.tipo) {
    case 'escribir':
      return escribir(estado, accion.texto, accion.cursor);
    case 'arreglar': {
      const { arreglo, tramo } = accion.error;
      if (arreglo === null) return estado;
      return escribir(estado, aplicarArreglo(estado.analisis.texto, arreglo), tramo.inicio.indice);
    }
    case 'poner-programa': {
      const { cuantas, enMarcha, partida } = estado;
      return { ...empezar(accion.fuente, accion.elegido, cuantas), enMarcha, partida: partida + 1 };
    }
    case 'elegir-letra':
      // Con errores, lo escrito y el programa que se mueve ya no son el mismo, y las letras no coinciden.
      return estado.analisis.comprobado === null
        ? estado
        : { ...estado, elegido: trozoEn(estado.programa, accion.indice), senalado: null };
    case 'elegir':
      return { ...estado, elegido: accion.nodo, senalado: null };
    case 'senalar':
      return { ...estado, senalado: accion.renglon };
    case 'abrir':
      return { ...estado, abierta: accion.hoja, senalado: null };
    case 'seguir':
      return { ...estado, siguiendo: Math.max(0, Math.min(accion.cual, estado.cuantas - 1)) };
    case 'cuantas':
      return {
        ...estado,
        cuantas: accion.cuantas,
        siguiendo: Math.min(estado.siguiendo, accion.cuantas - 1),
        partida: estado.partida + 1,
      };
    case 'marcha':
      return { ...estado, enMarcha: accion.enMarcha };
    case 'reiniciar':
      return { ...estado, partida: estado.partida + 1 };
  }
}
