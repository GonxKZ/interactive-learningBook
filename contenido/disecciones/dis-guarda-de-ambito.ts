import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `Guarda borrar{[] { unlink("partida.tmp"); }};
// …
borrar.desactivar();
`;

const diseccion: Diseccion = {
  id: 'dis-guarda-de-ambito',
  titulo: 'Una acción guardada para la salida',
  pregunta: '¿Qué se ejecuta en la primera línea y qué se deja para después?',
  gramatica: 'cpp',
  texto,
  seLee:
    'borrar es una guarda que lleva dentro la acción de borrar partida.tmp. Más abajo, desactiva borrar.',
  tramos: {
    guarda: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 46 }],
    'guarda/plantilla': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
    'guarda/nombre': [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 14 }],
    'guarda/lambda': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 44 }],
    'guarda/lambda/captura': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 17 }],
    'guarda/lambda/cuerpo': [{ linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 44 }],
    'guarda/final': [{ linea: 1, columna: 45, lineaFinal: 1, columnaFinal: 46 }],
    desactivar: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 21 }],
  },
  piezas: [
    {
      id: 'guarda',
      padre: null,
      nombre: 'La guarda',
      ingles: 'scope guard',
      categoria: 'ilustracion',
      queEs: 'La declaración de un objeto que ejecutará una acción al destruirse.',
      porQue: 'Lo que hay que deshacer queda escrito al lado de lo que obliga a deshacerlo.',
      sinElla: 'Habría que borrar el archivo en cada salida, también en las excepciones, con un `catch`.',
      termino: 'guarda-de-ambito',
    },
    {
      id: 'guarda/plantilla',
      padre: 'guarda',
      nombre: '`Guarda`',
      categoria: 'norma',
      queEs:
        'Una clase con un hueco para el tipo de la acción. El compilador lo rellena mirando qué hay entre las llaves.',
      porQue:
        'Cada acción escrita entre corchetes y llaves tiene su propio tipo, y no hay manera de escribir su nombre.',
      cita: { recurso: CPP23, lugar: '§7.5.5.2, párr. 1' },
      capitulo: 'plantillas-de-clase',
    },
    {
      id: 'guarda/nombre',
      padre: 'guarda',
      nombre: '`borrar`',
      categoria: 'norma',
      queEs: 'El nombre del objeto, que hace falta por dos motivos.',
      porQue:
        'Sin nombre sería un temporal y borraría el archivo en esta misma línea. Y con él se puede desactivar.',
      sinElla: '`Guarda{[] { … }};` ejecuta la acción en el punto y coma.',
    },
    {
      id: 'guarda/lambda',
      padre: 'guarda',
      nombre: 'La acción',
      ingles: 'lambda expression',
      categoria: 'norma',
      queEs: 'Una función sin nombre, escrita en el sitio donde se usa. Se llama lambda.',
      porQue: 'La guarda la recibe como un valor cualquiera, la copia dentro y la llama más tarde.',
      sinElla: 'Habría que escribir una función con nombre en otra parte, para una sola línea.',
      detalle: ['Esta línea la crea y no la ejecuta.'],
      cita: { recurso: CPP23, lugar: '§7.5.5' },
      capitulo: 'paquetes-y-lambdas',
    },
    {
      id: 'guarda/lambda/captura',
      padre: 'guarda/lambda',
      nombre: '`[]`',
      ingles: 'lambda capture',
      categoria: 'norma',
      queEs: 'Las variables de alrededor que la función puede usar. Aquí, ninguna.',
      porQue: 'Son también la señal de que empieza una lambda.',
      sinElla: 'Lo que queda, `{ unlink("partida.tmp"); }`, no es una expresión, y no compila.',
      detalle: [
        'Con `[&]` puede usar todas, por referencia. Vale para una guarda porque muere antes que las variables que se declararon delante de ella.',
      ],
    },
    {
      id: 'guarda/lambda/cuerpo',
      padre: 'guarda/lambda',
      nombre: 'Lo que hará',
      categoria: 'norma',
      queEs: 'El cuerpo de la función. `unlink` quita el nombre de un archivo de su carpeta.',
      porQue: 'Se ejecuta cuando la guarda la llame desde su destructor.',
      detalle: [
        'No debe lanzar, porque un destructor que lanza termina el programa. `unlink` avisa con un número, y aquí nadie lo mira.',
      ],
    },
    {
      id: 'guarda/final',
      padre: 'guarda',
      nombre: 'El final de la declaración',
      categoria: 'norma',
      queEs: 'Desde aquí la guarda está puesta.',
      porQue: 'Cualquier salida posterior del bloque borra el temporal.',
      detalle: [
        '`partida.tmp` todavía no existe, y borrar lo que no existe solo da un error que nadie mira.',
      ],
    },
    {
      id: 'desactivar',
      padre: null,
      nombre: 'Todo ha ido bien',
      categoria: 'ilustracion',
      queEs: 'Una llamada que apaga la guarda. Su destructor se ejecutará y no hará nada.',
      porQue: 'Solo se llega aquí si nada ha fallado, así que no hay nada que deshacer.',
      sinElla:
        'La acción se ejecutaría también cuando todo sale bien. Para borrar un temporal que ya ha cambiado de nombre daría igual. Para deshacer una inserción, no.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'guarda/lambda',
      hacia: 'guarda/plantilla',
      explicacion: 'De la acción sale el tipo que rellena el hueco de la plantilla.',
    },
    {
      tipo: 'posee',
      desde: 'guarda/nombre',
      hacia: 'guarda/lambda',
      explicacion: 'El objeto lleva una copia de la acción y la ejecuta al morir.',
    },
    {
      tipo: 'alimenta',
      desde: 'guarda/lambda/captura',
      hacia: 'guarda/lambda/cuerpo',
      explicacion:
        'Decide qué variables de fuera puede nombrar el cuerpo. Aquí el cuerpo no necesita ninguna.',
    },
    {
      tipo: 'precede',
      desde: 'guarda/final',
      hacia: 'desactivar',
      explicacion: 'Entre las dos líneas va lo que puede fallar.',
    },
    {
      tipo: 'controla',
      desde: 'desactivar',
      hacia: 'guarda/nombre',
      explicacion: 'Cambia el `bool` que mira el destructor antes de ejecutar la acción.',
    },
  ],
  recorridos: [
    {
      id: 'dos-finales',
      titulo: 'Los dos finales',
      pasos: [
        { pieza: 'guarda/lambda', texto: 'La acción se escribe al principio y no se ejecuta.' },
        { pieza: 'guarda/final', texto: 'La guarda ya está puesta. Ahora viene lo que puede fallar.' },
        {
          pieza: 'guarda/lambda/cuerpo',
          texto: 'Si algo lanza, al salir del bloque muere la guarda y se borra el temporal.',
        },
        { pieza: 'desactivar', texto: 'Si nada lanza, se llega hasta aquí y la guarda se apaga.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§7.5.5' },
    { recurso: '07-paper-2019-sommerlad-p0052r10-scope-guard', lugar: '§7.5.2' },
  ],
};

export default diseccion;
