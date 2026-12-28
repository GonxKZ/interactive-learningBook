/** Las líneas que monta el lector: `a()`, `b()` y lo que las une, con números o con una clase. */
import { SIGNOS, TIPOS } from './estado.ts';
import type { IdExpresion, Signo, Tipo } from './estado.ts';
import { dar, escribir } from './evaluacion.ts';
import type { Evaluacion, Expresion } from './evaluacion.ts';

/** Los números que devuelven, que son los del programa del capítulo. */
const A = 2;
const B = 3;

interface Union {
  readonly linea: string;
  readonly trozo: string;
  readonly nombre: string;
  readonly accion: string;
  /** Lo que hace con dos números, y lo que da. */
  readonly explicacion: string;
  readonly valor: number | null;
  /** Quién acaba antes desde C++17. Con números, `&&` y la coma lo han tenido siempre. */
  readonly primero: 'a' | 'b' | null;
  readonly deSiempre: boolean;
}

const UNIONES: Readonly<Record<Signo, Union>> = {
  suma: {
    linea: 'a() + b()',
    trozo: '+',
    nombre: 'Sumar',
    accion: 'Se suman los dos valores',
    explicacion: 'Necesita los dos valores, y le da igual cuál llegó antes.',
    valor: A + B,
    primero: null,
    deSiempre: false,
  },
  argumentos: {
    linea: 'f(a(), b())',
    trozo: 'f',
    nombre: 'Llamar a `f`',
    accion: 'Se llama a `f` con los dos argumentos',
    explicacion: 'No empieza hasta tener los dos argumentos.',
    valor: null,
    primero: null,
    deSiempre: false,
  },
  desplaza: {
    linea: 'a() << b()',
    trozo: '<<',
    nombre: 'Desplazar',
    accion: 'Se desplazan los bits del primero',
    explicacion: 'Mueve los bits del 2 tres sitios a la izquierda.',
    valor: A << B,
    primero: 'a',
    deSiempre: false,
  },
  asigna: {
    linea: 'a() = b()',
    trozo: '=',
    nombre: 'Guardar',
    accion: 'Se guarda el segundo en el primero',
    explicacion: 'Pone el 3 en la variable que ha devuelto `a`.',
    valor: B,
    primero: 'b',
    deSiempre: false,
  },
  y: {
    linea: 'a() && b()',
    trozo: '&&',
    nombre: 'Mirar si son los dos',
    accion: 'Se mira si ninguno de los dos es falso',
    explicacion: 'Da verdadero, porque ninguno es 0. Si `a` diera 0, a `b` ni se la llamaría.',
    valor: null,
    primero: 'a',
    deSiempre: true,
  },
  coma: {
    linea: 'a(), b()',
    trozo: ',',
    nombre: 'Quedarse con el segundo',
    accion: 'Se tira el valor de `a` y queda el de `b`',
    explicacion: 'Esta coma es un operador. La que separa los argumentos de una función no lo es.',
    valor: B,
    primero: 'a',
    deSiempre: true,
  },
};

const FUNCION =
  'Con una clase, el signo es una función que ha escrito alguien, y no empieza hasta tener los dos argumentos.';

function llamada(letra: 'a' | 'b', signo: Signo, tipo: Tipo): Evaluacion {
  const { linea, primero, deSiempre } = UNIONES[signo];
  const otra = letra === 'a' ? 'b' : 'a';
  const espera = primero === otra ? [otra] : [];
  const siempre = deSiempre && tipo === 'numeros';
  const trozo = `${letra}()`;
  const devuelve =
    tipo === 'clase'
      ? 'un objeto'
      : letra === 'b'
        ? String(B)
        : signo === 'asigna'
          ? 'una referencia, para que se pueda guardar algo en ella'
          : String(A);
  return {
    id: letra,
    trozo,
    de: linea.indexOf(trozo),
    nombre: `Llamar a \`${letra}\``,
    accion: `Se llama a \`${letra}\``,
    explicacion: `Escribe una ${letra} y devuelve ${devuelve}.`,
    tras: siempre ? espera : [],
    ...(siempre ? {} : { trasDesde17: espera }),
    ...(signo === 'argumentos' ? { argumento: `argumento-${letra}` } : {}),
    esLlamada: true,
    lee: [],
    cambia: [],
    hacer: escribir(letra, tipo === 'clase' ? null : letra === 'a' ? A : B),
    turno: letra === 'a' ? 1 : 2,
  };
}

export function dosLlamadas(signo: Signo, tipo: Tipo): Expresion {
  const { linea, trozo, nombre, accion, explicacion, valor } = UNIONES[signo];
  const esFuncion = tipo === 'clase' || signo === 'argumentos';
  return {
    linea,
    variables: {},
    evaluaciones: [
      llamada('a', signo, tipo),
      llamada('b', signo, tipo),
      {
        id: 'signo',
        trozo,
        de: linea.indexOf(trozo),
        nombre,
        accion,
        explicacion: tipo === 'clase' && signo !== 'argumentos' ? FUNCION : explicacion,
        tras: ['a', 'b'],
        esLlamada: esFuncion,
        lee: [],
        cambia: [],
        hacer: dar(() => (tipo === 'clase' ? null : valor)),
        turno: 9,
      },
    ],
    salida: ({ escrito }) => escrito,
  };
}

export const lineaDe = (signo: Signo): string => UNIONES[signo].linea;

export const montar = (signo: Signo, tipo: Tipo): IdExpresion => `${signo}-${tipo}`;

/** Lo que eligió el lector para montar una línea, o `null` si la línea no es de las suyas. */
export function desmontar(expresion: IdExpresion): { readonly signo: Signo; readonly tipo: Tipo } | null {
  for (const signo of SIGNOS) {
    for (const tipo of TIPOS) if (montar(signo, tipo) === expresion) return { signo, tipo };
  }
  return null;
}
