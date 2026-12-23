import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::ranges::sort(gente, {}, &Persona::edad);
`;

const diseccion: Diseccion = {
  id: 'dis-proyeccion',
  titulo: 'Ordenar por edad',
  pregunta: '¿Qué se compara y qué se mueve?',
  gramatica: 'cpp',
  texto,
  seLee: 'Ordena gente comparando las edades, de menor a mayor.',
  tramos: {
    sort: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 18 }],
    gente: [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 24 }],
    orden: [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 28 }],
    por: [{ linea: 1, columna: 30, lineaFinal: 1, columnaFinal: 44 }],
  },
  piezas: [
    {
      id: 'sort',
      padre: null,
      nombre: '`std::ranges::sort`',
      categoria: 'norma',
      queEs: 'El algoritmo, en su versión para rangos.',
      porQue: 'Recibe la lista entera, y dice en su declaración lo que le pide.',
      termino: 'algoritmo-generico',
      cita: { recurso: CPP23, lugar: '§27.8.2.1' },
    },
    {
      id: 'gente',
      padre: null,
      nombre: '`gente`',
      categoria: 'ilustracion',
      queEs: 'El rango que se ordena.',
      porQue: 'De él salen el principio y el final.',
      termino: 'rango',
    },
    {
      id: 'orden',
      padre: null,
      nombre: '`{}`',
      categoria: 'norma',
      queEs: 'El comparador, dejado en su valor por defecto.',
      porQue:
        'El que se usa si no se dice otro es `std::ranges::less`, que compara con `<`. Las llaves crean uno.',
      sinElla: 'No se podría llegar al tercer argumento, porque van por orden.',
    },
    {
      id: 'por',
      padre: null,
      nombre: '`&Persona::edad`',
      categoria: 'norma',
      queEs: 'Un puntero al miembro `edad`.',
      porQue: 'Dado una persona, saca su edad. Es lo que se le hace a cada una antes de compararla.',
      sinElla: 'Se intentaría comparar dos personas con `<`, y no compila si nadie lo ha definido.',
      detalle: ['Vale cualquier cosa que se pueda llamar con un elemento, como una lambda.'],
      termino: 'proyeccion',
      cita: { recurso: CPP23, lugar: '§3.44' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'gente', hacia: 'sort', explicacion: 'Es lo que se ordena.' },
    { tipo: 'alimenta', desde: 'por', hacia: 'orden', explicacion: 'Al comparador le llegan dos edades.' },
    { tipo: 'controla', desde: 'orden', hacia: 'sort', explicacion: 'Dice cuál va antes.' },
  ],
  recorridos: [
    {
      id: 'dos-personas',
      titulo: 'Zoe, de 19, y Ana, de 31',
      pasos: [
        { pieza: 'gente', texto: 'El algoritmo toma a Ana y a Zoe.' },
        { pieza: 'por', texto: 'Saca 31 y 19.' },
        { pieza: 'orden', texto: '19 es menor que 31.' },
        { pieza: 'sort', texto: 'Zoe va delante. Se mueve entera, con su nombre.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§27.8.2.1' }],
};

export default diseccion;
