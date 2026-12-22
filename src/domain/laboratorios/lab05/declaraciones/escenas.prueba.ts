/**
 * La respuesta buena de cada escena sale del final de la partida, y no está escrita en ningún sitio. Aquí se
 * cambia el texto de la escena por otro en el que la buena es otra, y se mira que la mesa la dé.
 */
import { describe, expect, it } from 'vitest';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenas } from './escenas.ts';
import type { Configuracion, Estado } from './modelo.ts';
import { motorDeDeclaraciones as motor } from './motor.ts';

function finalDe(configuracion: Configuracion): Final<Estado> {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return { estado, terminada: true };
}

const conTexto = (configuracion: Configuracion, texto: string): Configuracion =>
  configuracion.actividad === 'escribir' ? configuracion : { ...configuracion, texto };

/** Lo que la escena da por bueno, y cómo lo explica, si sus textos fueran estos. */
function contestar(id: string, uno: string, otro = uno): { correcta: number; explicacion: string } {
  const escena = escenas.find((una) => una.id === id);
  const { prediccion } = escena ?? {};
  if (escena === undefined || prediccion === undefined) throw new Error(`No hay ninguna pregunta en ${id}`);
  const primero = finalDe(conTexto(escena.configuracion, uno));
  const segundo = finalDe(conTexto(escena.configuracion, otro));
  if (prediccion.segun === 'las-dos-historias') {
    const finales = [primero, segundo] as const;
    return { correcta: prediccion.correcta(finales), explicacion: prediccion.explicacion(finales) };
  }
  if (prediccion.segun !== 'esta-historia') throw new Error(`${id} mira todas las historias`);
  return { correcta: prediccion.correcta([primero]), explicacion: prediccion.explicacion([primero]) };
}

describe('la respuesta buena depende de lo que sale', () => {
  it.each([
    ['puntero-y-nombre', 'int *p;', 'int* p;', 1, 'En las dos sale `int *`.'],
    ['puntero-y-nombre', 'int *p;', 'int p;', 0, 'En las dos sale `int *` y `int`.'],
    ['tres-punteros-o-tres-arrays', 'int *a, *b, *c;', 'int a[3], b[3], c[3];', 0, ''],
    ['tres-punteros-o-tres-arrays', 'int *a, *b, *c;', 'int a[3], b, c;', 1, ''],
    ['tres-punteros-o-tres-arrays', 'int *a, b, c;', 'int a[3], b[3], c[3];', 2, ''],
    ['asterisco-segun-el-nombre', 'using T = int; T *x;', 'int T, x; T * x;', 0, 'la línea declara `x`'],
    ['asterisco-segun-el-nombre', 'int T, x; T * x;', 'using T = int; T *x;', 1, 'la línea no declara nada'],
    ['asterisco-segun-el-nombre', 'using T = int; T *x;', 'using T = int; T *x;', 2, 'también declara algo'],
    ['asterisco-segun-el-nombre', 'int T, x; T * x;', 'int T, x; T * x;', 3, 'la línea no declara nada'],
    ['el-parentesis-que-lo-cambia-todo', 'extern int *a[3];', 'extern int *a[3];', 0, ''],
    ['el-parentesis-que-lo-cambia-todo', 'extern int *a[3];', 'extern int (*a)[3];', 1, ''],
    ['el-parentesis-que-lo-cambia-todo', 'extern int a[3];', 'extern int (*a)[3];', 2, ''],
    ['el-parentesis-que-lo-cambia-todo', 'extern int (*a)[3];', 'extern int *a[3];', 3, ''],
    ['del-nombre-hacia-fuera', 'int *crear;', undefined, 0, ''],
    ['del-nombre-hacia-fuera', 'int crear(int);', undefined, 1, ''],
    ['del-nombre-hacia-fuera', 'int crear[3];', undefined, -1, ''],
    [
      'una-funcion-que-devuelve-un-puntero-a-funcion',
      'int f(int);',
      'int f(int);',
      0,
      'es exactamente el mismo',
    ],
    [
      'una-funcion-que-devuelve-un-puntero-a-funcion',
      'int *f(int);',
      'int f(int);',
      2,
      'Devuelve `int *`. El `void` del principio es lo que devuelve la función a la que apunta ese puntero. Con el alias la línea se lee de un vistazo y el tipo de `signal` pasa a ser `int (int)`.',
    ],
    ['const-a-que-lado', 'extern int *p; extern const int *q; extern int *const r;', undefined, 0, ''],
    ['const-a-que-lado', 'extern int *p; extern const int *q; extern int *r;', undefined, 1, ''],
    ['const-a-que-lado', 'extern int *p; extern int *q; extern const int *r;', undefined, 2, ''],
    ['const-a-que-lado', 'extern int *p; extern int *q; extern int *r;', undefined, 3, ''],
    ['que-capa-es-const', 'extern int **const p;', undefined, 0, ''],
    ['que-capa-es-const', 'extern int *const *p;', undefined, 1, ''],
    ['que-capa-es-const', 'extern const int **p;', undefined, 2, ''],
    ['que-capa-es-const', 'extern int **p;', undefined, -1, ''],
    [
      'donde-falla-de-derecha-a-izquierda',
      'extern int *a[3];',
      'extern int (*a)[3];',
      0,
      'se salta los paréntesis',
    ],
    [
      'donde-falla-de-derecha-a-izquierda',
      'extern int (*a)[3];',
      'extern int *a[3];',
      1,
      'se equivoca. En la segunda también acierta',
    ],
    ['donde-falla-de-derecha-a-izquierda', 'extern int *a;', 'extern int *a[3];', 2, 'también acierta'],
    ['donde-falla-de-derecha-a-izquierda', 'extern int (*a)[3];', 'extern int a[2][3];', 3, 'se equivoca'],
    ['donde-falla-la-espiral', 'extern int *m[2];', 'extern int *m[2][3];', 0, 'coincide con el compilador'],
    [
      'donde-falla-la-espiral',
      'extern int *m[2][3];',
      'extern int *m[2];',
      1,
      'se equivoca. Con dos, también',
    ],
    ['donde-falla-la-espiral', 'extern int *m[2];', 'extern int m[2][3];', 2, 'también'],
    ['puntero-a-miembro', 'int dato; int *metodo;', undefined, 0, 'Ocupan 4 y 8.'],
    ['puntero-a-miembro', 'int *dato; int *metodo;', undefined, 1, 'Ocupan 8 y 8.'],
    ['puntero-a-miembro', 'struct S; int S::*dato; int (S::*metodo)();', undefined, 2, 'Ocupan 8 y 16.'],
    ['puntero-a-miembro', 'int dato; int metodo;', undefined, -1, 'Ocupan 4 y 4.'],
    [
      'que-entra-en-el-tipo',
      'static int f(const int a, const char *b, double c = 1.5);',
      undefined,
      2,
      'Entran en el tipo 1 de las 7',
    ],
    [
      'que-entra-en-el-tipo',
      'static int f(const int a, char *b, double c = 1.5);',
      undefined,
      -1,
      'Entran en el tipo 0 de las 6',
    ],
  ])('%s con «%s» y «%s»', (id, uno, otro, correcta, dice) => {
    const contestado = contestar(id, uno, otro);
    expect(contestado.correcta).toBe(correcta);
    expect(contestado.explicacion).toContain(dice);
  });
});
