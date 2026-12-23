import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const libro = (lugar: string): Cita => ({
  recurso: '10-2026-the-rust-programming-language-print',
  lugar,
});
const referencia = (lugar: string): Cita => ({ recurso: '10-2026-the-rust-reference-print', lugar });

const enCpp: readonly Pieza[] = [
  {
    id: 'cpp',
    padre: null,
    nombre: 'En C++',
    categoria: 'implementacion',
    queEs: 'La función después de `auto b = std::move(a);`, con `a` un `std::vector` de tres números.',
    porQue: 'Mover es una función que alguien ha escrito, y lo que deja en `a` lo decide ella.',
  },
  {
    id: 'cpp-a',
    padre: 'cpp',
    nombre: '`a`, vacío',
    categoria: 'implementacion',
    queEs: 'Un vector de verdad, con cero elementos. Se puede volver a usar.',
    porQue:
      'Para C++, `a` sigue vivo hasta la llave, así que tiene que quedar en un estado que se pueda destruir.',
    sinElla: 'El destructor de `a` se encontraría con lo que no espera.',
  },
  {
    id: 'cpp-a-punteros',
    padre: 'cpp-a',
    nombre: 'Tres punteros nulos',
    categoria: 'implementacion',
    queEs: 'Lo que el constructor de movimiento ha escrito en `a` después de llevarse los suyos.',
    porQue: 'Si se quedaran como estaban, `a` y `b` liberarían la misma memoria.',
    sinElla: 'Los números se liberarían dos veces.',
    detalle: ['Es lo que hace la biblioteca de GCC. Escribir estos ceros es trabajo que Rust no hace.'],
  },
  {
    id: 'cpp-b',
    padre: 'cpp',
    nombre: '`b`',
    categoria: 'implementacion',
    queEs: 'Un vector nuevo, con los punteros que eran de `a`.',
    porQue: 'Se copian tres punteros en vez de todos los elementos.',
    sinElla: 'Nadie tendría los números.',
  },
  {
    id: 'cpp-numeros',
    padre: 'cpp',
    nombre: 'Los números',
    categoria: 'implementacion',
    queEs: 'El 7, el 8 y el 9, en el montón. No se han movido de sitio.',
    porQue: 'Un vector puede crecer, y sus elementos van aparte.',
    sinElla: 'No habría nada que liberar.',
  },
  {
    id: 'cpp-destruir-b',
    padre: 'cpp',
    nombre: 'Destructor de `b`',
    categoria: 'norma',
    queEs: 'Se ejecuta en la llave y libera los números.',
    porQue: 'Las variables se destruyen en orden contrario al que se crearon.',
    sinElla: 'La memoria se perdería.',
    termino: 'destructor',
  },
  {
    id: 'cpp-destruir-a',
    padre: 'cpp',
    nombre: 'Destructor de `a`',
    categoria: 'norma',
    queEs: 'Se ejecuta también. Mira sus punteros, ve que son nulos y no libera nada.',
    porQue: 'El compilador no lleva la cuenta de qué objetos se han vaciado. Los destruye todos.',
  },
];

const enRust: readonly Pieza[] = [
  {
    id: 'rust',
    padre: null,
    nombre: 'En Rust',
    categoria: 'norma',
    queEs: 'La función después de `let b = a;`, con `a` un `Vec` de tres números.',
    porQue: 'Mover lo define el lenguaje, y es igual para todos los tipos. Nadie puede escribir otra cosa.',
  },
  {
    id: 'rust-a',
    padre: 'rust',
    nombre: 'El sitio que fue de `a`',
    categoria: 'norma',
    queEs: 'Veinticuatro bytes de la pila en los que, para el lenguaje, no hay ningún valor.',
    porQue: 'El valor está en `b`, y no puede tener dos dueños.',
    cita: referencia('«Moved and copied types»'),
    termino: 'movimiento-destructivo',
  },
  {
    id: 'rust-a-bytes',
    padre: 'rust-a',
    nombre: 'Los bytes de antes',
    categoria: 'implementacion',
    queEs: 'El puntero, la longitud y la capacidad, que pueden seguir ahí. Nadie los borra.',
    porQue: 'Borrarlos sería trabajo para nada, porque el compilador no deja leerlos.',
  },
  {
    id: 'rust-b',
    padre: 'rust',
    nombre: '`b`',
    categoria: 'implementacion',
    queEs: 'La dueña de ahora, con los tres datos copiados.',
    porQue: 'Se copian 24 bytes, sean tres números o un millón.',
    sinElla: 'Nadie respondería de los números.',
    termino: 'propietario',
    cita: libro('§4.1, «Variables and Data Interacting with Move»'),
  },
  {
    id: 'rust-numeros',
    padre: 'rust',
    nombre: 'Los números',
    categoria: 'implementacion',
    queEs: 'El 7, el 8 y el 9, en el montón. Tampoco se han movido.',
    porQue: 'También un `Vec` guarda aparte sus elementos.',
    sinElla: 'No habría nada que liberar.',
  },
  {
    id: 'rust-destruir-b',
    padre: 'rust',
    nombre: '`drop` de `b`',
    categoria: 'norma',
    queEs: 'La única limpieza que el compilador escribe en la llave.',
    porQue: 'Al llegar ahí sabe que `a` se movió y que `b` tiene algo.',
    sinElla: 'La memoria se perdería.',
    cita: referencia('«Destructors»'),
  },
];

const lamina: Lamina = {
  id: 'lam-mover-en-cpp-y-en-rust',
  titulo: 'Qué queda en el sitio de donde sale un vector',
  pregunta: '¿Por qué en C++ se ejecutan dos destructores y en Rust, uno?',
  omite: [
    'Lo dibujado es el programa sin optimizar. Con optimizaciones, los bytes pueden no llegar a copiarse, y en C++ el destructor que no hace nada puede desaparecer.',
    'En la biblioteca de GCC, un `std::vector` son tres punteros. Un `Vec` de Rust son un puntero, una longitud y una capacidad, y el orden en que van no está prometido.',
  ],
  fuentes: [
    libro('§4.1, «Variables and Data Interacting with Move»'),
    referencia('«Moved and copied types» y «Destructors»'),
  ],
  piezas: [...enCpp, ...enRust],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'cpp-b',
      hacia: 'cpp-numeros',
      explicacion: 'Con la dirección que tenía `a`.',
    },
    {
      tipo: 'necesita',
      desde: 'cpp-destruir-a',
      hacia: 'cpp-a-punteros',
      explicacion: 'Como son nulos, sabe que no le queda nada que liberar.',
    },
    {
      tipo: 'controla',
      desde: 'cpp-destruir-b',
      hacia: 'cpp-numeros',
      explicacion: 'Los libera.',
    },
    {
      tipo: 'precede',
      desde: 'cpp-destruir-b',
      hacia: 'cpp-destruir-a',
      explicacion: '`b` se creó después y se destruye antes.',
    },
    {
      tipo: 'posee',
      desde: 'rust-b',
      hacia: 'rust-numeros',
      explicacion: 'Es la única que los tiene, y el compilador lo ha comprobado.',
    },
    {
      tipo: 'copia',
      desde: 'rust-a-bytes',
      hacia: 'rust-b',
      explicacion: 'Mover ha sido copiar estos bytes.',
    },
    {
      tipo: 'controla',
      desde: 'rust-destruir-b',
      hacia: 'rust-numeros',
      explicacion: 'Los libera, y no hay otro que lo intente.',
    },
    {
      tipo: 'equivale',
      desde: 'cpp-a',
      hacia: 'rust-a',
      explicacion:
        'Son el mismo sitio de la pila. En C++ hay un objeto vacío, y en Rust, para el lenguaje, no hay nada.',
    },
  ],
  recorridos: [
    {
      id: 'llave-en-cpp',
      titulo: 'La llave en C++',
      pasos: [
        { pieza: 'cpp-destruir-b', texto: 'Se destruye `b`.' },
        { pieza: 'cpp-numeros', texto: 'Se liberan los números.' },
        { pieza: 'cpp-destruir-a', texto: 'Se destruye `a`.' },
        { pieza: 'cpp-a-punteros', texto: 'Sus punteros son nulos, y no pasa nada más.' },
      ],
    },
    {
      id: 'llave-en-rust',
      titulo: 'La llave en Rust',
      pasos: [
        { pieza: 'rust-destruir-b', texto: 'Se destruye `b`.' },
        { pieza: 'rust-numeros', texto: 'Se liberan los números.' },
        { pieza: 'rust-a', texto: 'De `a` no hay que hacer nada, y el programa ni lo mira.' },
      ],
    },
  ],
};

export default lamina;
