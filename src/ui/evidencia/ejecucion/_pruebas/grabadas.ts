/**
 * Programas de verdad grabados con GDB 17.1 (`gcc -O0`), en los que el visor llegó a afirmar algo falso.
 *
 * De cada parada se guarda la línea y, de cada función de la pila, lo que ha cambiado desde la parada anterior:
 * `nombre:línea tipo = valor`, con el tipo solo la primera vez. Sin `=`, la variable aún no tiene valor.
 */
import type { DatoEnMemoria, InstanteDeEjecucion } from '#dominio/evidencia/evidencia.ts';
import { dato, instante, marco } from './fabrica.ts';

interface Grabada {
  readonly codigo: string;
  readonly paradas: readonly string[];
}

const TIPOS = { int: 4, float: 4, double: 8, bool: 1, _Bool: 1, 'unsigned int': 4, metros: 4, real: 8 };

export const GRABADAS = {
  comas: {
    codigo: String.raw`#include <stdio.h>
int main(void) {
    int a = 0, b = 0, c = 2;
    for (int i = 0; i < 2; i++) { b = c; (a = 1, b = 2); }
    printf("%d %d\n", a, b);
}`,
    paradas: [
      '3 | main: a:3 int, b:3 int, c:3 int',
      '4 | main: a:3 = 0, b:3 = 0, c:3 = 2, i:4 int',
      '4 | main: i:4 = 0',
      '4 | main: a:3 = 1, b:3 = 2, i:4 = 1',
      '5 | main: i:4 fuera',
      '6 | main:',
    ],
  },
  macros: {
    codigo: String.raw`#include <stdio.h>
#define COPIA a = b
#define SUMA(x) x + 1
int main(void) {
    int a = 0, b = 4, c = 4;
    for (int i = 0; i < 2; i++) { a = c; COPIA; }
    a = 0;
    a = c; COPIA;
    printf("%d\n", a);
}`,
    paradas: [
      '5 | main: a:5 int, b:5 int, c:5 int',
      '6 | main: a:5 = 0, b:5 = 4, c:5 = 4, i:6 int',
      '6 | main: i:6 = 0',
      '6 | main: a:5 = 4, i:6 = 1',
      '7 | main: i:6 fuera',
      '8 | main: a:5 = 0',
      '9 | main: a:5 = 4',
      '10 | main:',
    ],
  },
  logico: {
    codigo: String.raw`#include <stdio.h>
int main(void) {
    bool hay = false;
    int x = 0, b = 4, c = 4, bits = 6;
    for (int i = 0; i < 2; i++) { hay = bits & 2; x = hay == 1 ? b : c; hay = 0; }
    printf("%d %d\n", x, hay);
}`,
    paradas: [
      '3 | main: hay:3 _Bool, x:4 int, b:4 int, c:4 int, bits:4 int',
      '4 | main: hay:3 = false',
      '5 | main: x:4 = 0, b:4 = 4, c:4 = 4, bits:4 = 6, i:5 int',
      '5 | main: i:5 = 0',
      '5 | main: x:4 = 4, i:5 = 1',
      '6 | main: i:5 fuera',
      '7 | main:',
    ],
  },
  flotante: {
    codigo: String.raw`#include <stdio.h>
int main(void) {
    float f = 0.1f;
    int b = 4, c = 4, x = 0;
    for (int i = 0; i < 2; i++) if (f == 0.1f) x = b; else x = c;
    x = 0;
    x = f == 0.1f ? b : c;
    printf("%d\n", x);
}`,
    paradas: [
      '3 | main: f:3 float, b:4 int, c:4 int, x:4 int',
      '4 | main: f:3 = 0.100000001',
      '5 | main: b:4 = 4, c:4 = 4, x:4 = 0, i:5 int',
      '5 | main: i:5 = 0',
      '5 | main: x:4 = 4, i:5 = 1',
      '6 | main: i:5 fuera',
      '7 | main: x:4 = 0',
      '8 | main: x:4 = 4',
      '9 | main:',
    ],
  },
  referencia: {
    codigo: String.raw`#include <cstdio>
void con_int(int &r, int b, int c) {
    int x = 9;
    for (int i = 0; i < 2; i++) if (r) x = b; else x = c;
    for (int i = 0; i < 2; i++) x = r == 0 ? b + 1 : c + 1;
    for (int i = 0; i < 2; i++) x = !r ? b : c;
    std::printf("%d\n", x);
}
int main() {
    int a = 0;
    con_int(a, 4, 4);
    bool hay = false;
    bool &visto = hay;
    int n = 1, m = 1, y = 0;
    for (int i = 0; i < 2; i++) y = visto ? n : m;
    std::printf("%d\n", y);
}`,
    paradas: [
      '9 | main: a:10 int, hay:12 bool, visto:13 bool &, n:14 int, m:14 int, y:14 int',
      '10 | main:',
      '11 | main: a:10 = 0',
      '3 | main: | con_int: r:2 int & = ‹A› → a:10, b:2 int = 4, c:2 int = 4, x:3 int',
      '4 | main: | con_int: x:3 = 9, i:4 int',
      '4 | main: | con_int: i:4 = 0',
      '4 | main: | con_int: x:3 = 4, i:4 = 1',
      '5 | main: | con_int: i:5 int, i:4 fuera',
      '5 | main: | con_int: i:5 = 0',
      '5 | main: | con_int: x:3 = 5, i:5 = 1',
      '6 | main: | con_int: i:6 int, i:5 fuera',
      '6 | main: | con_int: i:6 = 0',
      '6 | main: | con_int: x:3 = 4, i:6 = 1',
      '7 | main: | con_int: i:6 fuera',
      '8 | main: | con_int:',
      '12 | main:',
      '13 | main: hay:12 = false',
      '14 | main: visto:13 = ‹B› → hay:12',
      '15 | main: n:14 = 1, m:14 = 1, y:14 = 0, i:15 int',
      '15 | main: i:15 = 0',
      '15 | main: y:14 = 1, i:15 = 1',
      '16 | main: i:15 fuera',
      '17 | main:',
    ],
  },
  sinsigno: {
    codigo: String.raw`#include <stdio.h>
int main(void) {
    int a = -1, b = 4, c = 4, x = 0;
    for (int i = 0; i < 2; i++) if (a < 1u) x = b; else x = c;
    x = 0;
    x = a < 1u ? b : c;
    unsigned grande = 3000000000u;
    x = 0;
    for (int i = 0; i < 2; i++) if (grande * 2 > grande) x = b; else x = c;
    x = 0;
    x = grande * 2 > grande ? b : c;
    printf("%d\n", x);
}`,
    paradas: [
      '3 | main: a:3 int, b:3 int, c:3 int, x:3 int, grande:7 unsigned int',
      '4 | main: a:3 = -1, b:3 = 4, c:3 = 4, x:3 = 0, i:4 int',
      '4 | main: i:4 = 0',
      '4 | main: x:3 = 4, i:4 = 1',
      '5 | main: i:4 fuera',
      '6 | main: x:3 = 0',
      '7 | main: x:3 = 4',
      '8 | main: grande:7 = 3000000000',
      '9 | main: x:3 = 0, i:9 int',
      '9 | main: i:9 = 0',
      '9 | main: x:3 = 4, i:9 = 1',
      '10 | main: i:9 fuera',
      '11 | main: x:3 = 0',
      '12 | main: x:3 = 4',
      '13 | main:',
    ],
  },
  precio: {
    codigo: String.raw`#include <stdio.h>
int main(void) {
    float cambio = 0.1f;
    double barato = 4.5, caro = 7.25, precio = 0;
    for (int i = 0; i < 2; i++) if (cambio == 0.1f) precio = barato; else precio = caro;
    printf("%g\n", precio);
    unsigned total = 3000000000u;
    precio = 0;
    for (int i = 0; i < 2; i++) precio = total * 2 > total ? caro : barato;
    printf("%g\n", precio);
    int deuda = -1;
    precio = 0;
    for (int i = 0; i < 2; i++) precio = deuda < 1u ? caro : barato;
    printf("%g\n", precio);
}`,
    paradas: [
      '3 | main: cambio:3 float, barato:4 double, caro:4 double, precio:4 double, total:7 unsigned int, deuda:11 int',
      '4 | main: cambio:3 = 0.100000001',
      '5 | main: barato:4 = 4.5, caro:4 = 7.25, precio:4 = 0, i:5 int',
      '5 | main: i:5 = 0',
      '5 | main: precio:4 = 4.5, i:5 = 1',
      '6 | main: i:5 fuera',
      '7 | main:',
      '8 | main: total:7 = 3000000000',
      '9 | main: precio:4 = 0, i:9 int',
      '9 | main: i:9 = 0',
      '9 | main: precio:4 = 4.5, i:9 = 1',
      '10 | main: i:9 fuera',
      '11 | main:',
      '12 | main: deuda:11 = -1',
      '13 | main: precio:4 = 0, i:13 int',
      '13 | main: i:13 = 0',
      '13 | main: precio:4 = 4.5, i:13 = 1',
      '14 | main: i:13 fuera',
      '15 | main:',
    ],
  },
  refdoble: {
    codigo: String.raw`#include <cstdio>
void elegir(const int &urgente, double normal, double rapido) {
    double precio = 0;
    for (int i = 0; i < 2; i++) precio = urgente ? rapido : normal;
    std::printf("%g\n", precio);
    for (int i = 0; i < 2; i++) if (urgente) precio = rapido; else precio = normal;
    std::printf("%g\n", precio);
}
int main() {
    int urgente = 0;
    elegir(urgente, 4.5, 7.25);
}`,
    paradas: [
      '9 | main: urgente:10 int',
      '10 | main:',
      '11 | main: urgente:10 = 0',
      '3 | main: | elegir: urgente:2 const int & = ‹A› → urgente:10, normal:2 double = 4.5, rapido:2 double = 7.25, precio:3 double',
      '4 | main: | elegir: precio:3 = 0, i:4 int',
      '4 | main: | elegir: i:4 = 0',
      '4 | main: | elegir: precio:3 = 4.5, i:4 = 1',
      '5 | main: | elegir: i:4 fuera',
      '6 | main: | elegir: i:6 int',
      '6 | main: | elegir: i:6 = 0',
      '6 | main: | elegir: i:6 = 1',
      '7 | main: | elegir: i:6 fuera',
      '8 | main: | elegir:',
      '12 | main:',
    ],
  },
  /** Con una parada menos que la grabación, para que el bucle entero caiga en un paso. */
  unpaso: {
    codigo: String.raw`#include <stdio.h>
int main(void) {
    int v[4], suma = 0;
    for (int i = 0; i < 1; i++) suma = i + 5;
    for (int i = 0; i < 1; i++) v[0] = i;
    printf("%d\n", suma);
}`,
    paradas: [
      '2 | main: v:3 int [4], v:3[0] int, v:3[1] int, v:3[2] int, v:3[3] int, suma:3 int',
      '3 | main:',
      '4 | main: suma:3 = 0, i:4 int',
      '5 | main: suma:3 = 5, i:5 int, i:4 fuera',
      '5 | main: i:5 = 0',
      '6 | main: v:3[0] = 0, i:5 fuera',
      '7 | main:',
    ],
  },
  otroNombre: {
    codigo: String.raw`typedef float metros;
typedef double real;
int main(void) {
    metros m = 3;
    real r = 7;
    int b = 2, c = 2, x = 0;
    x = m / 2 > 1 ? b : c;
    x = 0;
    x = r / 2 == 3 ? b : c;
    x = 0;
    for (int i = 0; i < 2; i++) x = m / 2 > 1 ? b : c;
    x = 0;
    for (int i = 0; i < 2; i++) x = m > 2 ? b : c;
    return x;
}`,
    paradas: [
      '4 | main: m:4 metros, r:5 real, b:6 int, c:6 int, x:6 int',
      '5 | main: m:4 = 3',
      '6 | main: r:5 = 7',
      '7 | main: b:6 = 2, c:6 = 2, x:6 = 0',
      '8 | main: x:6 = 2',
      '9 | main: x:6 = 0',
      '10 | main: x:6 = 2',
      '11 | main: x:6 = 0, i:11 int',
      '11 | main: i:11 = 0',
      '11 | main: x:6 = 2, i:11 = 1',
      '12 | main: i:11 fuera',
      '13 | main: x:6 = 0, i:13 int',
      '13 | main: i:13 = 0',
      '13 | main: x:6 = 2, i:13 = 1',
      '14 | main: i:13 fuera',
      '15 | main:',
    ],
  },
} as const satisfies Readonly<Record<string, Grabada>>;

/** Un dato de una parada: `i:4 int = 0`, `r:2 int & = ‹A› → a:10` o, si ya se había visto, `i:4 = 1`. */
function conCambio(
  cambio: string,
  marcos: readonly string[],
  previo: DatoEnMemoria | undefined,
): DatoEnMemoria {
  const [, corto = '', tipo = '', valor = '', apuntado] =
    /^(\S+)(?: ([^=]+?))?(?: = (\S+)(?: → (\S+))?)?$/u.exec(cambio) ?? [];
  const suyo = tipo === '' ? (previo?.tipo ?? '') : tipo;
  const [base = suyo] = suyo.split(' [');
  const elementos = Number(/\[(\d+)\]$/u.exec(suyo)?.[1] ?? 1);
  return dato(`${marcos.at(-1) ?? ''}/${corto}`, {
    nombre: corto.includes('[') ? corto.slice(corto.indexOf('[')) : corto.slice(0, corto.indexOf(':')),
    tipo: suyo,
    bytes: suyo.endsWith('&')
      ? 8
      : elementos * (Object.entries(TIPOS).find(([uno]) => uno === base)?.[1] ?? 0),
    valor,
    // Lo que se señala está en la función que llama, que es la única que hay debajo, o en la misma.
    apuntaA: apuntado === undefined ? null : `marco-1/${apuntado}`,
    estado: valor === '' ? 'sin-inicializar' : 'vivo',
  });
}

/** Las paradas de un programa, como las grabó el depurador. */
export function paradasDe({ paradas }: Pick<Grabada, 'paradas'>): readonly InstanteDeEjecucion[] {
  let pila: ReadonlyMap<string, readonly DatoEnMemoria[]> = new Map();
  return paradas.map((parada) => {
    const [linea = '', ...funciones] = parada.split(' | ');
    const marcos = funciones.map((_, cual) => `marco-${cual + 1}`);
    const nueva = new Map<string, readonly DatoEnMemoria[]>();
    const enPila = funciones.map((texto, cual) => {
      const [funcion = '', cambios = ''] = texto.split(/: ?(.*)/su);
      const id = marcos[cual] ?? '';
      const datos = new Map((pila.get(id) ?? []).map((uno) => [uno.id, uno] as const));
      for (const cambio of cambios === '' ? [] : cambios.split(', ')) {
        const suyo = `${id}/${cambio.split(' ')[0] ?? ''}`;
        if (cambio.endsWith(' fuera')) datos.delete(suyo);
        else datos.set(suyo, conCambio(cambio, marcos.slice(0, cual + 1), datos.get(suyo)));
      }
      const todos = [...datos.values()];
      nueva.set(id, todos);
      // Los elementos de un array van dentro de él.
      const enteros = todos
        .filter(({ id: uno }) => !uno.includes('['))
        .map((uno) => ({ ...uno, partes: todos.filter((parte) => parte.id.startsWith(`${uno.id}[`)) }));
      return marco(id, funcion, enteros, Number(linea));
    });
    pila = nueva;
    return instante({ linea: Number(linea), pila: enPila });
  });
}
