import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `Estela prueba = real;
// llama a la que ha puesto el compilador:
Estela(const Estela& otra) : n_{otra.n_}, y_{otra.y_} {}

prueba = real;  // esto llama a otra, a operator=
`;

const diseccion: Diseccion = {
  id: 'dis-copia-por-defecto',
  titulo: 'La copia que nadie ha escrito',
  pregunta: '¿Qué función se ejecuta en la primera línea, y por qué no es la misma que en la última?',
  gramatica: 'cpp',
  texto,
  seLee:
    'prueba es una Estela nueva, hecha a partir de real. Más abajo, a prueba, que ya existía, se le asigna real.',
  tramos: {
    nacer: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 22 }],
    'nacer/tipo': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
    'nacer/igual': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 16 }],
    'nacer/original': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 21 }],
    copiador: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 57 }],
    'copiador/parametro': [{ linea: 3, columna: 8, lineaFinal: 3, columnaFinal: 26 }],
    'copiador/numero': [{ linea: 3, columna: 30, lineaFinal: 3, columnaFinal: 41 }],
    'copiador/direccion': [{ linea: 3, columna: 43, lineaFinal: 3, columnaFinal: 54 }],
    'copiador/cuerpo': [{ linea: 3, columna: 55, lineaFinal: 3, columnaFinal: 57 }],
    asignar: [{ linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 15 }],
  },
  piezas: [
    {
      id: 'nacer',
      padre: null,
      nombre: 'Un objeto nuevo',
      categoria: 'norma',
      queEs: 'Una declaración. Antes de esta línea `prueba` no existía.',
      porQue: 'Como tiene que nacer, lo que se ejecuta es un constructor.',
      capitulo: 'inicializacion',
    },
    {
      id: 'nacer/tipo',
      padre: 'nacer',
      nombre: '`Estela`',
      categoria: 'norma',
      queEs: 'El tipo, y la señal de que esto es una declaración.',
      porQue: 'Si la línea empieza por un tipo, el objeto nace en ella.',
      sinElla: 'Lo que queda es `prueba = real;`, la asignación de la última línea.',
    },
    {
      id: 'nacer/igual',
      padre: 'nacer',
      nombre: 'El `=` de una declaración',
      categoria: 'norma',
      queEs: 'Dice de qué sale el valor inicial. Aquí no llama a `operator=`.',
      porQue: 'Se hereda de C, donde `int b = a;` también se escribe así.',
      detalle: ['`Estela prueba{real};` y `Estela prueba(real);` ejecutan la misma función.'],
    },
    {
      id: 'nacer/original',
      padre: 'nacer',
      nombre: '`real`',
      categoria: 'ilustracion',
      queEs: 'El objeto que se copia, de la misma clase.',
      porQue: 'De su tipo depende qué constructor se elige. Con otra `Estela`, el de copia.',
    },
    {
      id: 'copiador',
      padre: null,
      nombre: 'El constructor de copia',
      ingles: 'copy constructor',
      categoria: 'norma',
      queEs: 'La función que hace una estela a partir de otra. Esta no está en ningún archivo.',
      porQue: 'La clase no declara ninguna, y el compilador pone la suya.',
      cita: { recurso: CPP23, lugar: '§11.4.5.3, párr. 6 y 14' },
      termino: 'miembro-especial',
    },
    {
      id: 'copiador/parametro',
      padre: 'copiador',
      nombre: 'El original, por referencia',
      categoria: 'norma',
      queEs: 'Otra estela, que se mira y no se cambia.',
      porQue: 'Si llegara por valor habría que copiarla para llamar a la función que sabe copiar.',
      sinElla: '`Estela(Estela otra)` no compila. La norma lo prohíbe, porque la llamada no acabaría nunca.',
      cita: { recurso: CPP23, lugar: '§11.4.5.3, párr. 5' },
    },
    {
      id: 'copiador/numero',
      padre: 'copiador',
      nombre: 'Se copia `n_`',
      categoria: 'norma',
      queEs: 'El 3 pasa de un objeto a otro.',
      porQue: 'Con un número, copiar es esto y no hay más que pensar.',
    },
    {
      id: 'copiador/direccion',
      padre: 'copiador',
      nombre: 'Se copia `y_`',
      categoria: 'norma',
      queEs: 'La dirección pasa de un objeto a otro.',
      porQue: 'Para el compilador es otro número. No sabe que detrás hay algo que es de la estela.',
      detalle: ['Aquí está el fallo del programa del principio.'],
      termino: 'copia-superficial',
    },
    {
      id: 'copiador/cuerpo',
      padre: 'copiador',
      nombre: 'Un cuerpo vacío',
      categoria: 'norma',
      queEs: 'No queda nada por hacer.',
      porQue: 'Con los miembros copiados el compilador da el trabajo por terminado.',
      detalle: ['Quien escribe la suya pide memoria arriba y copia las alturas aquí.'],
    },
    {
      id: 'asignar',
      padre: null,
      nombre: 'Un objeto que ya existía',
      ingles: 'copy assignment',
      categoria: 'norma',
      queEs: 'Una llamada a `prueba.operator=(real)`.',
      porQue:
        '`prueba` ya tiene sus alturas, y hay que hacer algo con ellas antes de quedarse con otras. Por eso es una función distinta.',
      detalle: ['La que pone el compilador pisa la dirección que había, y ese trozo no lo libera nadie.'],
      cita: { recurso: CPP23, lugar: '§11.4.6, párr. 12' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'nacer/tipo',
      hacia: 'nacer/igual',
      explicacion: 'Con el tipo delante, el `=` es el de una declaración.',
    },
    {
      tipo: 'alimenta',
      desde: 'nacer/original',
      hacia: 'copiador/parametro',
      explicacion: '`otra` es otro nombre de `real` mientras dura la función.',
    },
    {
      tipo: 'traduce',
      desde: 'nacer',
      hacia: 'copiador',
      explicacion: 'Esta línea es una llamada a esa función.',
    },
    {
      tipo: 'precede',
      desde: 'copiador/numero',
      hacia: 'copiador/direccion',
      explicacion: 'Los miembros se copian en el orden en que están declarados en la clase.',
    },
    {
      tipo: 'precede',
      desde: 'copiador/direccion',
      hacia: 'copiador/cuerpo',
      explicacion: 'Al llegar al cuerpo los miembros ya están copiados.',
    },
    {
      tipo: 'compite',
      desde: 'asignar',
      hacia: 'nacer',
      explicacion: 'Se escriben casi igual, y cada una tiene su función.',
    },
  ],
  recorridos: [
    {
      id: 'que-se-copia',
      titulo: 'Qué se copia y qué no',
      pasos: [
        { pieza: 'nacer', texto: 'Se pide una estela nueva igual que `real`.' },
        { pieza: 'copiador', texto: 'Nadie ha escrito cómo, así que se usa la del compilador.' },
        { pieza: 'copiador/numero', texto: 'El número de alturas se copia bien.' },
        {
          pieza: 'copiador/direccion',
          texto: 'De las alturas se copia dónde están. Las alturas no se han tocado.',
        },
        { pieza: 'copiador/cuerpo', texto: 'Y no hay nada más.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§11.4.5.3 y §11.4.6' },
    { recurso: '07-course-2026-stanford-cs106l-12', lugar: 'pp. 14, 29 y 30' },
  ],
};

export default diseccion;
