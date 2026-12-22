/**
 * El código es el de `kernel/swtch.S` de xv6, sin espacios al final de línea. Su licencia:
 *
 * The xv6 software is:
 *
 * Copyright (c) 2006-2024 Frans Kaashoek, Robert Morris, Russ Cox,
 *                         Massachusetts Institute of Technology
 *
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to
 * the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
 * LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
 * WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const XV6 = '03-libro-2025-xv6-riscv-rev5';

const texto = `# Context switch
#
#   void swtch(struct context *old, struct context *new);
#
# Save current registers in old. Load from new.

.globl swtch
swtch:
        sd ra, 0(a0)
        sd sp, 8(a0)
        sd s0, 16(a0)
        sd s1, 24(a0)
        sd s2, 32(a0)
        sd s3, 40(a0)
        sd s4, 48(a0)
        sd s5, 56(a0)
        sd s6, 64(a0)
        sd s7, 72(a0)
        sd s8, 80(a0)
        sd s9, 88(a0)
        sd s10, 96(a0)
        sd s11, 104(a0)

        ld ra, 0(a1)
        ld sp, 8(a1)
        ld s0, 16(a1)
        ld s1, 24(a1)
        ld s2, 32(a1)
        ld s3, 40(a1)
        ld s4, 48(a1)
        ld s5, 56(a1)
        ld s6, 64(a1)
        ld s7, 72(a1)
        ld s8, 80(a1)
        ld s9, 88(a1)
        ld s10, 96(a1)
        ld s11, 104(a1)

        ret
`;

const diseccion: Diseccion = {
  id: 'dis-swtch',
  titulo: 'La función que entra por un hilo y sale por otro',
  pregunta: '¿Cuál de estas líneas es la que cambia de hilo?',
  gramatica: 'asm',
  texto,
  seLee:
    'Guarda en `old` la dirección de vuelta, la cima de la pila y los doce registros preservados. Carga los mismos catorce desde `new` y vuelve.',
  tramos: {
    firma: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 58 }],
    'firma/old': [{ linea: 3, columna: 16, lineaFinal: 3, columnaFinal: 35 }],
    'firma/new': [{ linea: 3, columna: 37, lineaFinal: 3, columnaFinal: 56 }],
    etiqueta: [{ linea: 8, columna: 1, lineaFinal: 8, columnaFinal: 7 }],
    guarda: [{ linea: 9, columna: 9, lineaFinal: 22, columnaFinal: 24 }],
    'guarda/vuelta': [{ linea: 9, columna: 9, lineaFinal: 9, columnaFinal: 21 }],
    'guarda/pila': [{ linea: 10, columna: 9, lineaFinal: 10, columnaFinal: 21 }],
    'guarda/doce': [{ linea: 11, columna: 9, lineaFinal: 22, columnaFinal: 24 }],
    carga: [{ linea: 24, columna: 9, lineaFinal: 37, columnaFinal: 24 }],
    'carga/vuelta': [{ linea: 24, columna: 9, lineaFinal: 24, columnaFinal: 21 }],
    'carga/pila': [{ linea: 25, columna: 9, lineaFinal: 25, columnaFinal: 21 }],
    'carga/doce': [{ linea: 26, columna: 9, lineaFinal: 37, columnaFinal: 24 }],
    ret: [{ linea: 39, columna: 9, lineaFinal: 39, columnaFinal: 12 }],
  },
  piezas: [
    {
      id: 'firma',
      padre: null,
      nombre: 'Cómo se llama',
      categoria: 'implementacion',
      queEs: 'Dos direcciones. En la primera se guarda y de la segunda se carga.',
      porQue:
        'Está en un comentario porque el ensamblador no sabe nada de tipos. La que lee el compilador de C está en `kernel/defs.h`, y dice lo mismo.',
    },
    {
      id: 'firma/old',
      padre: 'firma',
      nombre: '`old`',
      categoria: 'implementacion',
      queEs:
        'La dirección del sitio donde se guardarán los registros del que se va. Llega en `a0`, el registro del primer argumento.',
      porQue: 'Los catorce números tienen que quedar en la memoria, y cada hilo tiene su sitio.',
      sinElla: 'Los `sd` no sabrían dónde escribir.',
    },
    {
      id: 'firma/new',
      padre: 'firma',
      nombre: '`new`',
      categoria: 'implementacion',
      queEs: 'La dirección donde están los registros del que viene. Llega en `a1`.',
      porQue: 'Alguien los dejó ahí la última vez que ese hilo llamó a `swtch`, o al crearlo.',
      sinElla: 'No habría forma de decir con quién seguir. `swtch` no elige, eso lo hace el planificador.',
      termino: 'planificador',
      capitulo: 'planificacion',
    },
    {
      id: 'etiqueta',
      padre: null,
      nombre: '`swtch:`',
      categoria: 'implementacion',
      queEs: 'El nombre de la dirección donde empieza la función.',
      porQue: 'Quien la llama necesita saber adónde saltar.',
    },
    {
      id: 'guarda',
      padre: null,
      nombre: 'Guardar',
      categoria: 'implementacion',
      queEs: 'Catorce escrituras seguidas en la memoria. `sd` guarda ocho bytes.',
      porQue: 'El que entra va a usar estos mismos registros.',
      sinElla: 'El hilo que se va volvería con los valores de otro.',
      detalle: ['En total son 112 bytes, el tamaño de `struct context`.'],
    },
    {
      id: 'guarda/vuelta',
      padre: 'guarda',
      nombre: 'La dirección de vuelta',
      categoria: 'implementacion',
      queEs: 'Guarda `ra`, la dirección a la que hay que volver cuando `swtch` acabe.',
      porQue:
        'Con ella se sabe por dónde iba el hilo. No hace falta guardar el contador de programa, que ahora está dentro de `swtch` y siempre lo estará cuando se guarde aquí.',
      sinElla: 'El hilo no sabría a qué función volver.',
      termino: 'direccion-de-vuelta',
      cita: { recurso: XV6, lugar: '§8.3, pág. 76' },
    },
    {
      id: 'guarda/pila',
      padre: 'guarda',
      nombre: 'La pila',
      categoria: 'implementacion',
      queEs: 'Guarda `sp`, la cima de la pila del que se va.',
      porQue:
        'En esa pila están las variables y las direcciones de vuelta de todas las funciones que tiene a medias.',
      sinElla: 'Habría que copiar la pila entera en cada cambio.',
      termino: 'puntero-de-pila',
    },
    {
      id: 'guarda/doce',
      padre: 'guarda',
      nombre: 'Los doce preservados',
      categoria: 'implementacion',
      queEs: 'Guarda de `s0` a `s11`, los registros que una función tiene que devolver como los encontró.',
      porQue:
        'Quien llamó a `swtch` cuenta con encontrarlos igual. Los demás los daba por perdidos desde que hizo la llamada, y el compilador ya los ha puesto en la pila si le hacían falta.',
      sinElla: 'A la vuelta, alguna variable de la función que llamó tendría un valor de otro hilo.',
      detalle: ['No están `a0` a `a7` ni `t0` a `t6`. Son quince registros que no hay que guardar.'],
      termino: 'registro-preservado',
      cita: { recurso: XV6, lugar: '§8.3, pág. 76' },
    },
    {
      id: 'carga',
      padre: null,
      nombre: 'Cargar',
      categoria: 'implementacion',
      queEs: 'Las mismas catorce, del revés. `ld` lee ocho bytes.',
      porQue: 'Deja el procesador como estaba cuando el otro hilo llamó a `swtch`.',
      sinElla: 'No cambiaría nada, y se volvería al mismo hilo.',
    },
    {
      id: 'carga/vuelta',
      padre: 'carga',
      nombre: 'Otra dirección de vuelta',
      categoria: 'implementacion',
      queEs: 'Desde aquí, `ra` es la del hilo que entra.',
      porQue: 'Es por donde ese hilo tenía que seguir.',
      detalle: [
        'En un hilo recién creado alguien escribió aquí la dirección de `forkret`, y por ahí empieza.',
      ],
    },
    {
      id: 'carga/pila',
      padre: 'carga',
      nombre: 'El cambio de pila',
      categoria: 'implementacion',
      queEs: 'La línea que cambia de hilo. A partir de aquí la pila es la del otro.',
      porQue: 'Todo lo que el hilo tenía a medias cuelga de este número.',
      sinElla: 'Volvería a la función del otro con las variables de este.',
    },
    {
      id: 'carga/doce',
      padre: 'carga',
      nombre: 'Los doce del otro',
      categoria: 'implementacion',
      queEs: 'Los valores que tenían cuando el otro hilo se paró.',
      porQue: 'La función a la que se vuelve espera encontrarlos.',
    },
    {
      id: 'ret',
      padre: null,
      nombre: '`ret`',
      categoria: 'implementacion',
      queEs: 'Salta a la dirección que hay en `ra`.',
      porQue:
        'Es el final corriente de cualquier función. Aquí vuelve a un sitio desde el que no se la había llamado.',
      sinElla: 'El procesador seguiría con lo que hubiera detrás en la memoria.',
      detalle: [
        'Quien llamó con `old` se ha quedado esperando a que `swtch` vuelva, y volverá cuando alguien llame con su `context` como `new`.',
      ],
      cita: { recurso: XV6, lugar: '§8.2, pág. 76' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'firma/old',
      hacia: 'guarda',
      explicacion: 'Dice en qué dirección empiezan las catorce escrituras.',
    },
    {
      tipo: 'controla',
      desde: 'firma/new',
      hacia: 'carga',
      explicacion: 'Dice de qué dirección salen las catorce lecturas.',
    },
    {
      tipo: 'describe',
      desde: 'firma',
      hacia: 'etiqueta',
      explicacion: 'Cuenta cómo hay que llamar a lo que empieza aquí.',
    },
    {
      tipo: 'precede',
      desde: 'guarda',
      hacia: 'carga',
      explicacion: 'Si se cargara primero, no quedaría nada que guardar.',
    },
    {
      tipo: 'copia',
      desde: 'guarda/vuelta',
      hacia: 'carga/vuelta',
      explicacion: 'La misma posición, el byte 0, en dos `context` distintos.',
    },
    { tipo: 'copia', desde: 'guarda/pila', hacia: 'carga/pila', explicacion: 'El byte 8 de cada `context`.' },
    {
      tipo: 'copia',
      desde: 'guarda/doce',
      hacia: 'carga/doce',
      explicacion: 'Del byte 16 al 111, en el mismo orden.',
    },
    {
      tipo: 'alimenta',
      desde: 'carga/vuelta',
      hacia: 'ret',
      explicacion: '`ret` salta a lo que se acaba de cargar aquí. Por eso vuelve a otra función.',
    },
    {
      tipo: 'necesita',
      desde: 'ret',
      hacia: 'carga/pila',
      explicacion: 'La función a la que se vuelve busca sus variables a partir de esta cima.',
    },
  ],
  recorridos: [
    {
      id: 'donde-se-cambia',
      titulo: 'El instante en que se cambia de hilo',
      pasos: [
        { pieza: 'guarda/pila', texto: 'La pila del que se va queda apuntada en su `context`.' },
        {
          pieza: 'guarda/doce',
          texto: 'Hasta aquí no ha cambiado nada. Si se volviera ahora, seguiría el mismo hilo.',
        },
        { pieza: 'carga/vuelta', texto: 'La dirección de vuelta ya es la del otro. La pila, todavía no.' },
        {
          pieza: 'carga/pila',
          texto: 'Este es el cambio. Las llamadas a medias son ahora las del otro hilo.',
        },
        { pieza: 'carga/doce', texto: 'Se reponen las variables que la otra función guardaba en registros.' },
        {
          pieza: 'ret',
          texto: 'Y se vuelve, pero a la función que llamó a `swtch` hace un rato desde el otro hilo.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: XV6, lugar: '§8.2 y §8.3, págs. 75 a 77' },
    { recurso: '03-guia_curso-2024-mit-61810-l-threads', lugar: '«xv6 context switching»' },
  ],
};

export default diseccion;
