import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `auto p = std::make_unique<Particula>(0.0, 2.0);
`;

const diseccion: Diseccion = {
  id: 'dis-make-unique',
  titulo: 'Crear algo que ya tiene dueño',
  pregunta: '¿Dónde están el `new` y el `delete`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Haz una partícula en la memoria dinámica con estos dos números, y que su dueño sea `p`.',
  tramos: {
    declaracion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
    'declaracion/auto': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 5 }],
    'declaracion/nombre': [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 7 }],
    llamada: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 47 }],
    'llamada/funcion': [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 26 }],
    'llamada/tipo': [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 37 }],
    'llamada/argumentos': [{ linea: 1, columna: 37, lineaFinal: 1, columnaFinal: 47 }],
  },
  piezas: [
    {
      id: 'declaracion',
      padre: null,
      nombre: 'El dueño',
      categoria: 'norma',
      queEs: 'Una variable local corriente.',
      porQue: 'Cuando se cierre su bloque se destruirá, y la partícula con ella.',
      sinElla: 'El dueño sería un temporal, y la partícula moriría en el punto y coma.',
      termino: 'puntero-inteligente',
    },
    {
      id: 'declaracion/auto',
      padre: 'declaracion',
      nombre: '`auto`',
      categoria: 'norma',
      queEs: 'Aquí es `std::unique_ptr<Particula>`.',
      porQue: 'El tipo ya está escrito a la derecha, y no hace falta repetirlo.',
    },
    {
      id: 'declaracion/nombre',
      padre: 'declaracion',
      nombre: '`p`',
      categoria: 'norma',
      queEs: 'El nombre del dueño, que se usa como un puntero, con `*p` y `p->x`.',
      porQue: 'La partícula no tiene nombre. Se llega a ella por aquí.',
    },
    {
      id: 'llamada',
      padre: null,
      nombre: 'La creación',
      categoria: 'norma',
      queEs: 'Pide sitio, construye la partícula y la entrega dentro de un `std::unique_ptr`.',
      porQue: 'La dirección no está suelta en ningún momento, así que no se puede perder.',
      cita: cpp23('§20.3.1.5, párr. 2'),
    },
    {
      id: 'llamada/funcion',
      padre: 'llamada',
      nombre: '`make_unique`',
      categoria: 'norma',
      queEs: 'Una función de la biblioteca, desde C++14.',
      porQue: 'Aquí dentro está el `new`. El `delete` está en el destructor de lo que devuelve.',
      sinElla:
        'Habría que escribir `std::unique_ptr<Particula>(new Particula{0.0, 2.0})`, con el tipo dos veces.',
    },
    {
      id: 'llamada/tipo',
      padre: 'llamada',
      nombre: 'Qué se crea',
      categoria: 'norma',
      queEs: 'El tipo del objeto, sin el `*`.',
      porQue: 'No se puede deducir de los argumentos. Dos números podrían ser cualquier cosa.',
    },
    {
      id: 'llamada/argumentos',
      padre: 'llamada',
      nombre: 'Con qué se crea',
      categoria: 'norma',
      queEs: 'Lo que recibiría el constructor de `Particula`.',
      porQue: 'La función los pasa tal como llegan, sin copiarlos.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'llamada/argumentos',
      hacia: 'llamada/funcion',
      explicacion: 'Van a parar al constructor.',
    },
    {
      tipo: 'controla',
      desde: 'llamada/tipo',
      hacia: 'llamada/funcion',
      explicacion: 'Dice cuánto sitio hay que pedir y qué se construye.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamada',
      hacia: 'declaracion',
      explicacion: 'El `std::unique_ptr` que sale de la función nace ya en `p`.',
    },
    {
      tipo: 'describe',
      desde: 'declaracion/auto',
      hacia: 'declaracion/nombre',
      explicacion: 'Su tipo sale de lo que hay a la derecha.',
    },
    {
      tipo: 'necesita',
      desde: 'llamada',
      hacia: 'declaracion',
      explicacion: 'Alguien tiene que quedarse con lo que devuelve.',
    },
  ],
  recorridos: [
    {
      id: 'nacer',
      titulo: 'De los números al dueño',
      pasos: [
        { pieza: 'llamada/tipo', texto: 'Hace falta sitio para una `Particula`.' },
        { pieza: 'llamada/argumentos', texto: 'Se construye con 0 y 2.' },
        { pieza: 'llamada', texto: 'Su dirección se guarda en un `std::unique_ptr`.' },
        { pieza: 'declaracion', texto: 'Que es `p`. Desde aquí no hay que acordarse de nada.' },
      ],
    },
  ],
  fuentes: [cpp23('§20.3.1.5, párr. 2'), { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'R.23' }],
};

export default diseccion;
