import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const LIBRO = '10-2026-the-rust-programming-language-print';

const texto = `fn buscar(caja: &[Particula], x: i32) -> Option<&Particula> {
`;

const diseccion: Diseccion = {
  id: 'dis-firma-en-rust',
  titulo: 'Todo lo que promete la primera línea de buscar',
  pregunta: '¿Qué se puede saber de esta función sin leer su cuerpo?',
  gramatica: 'rust',
  texto,
  seLee:
    'buscar es una función que toma prestada, solo para mirar, una fila de partículas y recibe un entero de 32 bits, y que devuelve o bien una referencia a una partícula o bien nada.',
  tramos: {
    fn: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 3 }],
    nombre: [{ linea: 1, columna: 4, lineaFinal: 1, columnaFinal: 10 }],
    caja: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 29 }],
    'caja/prestamo': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 18 }],
    'caja/trozo': [{ linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 29 }],
    x: [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 37 }],
    'x/tipo': [{ linea: 1, columna: 34, lineaFinal: 1, columnaFinal: 37 }],
    flecha: [{ linea: 1, columna: 39, lineaFinal: 1, columnaFinal: 41 }],
    resultado: [{ linea: 1, columna: 42, lineaFinal: 1, columnaFinal: 60 }],
    'resultado/option': [{ linea: 1, columna: 42, lineaFinal: 1, columnaFinal: 48 }],
    'resultado/dentro': [{ linea: 1, columna: 49, lineaFinal: 1, columnaFinal: 59 }],
  },
  piezas: [
    {
      id: 'fn',
      padre: null,
      nombre: '`fn`',
      categoria: 'norma',
      queEs: 'Empieza la declaración de una función.',
      porQue: 'En C una función se reconoce por los paréntesis. Aquí lo dice la primera palabra.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`buscar`',
      categoria: 'norma',
      queEs: 'El nombre de la función.',
      porQue: 'Es el que se escribe para llamarla, `buscar(&caja, 5)`.',
    },
    {
      id: 'caja',
      padre: null,
      nombre: 'El primer parámetro',
      categoria: 'norma',
      queEs:
        'La fila de partículas en la que se busca. El nombre va delante y el tipo, detrás de los dos puntos.',
      porQue: 'En una función de Rust, el tipo de cada parámetro es obligatorio.',
      sinElla: 'No habría dónde buscar ni de dónde tomar prestado el resultado.',
      cita: { recurso: LIBRO, lugar: '§3.3, «Parameters»' },
    },
    {
      id: 'caja/prestamo',
      padre: 'caja',
      nombre: 'El `&` del parámetro',
      ingles: 'borrow',
      categoria: 'norma',
      queEs: 'La función toma prestada la fila. La mira y no se queda con ella ni la cambia.',
      porQue: 'Sin `mut` detrás, el compilador no deja escribir en ninguna partícula desde aquí dentro.',
      sinElla:
        'Un `[Particula]` a secas no se puede pasar a una función, porque el compilador no sabe cuánto mide.',
      detalle: ['Quien llama lo escribe también, `buscar(&caja, 5)`, y así se ve en los dos lados.'],
      capitulo: 'prestamos',
      cita: { recurso: LIBRO, lugar: '§4.2' },
    },
    {
      id: 'caja/trozo',
      padre: 'caja',
      nombre: '`[Particula]`',
      ingles: 'slice',
      categoria: 'norma',
      queEs: 'Una fila de partículas seguidas en memoria, sin decir cuántas.',
      porQue:
        'La misma función sirve para una caja de tres y para una de mil. La longitud viaja con la referencia.',
      detalle: ['En C, `buscar` recibía la longitud aparte, en `n`, y podía no ser la de verdad.'],
      cita: { recurso: LIBRO, lugar: '§4.3' },
    },
    {
      id: 'x',
      padre: null,
      nombre: 'El segundo parámetro',
      categoria: 'norma',
      queEs: 'La casilla que se busca. Llega copiada, como en C.',
      porQue: 'Copiar un entero cuesta lo mismo que prestarlo, así que no lleva `&`.',
    },
    {
      id: 'x/tipo',
      padre: 'x',
      nombre: '`i32`',
      categoria: 'norma',
      queEs: 'Un entero con signo de 32 bits.',
      porQue:
        'El tamaño va en el nombre. `u8` es un entero sin signo de 8 bits e `i64`, uno con signo de 64.',
      cita: { recurso: LIBRO, lugar: '§3.2, «Integer Types»' },
    },
    {
      id: 'flecha',
      padre: null,
      nombre: '`->`',
      categoria: 'norma',
      queEs: 'Detrás va el tipo de lo que devuelve la función.',
      porQue:
        'En C el tipo del resultado va delante del nombre. Si aquí no hay flecha, la función no devuelve nada útil.',
      detalle: ['No tiene que ver con la `->` de C, que lee un campo a través de un puntero.'],
    },
    {
      id: 'resultado',
      padre: null,
      nombre: 'Lo que devuelve',
      categoria: 'norma',
      queEs: 'Una partícula encontrada o nada, y el tipo dice que pueden ser las dos cosas.',
      porQue: 'Quien llama no puede usar el resultado como partícula sin abrirlo antes.',
      capitulo: 'rasgos-en-rust',
      cita: { recurso: LIBRO, lugar: '§6.1, «The Option Enum»' },
    },
    {
      id: 'resultado/option',
      padre: 'resultado',
      nombre: '`Option<…>`',
      categoria: 'norma',
      queEs: 'Un tipo con dos casos, `Some(…)`, que lleva algo dentro, y `None`, que no lleva nada.',
      porQue: 'Rust no tiene `null`. Lo que puede faltar lo dice su tipo.',
      sinElla:
        'La función tendría que devolver siempre una partícula, y no habría qué devolver con la casilla vacía.',
      detalle: ['Entre los ángulos va el tipo de lo que lleva dentro, como en `std::vector<int>` de C++.'],
      cita: { recurso: LIBRO, lugar: '§6.1, «The Option Enum»' },
    },
    {
      id: 'resultado/dentro',
      padre: 'resultado',
      nombre: '`&Particula`',
      categoria: 'norma',
      queEs: 'Una referencia a la partícula encontrada, que sigue estando en la caja.',
      porQue: 'Devuelve dónde está sin copiarla, igual que en C devolvía `&caja[i]`.',
      detalle: [
        'El compilador entiende que esa referencia sale de `caja`, el único parámetro prestado, y no deja usarla cuando la caja ya no existe.',
      ],
      capitulo: 'lifetimes',
      cita: { recurso: LIBRO, lugar: '§10.3, «Lifetime Elision»' },
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'fn',
      hacia: 'nombre',
      explicacion: 'Dice que lo que se declara con ese nombre es una función.',
    },
    {
      tipo: 'controla',
      desde: 'caja/prestamo',
      hacia: 'caja/trozo',
      explicacion: 'Permite leer las partículas y prohíbe cambiarlas.',
    },
    {
      tipo: 'describe',
      desde: 'x/tipo',
      hacia: 'x',
      explicacion: 'Dice qué números caben y cuánto ocupa.',
    },
    {
      tipo: 'describe',
      desde: 'flecha',
      hacia: 'resultado',
      explicacion: 'Anuncia que lo que viene es el tipo del resultado.',
    },
    {
      tipo: 'posee',
      desde: 'resultado/option',
      hacia: 'resultado/dentro',
      explicacion: 'En el caso `Some`, la referencia va dentro. En el caso `None`, no hay ninguna.',
    },
    {
      tipo: 'necesita',
      desde: 'resultado/dentro',
      hacia: 'caja',
      explicacion:
        'La referencia que sale apunta a una partícula de la caja que entró, y solo vale mientras exista.',
    },
  ],
  recorridos: [
    {
      id: 'lo-que-se-sabe-sin-leer-el-cuerpo',
      titulo: 'Lo que se sabe sin leer el cuerpo',
      pasos: [
        {
          pieza: 'caja/prestamo',
          texto: 'No va a cambiar ninguna partícula, porque la fila llega con `&` y sin `mut`.',
        },
        {
          pieza: 'caja/trozo',
          texto: 'Sirve para una fila de cualquier longitud, y no se puede equivocar de longitud.',
        },
        {
          pieza: 'resultado/option',
          texto: 'Puede no encontrar nada, y quien llama está obligado a contar con ello.',
        },
        { pieza: 'resultado/dentro', texto: 'Si encuentra algo, da la partícula de la caja y no una copia.' },
      ],
    },
  ],
  fuentes: [{ recurso: LIBRO, lugar: '§3.3, §4.2, §4.3, §6.1 y §10.3' }],
};

export default diseccion;
