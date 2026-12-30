import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `Carta* carta = std::launder(reinterpret_cast<Carta*>(bytes_));
`;

const diseccion: Diseccion = {
  id: 'dis-launder',
  titulo: 'De unos bytes al objeto que hay en ellos',
  pregunta: '¿Por qué no basta con el molde, si la dirección es la misma?',
  gramatica: 'cpp',
  texto,
  seLee: 'carta es un puntero a la carta que vive en la dirección donde empiezan los bytes de bytes_.',
  tramos: {
    puntero: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 13 }],
    lavado: [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 62 }],
    'lavado/funcion': [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 28 }],
    'lavado/molde': [{ linea: 1, columna: 29, lineaFinal: 1, columnaFinal: 61 }],
    'lavado/molde/tipo': [{ linea: 1, columna: 45, lineaFinal: 1, columnaFinal: 53 }],
    'lavado/molde/bytes': [{ linea: 1, columna: 54, lineaFinal: 1, columnaFinal: 60 }],
  },
  piezas: [
    {
      id: 'puntero',
      padre: null,
      nombre: '`Carta* carta`',
      categoria: 'norma',
      queEs: 'Un puntero con el que ya se puede leer la carta.',
      porQue: 'Es lo que se buscaba, llegar al objeto teniendo solo la dirección de sus bytes.',
      detalle: [
        'Si se hubiera guardado el puntero que dio `new`, nada de lo que hay a la derecha haría falta.',
      ],
    },
    {
      id: 'lavado',
      padre: null,
      nombre: 'La expresión entera',
      categoria: 'norma',
      queEs: 'La misma dirección de `bytes_`, convertida en un puntero a la carta que hay ahí.',
      porQue: 'Para la norma, un puntero no es solo una dirección. También cuenta a qué objeto señala.',
      capitulo: 'procedencia-de-punteros',
    },
    {
      id: 'lavado/funcion',
      padre: 'lavado',
      nombre: '`std::launder`',
      categoria: 'norma',
      queEs: 'Recibe un puntero y da otro igual que señala al objeto vivo en esa dirección.',
      porQue:
        'El molde da un puntero a los bytes con otro tipo. Este paso lo convierte en un puntero a la carta.',
      sinElla:
        'El programa suele funcionar igual. La norma no lo garantiza, y un compilador podría suponer que por ese puntero no se llega a ninguna carta.',
      detalle: [
        'No escribe ninguna instrucción. Solo cambia lo que el compilador puede suponer.',
        'No construye nada. Si en esa dirección no vive ninguna `Carta`, usarlo es comportamiento indefinido.',
      ],
      cita: { recurso: CPP23, lugar: '§17.6.5, párr. 2 y 3' },
    },
    {
      id: 'lavado/molde',
      padre: 'lavado',
      nombre: 'El molde',
      ingles: 'reinterpret_cast',
      categoria: 'norma',
      queEs: 'Cambia el tipo del puntero y deja la dirección como está.',
      porQue: '`std::launder` tiene que saber qué tipo de objeto se busca.',
      sinElla: '`std::launder` buscaría un `std::byte` en esa dirección, y lo encontraría.',
      capitulo: 'conversiones',
    },
    {
      id: 'lavado/molde/tipo',
      padre: 'lavado/molde',
      nombre: '`<Carta*>`',
      categoria: 'norma',
      queEs: 'El tipo que tendrá el puntero.',
      porQue: 'Tiene que ser el del objeto que vive ahí.',
    },
    {
      id: 'lavado/molde/bytes',
      padre: 'lavado/molde',
      nombre: '`bytes_`',
      categoria: 'norma',
      queEs:
        'El array de `std::byte` en el que se construyó la carta. Aquí vale la dirección de su primer byte.',
      porQue: 'Es la única pista que queda de dónde está.',
      sinElla: 'No habría dirección de la que partir.',
      detalle: [
        'El array sigue vivo con la carta dentro. Le presta el sitio, y por eso la norma dice que *proporciona almacenamiento*.',
      ],
      cita: { recurso: CPP23, lugar: '§6.7.2, párr. 3' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'lavado/molde/bytes',
      hacia: 'lavado/molde/tipo',
      explicacion: 'La dirección entra como puntero a byte y sale como puntero a `Carta`.',
    },
    {
      tipo: 'necesita',
      desde: 'lavado/funcion',
      hacia: 'lavado/molde',
      explicacion: 'Del tipo del puntero que recibe saca qué clase de objeto hay que encontrar.',
    },
    {
      tipo: 'necesita',
      desde: 'lavado/molde/tipo',
      hacia: 'lavado/molde/bytes',
      explicacion: 'Sin dirección no hay nada que convertir.',
    },
    {
      tipo: 'alimenta',
      desde: 'lavado/funcion',
      hacia: 'puntero',
      explicacion: 'La dirección es la de `bytes_`. Lo que ha cambiado es a qué señala.',
    },
  ],
  recorridos: [
    {
      id: 'de-dentro-afuera',
      titulo: 'De dentro afuera',
      pasos: [
        {
          pieza: 'lavado/molde/bytes',
          texto: 'Se parte de un array de bytes. En él hay una carta construida.',
        },
        { pieza: 'lavado/molde', texto: 'El molde da un `Carta*` que todavía señala a los bytes.' },
        { pieza: 'lavado/funcion', texto: '`std::launder` busca la carta que vive en esa dirección.' },
        { pieza: 'puntero', texto: '`carta` señala ya al objeto, y se puede escribir `carta->texto()`.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§6.7.2, §6.7.3 y §17.6.5' }],
};

export default diseccion;
