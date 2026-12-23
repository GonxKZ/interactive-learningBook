import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};
`;

const diseccion: Diseccion = {
  id: 'dis-virtual-pura',
  titulo: 'Una clase hecha para que otras la terminen',
  pregunta: '¿Qué le falta a esta clase, y qué no puede faltarle?',
  gramatica: 'cpp',
  texto,
  seLee: 'Todo nodo tiene un valor, y cada clase de nodo dirá cuál. Se puede borrar cualquiera desde aquí.',
  tramos: {
    clase: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 12 }],
    funcion: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 38 }],
    'funcion/virtual': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 12 }],
    'funcion/firma': [{ linea: 2, columna: 13, lineaFinal: 2, columnaFinal: 33 }],
    'funcion/pura': [{ linea: 2, columna: 34, lineaFinal: 2, columnaFinal: 37 }],
    destructor: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 31 }],
    'destructor/virtual': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 12 }],
    'destructor/default': [{ linea: 3, columna: 21, lineaFinal: 3, columnaFinal: 30 }],
  },
  piezas: [
    {
      id: 'clase',
      padre: null,
      nombre: 'La clase abstracta',
      categoria: 'norma',
      queEs: 'Una clase de la que no se pueden crear objetos sueltos.',
      porQue: 'Le falta una función. Solo sirve dentro de otra que la ponga.',
      termino: 'clase-abstracta',
      cita: cpp23('§11.7.4, párr. 2'),
    },
    {
      id: 'funcion',
      padre: null,
      nombre: 'La función que falta',
      categoria: 'norma',
      queEs: 'Una promesa. Todo nodo sabrá decir su valor.',
      porQue: 'Con esto basta para escribir programas que trabajen con nodos sin saber cuáles son.',
    },
    {
      id: 'funcion/virtual',
      padre: 'funcion',
      nombre: '`virtual`',
      categoria: 'norma',
      queEs: 'Las derivadas pueden cambiarla, y se ejecutará la del objeto que haya.',
      porQue: 'En las que no lo son, manda el tipo con el que se llama.',
      sinElla: 'No compilaría. Solo una virtual puede llevar `= 0`.',
      termino: 'funcion-virtual',
    },
    {
      id: 'funcion/firma',
      padre: 'funcion',
      nombre: 'Lo que tendrán que copiar',
      categoria: 'norma',
      queEs: 'El nombre, los parámetros y el `const`.',
      porQue: 'La que ocupe su lugar tiene que coincidir en todo.',
    },
    {
      id: 'funcion/pura',
      padre: 'funcion',
      nombre: '`= 0`',
      ingles: 'pure-specifier',
      categoria: 'norma',
      queEs: 'Dice que aquí no hay versión, y que cada derivada ponga la suya.',
      porQue: 'Si alguna se olvida, el error sale al intentar crear un objeto suyo.',
      sinElla: 'Habría que inventarse un valor para un nodo que no es nada, y el olvido no se notaría.',
      cita: cpp23('§11.7.4, párr. 2 y 4'),
    },
    {
      id: 'destructor',
      padre: null,
      nombre: 'El destructor',
      categoria: 'norma',
      queEs: 'El de siempre, declarado virtual.',
      porQue: 'Quien borre el objeto tendrá muchas veces un `Nodo*`.',
    },
    {
      id: 'destructor/virtual',
      padre: 'destructor',
      nombre: 'También `virtual`',
      categoria: 'norma',
      queEs: 'Hace que `delete` busque el destructor de la clase que sea.',
      porQue: 'El de la derivada es el que sabe qué hay que soltar.',
      sinElla: 'Borrar una derivada desde un `Nodo*` sería comportamiento indefinido.',
      cita: cpp23('§7.6.2.9, párr. 3'),
    },
    {
      id: 'destructor/default',
      padre: 'destructor',
      nombre: '`= default`',
      categoria: 'norma',
      queEs: 'Pide el destructor que el compilador habría escrito.',
      porQue: 'Un nodo no tiene nada que soltar. Solo hacía falta que fuera virtual.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'funcion/pura',
      hacia: 'clase',
      explicacion: 'Con una sola función así, la clase ya es abstracta.',
    },
    {
      tipo: 'necesita',
      desde: 'funcion/pura',
      hacia: 'funcion/virtual',
      explicacion: 'Solo puede faltar algo que otra clase pueda poner.',
    },
    { tipo: 'describe', desde: 'funcion/firma', hacia: 'funcion', explicacion: 'Es lo que se promete.' },
    {
      tipo: 'protege',
      desde: 'destructor/virtual',
      hacia: 'destructor',
      explicacion: 'Se ejecuta el que toca, se borre desde donde se borre.',
    },
    {
      tipo: 'alimenta',
      desde: 'destructor/default',
      hacia: 'destructor',
      explicacion: 'El cuerpo lo pone el compilador.',
    },
  ],
  recorridos: [
    {
      id: 'prometer',
      titulo: 'Prometer sin cumplir todavía',
      pasos: [
        { pieza: 'funcion/firma', texto: 'Todo nodo tiene un valor.' },
        { pieza: 'funcion/virtual', texto: 'Cada clase dará el suyo.' },
        { pieza: 'funcion/pura', texto: 'Esta no da ninguno.' },
        { pieza: 'destructor/virtual', texto: 'Y cualquiera se podrá borrar sin saber qué era.' },
      ],
    },
  ],
  fuentes: [cpp23('§11.7.4 y §7.6.2.9, párr. 3')],
};

export default diseccion;
