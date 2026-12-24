import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MS = (lugar: string) => ({ recurso: 'michael-scott-1996-queues', lugar });
const CPP = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });
const MIT = (lugar: string) => ({ recurso: 'mit-6172-2018-lec17', lugar });

const texto = `Nodo* saca() {
    Nodo* vieja = cima.load(acquire);
    while (vieja != nullptr &&
           !cima.compare_exchange_weak(vieja, vieja->sig,
                                       acquire, acquire)) {}
    return vieja;
}
`;

const diseccion: Diseccion = {
  id: 'dis-sacar-de-la-pila',
  titulo: 'Quitar el nodo de arriba',
  pregunta: '¿Qué pasa si entre mirar el nodo de arriba y quitarlo se cuela otro hilo?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Mira qué nodo está arriba e intenta poner en su sitio al siguiente. Si la cima ha cambiado entre medias, vuelve a probar con la nueva.',
  fuentes: [MIT('diap. 46 y 48'), CPP('\\[atomics.types.operations\\], párr. 21 a 27')],
  tramos: {
    mirar: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 38 }],
    'mirar/acquire': [{ linea: 2, columna: 29, lineaFinal: 2, columnaFinal: 36 }],
    vacia: [{ linea: 3, columna: 12, lineaFinal: 3, columnaFinal: 28 }],
    cambiar: [{ linea: 4, columna: 13, lineaFinal: 5, columnaFinal: 56 }],
    'cambiar/esperada': [{ linea: 4, columna: 40, lineaFinal: 4, columnaFinal: 45 }],
    'cambiar/siguiente': [{ linea: 4, columna: 47, lineaFinal: 4, columnaFinal: 57 }],
    'cambiar/ordenes': [{ linea: 5, columna: 40, lineaFinal: 5, columnaFinal: 56 }],
    repetir: [{ linea: 5, columna: 58, lineaFinal: 5, columnaFinal: 61 }],
    devolver: [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 18 }],
  },
  piezas: [
    {
      id: 'mirar',
      padre: null,
      nombre: 'Mirar la cima',
      categoria: 'norma',
      queEs: 'La dirección del nodo de arriba, en este momento.',
      porQue: 'Con ella se busca el siguiente, que es el que habrá que poner en la cima.',
      cita: MIT('diap. 46'),
    },
    {
      id: 'mirar/acquire',
      padre: 'mirar',
      nombre: '`acquire`',
      categoria: 'norma',
      queEs: 'Hace pareja con el `release` de quien metió el nodo.',
      porQue: 'Quien ve el nodo ve también lo que se escribió en él antes de meterlo, su valor y su `sig`.',
      cita: CPP('\\[atomics.order\\], párr. 2'),
    },
    {
      id: 'vacia',
      padre: null,
      nombre: 'Parar si no hay nada',
      categoria: 'implementacion',
      queEs: 'Con la pila vacía no se intenta cambiar nada.',
      porQue:
        'La operación acaba aquí y devuelve un puntero nulo. Es como si hubiera ocurrido al leer la cima.',
    },
    {
      id: 'cambiar',
      padre: null,
      nombre: 'Poner al siguiente en la cima',
      ingles: 'compare-and-swap',
      categoria: 'norma',
      termino: 'comparar-e-intercambiar',
      queEs: 'Si la cima sigue siendo `vieja`, pasa a ser el siguiente, todo de una vez.',
      porQue: 'Si dos hilos quieren el mismo nodo, solo a uno le sale. En ese instante el nodo es suyo.',
      cita: CPP('\\[atomics.types.operations\\], párr. 23'),
    },
    {
      id: 'cambiar/esperada',
      padre: 'cambiar',
      nombre: '`vieja`',
      categoria: 'norma',
      queEs: 'Lo que se espera encontrar. Va por referencia.',
      porQue: 'Si no acierta, aquí queda la cima que había, y no hace falta volver a leerla.',
      cita: CPP('\\[atomics.types.operations\\], párr. 23'),
    },
    {
      id: 'cambiar/siguiente',
      padre: 'cambiar',
      nombre: '`vieja->sig`',
      categoria: 'implementacion',
      queEs: 'El nodo que hay debajo. Se lee antes de saber si el de arriba será nuestro.',
      porQue:
        'Por eso el nodo tiene que seguir ahí aunque se lo haya llevado otro, y por eso no se puede liberar sin más.',
      cita: MIT('diap. 46 y 56'),
    },
    {
      id: 'cambiar/ordenes',
      padre: 'cambiar',
      nombre: 'Dos órdenes',
      categoria: 'norma',
      queEs: 'El primero es para cuando acierta y el segundo, para cuando falla.',
      porQue: 'Al fallar se lee una cima nueva, y en la vuelta siguiente se va a mirar dentro de ese nodo.',
      cita: CPP('\\[atomics.types.operations\\], párr. 21 a 23'),
    },
    {
      id: 'repetir',
      padre: null,
      nombre: 'Otra vez',
      categoria: 'implementacion',
      queEs: 'El cuerpo está vacío. Todo se hace en la condición.',
      porQue:
        'Si ha fallado es que otro hilo ha metido o sacado algo, o que la máquina ha contestado que no sin motivo.',
      cita: CPP('\\[atomics.types.operations\\], párr. 27'),
    },
    {
      id: 'devolver',
      padre: null,
      nombre: 'Devolver el nodo',
      categoria: 'implementacion',
      queEs: 'El que estaba arriba cuando ha acertado, o nada.',
      porQue:
        'Ya no se puede llegar a él desde la pila. Los que lo miraron antes todavía tienen su dirección.',
      cita: MS('p. 2'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'mirar/acquire',
      hacia: 'mirar',
      explicacion: 'Dice qué más se ve al leerla.',
    },
    {
      tipo: 'alimenta',
      desde: 'mirar',
      hacia: 'vacia',
      explicacion: 'Es lo que se compara con el puntero nulo.',
    },
    {
      tipo: 'controla',
      desde: 'vacia',
      hacia: 'cambiar',
      explicacion: 'Si no hay nodo, no se lee su `sig`.',
    },
    {
      tipo: 'alimenta',
      desde: 'cambiar/esperada',
      hacia: 'cambiar',
      explicacion: 'Es con lo que se compara la cima.',
    },
    {
      tipo: 'alimenta',
      desde: 'cambiar/siguiente',
      hacia: 'cambiar',
      explicacion: 'Es lo que se pone si coincide.',
    },
    {
      tipo: 'controla',
      desde: 'cambiar/ordenes',
      hacia: 'cambiar',
      explicacion: 'Uno por cada manera de acabar.',
    },
    { tipo: 'controla', desde: 'cambiar', hacia: 'repetir', explicacion: 'Si falla, se vuelve a empezar.' },
    {
      tipo: 'transforma',
      desde: 'repetir',
      hacia: 'cambiar/esperada',
      explicacion: 'Trae ya la cima nueva.',
    },
    {
      tipo: 'controla',
      desde: 'cambiar',
      hacia: 'devolver',
      explicacion: 'Si acierta, el nodo es de este hilo.',
    },
  ],
  recorridos: [
    {
      id: 'dos-a-la-vez',
      titulo: 'Dos hilos sacan a la vez',
      pasos: [
        { pieza: 'mirar', texto: 'Los dos leen que arriba está A.' },
        { pieza: 'cambiar/siguiente', texto: 'Los dos leen que debajo de A está B.' },
        { pieza: 'cambiar', texto: 'El primero pone B en la cima. A es suyo.' },
        {
          pieza: 'cambiar/esperada',
          texto: 'Al segundo le falla, porque esperaba A. En `vieja` le ha quedado B.',
        },
        { pieza: 'repetir', texto: 'Vuelve a probar, ahora con B y con lo que haya debajo.' },
        { pieza: 'devolver', texto: 'Se lleva B. Los dos tienen un nodo, y ninguno ha esperado al otro.' },
      ],
    },
  ],
};

export default diseccion;
