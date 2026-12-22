/**
 * Programas al azar con dos arrays y tres punteros, escritos dos veces: como guion del instrumento y como
 * función `constexpr` de C++.
 *
 * Al evaluar una expresión constante, un compilador de C++ tiene prohibido pasar por alto el
 * comportamiento indefinido. Si la función se puede evaluar, sus operaciones están definidas y el
 * resultado es el bueno. Si no, el compilador la rechaza. Las reglas de la suma y la resta de punteros
 * son las mismas en C y en C++.
 */
import { crearAzar, elegir, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { aplicar, empezar, expresionDe } from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';
import type {
  Accion,
  Configuracion,
  Motivo,
} from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';

type Orden = Exclude<Accion, { tipo: 'mover-todos' }>;

export interface Caso {
  readonly configuracion: Configuracion;
  readonly acciones: readonly Orden[];
}

const NOMBRES = ['p', 'q', 'r'] as const;
/** Moverse sale el doble, para que los punteros lleguen a los bordes. */
const CLASES = ['mover', 'mover', 'leer', 'restar', '==', '<'] as const;

export function casoDe(semilla: number): Caso {
  let azar: Azar = crearAzar(semilla);
  const entero = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const uno = <T>(opciones: readonly [T, ...T[]]): T => {
    const tirada = elegir(azar, opciones);
    azar = tirada.azar;
    return tirada.valor;
  };

  const enA = entero(1, 5);
  const enB = entero(1, 5);
  const configuracion: Configuracion = {
    arrays: [
      { nombre: 'a', tipo: 'int', base: 0, valores: Array.from({ length: enA }, (_, i) => String(10 + i)) },
      {
        nombre: 'b',
        tipo: 'int',
        base: 4 * enA,
        valores: Array.from({ length: enB }, (_, i) => String(20 + i)),
      },
    ],
    punteros: [
      { nombre: 'p', sobre: 'a', indice: entero(0, enA) },
      { nombre: 'q', sobre: 'a', indice: entero(0, enA) },
      { nombre: 'r', sobre: 'b', indice: entero(0, enB) },
    ],
    guion: [],
  };
  const acciones = Array.from({ length: entero(1, 6) }, (): Orden => {
    const puntero = uno(NOMBRES);
    const clase = uno(CLASES);
    if (clase === 'mover') return { tipo: 'mover', puntero, cuanto: entero(-3, 3) };
    if (clase === 'leer') return { tipo: 'leer', puntero };
    if (clase === 'restar') return { tipo: 'restar', izquierdo: puntero, derecho: uno(NOMBRES) };
    return { tipo: 'comparar', operador: clase, izquierdo: puntero, derecho: uno(NOMBRES) };
  });
  return { configuracion, acciones };
}

/** Mezcla los resultados en un número, el mismo que calcula la función de C++. */
const mezclar = (cuenta: number, valor: number): number => (cuenta * 31 + valor + 7) % 1_000_003;

export interface LoQueDiceElMotor {
  /** `null` si se ha detenido. */
  readonly resultado: number | null;
  readonly motivo: Motivo | null;
  /**
   * Ha comparado con `==` un puntero que está más allá del final con uno del otro array. C lo define. C++
   * dice que el resultado puede ser cualquiera de los dos, y los compiladores no lo aceptan como constante.
   */
  readonly soloEnC: boolean;
}

export function correrElMotor({ configuracion, acciones }: Caso): LoQueDiceElMotor {
  let estado = empezar(configuracion);
  let cuenta = 0;
  let soloEnC = false;
  for (const accion of acciones) {
    if (accion.tipo === 'comparar' && accion.operador === '==') {
      const [a, b] = [accion.izquierdo, accion.derecho].map((nombre) =>
        estado.punteros.find((puntero) => puntero.nombre === nombre),
      );
      const alFinal = [a, b].some((puntero) => puntero?.indice === puntero?.sobre.valores.length);
      if (a?.sobre.nombre !== b?.sobre.nombre && alFinal) soloEnC = true;
    }
    const { estado: siguiente } = aplicar(estado, accion);
    estado = siguiente;
    if (estado.parada !== null) return { resultado: null, motivo: estado.parada.motivo, soloEnC };
    if (accion.tipo !== 'mover') cuenta = mezclar(cuenta, Number(estado.cuenta?.valor));
  }
  return { resultado: cuenta, motivo: null, soloEnC };
}

function funcionDe(nombre: string, { configuracion: { arrays, punteros }, acciones }: Caso): string {
  const lineas = [
    ...arrays.map((array) => `int ${array.nombre}[]{${array.valores.join(', ')}};`),
    ...punteros.map(({ nombre: puntero, sobre, indice }) => `int *${puntero} = ${sobre} + ${indice};`),
    'long c = 0;',
    ...acciones.map((accion) => {
      const expresion = expresionDe(accion);
      return accion.tipo === 'mover' ? `${expresion};` : `c = (c * 31 + (${expresion}) + 7) % 1000003;`;
    }),
    'return c;',
  ];
  return `constexpr long ${nombre}() {\n${lineas.map((linea) => `  ${linea}`).join('\n')}\n}`;
}

/** Un programa que dice, para cada semilla, lo que da su función o `no` si no es una expresión constante. */
export function programaDe(semillas: readonly number[]): string {
  return `#include <cstdio>
#include <type_traits>

template <auto F>
concept constante = requires { typename std::integral_constant<long, F()>; };

template <auto F>
void mirar(int semilla) {
  if constexpr (constante<F>) std::printf("%d %ld\\n", semilla, std::integral_constant<long, F()>::value);
  else std::printf("%d no\\n", semilla);
}

${semillas.map((semilla) => funcionDe(`caso${semilla}`, casoDe(semilla))).join('\n\n')}

int main() {
${semillas.map((semilla) => `  mirar<caso${semilla}>(${semilla});`).join('\n')}
}
`;
}
