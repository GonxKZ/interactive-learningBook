import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const EFECTIVO: Cita = { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.1, párr. 6' };
const LISTA_C: Cita = { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.1, párr. 7' };
const LISTA_CPP: Cita = { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.2.1, párr. 11' };
const MOTIVOS: Cita = { recurso: '04-especificacion-2003-wg14-c99-rationale', lugar: '§6.5, págs. 60 y 61' };

const norma = 'norma' as const;

/** Un hueco de la lista: una de las clases de tipo que deja pasar. */
const hueco = (
  id: string,
  padre: 'lista-c' | 'lista-cpp',
  nombre: string,
  queEs: string,
  porQue: string,
  sinElla: string,
  cita: Cita,
): Pieza => ({ id, padre, nombre, categoria: norma, queEs, porQue, sinElla, cita });

const lector = (id: string, nombre: string, queEs: string, porQue: string, cita: Cita = LISTA_C): Pieza => ({
  id,
  padre: null,
  nombre,
  categoria: norma,
  queEs,
  porQue,
  cita,
});

const piezas: readonly Pieza[] = [
  {
    id: 'objeto',
    padre: null,
    nombre: 'El objeto',
    ingles: 'object',
    categoria: norma,
    termino: 'objeto',
    queEs: 'Cuatro bytes de memoria que un programa ha declarado con `int n = 7;`.',
    porQue: 'Es lo que se quiere leer o escribir. Todo lo demás de este dibujo decide si se puede.',
    sinElla: 'Sin un objeto no hay a qué acceder, y cualquier acceso está mal, sea del tipo que sea.',
    cifras: [
      { nombre: 'Tamaño', valor: '4 bytes', categoria: 'abi', matiz: 'un `int` en x86-64 con System V' },
    ],
    cita: EFECTIVO,
  },
  {
    id: 'byte',
    padre: 'objeto',
    nombre: 'Un byte',
    ingles: 'byte',
    categoria: 'abi',
    queEs:
      'Ocho bits con una dirección propia. Estos cuatro guardan 07 00 00 00, el 7 con el byte menos significativo delante.',
    porQue: 'Es lo más pequeño que tiene dirección en la memoria. Un `int` ocupa cuatro seguidos.',
    sinElla: 'Con un byte menos no hay `int` que leer.',
    familia: { cuantas: 4, seDistinguenPor: 'su distancia al principio del objeto, de 0 a 3' },
    detalle: ['En ninguno de los cuatro pone de qué tipo son. Leídos como `float` darían otro número.'],
  },
  {
    id: 'tipo-efectivo',
    padre: null,
    nombre: 'La etiqueta del tipo efectivo',
    ingles: 'effective type',
    categoria: norma,
    termino: 'tipo-efectivo',
    queEs: 'El tipo que la norma de C atribuye al objeto. Aquí es `int`, el de su declaración.',
    porQue:
      'Los bytes no dicen qué son. Para decidir si un acceso vale hace falta que alguien lleve la cuenta.',
    sinElla: 'No habría con qué comparar el tipo de quien llega, y la lista no serviría de nada.',
    detalle: [
      'Cuelga de un hilo y no está pegada a los bytes, porque en la memoria no hay nada escrito.',
      'La de una variable no cambia. La de un trozo de memoria de `malloc` cambia con cada escritura.',
    ],
    cita: EFECTIVO,
  },
  {
    id: 'lista-c',
    padre: null,
    nombre: 'La lista de C',
    categoria: norma,
    queEs:
      'Las clases de tipos con las que C23 deja acceder al valor de un objeto. Cada hueco es una de ellas.',
    porQue:
      'Para que el compilador pueda descartar que dos punteros lleven al mismo sitio sin conocer el resto del programa.',
    sinElla:
      'El compilador tendría que volver a leer la memoria después de cada escritura por un puntero, como hace con `-fno-strict-aliasing`.',
    cita: LISTA_C,
  },
  hueco(
    'hueco-compatible',
    'lista-c',
    'Un tipo compatible',
    'El mismo tipo que el objeto, o uno de los pocos que la norma considera compatibles con él.',
    'Es el caso corriente, el de casi todas las líneas de un programa.',
    'No se podría leer ni la propia variable `n`.',
    LISTA_C,
  ),
  hueco(
    'hueco-calificado',
    'lista-c',
    'El mismo con `const` o `volatile`',
    'El tipo del objeto con un calificador delante.',
    '`const int` y `int` dan el mismo significado a los bytes, aunque sean tipos distintos.',
    'Ninguna función podría recibir un `const int *` a una variable corriente.',
    MOTIVOS,
  ),
  hueco(
    'hueco-signo',
    'lista-c',
    'El mismo con otro signo',
    'El tipo entero que solo se diferencia en llevar signo o no.',
    'Los valores que caben en los dos se guardan igual, y ya había mucho código que los mezclaba.',
    'Leer un `int` como `unsigned` sería tan indefinido como leerlo como `float`.',
    MOTIVOS,
  ),
  hueco(
    'hueco-agregado',
    'lista-c',
    'Algo que lo contiene',
    'Una `struct`, una unión o un array con un miembro de alguno de los tipos anteriores.',
    'Copiar una `struct` entera lee también el `int` que lleva dentro, y ese `int` puede tener su propio puntero.',
    'Después de copiar una `struct`, el compilador podría dar por bueno un valor viejo de sus miembros.',
    MOTIVOS,
  ),
  hueco(
    'hueco-caracter',
    'lista-c',
    'Un tipo carácter',
    '`char`, `signed char` y `unsigned char`. Es el único hueco que no pregunta de qué tipo es el objeto.',
    'Hace falta para copiar memoria, guardarla en un archivo o mirar cómo se representa un valor.',
    'No se podría escribir `memcpy` en C.',
    MOTIVOS,
  ),
  {
    id: 'lista-cpp',
    padre: null,
    nombre: 'La lista de C++',
    categoria: norma,
    queEs:
      'La hoja equivalente de C++23, con menos huecos. Se compara con el tipo del objeto que existe en ese sitio.',
    porQue:
      'C++ heredó la regla de C, pero tiene su propia idea de qué es un objeto y de cuándo empieza a existir.',
    sinElla: 'El compilador de C++ se quedaría sin poder descartar nada a partir de los tipos.',
    cita: LISTA_CPP,
  },
  hueco(
    'hueco-similar',
    'lista-cpp',
    'Un tipo similar',
    'El tipo del objeto, con `const` y `volatile` donde se quiera.',
    'Junta en uno los dos primeros huecos de C.',
    'No se podría leer una variable por su nombre.',
    LISTA_CPP,
  ),
  hueco(
    'hueco-signo-cpp',
    'lista-cpp',
    'El mismo con otro signo',
    'El entero con signo o sin él que corresponde al tipo del objeto.',
    'Viene de C, por el mismo motivo.',
    'Pasar de un `int *` a un `unsigned *` y leer sería indefinido.',
    LISTA_CPP,
  ),
  hueco(
    'hueco-bytes-cpp',
    'lista-cpp',
    '`char`, `unsigned char` o `std::byte`',
    'Los tipos que en C++ pueden mirar los bytes de cualquier objeto. `signed char` no está.',
    'C++17 añadió `std::byte` para nombrar un byte sin que parezca un número ni una letra.',
    'No se podría copiar un objeto byte a byte.',
    LISTA_CPP,
  ),
  lector(
    'lee-int',
    '`*(int *)&n`',
    'Una lectura como `int`.',
    'Es lo que hace el programa cuando escribe `n`.',
  ),
  lector(
    'lee-const',
    '`*(const int *)&n`',
    'Una lectura como `const int`.',
    'Es lo que hace una función que promete no cambiar lo que recibe.',
  ),
  lector(
    'lee-unsigned',
    '`*(unsigned *)&n`',
    'Una lectura como `unsigned`.',
    'Aparece al hacer operaciones de bits o al mezclar enteros con signo y sin él.',
  ),
  lector(
    'lee-caja',
    '`*(struct caja *)&n`',
    'Una lectura como `struct caja`, que lleva dentro un `int` y nada más.',
    'Ocurre sobre todo al revés, cuando el `int` es de verdad un miembro y se copia la `struct` entera.',
  ),
  lector(
    'lee-bytes',
    '`((unsigned char *)&n)[i]`',
    'Una lectura de un solo byte, como `unsigned char`.',
    'Es como se mira la representación de un objeto.',
  ),
  lector(
    'lee-float',
    '`*(float *)&n`',
    'Una lectura como `float`. Mide lo mismo que el `int` y no cabe por ningún hueco.',
    'Es el molde del programa con el que empieza el capítulo.',
  ),
  lector(
    'lee-short',
    '`*(short *)&n`',
    'Una lectura como `short`, que es la mitad de grande. Tampoco cabe por ningún hueco.',
    'Quien la escribe suele querer los dos bytes de abajo, y para eso basta con `(short)n`.',
  ),
];

const pasa = (desde: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'necesita',
  desde,
  hacia,
  explicacion,
  categoria: norma,
});
const llega = (desde: string): Relacion => ({
  tipo: 'apunta',
  desde,
  hacia: 'objeto',
  explicacion: 'Lleva la dirección del objeto.',
  categoria: norma,
});
const detiene = (lista: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'invalida',
  desde: lista,
  hacia,
  explicacion,
  categoria: norma,
});

const relaciones: readonly Relacion[] = [
  {
    tipo: 'describe',
    desde: 'tipo-efectivo',
    hacia: 'objeto',
    explicacion: 'Dice de qué tipo es, según la norma, lo que hay en esos bytes.',
    categoria: norma,
    cita: EFECTIVO,
  },
  {
    tipo: 'necesita',
    desde: 'lista-c',
    hacia: 'tipo-efectivo',
    explicacion: 'Cada hueco compara el tipo de quien llega con el tipo efectivo del objeto.',
    categoria: norma,
  },
  {
    tipo: 'describe',
    desde: 'lista-cpp',
    hacia: 'objeto',
    explicacion: 'Mira el tipo del objeto que existe ahí. En C++ no hay tipo efectivo.',
    categoria: norma,
    cita: LISTA_CPP,
  },
  ...['lee-int', 'lee-const', 'lee-unsigned', 'lee-caja', 'lee-bytes', 'lee-float', 'lee-short'].map(llega),
  pasa('lee-int', 'hueco-compatible', 'Es el mismo tipo.'),
  pasa('lee-const', 'hueco-calificado', 'Solo añade `const`.'),
  pasa('lee-unsigned', 'hueco-signo', 'Solo cambia el signo.'),
  pasa('lee-caja', 'hueco-agregado', 'Tiene un `int` entre sus miembros.'),
  pasa('lee-bytes', 'hueco-caracter', 'Un tipo carácter puede mirar cualquier objeto.'),
  {
    tipo: 'equivale',
    desde: 'hueco-similar',
    hacia: 'hueco-compatible',
    explicacion: 'Cumple en C++ el papel de los dos primeros huecos de C.',
    categoria: norma,
  },
  {
    tipo: 'equivale',
    desde: 'hueco-signo-cpp',
    hacia: 'hueco-signo',
    explicacion: 'Dicen lo mismo en los dos lenguajes.',
    categoria: norma,
  },
  {
    tipo: 'equivale',
    desde: 'hueco-bytes-cpp',
    hacia: 'hueco-caracter',
    explicacion: 'Sirven para lo mismo, con una diferencia. C admite `signed char` y C++ admite `std::byte`.',
    categoria: norma,
  },
  detiene(
    'lista-c',
    'lee-float',
    'Ningún hueco admite `float` para un `int`. El acceso es comportamiento indefinido.',
  ),
  detiene(
    'lista-c',
    'lee-short',
    'Que quepa en el objeto no cuenta. La lista habla de tipos y no de tamaños.',
  ),
  pasa('lee-int', 'hueco-similar', 'Es el mismo tipo.'),
  pasa('lee-const', 'hueco-similar', 'El `const` no cuenta para decidir si dos tipos son similares.'),
  pasa('lee-unsigned', 'hueco-signo-cpp', 'Solo cambia el signo.'),
  pasa('lee-bytes', 'hueco-bytes-cpp', '`unsigned char` está en las dos listas.'),
  detiene('lista-cpp', 'lee-float', 'Tampoco aquí hay sitio para un `float`.'),
  detiene('lista-cpp', 'lee-short', 'Igual que en C, ser más pequeño no da permiso.'),
  detiene(
    'lista-cpp',
    'lee-caja',
    'Esta fila de C no está en C++, donde a un objeto de clase se accede por sus miembros.',
  ),
  {
    tipo: 'alimenta',
    desde: 'byte',
    hacia: 'lee-bytes',
    explicacion: 'Le entrega su valor, de uno en uno.',
    categoria: norma,
  },
];

export default {
  id: 'lam-quien-puede-leer-este-objeto',
  titulo: 'Quién puede leer este objeto',
  pregunta: '¿Con qué tipos se puede acceder a un int, en C y en C++?',
  piezas,
  relaciones,
  recorridos: [
    {
      id: 'desmontar',
      titulo: 'Pieza a pieza',
      pasos: [
        { pieza: 'objeto', texto: 'Empieza por lo que hay, cuatro bytes seguidos con un 7 dentro.' },
        { pieza: 'byte', texto: 'Cada uno guarda ocho bits y ninguna pista de lo que significan.' },
        {
          pieza: 'tipo-efectivo',
          texto: 'El tipo va aparte, colgado de un hilo. Es una cuenta que lleva la norma.',
        },
        {
          pieza: 'lista-c',
          texto: 'Delante se levanta la lista. Quien quiera llegar al objeto tiene que pasar por ella.',
        },
        {
          pieza: 'hueco-compatible',
          texto: 'El primer hueco es para el mismo tipo, y por ahí pasa casi todo.',
        },
        {
          pieza: 'hueco-caracter',
          texto: 'El último no mira de qué tipo es el objeto. Por él pasan los bytes de lo que sea.',
        },
        { pieza: 'lista-cpp', texto: 'La de C++ se pone en el mismo sitio y tiene otros huecos.' },
      ],
    },
    {
      id: 'como-unsigned',
      titulo: 'Una lectura como unsigned',
      pasos: [
        {
          pieza: 'lee-unsigned',
          texto: 'La expresión lleva la dirección de `n` y dice que allí hay un `unsigned`.',
        },
        { pieza: 'tipo-efectivo', texto: 'La etiqueta del objeto dice `int`. No es el mismo tipo.' },
        { pieza: 'hueco-signo', texto: 'Pero solo se distinguen en el signo, y para eso hay un hueco.' },
        {
          pieza: 'objeto',
          texto: 'La lectura llega y da 7. El compilador tiene que contar con que esto ocurra.',
        },
      ],
    },
    {
      id: 'como-float',
      titulo: 'Una lectura como float',
      pasos: [
        { pieza: 'lee-float', texto: 'Mide cuatro bytes, igual que el objeto, y lleva bien la dirección.' },
        { pieza: 'tipo-efectivo', texto: 'La etiqueta dice `int`.' },
        {
          pieza: 'lista-c',
          texto:
            'No hay ningún hueco para `float`. El compilador puede suponer que este acceso no llega nunca a un `int`.',
        },
      ],
    },
  ],
  omite: [
    'Los arrays y las uniones, que pasan por el mismo hueco que la `struct`.',
    'La alineación. Una dirección que no valga para el tipo que se pide ya es un error antes de mirar la lista.',
    'Lo que ocurre en la máquina con un acceso prohibido. La lista es de la norma, y en la memoria nada lo impide.',
  ],
  fuentes: [EFECTIVO, LISTA_C, LISTA_CPP, MOTIVOS],
} satisfies Lamina;
