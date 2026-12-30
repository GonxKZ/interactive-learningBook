/**
 * El lenguaje pequeño que ejecuta el instrumento. Es un trozo de C y de C++: funciones, bloques,
 * declaraciones automáticas, estáticas y de hilo, asignación, aritmética de enteros, direcciones,
 * llamadas, retornos, memoria dinámica y faros que se construyen y destruyen sobre un almacén.
 *
 * Un programa es un dato: de él salen a la vez el texto que se muestra (texto.ts) y lo que se ejecuta
 * (maquina.ts). Nada se escribe dos veces, así que el dibujo no puede contar una cosa y el programa
 * hacer otra.
 *
 * Las sentencias no llevan identificador: se nombran por su camino, «main/2/0» es la primera
 * sentencia del bloque que es la tercera sentencia de `main`. Cada módulo recorre el programa en el
 * mismo orden y llega a los mismos nombres.
 */

export type Lenguaje = 'c' | 'cpp';

/** Los dos tipos enteros del lenguaje. `int` tiene 32 bits con signo y `unsigned`, 32 sin signo. */
export type Escalar = 'int' | 'unsigned';

export type TipoDeVariable = Escalar | 'int*' | 'char*' | 'Faro*';
export type TipoDeParametro = Escalar | 'int*';
export type TipoDevuelto = 'void' | Escalar | 'int*';

/** Lo que se escribe delante del tipo. `static thread_local` es la forma que C exige dentro de un bloque. */
export type Especificador = 'ninguno' | 'static' | 'thread_local' | 'static thread_local';

export type Operador = '+' | '-' | '*' | '/' | '%';

export type Expresion =
  | { readonly clase: 'literal'; readonly valor: number; readonly tipo: Escalar }
  | { readonly clase: 'nulo' }
  | { readonly clase: 'nombre'; readonly nombre: string }
  | { readonly clase: 'direccion'; readonly nombre: string }
  | { readonly clase: 'contenido'; readonly puntero: Expresion }
  | { readonly clase: 'miembro'; readonly puntero: Expresion }
  | {
      readonly clase: 'binaria';
      readonly operador: Operador;
      readonly izquierda: Expresion;
      readonly derecha: Expresion;
    }
  | { readonly clase: 'conversion'; readonly tipo: Escalar; readonly operando: Expresion }
  | Llamada
  | { readonly clase: 'reserva'; readonly inicial: Expresion | null }
  | { readonly clase: 'reserva-de-bytes'; readonly cuantos: number }
  | { readonly clase: 'construccion'; readonly almacen: string; readonly argumento: Expresion };

export interface Llamada {
  readonly clase: 'llamada';
  readonly funcion: string;
  readonly argumentos: readonly Expresion[];
}

export type Declaracion =
  | {
      readonly clase: 'variable';
      readonly nombre: string;
      readonly tipo: TipoDeVariable;
      readonly especificador: Especificador;
      readonly inicial: Expresion | null;
    }
  /** `alignas(Faro) unsigned char solar[sizeof(Faro)];`: sitio para un faro, sin faro dentro. */
  | { readonly clase: 'almacen'; readonly nombre: string; readonly especificador: Especificador }
  /** `char a[16];`: bytes que se piden a la pila y no se leen nunca. */
  | { readonly clase: 'bytes'; readonly nombre: string; readonly cuantos: number };

export interface SentenciaDeDeclaracion {
  readonly clase: 'declaracion';
  readonly declaracion: Declaracion;
}

export type Destino =
  | { readonly clase: 'nombre'; readonly nombre: string }
  | { readonly clase: 'contenido'; readonly puntero: Expresion };

export type Sentencia =
  | SentenciaDeDeclaracion
  | { readonly clase: 'asignacion'; readonly destino: Destino; readonly valor: Expresion }
  | { readonly clase: 'impresion'; readonly valor: Expresion; readonly formato: Escalar }
  | { readonly clase: 'expresion'; readonly llamada: Llamada }
  | { readonly clase: 'retorno'; readonly valor: Expresion | null }
  /** Un bloque abierto todavía no ha escrito su llave de cierre: lo usa la escena de los paréntesis. */
  | { readonly clase: 'bloque'; readonly cuerpo: readonly Sentencia[]; readonly abierto: boolean }
  | { readonly clase: 'liberacion'; readonly puntero: Expresion }
  | { readonly clase: 'destruccion'; readonly puntero: Expresion };

export interface Parametro {
  readonly nombre: string;
  readonly tipo: TipoDeParametro;
}

export interface Funcion {
  readonly nombre: string;
  readonly devuelve: TipoDevuelto;
  readonly parametros: readonly Parametro[];
  readonly cuerpo: readonly Sentencia[];
  /** Escrita con `static`: su nombre tiene enlace interno. */
  readonly interna: boolean;
  /** Como un bloque abierto: aún no se ha escrito su llave de cierre. */
  readonly abierta: boolean;
}

export type ElementoDeArchivo =
  SentenciaDeDeclaracion | { readonly clase: 'funcion'; readonly funcion: Funcion };

export interface Programa {
  readonly lenguaje: Lenguaje;
  readonly elementos: readonly ElementoDeArchivo[];
}

// Constructores, para escribir programas sin ruido.

export const entero = (valor: number): Expresion => ({ clase: 'literal', valor, tipo: 'int' });
export const sinSigno = (valor: number): Expresion => ({ clase: 'literal', valor, tipo: 'unsigned' });
export const nulo = (): Expresion => ({ clase: 'nulo' });
export const nombre = (de: string): Expresion => ({ clase: 'nombre', nombre: de });
export const direccion = (de: string): Expresion => ({ clase: 'direccion', nombre: de });
export const contenido = (puntero: Expresion): Expresion => ({ clase: 'contenido', puntero });
export const miembro = (puntero: Expresion): Expresion => ({ clase: 'miembro', puntero });
export const binaria = (operador: Operador, izquierda: Expresion, derecha: Expresion): Expresion => ({
  clase: 'binaria',
  operador,
  izquierda,
  derecha,
});
export const convertir = (tipo: Escalar, operando: Expresion): Expresion => ({
  clase: 'conversion',
  tipo,
  operando,
});
export const llamar = (funcionLlamada: string, ...argumentos: readonly Expresion[]): Llamada => ({
  clase: 'llamada',
  funcion: funcionLlamada,
  argumentos,
});
export const reservar = (inicial: Expresion | null = null): Expresion => ({ clase: 'reserva', inicial });
export const reservarBytes = (cuantos: number): Expresion => ({ clase: 'reserva-de-bytes', cuantos });
export const construir = (enAlmacen: string, argumento: Expresion): Expresion => ({
  clase: 'construccion',
  almacen: enAlmacen,
  argumento,
});

export const declarar = (
  de: string,
  tipo: TipoDeVariable,
  inicial: Expresion | null = null,
  especificador: Especificador = 'ninguno',
): SentenciaDeDeclaracion => ({
  clase: 'declaracion',
  declaracion: { clase: 'variable', nombre: de, tipo, especificador, inicial },
});
/** Lo mismo que `declarar`, para leer mejor las declaraciones de fuera de toda función. */
export const global = declarar;
export const almacen = (de: string, especificador: Especificador = 'ninguno'): SentenciaDeDeclaracion => ({
  clase: 'declaracion',
  declaracion: { clase: 'almacen', nombre: de, especificador },
});
export const bytes = (de: string, cuantos: number): SentenciaDeDeclaracion => ({
  clase: 'declaracion',
  declaracion: { clase: 'bytes', nombre: de, cuantos },
});

export const asignar = (destino: string | Expresion, valor: Expresion): Sentencia => ({
  clase: 'asignacion',
  destino: typeof destino === 'string' ? { clase: 'nombre', nombre: destino } : aDestino(destino),
  valor,
});

function aDestino(expresion: Expresion): Destino {
  if (expresion.clase === 'contenido') return { clase: 'contenido', puntero: expresion.puntero };
  if (expresion.clase === 'nombre') return { clase: 'nombre', nombre: expresion.nombre };
  throw new TypeError(`No se puede asignar a una expresión de clase «${expresion.clase}».`);
}

export const imprimir = (valor: Expresion, formato: Escalar = 'int'): Sentencia => ({
  clase: 'impresion',
  valor,
  formato,
});
export const evaluar = (llamada: Llamada): Sentencia => ({ clase: 'expresion', llamada });
export const devolver = (valor: Expresion | null = null): Sentencia => ({ clase: 'retorno', valor });
export const bloque = (
  cuerpo: readonly Sentencia[],
  opciones: { readonly abierto?: boolean } = {},
): Sentencia => ({
  clase: 'bloque',
  cuerpo,
  abierto: opciones.abierto ?? false,
});
export const liberar = (puntero: Expresion): Sentencia => ({ clase: 'liberacion', puntero });
export const destruir = (puntero: Expresion): Sentencia => ({ clase: 'destruccion', puntero });

export const funcion = (
  de: string,
  devuelve: TipoDevuelto,
  parametros: readonly Parametro[],
  cuerpo: readonly Sentencia[],
  opciones: { readonly interna?: boolean; readonly abierta?: boolean } = {},
): ElementoDeArchivo => ({
  clase: 'funcion',
  funcion: {
    nombre: de,
    devuelve,
    parametros,
    cuerpo,
    interna: opciones.interna ?? false,
    abierta: opciones.abierta ?? false,
  },
});

export const programa = (lenguaje: Lenguaje, elementos: readonly ElementoDeArchivo[]): Programa => ({
  lenguaje,
  elementos,
});

/** Las funciones del programa, en el orden en que están escritas. */
export function funciones(de: Programa): readonly Funcion[] {
  return de.elementos.flatMap((elemento) => (elemento.clase === 'funcion' ? [elemento.funcion] : []));
}

/** La función con ese nombre, si existe. */
export function buscarFuncion(en: Programa, nombreBuscado: string): Funcion | undefined {
  return funciones(en).find((candidata) => candidata.nombre === nombreBuscado);
}

/** La sentencia de un camino como «main/2/0», o `undefined` si no existe. */
export function sentenciaEn(en: Programa, camino: string): Sentencia | undefined {
  const [nombreDeFuncion = '', ...indices] = camino.split('/');
  let cuerpo = buscarFuncion(en, nombreDeFuncion)?.cuerpo ?? [];
  let encontrada: Sentencia | undefined;
  for (const indice of indices) {
    encontrada = cuerpo[Number(indice)];
    cuerpo = encontrada?.clase === 'bloque' ? encontrada.cuerpo : [];
  }
  return encontrada;
}

export interface SentenciaSituada {
  readonly camino: string;
  readonly sentencia: Sentencia;
}

/** Todas las sentencias de las funciones, también las de dentro de los bloques, en orden de lectura. */
export function sentencias(de: Programa): readonly SentenciaSituada[] {
  const situar = (cuerpo: readonly Sentencia[], prefijo: string): readonly SentenciaSituada[] =>
    cuerpo.flatMap((sentencia, indice) => {
      const camino = `${prefijo}/${indice}`;
      return [
        { camino, sentencia },
        ...(sentencia.clase === 'bloque' ? situar(sentencia.cuerpo, camino) : []),
      ];
    });
  return funciones(de).flatMap((deFuncion) => situar(deFuncion.cuerpo, deFuncion.nombre));
}

/** Las expresiones que cuelgan directamente de una sentencia, sin entrar en los bloques. */
export function expresionesDe(sentencia: Sentencia): readonly Expresion[] {
  switch (sentencia.clase) {
    case 'declaracion':
      return sentencia.declaracion.clase === 'variable' && sentencia.declaracion.inicial !== null
        ? [sentencia.declaracion.inicial]
        : [];
    case 'asignacion':
      return sentencia.destino.clase === 'contenido'
        ? [sentencia.destino.puntero, sentencia.valor]
        : [sentencia.valor];
    case 'impresion':
      return [sentencia.valor];
    case 'expresion':
      return [sentencia.llamada];
    case 'retorno':
      return sentencia.valor === null ? [] : [sentencia.valor];
    case 'liberacion':
    case 'destruccion':
      return [sentencia.puntero];
    case 'bloque':
      return [];
  }
}

/** Una expresión y todas las que lleva dentro, de fuera adentro. */
export function subexpresiones(expresion: Expresion): readonly Expresion[] {
  switch (expresion.clase) {
    case 'contenido':
    case 'miembro':
      return [expresion, ...subexpresiones(expresion.puntero)];
    case 'binaria':
      return [expresion, ...subexpresiones(expresion.izquierda), ...subexpresiones(expresion.derecha)];
    case 'conversion':
      return [expresion, ...subexpresiones(expresion.operando)];
    case 'llamada':
      return [expresion, ...expresion.argumentos.flatMap(subexpresiones)];
    case 'reserva':
      return expresion.inicial === null ? [expresion] : [expresion, ...subexpresiones(expresion.inicial)];
    case 'construccion':
      return [expresion, ...subexpresiones(expresion.argumento)];
    case 'literal':
    case 'nulo':
    case 'nombre':
    case 'direccion':
    case 'reserva-de-bytes':
      return [expresion];
  }
}

/** Todas las declaraciones del programa: las de fuera de toda función y las de dentro de los bloques. */
export function declaraciones(de: Programa): readonly Declaracion[] {
  const deArchivo = de.elementos.flatMap((elemento) =>
    elemento.clase === 'declaracion' ? [elemento.declaracion] : [],
  );
  const deBloque = sentencias(de).flatMap(({ sentencia }) =>
    sentencia.clase === 'declaracion' ? [sentencia.declaracion] : [],
  );
  return [...deArchivo, ...deBloque];
}

/** Todas las expresiones del programa, con sus subexpresiones. */
export function todasLasExpresiones(de: Programa): readonly Expresion[] {
  const deArchivo = de.elementos.flatMap((elemento) =>
    elemento.clase === 'declaracion' ? expresionesDe(elemento) : [],
  );
  const deFunciones = sentencias(de).flatMap(({ sentencia }) => expresionesDe(sentencia));
  return [...deArchivo, ...deFunciones].flatMap(subexpresiones);
}
