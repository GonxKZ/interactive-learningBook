/**
 * Lo que dice el modelo de cada caso, en una línea de texto que `medir.ts` sabe construir también con
 * lo que imprimen los programas de verdad. Comparar dos textos dice de un vistazo dónde se separan.
 */
import type { Campo, CampoColocado } from '#dominio/laboratorios/lab06/comun/c.ts';
import { disponerStruct } from '#dominio/laboratorios/lab06/comun/c.ts';
import type { ClaseCpp, EntradaDeTabla } from '#dominio/laboratorios/lab06/comun/cpp.ts';
import { disponerClase, grupoDeTablas } from '#dominio/laboratorios/lab06/comun/cpp.ts';
import type { ClaseJava, EntradaJava, PalabraDeInterfaz } from '#dominio/laboratorios/lab06/comun/java.ts';
import {
  disponerObjetoJava,
  tablaDeInterfaces,
  tablaJava,
  TABLA_DE_OBJECT,
} from '#dominio/laboratorios/lab06/comun/java.ts';
import { pedirSeguidos } from '#dominio/laboratorios/lab06/comun/monton.ts';
import { disponerStructRust, tablaDyn } from '#dominio/laboratorios/lab06/comun/rust.ts';
import type { CasoDeInterfaces, CasoDeRust } from './casos.ts';

const sitios = (campos: readonly Pick<CampoColocado<string>, 'nombre' | 'desplazamiento'>[]): string =>
  campos
    .map(({ nombre, desplazamiento }) => `${nombre}@${desplazamiento}`)
    .toSorted()
    .join(',');

export const huellaDeC = (campos: readonly Campo[]): string => {
  const { tamano, alineacion, campos: colocados } = disponerStruct(campos);
  return `${tamano}/${alineacion}|${sitios(colocados)}`;
};

/** De cada bloque, a qué distancia está del anterior y qué palabra lleva delante. */
export const huellaDeMalloc = (pedidos: readonly number[]): string => {
  const bloques = pedirSeguidos(0n, pedidos);
  return bloques
    .map(({ direccion, cabecera }, posicion) => {
      const anterior = bloques[posicion - 1]?.direccion ?? direccion;
      return `+${direccion - anterior}:${cabecera}`;
    })
    .join(' ');
};

export function escribirEntrada(entrada: EntradaDeTabla): string {
  switch (entrada.tipo) {
    case 'desplazamiento':
      return String(entrada.valor);
    case 'tipo':
      return `tipo ${entrada.clase}`;
    case 'funcion':
      return `${entrada.clase}.${entrada.funcion}${entrada.ajuste === 0 ? '' : entrada.ajuste}`;
    case 'destructor':
      return `${entrada.clase}.~${entrada.cual}${entrada.ajuste === 0 ? '' : entrada.ajuste}`;
    case 'pura':
      return 'pura';
  }
}

export interface MedidaDeCpp {
  readonly objeto: string;
  /** Dónde hay punteros a tabla y a qué byte del grupo de tablas llevan; nulo si no se puede crear. */
  readonly punteros: string | null;
  /** Todas las entradas del grupo; nulo si el compilador no llega a escribir la tabla. */
  readonly tablas: string | null;
}

export function huellaDeCpp(clases: readonly ClaseCpp[]): MedidaDeCpp {
  const nombre = clases.at(-1)?.nombre ?? '';
  const disposicion = disponerClase(clases, nombre);
  const grupo = grupoDeTablas(clases, nombre);
  let entradas = 0;
  const punteros = grupo.map((tabla) => {
    const apunta = 8 * (entradas + 2);
    entradas += tabla.entradas.length;
    return `${tabla.desplazamiento}>${apunta}`;
  });
  const bases = disposicion.bases.map(({ clase, desplazamiento }) => ({ nombre: clase, desplazamiento }));
  return {
    objeto: `${disposicion.tamano}/${disposicion.alineacion}|${sitios(bases)}|${sitios(disposicion.campos)}`,
    punteros: punteros.join(','),
    tablas: grupo.flatMap((tabla) => tabla.entradas.map(escribirEntrada)).join(';'),
  };
}

/**
 * Da nombre a cada hueco de una tabla de métodos: la clase que lo estrenó y el método con que lo hizo.
 * HotSpot ordena los métodos que estrena una clase por la dirección de su nombre en memoria, que cambia
 * de una ejecución a otra, así que dentro de una clase el orden no se compara.
 */
export function escribirTablasDeJava(tablas: readonly (readonly EntradaJava[])[]): string {
  const estrenos: string[] = TABLA_DE_OBJECT.map((metodo) => `Object.${metodo}`);
  return tablas
    .map((entradas) => {
      for (const { clase, metodo } of entradas.slice(estrenos.length)) estrenos.push(`${clase}.${metodo}`);
      return entradas
        .map(({ clase, metodo }, hueco) => `${estrenos[hueco] ?? ''}=${clase}.${metodo}`)
        .toSorted()
        .join(',');
    })
    .join('|');
}

export function huellaDeJava(clases: readonly ClaseJava[]): string {
  const objetos = clases.map(({ nombre }) => {
    const { tamano, campos } = disponerObjetoJava(clases, nombre);
    return `${tamano}:${sitios(campos)}`;
  });
  const tablas = escribirTablasDeJava(clases.map(({ nombre }) => tablaJava(clases, nombre).entradas));
  const sinHueco = clases
    .flatMap(({ nombre }) =>
      Object.entries(tablaJava(clases, nombre).indices).flatMap(([metodo, hueco]) =>
        hueco === null ? [`${nombre}.${metodo}`] : [],
      ),
    )
    .toSorted();
  return `${objetos.join('|')}||${tablas}||${sinHueco.join(',')}`;
}

export function huellaDeRust({ campos, metodos, conDestruccion }: CasoDeRust): string {
  const disposicion = disponerStructRust(campos);
  const nombres = Array.from({ length: metodos }, (_, posicion) => `m${posicion}`);
  const tabla = tablaDyn(disposicion, conDestruccion, nombres).map((entrada) => {
    switch (entrada.tipo) {
      case 'destruir':
        return entrada.hace ? 'destruir' : '0';
      case 'tamano':
      case 'alineacion':
        return String(entrada.valor);
      case 'metodo':
        return entrada.metodo;
    }
  });
  return `${disposicion.tamano}/${disposicion.alineacion}|${sitios(disposicion.campos)}|${tabla.join(';')}`;
}

function escribirPalabraDeInterfaz(palabra: PalabraDeInterfaz): string {
  switch (palabra.tipo) {
    case 'interfaz':
      return palabra.interfaz;
    case 'desde':
      return String(palabra.valor);
    case 'fin':
      return '0';
    case 'metodo':
      return palabra.metodo;
  }
}

/** Dentro de cada interfaz, los métodos se comparan sin orden, como en las tablas de las clases. */
export function huellaDeInterfaces({ deLaMadre, propias }: CasoDeInterfaces): string {
  const todas = [...deLaMadre, ...propias];
  const metodos = todas.flatMap((interfaz) => interfaz.metodos);
  // Los métodos públicos y nuevos tienen además su hueco en la tabla de la clase, detrás de los de Object.
  const largo = TABLA_DE_OBJECT.length + metodos.length;
  return `${largo}|${tablaDeInterfaces(largo, todas).map(escribirPalabraDeInterfaz).join(',')}`;
}
