/**
 * Cómo coloca HotSpot, la máquina virtual del JDK 21, los campos de un objeto y su tabla de métodos.
 *
 * Se supone lo que la máquina hace sola con menos de 32 GiB de montón: referencias comprimidas de
 * cuatro bytes, puntero de clase comprimido y objetos alineados a ocho. La cabecera ocupa doce bytes:
 * ocho de la palabra de marca y cuatro del puntero a la clase. Los campos se reparten con el
 * algoritmo de `FieldLayoutBuilder`: primero los primitivos de mayor a menor tamaño, después las
 * referencias, y cada uno en el hueco libre más pequeño donde quepa o, si no hay, al final. Una clase
 * hija puede usar los huecos que dejó su madre. La tabla sigue las reglas de `klassVtable`.
 */
import { alinear, type Campo, type CampoColocado } from './c.ts';

export type TipoJava =
  'boolean' | 'byte' | 'char' | 'short' | 'int' | 'float' | 'long' | 'double' | 'referencia';

/** Bytes de cada tipo en un campo; las referencias van comprimidas. */
export const TIPOS_JAVA: Readonly<Record<TipoJava, number>> = {
  boolean: 1,
  byte: 1,
  char: 2,
  short: 2,
  int: 4,
  float: 4,
  long: 8,
  double: 8,
  referencia: 4,
};

/** A cuántos bytes del principio de la estructura de una clase empieza su tabla de métodos. */
export const INICIO_DE_TABLA_JAVA = 464;
/** Dónde guarda la clase cuántos huecos tiene esa tabla. */
export const LARGO_DE_TABLA_JAVA = 172;
/** Dónde guarda un método la dirección por la que se entra a él desde código compilado. */
export const ENTRADA_COMPILADA_JAVA = 64;
export const CABECERA_JAVA = 12;
export const ALINEACION_JAVA = 8;
const BASE_DE_ARREGLO = 16;

export interface MetodoJava {
  readonly nombre: string;
  readonly acceso: 'public' | 'paquete' | 'private';
  readonly final?: boolean;
  readonly estatico?: boolean;
}

export interface ClaseJava {
  readonly nombre: string;
  /** `null` cuando hereda directamente de `Object`. */
  readonly padre: string | null;
  readonly campos: readonly Campo<TipoJava>[];
  readonly metodos: readonly MetodoJava[];
  readonly final?: boolean;
}

export interface CampoJava extends CampoColocado<TipoJava> {
  readonly clase: string;
}

export interface DisposicionJava {
  readonly clase: string;
  readonly tamano: number;
  /** Todos los campos, también los heredados, por desplazamiento. */
  readonly campos: readonly CampoJava[];
}

/** Las cinco entradas de `Object`, en el orden que tienen en el JDK 21. */
export const TABLA_DE_OBJECT = ['finalize', 'equals', 'toString', 'hashCode', 'clone'] as const;

export interface EntradaJava {
  readonly clase: string;
  readonly metodo: string;
}

export interface TablaJava {
  readonly entradas: readonly EntradaJava[];
  /** El hueco de cada método que declara la clase, o `null` si se llama sin pasar por la tabla. */
  readonly indices: Readonly<Record<string, number | null>>;
}

function buscar(clases: readonly ClaseJava[], nombre: string): ClaseJava {
  const clase = clases.find((otra) => otra.nombre === nombre);
  if (clase === undefined) throw new RangeError(`No hay ninguna clase ${nombre}.`);
  return clase;
}

/** La clase y sus antepasadas, de la más alta a la más baja, sin contar `Object`. */
function linaje(clases: readonly ClaseJava[], nombre: string): readonly ClaseJava[] {
  const clase = buscar(clases, nombre);
  return clase.padre === null ? [clase] : [...linaje(clases, clase.padre), clase];
}

interface Tramo {
  readonly desplazamiento: number;
  readonly tamano: number;
  readonly libre: boolean;
}

/**
 * Coloca los campos uno a uno como `FieldLayout::add`: busca hacia atrás, sin mirar el tramo final,
 * el hueco libre más pequeño donde quepa con su alineación; si no lo hay, lo pone al final. Cuando
 * un campo tiene el mismo tamaño que el anterior y aquel no encontró hueco, va directo al final.
 */
function colocar(tramos: Tramo[], campos: readonly Campo<TipoJava>[]): ReadonlyMap<string, number> {
  const puestos = new Map<string, number>();
  let anterior = { tamano: 0, encontro: false };
  for (const campo of campos) {
    const tamano = TIPOS_JAVA[campo.tipo];
    const final = tramos.length - 1;
    let elegido = final;
    if (tamano !== anterior.tamano || anterior.encontro) {
      for (let posicion = final - 1; posicion > 0; posicion -= 1) {
        const tramo = tramos[posicion];
        if (!tramo?.libre) continue;
        const inicio = alinear(tramo.desplazamiento, tamano);
        const cabe = inicio + tamano <= tramo.desplazamiento + tramo.tamano;
        const mejor = tramos[elegido];
        if (cabe && (elegido === final || (mejor !== undefined && tramo.tamano < mejor.tamano)))
          elegido = posicion;
      }
      anterior = { tamano, encontro: elegido !== final };
    }
    const hueco = tramos[elegido];
    if (hueco === undefined) throw new RangeError('No queda ningún tramo libre.');
    const desplazamiento = alinear(hueco.desplazamiento, tamano);
    const nuevos: Tramo[] = [];
    if (desplazamiento > hueco.desplazamiento) {
      nuevos.push({
        desplazamiento: hueco.desplazamiento,
        tamano: desplazamiento - hueco.desplazamiento,
        libre: true,
      });
    }
    nuevos.push({ desplazamiento, tamano, libre: false });
    const resto = hueco.desplazamiento + hueco.tamano - (desplazamiento + tamano);
    if (resto > 0 || elegido === final) {
      nuevos.push({ desplazamiento: desplazamiento + tamano, tamano: resto, libre: true });
    }
    tramos.splice(elegido, 1, ...nuevos);
    puestos.set(campo.nombre, desplazamiento);
  }
  return puestos;
}

const SIN_FIN = Number.MAX_SAFE_INTEGER;

export function disponerObjetoJava(clases: readonly ClaseJava[], nombre: string): DisposicionJava {
  if (nombre === 'Object')
    return { clase: nombre, tamano: alinear(CABECERA_JAVA, ALINEACION_JAVA), campos: [] };
  const colocados: CampoJava[] = [];
  let fin = CABECERA_JAVA;
  for (const clase of linaje(clases, nombre)) {
    const ocupados = colocados.toSorted((uno, otro) => uno.desplazamiento - otro.desplazamiento);
    const tramos: Tramo[] = [{ desplazamiento: 0, tamano: CABECERA_JAVA, libre: false }];
    for (const campo of ocupados) {
      const previo = tramos.at(-1);
      const hasta = previo === undefined ? 0 : previo.desplazamiento + previo.tamano;
      if (campo.desplazamiento > hasta) {
        tramos.push({ desplazamiento: hasta, tamano: campo.desplazamiento - hasta, libre: true });
      }
      tramos.push({ desplazamiento: campo.desplazamiento, tamano: campo.tamano, libre: false });
    }
    const ultimo = tramos.at(-1);
    tramos.push({
      desplazamiento: ultimo === undefined ? 0 : ultimo.desplazamiento + ultimo.tamano,
      tamano: SIN_FIN,
      libre: true,
    });
    const primitivos = clase.campos
      .filter((campo) => campo.tipo !== 'referencia')
      .toSorted((uno, otro) => TIPOS_JAVA[otro.tipo] - TIPOS_JAVA[uno.tipo]);
    const referencias = clase.campos.filter((campo) => campo.tipo === 'referencia');
    const puestos = new Map([...colocar(tramos, primitivos), ...colocar(tramos, referencias)]);
    for (const campo of clase.campos) {
      colocados.push({
        ...campo,
        clase: clase.nombre,
        desplazamiento: puestos.get(campo.nombre) ?? 0,
        tamano: TIPOS_JAVA[campo.tipo],
      });
    }
    fin = tramos.at(-1)?.desplazamiento ?? fin;
  }
  return {
    clase: nombre,
    tamano: alinear(fin, ALINEACION_JAVA),
    campos: colocados.toSorted((uno, otro) => uno.desplazamiento - otro.desplazamiento),
  };
}

export function disponerArregloJava(
  tipo: TipoJava,
  longitud: number,
): { readonly base: number; readonly escala: number; readonly tamano: number } {
  const escala = TIPOS_JAVA[tipo];
  return {
    base: BASE_DE_ARREGLO,
    escala,
    tamano: alinear(BASE_DE_ARREGLO + escala * longitud, ALINEACION_JAVA),
  };
}

export function tablaJava(clases: readonly ClaseJava[], nombre: string): TablaJava {
  let entradas: readonly EntradaJava[] = TABLA_DE_OBJECT.map((metodo) => ({ clase: 'Object', metodo }));
  let indices: Record<string, number | null> = {};
  for (const clase of linaje(clases, nombre)) {
    const tabla = [...entradas];
    indices = {};
    for (const metodo of clase.metodos) {
      if (metodo.estatico === true || metodo.acceso === 'private') {
        indices[metodo.nombre] = null;
        continue;
      }
      const redefinidos = tabla.flatMap((entrada, posicion) =>
        entrada.metodo === metodo.nombre ? [posicion] : [],
      );
      for (const posicion of redefinidos) tabla[posicion] = { clase: clase.nombre, metodo: metodo.nombre };
      const esFinal = metodo.final === true || clase.final === true;
      const necesitaHueco = !esFinal && (redefinidos.length === 0 || metodo.acceso === 'paquete');
      if (necesitaHueco) tabla.push({ clase: clase.nombre, metodo: metodo.nombre });
      indices[metodo.nombre] = necesitaHueco ? tabla.length - 1 : (redefinidos.at(-1) ?? null);
    }
    entradas = tabla;
  }
  return { entradas, indices };
}

export interface InterfazJava {
  readonly nombre: string;
  readonly metodos: readonly string[];
}

export type PalabraDeInterfaz =
  | { readonly tipo: 'interfaz'; readonly interfaz: string }
  /** A cuántos bytes del principio de la clase están los métodos de esa interfaz. */
  | { readonly tipo: 'desde'; readonly interfaz: string; readonly valor: number }
  | { readonly tipo: 'fin' }
  | { readonly tipo: 'metodo'; readonly interfaz: string; readonly metodo: string };

/**
 * La tabla de interfaces, que va pegada detrás de la de métodos: una pareja por interfaz con su clase y
 * dónde empiezan sus métodos, una pareja de ceros que cierra la lista, y los métodos de cada una. Las
 * interfaces van en el orden en que se recorren: primero las de la madre y luego las propias.
 */
export function tablaDeInterfaces(
  largoDeLaTabla: number,
  interfaces: readonly InterfazJava[],
): readonly PalabraDeInterfaz[] {
  const parejas = 2 * (interfaces.length + 1);
  let desde = INICIO_DE_TABLA_JAVA + 8 * (largoDeLaTabla + parejas);
  const directorio = interfaces.flatMap(({ nombre, metodos }): readonly PalabraDeInterfaz[] => {
    const pareja = [
      { tipo: 'interfaz', interfaz: nombre },
      { tipo: 'desde', interfaz: nombre, valor: desde },
    ] as const;
    desde += 8 * metodos.length;
    return pareja;
  });
  return [
    ...directorio,
    { tipo: 'fin' },
    { tipo: 'fin' },
    ...interfaces.flatMap(({ nombre, metodos }) =>
      metodos.map((metodo): PalabraDeInterfaz => ({ tipo: 'metodo', interfaz: nombre, metodo })),
    ),
  ];
}
