/** Lo que se ve en el taller, y cómo cambia con lo que hace el lector. */
import { analizar, type Analisis } from '#dominio/lenguaje-l/analisis.ts';
import { aplicarArreglo, type ErrorDeL } from '#dominio/lenguaje-l/errores.ts';
import type { Posicion, Tramo } from '#dominio/lenguaje-l/posicion.ts';
import type { EtapaDeCodigo } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { haciaFuera, nodoEn, ponerEnHojas, type ProgramaEnHojas } from '#dominio/lenguaje-l/taller/hojas.ts';
import { variar, type ProgramaDelTaller, type Variacion } from '#dominio/lenguaje-l/taller/programas.ts';

/** Algo que se señala con el dedo o con el ratón, y lo que se cuenta de ello. */
export interface Senalado {
  readonly nodo: number;
  readonly codigo: string;
  /** Vacío si lo que hace ya se está leyendo a su lado. */
  readonly glosa: string;
}

export interface EstadoDeTaller {
  /** El programa del que se ha partido, para poder volver a él y para decir qué ha cambiado desde entonces. */
  readonly deCasa: ProgramaDelTaller;
  readonly original: ProgramaEnHojas;
  /** Lo que hay escrito, con sus errores si los tiene. */
  readonly analisis: Analisis;
  /** El último programa sin errores: el que mueve las partículas. */
  readonly programa: ProgramaEnHojas;
  /** El trozo elegido de ese programa. */
  readonly elegido: number;
  readonly senalado: Senalado | null;
  /** La etapa que se lee línea a línea. */
  readonly abierta: EtapaDeCodigo;
  readonly siguiendo: number;
  readonly cuantas: number;
  readonly enMarcha: boolean;
  /** Si las partículas ya se han movido alguna vez. Hasta entonces se ve el grabado de sus primeras vueltas. */
  readonly empezada: boolean;
  /** Cambia cuando hay que empezar otra vez con las partículas en su sitio. */
  readonly partida: number;
}

export type AccionDeTaller =
  | { readonly tipo: 'escribir'; readonly texto: string; readonly cursor: number }
  | { readonly tipo: 'poner-programa'; readonly programa: ProgramaDelTaller }
  /** `seMueve`: si se ponen en marcha las partículas, que es donde se ve lo que ha cambiado. */
  | { readonly tipo: 'variar'; readonly variacion: Variacion; readonly seMueve: boolean }
  | { readonly tipo: 'como-estaba' }
  | { readonly tipo: 'arreglar'; readonly error: ErrorDeL }
  | { readonly tipo: 'elegir-letra'; readonly indice: number }
  | { readonly tipo: 'elegir'; readonly nodo: number }
  | { readonly tipo: 'senalar'; readonly que: Senalado | null }
  | { readonly tipo: 'abrir'; readonly etapa: EtapaDeCodigo }
  | { readonly tipo: 'seguir'; readonly cual: number }
  | { readonly tipo: 'cuantas'; readonly cuantas: number }
  | { readonly tipo: 'marcha'; readonly enMarcha: boolean }
  /** La caja se toca o avanza un paso: el grabado se retira. */
  | { readonly tipo: 'descubrir' }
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

export function empezar(deCasa: ProgramaDelTaller, abierta: EtapaDeCodigo, cuantas = 2000): EstadoDeTaller {
  const analisis = analizar(deCasa.fuente);
  const programa = enHojas(analisis);
  if (programa === null)
    throw new TypeError(`El taller tiene que empezar con un programa sin errores:\n${deCasa.fuente}`);
  return {
    deCasa,
    original: programa,
    analisis,
    programa,
    elegido: buscarTrozo(programa, deCasa.elegido),
    senalado: null,
    abierta,
    siguiendo: 7 % cuantas,
    cuantas,
    enMarcha: false,
    empezada: false,
    partida: 0,
  };
}

/** La variación que hay puesta. Si se ha tocado algo más, ya no es ninguna: lo que se cuenta de ella no valdría. */
export const variacionPuesta = ({ deCasa, analisis }: EstadoDeTaller): Variacion | null =>
  deCasa.variaciones.find((una) => variar(deCasa.fuente, una) === analisis.texto) ?? null;

function poner(
  estado: EstadoDeTaller,
  texto: string,
  elegir: (programa: ProgramaEnHojas) => number,
): EstadoDeTaller {
  const analisis = analizar(texto);
  const programa = enHojas(analisis);
  if (programa === null) return { ...estado, analisis, senalado: null };
  return { ...estado, analisis, programa, elegido: elegir(programa), senalado: null };
}

function ponerVariacion(estado: EstadoDeTaller, variacion: Variacion): EstadoDeTaller {
  const { deCasa, analisis } = estado;
  const puesta = variacionPuesta(estado);
  const partida = estado.partida + (variacion.desdeElPrincipio === true ? 1 : 0);
  if (puesta?.id === variacion.id) return { ...comoEstaba(estado), partida };
  // Se pone encima de lo que haya escrito el lector. Si con eso no se puede, encima del programa de partida.
  const encimaDe = puesta === null && analisis.comprobado !== null ? analisis.texto : deCasa.fuente;
  const texto = variar(encimaDe, variacion) ?? variar(deCasa.fuente, variacion) ?? deCasa.fuente;
  const puesto = poner(estado, texto, (programa) => buscarTrozo(programa, variacion.elegido));
  return { ...puesto, partida };
}
const comoEstaba = (estado: EstadoDeTaller): EstadoDeTaller =>
  poner(estado, estado.deCasa.fuente, (programa) => buscarTrozo(programa, estado.deCasa.elegido));

export function reducir(estado: EstadoDeTaller, accion: AccionDeTaller): EstadoDeTaller {
  switch (accion.tipo) {
    case 'escribir':
      return poner(estado, accion.texto, (programa) => trozoEn(programa, accion.cursor));
    case 'arreglar': {
      const { arreglo, tramo } = accion.error;
      if (arreglo === null) return estado;
      return poner(estado, aplicarArreglo(estado.analisis.texto, arreglo), (programa) =>
        trozoEn(programa, tramo.inicio.indice),
      );
    }
    case 'poner-programa': {
      const { cuantas, abierta, enMarcha, empezada, partida } = estado;
      const nuevo = empezar(accion.programa, abierta, cuantas);
      return { ...nuevo, enMarcha, empezada, partida: partida + 1 };
    }
    case 'variar': {
      const enMarcha = estado.enMarcha || accion.seMueve;
      return {
        ...ponerVariacion(estado, accion.variacion),
        enMarcha,
        empezada: estado.empezada || enMarcha,
      };
    }
    case 'como-estaba':
      return comoEstaba(estado);
    case 'elegir-letra':
      // Con errores, lo escrito y el programa que se mueve ya no son el mismo, y las letras no coinciden.
      return estado.analisis.comprobado === null
        ? estado
        : { ...estado, elegido: trozoEn(estado.programa, accion.indice), senalado: null };
    case 'elegir':
      return { ...estado, elegido: accion.nodo, senalado: null };
    case 'senalar':
      return { ...estado, senalado: accion.que };
    case 'abrir':
      return { ...estado, abierta: accion.etapa, senalado: null };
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
      return { ...estado, enMarcha: accion.enMarcha, empezada: true };
    case 'descubrir':
      return { ...estado, empezada: true };
    case 'reiniciar':
      return { ...estado, partida: estado.partida + 1 };
  }
}
