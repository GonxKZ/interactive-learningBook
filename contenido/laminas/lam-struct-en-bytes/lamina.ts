import type { Lamina } from '#dominio/anatomia/lamina.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const ABI = 'system-v-2025-amd64-psabi';

const lamina: Lamina = {
  id: 'lam-struct-en-bytes',
  titulo: 'Los 24 bytes de una `struct` con diez de datos',
  pregunta: '¿De quién es cada byte, y quién ha puesto los que no son de nadie?',
  omite: [
    'Lo que hay dentro de cada miembro. Un `double` son ocho bytes con su signo, su exponente y su mantisa, y aquí es un solo taco.',
    'Las demás máquinas. Los números son los de x86-64 con la ABI de System V, que es la que usa Linux.',
  ],
  fuentes: [
    { recurso: C23, lugar: '§6.7.3.2, párr. 16 a 19' },
    { recurso: ABI, lugar: '§3.1.2, fig. 3.1 y «Aggregates and Unions», p. 17 y 19' },
  ],
  piezas: [
    {
      id: 'regla',
      padre: null,
      nombre: 'Los bytes de la memoria',
      categoria: 'implementacion',
      queEs: 'Una casilla por byte. El 0 es el primero de la `struct`.',
      porQue: 'La memoria no sabe nada de miembros. Es el compilador quien decide de quién es cada casilla.',
    },
    {
      id: 'regla/multiplos',
      padre: 'regla',
      nombre: 'Los múltiplos de 8',
      categoria: 'implementacion',
      queEs: 'Los únicos sitios en los que esta ABI deja empezar un `double`.',
      porQue:
        'Un dato de 8 bytes que empieza en un múltiplo de 8 nunca queda partido entre dos líneas de caché, que miden 64.',
      termino: 'alineacion',
      cita: { recurso: ABI, lugar: 'fig. 3.1, p. 17' },
    },
    {
      id: 'struct',
      padre: null,
      nombre: 'La `struct`',
      categoria: 'implementacion',
      queEs: '`struct { char a; double b; char c; }`, un bloque de 24 bytes seguidos.',
      porQue: 'Quien tiene la dirección del primer byte puede llegar a cualquier miembro con una suma.',
      cifras: [
        { nombre: '`sizeof`', valor: '24 bytes', categoria: 'implementacion', matiz: 'en x86-64' },
        { nombre: 'Lo que suman sus miembros', valor: '10 bytes', categoria: 'implementacion' },
        { nombre: 'Alineación', valor: '8', categoria: 'implementacion', matiz: 'la de `b`' },
      ],
    },
    {
      id: 'struct/a',
      padre: 'struct',
      nombre: '`a`',
      categoria: 'norma',
      queEs: 'Un `char`, en el byte 0.',
      porQue:
        'Delante del primer miembro no puede haber relleno, así que la dirección de la `struct` y la de `a` son la misma.',
      cita: { recurso: C23, lugar: '§6.7.3.2, párr. 17' },
    },
    {
      id: 'struct/relleno-entre-medias',
      padre: 'struct',
      nombre: 'El hueco de en medio',
      categoria: 'implementacion',
      queEs: 'Siete bytes, del 1 al 7, que no guardan nada.',
      porQue: '`b` no puede empezar en el byte 1. El primer sitio que le vale es el 8.',
      sinElla:
        '`b` queda en el byte 1, que es lo que hace `packed`. El programa funciona casi siempre, y el «casi» se ve más abajo.',
      termino: 'relleno',
      cita: { recurso: ABI, lugar: 'p. 19' },
    },
    {
      id: 'struct/b',
      padre: 'struct',
      nombre: '`b`',
      categoria: 'implementacion',
      queEs: 'Un `double`, en los bytes 8 a 15.',
      porQue: 'Es el miembro más exigente, y su alineación pasa a ser la de toda la `struct`.',
      cita: { recurso: ABI, lugar: 'p. 19' },
    },
    {
      id: 'struct/c',
      padre: 'struct',
      nombre: '`c`',
      categoria: 'implementacion',
      queEs: 'Otro `char`, en el byte 16.',
      porQue:
        'Cabría en el hueco de en medio, pero la norma obliga a que las direcciones suban en el orden en que se declaran los miembros.',
      cita: { recurso: C23, lugar: '§6.7.3.2, párr. 17' },
    },
    {
      id: 'struct/relleno-final',
      padre: 'struct',
      nombre: 'El hueco del final',
      categoria: 'implementacion',
      queEs: 'Otros siete bytes, del 17 al 23.',
      porQue: 'Hacen que el tamaño sea múltiplo de 8, la alineación de la `struct`.',
      sinElla: 'La primera queda bien. La segunda del array tiene su `b` en el byte 25.',
      detalle: [
        'En un array los elementos van pegados, sin nada entre uno y otro. El sitio que haga falta para colocar bien al siguiente tiene que estar dentro del anterior.',
      ],
      termino: 'relleno',
      cita: { recurso: ABI, lugar: 'p. 19' },
    },
    {
      id: 'siguiente',
      padre: null,
      nombre: 'La `struct` siguiente',
      categoria: 'implementacion',
      queEs: 'El segundo elemento de un array. Empieza en el byte 24.',
      porQue: 'Su `b` cae en el byte 32, otro múltiplo de 8, sin que nadie tenga que calcular nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'regla/multiplos',
      hacia: 'struct/b',
      explicacion: 'De los ocho primeros bytes solo le sirve el 0, y ya está ocupado.',
    },
    {
      tipo: 'necesita',
      desde: 'struct/b',
      hacia: 'struct/relleno-entre-medias',
      explicacion: 'Sin él empezaría en el byte 1.',
    },
    {
      tipo: 'controla',
      desde: 'struct/b',
      hacia: 'struct/relleno-final',
      explicacion: 'Si el mayor fuera un `int`, el tamaño solo tendría que ser múltiplo de 4.',
    },
    {
      tipo: 'necesita',
      desde: 'siguiente',
      hacia: 'struct/relleno-final',
      explicacion: 'Con 17 bytes por elemento, el segundo `double` caería en el byte 25.',
    },
    {
      tipo: 'precede',
      desde: 'struct/a',
      hacia: 'struct/b',
      explicacion: 'Es el orden en que se han declarado. El compilador de C no puede cambiarlo.',
    },
    {
      tipo: 'precede',
      desde: 'struct/b',
      hacia: 'struct/c',
      explicacion: 'Por eso `c` no puede volver atrás a ocupar el hueco.',
    },
  ],
  recorridos: [
    {
      id: 'uno-a-uno',
      titulo: 'Colocar los tres miembros',
      pasos: [
        { pieza: 'struct/a', texto: '`a` va al byte 0. El primero siempre va ahí.' },
        {
          pieza: 'regla/multiplos',
          texto:
            'El siguiente byte libre es el 1. `b` necesita un múltiplo de 8 y el primero que queda es el 8.',
        },
        { pieza: 'struct/relleno-entre-medias', texto: 'Los siete bytes que se ha saltado quedan vacíos.' },
        { pieza: 'struct/b', texto: '`b` ocupa del 8 al 15.' },
        { pieza: 'struct/c', texto: 'Un `char` puede ir en cualquier byte. `c` va al 16.' },
        {
          pieza: 'struct/relleno-final',
          texto: 'Van 17 bytes. El múltiplo de 8 que sigue es 24, así que se añaden siete.',
        },
      ],
    },
    {
      id: 'el-array',
      titulo: 'Para qué sirve el hueco del final',
      pasos: [
        { pieza: 'siguiente', texto: 'En un array, el segundo elemento empieza donde acaba el primero.' },
        {
          pieza: 'struct/relleno-final',
          texto: 'Sin estos siete bytes empezaría en el 17, y su `b`, en el 25.',
        },
        { pieza: 'regla/multiplos', texto: 'Con ellos empieza en el 24, y su `b`, en el 32.' },
      ],
    },
  ],
};

export default lamina;
