/** Los programas de las escenas. Son datos: de aquí salen el texto que se lee y lo que se ejecuta. */
import {
  almacen,
  asignar,
  binaria,
  bloque,
  bytes,
  construir,
  contenido,
  convertir,
  declarar,
  destruir,
  devolver,
  direccion,
  entero,
  evaluar,
  funcion,
  imprimir,
  liberar,
  llamar,
  miembro,
  nombre,
  programa,
  reservar,
  reservarBytes,
  sinSigno,
  type Especificador,
  type Expresion,
  type Lenguaje,
  type Programa,
  type Sentencia,
} from './programa.ts';

const main = (...cuerpo: readonly Sentencia[]) => funcion('main', 'int', [], cuerpo);
const veces = (cuantas: number, sentencia: Sentencia): readonly Sentencia[] =>
  Array.from({ length: cuantas }, () => sentencia);

/** Una variable corriente en una función a la que se llama dos veces. */
const dosLlamadas = programa('c', [
  funcion(
    'contar',
    'int',
    [],
    [
      declarar('x', 'int', entero(0)),
      asignar('x', binaria('+', nombre('x'), entero(1))),
      devolver(nombre('x')),
    ],
  ),
  main(...veces(2, imprimir(llamar('contar')))),
]);

/** El generador del capítulo: `ejemplos/ambito-y-vida/generador/recuerda.c`, con las mismas constantes. */
const recuerda = programa('c', [
  funcion(
    'azar',
    'int',
    [],
    [
      declarar('x', 'unsigned', entero(1), 'static'),
      asignar(
        'x',
        binaria(
          '%',
          binaria('+', binaria('*', nombre('x'), sinSigno(1103515245)), sinSigno(12345)),
          sinSigno(2147483648),
        ),
      ),
      devolver(convertir('int', binaria('/', nombre('x'), sinSigno(65536)))),
    ],
  ),
  main(...veces(4, imprimir(llamar('azar')))),
]);

/** Dos faros construidos uno detrás de otro en el mismo sitio. */
const solar = programa('cpp', [
  almacen('solar', 'static'),
  main(
    declarar('a', 'Faro*', construir('solar', entero(1))),
    destruir(nombre('a')),
    declarar('b', 'Faro*', construir('solar', entero(2))),
    imprimir(miembro(nombre('b'))),
    destruir(nombre('b')),
  ),
]);

/**
 * `ejemplos/ambito-y-vida/colgante/colgante.c`, compilado como C++. En C el programa ya está roto al guardar la
 * dirección, y la flecha que se quiere enseñar no llegaría a dibujarse.
 */
const colgante = programa('cpp', [
  funcion('mala', 'int*', [], [declarar('x', 'int', entero(42)), devolver(direccion('x'))]),
  main(declarar('p', 'int*', llamar('mala')), imprimir(contenido(nombre('p')))),
]);

/** La fuga del capítulo en pequeño: un `int` en vez de un texto y dos llamadas en vez de tres. */
const fuga = programa('cpp', [
  funcion(
    'apuntar',
    'void',
    [{ nombre: 'codigo', tipo: 'int' }],
    [declarar('nota', 'int*', reservar()), asignar(contenido(nombre('nota')), nombre('codigo'))],
  ),
  main(evaluar(llamar('apuntar', entero(1))), evaluar(llamar('apuntar', entero(2)))),
]);

export const PROGRAMAS = { 'dos-llamadas': dosLlamadas, recuerda, solar, colgante, fuga } as const;
export type ProgramaFijo = keyof typeof PROGRAMAS;

// Los tres bloques que el lector pide y devuelve.

export type Zona = 'pila' | 'dinamica';
export const BLOQUES = ['a', 'b', 'c'] as const;
export type NombreDeBloque = (typeof BLOQUES)[number];
export const BYTES: Readonly<Record<NombreDeBloque, number>> = { a: 24, b: 16, c: 8 };

export interface Orden {
  readonly tipo: 'pide' | 'devuelve';
  readonly bloque: NombreDeBloque;
}

/** En la pila, pedir es abrir un bloque con su array dentro, y devolver, cerrar el último que se abrió. */
function enLaPila(ordenes: readonly Orden[], acabado: boolean): readonly Sentencia[] {
  const cuerpos: Sentencia[][] = [[]];
  const cerrar = (abierto: boolean): void => {
    const dentro = cuerpos.pop() ?? [];
    cuerpos.at(-1)?.push(bloque(dentro, { abierto }));
  };
  for (const { tipo, bloque: cual } of ordenes) {
    if (tipo === 'pide') cuerpos.push([bytes(cual, BYTES[cual])]);
    else cerrar(false);
  }
  while (cuerpos.length > 1) cerrar(!acabado);
  return cuerpos[0] ?? [];
}

const enLaMemoriaDinamica = (ordenes: readonly Orden[]): readonly Sentencia[] =>
  ordenes.map(({ tipo, bloque: cual }) =>
    tipo === 'pide' ? declarar(cual, 'char*', reservarBytes(BYTES[cual])) : liberar(nombre(cual)),
  );

/** El programa que han ido escribiendo las órdenes del lector. Sin acabar, espera la siguiente. */
export function programaDeOrdenes(zona: Zona, ordenes: readonly Orden[], acabado: boolean): Programa {
  const cuerpo = zona === 'pila' ? enLaPila(ordenes, acabado) : enLaMemoriaDinamica(ordenes);
  return programa('c', [funcion('main', 'int', [], cuerpo, { abierta: !acabado })]);
}

// La escena en la que se elige todo.

export interface Eleccion {
  readonly lenguaje: Lenguaje;
  readonly lugar: 'dentro' | 'fuera';
  readonly como: 'corriente' | 'static' | 'thread_local' | 'dinamica';
  /** Con qué empieza: con un número o leyéndose a sí misma, `int x = x;`. */
  readonly empieza: 'con-un-numero' | 'consigo-misma';
  readonly devuelve: 'valor' | 'direccion';
  readonly libera: boolean;
}

const ESPECIFICADORES: Readonly<Record<Eleccion['como'], Especificador>> = {
  corriente: 'ninguno',
  static: 'static',
  thread_local: 'thread_local',
  dinamica: 'ninguno',
};

/** Todas las elecciones posibles. Algunas escriben el mismo programa: un puntero no empieza leyéndose a sí mismo. */
export const ELECCIONES: readonly Eleccion[] = (['c', 'cpp'] as const).flatMap((lenguaje) =>
  (['dentro', 'fuera'] as const).flatMap((lugar) =>
    (['corriente', 'static', 'thread_local', 'dinamica'] as const).flatMap((como) =>
      (['con-un-numero', 'consigo-misma'] as const).flatMap((empieza) =>
        (['valor', 'direccion'] as const).flatMap((devuelve) =>
          [false, true].map((libera) => ({ lenguaje, lugar, como, empieza, devuelve, libera })),
        ),
      ),
    ),
  ),
);

/** `pedir` usa la variable y devuelve lo elegido; `main` la llama dos veces si le da un valor, y una si le da la dirección. */
export function programaElegido(eleccion: Eleccion): Programa {
  const { lenguaje, lugar, como, empieza, devuelve, libera } = eleccion;
  const dinamica = como === 'dinamica';
  const x = nombre('x');
  const inicial: Expresion = dinamica ? reservar() : empieza === 'consigo-misma' ? x : entero(1);
  const declaracion = declarar('x', dinamica ? 'int*' : 'int', inicial, ESPECIFICADORES[como]);
  const suValor = dinamica ? contenido(x) : x;
  const suDireccion = dinamica ? x : direccion('x');
  const cuerpo: Sentencia[] = lugar === 'dentro' ? [declaracion] : [];
  cuerpo.push(asignar(suValor, dinamica ? entero(1) : binaria('+', x, entero(1))));
  if (devuelve === 'direccion') cuerpo.push(devolver(suDireccion));
  else if (libera)
    cuerpo.push(declarar('copia', 'int', suValor), liberar(suDireccion), devolver(nombre('copia')));
  else cuerpo.push(devolver(suValor));
  const pedir = funcion('pedir', devuelve === 'direccion' ? 'int*' : 'int', [], cuerpo);
  const principal =
    devuelve === 'direccion'
      ? main(
          declarar('p', 'int*', llamar('pedir')),
          imprimir(contenido(nombre('p'))),
          ...(libera ? [liberar(nombre('p'))] : []),
        )
      : main(...veces(2, imprimir(llamar('pedir'))));
  return programa(lenguaje, [...(lugar === 'fuera' ? [declaracion] : []), pedir, principal]);
}
