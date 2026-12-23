import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `p->~Particula();
`;

const diseccion: Diseccion = {
  id: 'dis-destructor-explicito',
  titulo: 'Destruir sin liberar',
  pregunta: '¿Qué queda en el sitio de la partícula después de esta línea?',
  gramatica: 'cpp',
  texto,
  seLee: 'Al objeto que señala p se le aplica el destructor de Particula.',
  tramos: {
    puntero: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 2 }],
    flecha: [{ linea: 1, columna: 2, lineaFinal: 1, columnaFinal: 4 }],
    destructor: [{ linea: 1, columna: 4, lineaFinal: 1, columnaFinal: 16 }],
    'destructor/tilde': [{ linea: 1, columna: 4, lineaFinal: 1, columnaFinal: 5 }],
    'destructor/tipo': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 14 }],
    'destructor/parentesis': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 16 }],
  },
  piezas: [
    {
      id: 'puntero',
      padre: null,
      nombre: '`p`',
      categoria: 'norma',
      queEs: 'El puntero que dio el `new` de colocación.',
      porQue: 'Dice qué partícula se destruye.',
      sinElla: 'El destructor no tendría objeto sobre el que trabajar.',
      detalle: [
        'Después de esta línea sigue teniendo la misma dirección, y ahí vuelve a haber solo bytes. Se puede construir otra partícula en ellos.',
      ],
    },
    {
      id: 'flecha',
      padre: null,
      nombre: '`->`',
      categoria: 'norma',
      queEs: 'Llama a una función del objeto al que señala el puntero.',
      porQue: 'El destructor es una función miembro como las demás, y se llama igual.',
    },
    {
      id: 'destructor',
      padre: null,
      nombre: '`~Particula()`',
      ingles: 'explicit destructor call',
      categoria: 'norma',
      queEs: 'La llamada al destructor. Ejecuta su cuerpo y después destruye los miembros.',
      porQue: 'Quien construye a mano tiene que destruir a mano.',
      detalle: [
        'La memoria no se toca. Liberarla es la cuarta operación, y va aparte.',
        'Sobre una variable corriente es un error casi siempre, porque el compilador la destruirá otra vez al acabar el bloque.',
      ],
      termino: 'destructor',
      cita: { recurso: CPP23, lugar: '§11.4.7, párr. 14' },
    },
    {
      id: 'destructor/tilde',
      padre: 'destructor',
      nombre: '`~`',
      categoria: 'norma',
      queEs: 'Parte del nombre del destructor.',
      porQue: 'Sin ella se leería como una llamada al constructor, que no se puede hacer así.',
    },
    {
      id: 'destructor/tipo',
      padre: 'destructor',
      nombre: '`Particula`',
      categoria: 'norma',
      queEs: 'El nombre de la clase, otra vez.',
      porQue: 'El destructor se llama como ella.',
      detalle: [
        'En código que no sabe el tipo se escribe `p->~T()`, y vale aunque `T` sea `int`. Entonces no ejecuta nada.',
        '`std::destroy_at(p)` hace lo mismo sin tener que repetir el nombre.',
      ],
    },
    {
      id: 'destructor/parentesis',
      padre: 'destructor',
      nombre: '`()`',
      categoria: 'norma',
      queEs: 'Siempre vacíos.',
      porQue:
        'Un destructor no recibe argumentos. La mayoría de las veces lo llama el compilador, que no sabría qué darle.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'puntero',
      hacia: 'destructor',
      explicacion: 'Su dirección es el `this` con el que trabaja el destructor.',
    },
    {
      tipo: 'necesita',
      desde: 'flecha',
      hacia: 'puntero',
      explicacion: 'Con un objeto en lugar de un puntero se escribiría un punto.',
    },
    {
      tipo: 'describe',
      desde: 'destructor/tilde',
      hacia: 'destructor/tipo',
      explicacion: 'Juntos son el nombre completo de la función.',
    },
    {
      tipo: 'precede',
      desde: 'destructor/tipo',
      hacia: 'destructor/parentesis',
      explicacion: 'Primero qué función y después la llamada.',
    },
  ],
  recorridos: [
    {
      id: 'antes-y-despues',
      titulo: 'El sitio, antes y después',
      pasos: [
        { pieza: 'puntero', texto: '`p` señala a una partícula viva.' },
        {
          pieza: 'destructor',
          texto: 'En cuanto empieza el destructor, la vida de la partícula ha terminado.',
        },
        {
          pieza: 'puntero',
          texto: '`p` lleva la misma dirección. Los ocho bytes siguen pedidos y no hay nada en ellos.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§6.7.3, párr. 1, y §11.4.7' }],
};

export default diseccion;
