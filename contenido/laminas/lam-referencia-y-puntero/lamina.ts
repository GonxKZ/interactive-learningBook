import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const lamina: Lamina = {
  id: 'lam-referencia-y-puntero',
  titulo: 'Una referencia y un puntero, vistos desde dos sitios',
  pregunta: '¿Qué los distingue en el programa, y qué queda de eso en el procesador?',
  omite: [
    'Las referencias con `&&`, que tienen las mismas piezas y se ligan a otras cosas.',
    'Las que son miembros de una clase, que sí ocupan sitio.',
    'Lo que pasa si el objeto muere antes que ellos.',
  ],
  fuentes: [cpp23('§9.3.4.3, §9.4.4 y §6.8.4')],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'En el programa',
      categoria: 'norma',
      queEs: 'Lo que dice la norma, y lo que el compilador deja escribir.',
      porQue: 'Aquí es donde son distintos.',
    },
    {
      id: 'programa/identificador',
      padre: 'programa',
      nombre: 'El identificador, `nota`',
      categoria: 'norma',
      queEs: 'Una palabra escrita con letras, cifras y `_`.',
      porQue: 'Sirve para hablar de algo desde el código.',
      sinElla: 'El entero podría existir igual, como los que crea `new`. No habría cómo llamarlo.',
      detalle: ['Es parte del texto. El programa no lo usa para nada al ejecutarse.'],
      termino: 'identificador',
      cita: cpp23('§5.10'),
    },
    {
      id: 'programa/referencia',
      padre: 'programa',
      nombre: 'La referencia, `int& r = nota;`',
      categoria: 'norma',
      queEs: 'Otro nombre para el mismo entero.',
      porQue: 'Deja pasar un objeto a una función sin copiarlo y usarlo como si estuviera allí.',
      detalle: [
        'Hay que ligarla al declararla, y no se puede cambiar.',
        '`&r` es la dirección de `nota`. La suya, si la tiene, no se puede preguntar.',
      ],
      termino: 'referencia',
      cita: cpp23('§9.3.4.3, párrs. 1, 4 y 5'),
    },
    {
      id: 'programa/puntero',
      padre: 'programa',
      nombre: 'El puntero, `int* p = &nota;`',
      categoria: 'norma',
      queEs: 'Un objeto que guarda dónde está otro.',
      porQue: 'Se puede cambiar, comparar, dejar en nulo y meter en un array.',
      detalle: [
        'Tiene su propio sitio y su propia dirección, `&p`.',
        'Hay que escribir `*p` para llegar al entero.',
      ],
      termino: 'puntero',
      cita: cpp23('§6.8.4, párr. 3'),
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'En la memoria',
      categoria: 'implementacion',
      queEs: 'Lo que hay cuando el programa está en marcha.',
      porQue: 'Aquí casi no se distinguen.',
    },
    {
      id: 'memoria/entero',
      padre: 'memoria',
      nombre: 'El entero',
      categoria: 'norma',
      queEs: 'Cuatro bytes con un número.',
      porQue: 'Es el objeto del que hablan los otros tres.',
      sinElla: 'La referencia no podría ligarse a nada, y el puntero solo podría ser nulo.',
      termino: 'objeto',
    },
    {
      id: 'memoria/direccion',
      padre: 'memoria',
      nombre: 'La dirección',
      categoria: 'implementacion',
      queEs: 'El número del primero de esos bytes.',
      porQue: 'Es lo que necesita el procesador para leer o escribir.',
      sinElla: 'Ni la referencia ni el puntero podrían llevar a nada.',
      detalle: ['No tiene tipo. Sumarle 1 avanza un byte, y sumarle 1 a un `int*`, cuatro.'],
      termino: 'direccion',
    },
    {
      id: 'memoria/registro',
      padre: 'memoria',
      nombre: 'El registro `rdi`',
      categoria: 'abi',
      queEs: 'Donde llega la dirección a una función que recibe `int&` y a otra que recibe `int*`.',
      porQue: 'La ABI de Itanium pasa las dos igual.',
      cifras: [
        {
          nombre: 'Lo que ocupa cualquiera de las dos',
          categoria: 'abi',
          valor: '8 bytes',
          matiz: 'en x86-64, cuando hay que pasarla o guardarla',
          cita: { recurso: '06-2026-itanium-cxx-abi', lugar: '§3.1.2.5' },
        },
      ],
    },
  ],
  relaciones: [
    { tipo: 'describe', desde: 'programa/identificador', hacia: 'memoria/entero', explicacion: 'Lo nombra.' },
    {
      tipo: 'equivale',
      desde: 'programa/referencia',
      hacia: 'memoria/entero',
      explicacion: 'Todo lo que se le hace a `r` se le hace al entero.',
    },
    {
      tipo: 'apunta',
      desde: 'programa/puntero',
      hacia: 'memoria/entero',
      explicacion: 'Lleva hasta él, y mañana puede llevar a otro.',
    },
    {
      tipo: 'describe',
      desde: 'memoria/direccion',
      hacia: 'memoria/entero',
      explicacion: 'Dice dónde está.',
    },
    {
      tipo: 'traduce',
      desde: 'programa/referencia',
      hacia: 'memoria/registro',
      explicacion: 'Como parámetro, es una dirección en un registro.',
    },
    {
      tipo: 'traduce',
      desde: 'programa/puntero',
      hacia: 'memoria/registro',
      explicacion: 'Y el puntero, también.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/direccion',
      hacia: 'memoria/registro',
      explicacion: 'Es lo que se guarda en él.',
    },
  ],
  recorridos: [
    {
      id: 'del-programa-a-la-memoria',
      titulo: 'Cuatro palabras y dónde está cada una',
      pasos: [
        { pieza: 'memoria/entero', texto: 'Hay un entero.' },
        { pieza: 'programa/identificador', texto: 'En el código se le llama `nota`.' },
        { pieza: 'programa/referencia', texto: '`r` es otro nombre del mismo.' },
        { pieza: 'memoria/direccion', texto: 'Está en un sitio, que tiene un número.' },
        { pieza: 'programa/puntero', texto: '`p` es otro objeto, que guarda ese sitio.' },
      ],
    },
    {
      id: 'al-llamar',
      titulo: 'Al pasarlos a una función',
      pasos: [
        { pieza: 'programa/referencia', texto: '`poner(nota)` recibe `int&`.' },
        { pieza: 'programa/puntero', texto: '`poner(&nota)` recibe `int*`.' },
        { pieza: 'memoria/registro', texto: 'Las dos llegan como una dirección, en el mismo registro.' },
      ],
    },
  ],
};

export default lamina;
