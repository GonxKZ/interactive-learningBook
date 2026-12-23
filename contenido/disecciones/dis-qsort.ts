import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const texto = `void qsort(void *base, size_t nmemb, size_t size,
           int (*compar)(const void *, const void *));
`;

const diseccion: Diseccion = {
  id: 'dis-qsort',
  titulo: 'Lo que se le da a `qsort`',
  pregunta: '¿Dónde pone de qué tipo son los elementos?',
  gramatica: 'c',
  texto,
  seLee:
    'qsort recibe una dirección sin tipo, cuántos elementos hay, cuántos bytes mide cada uno y un puntero a una función que recibe dos direcciones sin tipo y devuelve un int; no devuelve nada.',
  tramos: {
    nada: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 5 }],
    nombre: [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 11 }],
    base: [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 22 }],
    cuantos: [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 36 }],
    tamano: [{ linea: 1, columna: 38, lineaFinal: 1, columnaFinal: 49 }],
    comparar: [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 53 }],
    'comparar/respuesta': [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 15 }],
    'comparar/direcciones': [{ linea: 2, columna: 26, lineaFinal: 2, columnaFinal: 52 }],
  },
  piezas: [
    {
      id: 'nada',
      padre: null,
      nombre: 'El primer `void`',
      categoria: 'norma',
      queEs: 'No devuelve nada.',
      porQue: 'Ordena el array en su sitio.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`qsort`',
      categoria: 'norma',
      queEs: 'El nombre.',
      porQue: 'Hay una sola, ya compilada, dentro de la biblioteca de C.',
    },
    {
      id: 'base',
      padre: null,
      nombre: '`void *base`',
      categoria: 'norma',
      queEs: 'Dónde empieza el array.',
      porQue: 'Con `void *` acepta un array de cualquier cosa. A cambio, desde aquí ya no se sabe de qué es.',
      sinElla: 'No habría nada que ordenar.',
      cita: { recurso: C23, lugar: '§6.3.2.3, párr. 1' },
    },
    {
      id: 'cuantos',
      padre: null,
      nombre: '`size_t nmemb`',
      categoria: 'norma',
      queEs: 'Cuántos elementos hay.',
      porQue: 'Una dirección no dice dónde acaba el array.',
      sinElla: 'No sabría cuándo parar.',
    },
    {
      id: 'tamano',
      padre: null,
      nombre: '`size_t size`',
      categoria: 'norma',
      queEs: 'Cuántos bytes mide un elemento.',
      porQue:
        'Con esto calcula dónde está cada uno y cuántos bytes tiene que mover. Es lo único que queda del tipo.',
      sinElla: 'No podría ir de un elemento al siguiente.',
    },
    {
      id: 'comparar',
      padre: null,
      nombre: '`int (*compar)(…)`',
      categoria: 'norma',
      queEs: 'Un puntero a la función que compara dos elementos.',
      porQue: '`qsort` no sabe qué hay en esos bytes, y pregunta.',
      sinElla: 'Podría mover los elementos y no sabría en qué orden.',
      termino: 'puntero-a-funcion',
      cita: { recurso: C23, lugar: '§7.24.5.2, párr. 3' },
    },
    {
      id: 'comparar/respuesta',
      padre: 'comparar',
      nombre: 'El `int` de delante',
      categoria: 'norma',
      queEs: 'Lo que contesta la función.',
      porQue: 'Negativo si va antes el primero, positivo si va antes el segundo, y cero si da igual.',
    },
    {
      id: 'comparar/direcciones',
      padre: 'comparar',
      nombre: 'Los dos `const void *`',
      categoria: 'norma',
      queEs: 'Las direcciones de los dos elementos que se comparan.',
      porQue:
        'La función tiene que devolverles el tipo con una conversión, y nadie comprueba que ponga el que era.',
      sinElla: 'La función no sabría qué comparar.',
      detalle: ['`const` promete que no los cambia.'],
    },
  ],
  relaciones: [
    { tipo: 'describe', desde: 'nada', hacia: 'nombre', explicacion: 'Es lo que devuelve.' },
    { tipo: 'necesita', desde: 'nombre', hacia: 'base', explicacion: 'Es lo que ordena.' },
    { tipo: 'necesita', desde: 'nombre', hacia: 'cuantos', explicacion: 'Le dice dónde parar.' },
    { tipo: 'necesita', desde: 'nombre', hacia: 'tamano', explicacion: 'Le dice cuánto mide cada paso.' },
    { tipo: 'necesita', desde: 'nombre', hacia: 'comparar', explicacion: 'La llama cada vez que duda.' },
    {
      tipo: 'alimenta',
      desde: 'base',
      hacia: 'comparar/direcciones',
      explicacion: 'Las dos direcciones caen dentro de este array.',
    },
    {
      tipo: 'alimenta',
      desde: 'tamano',
      hacia: 'comparar/direcciones',
      explicacion: 'Están separadas un múltiplo de este tamaño.',
    },
    {
      tipo: 'alimenta',
      desde: 'comparar/direcciones',
      hacia: 'comparar/respuesta',
      explicacion: 'De lo que haya en ellas sale la respuesta.',
    },
  ],
  recorridos: [
    {
      id: 'donde',
      titulo: 'Buscar el tipo de los elementos',
      pasos: [
        { pieza: 'base', texto: 'Aquí se convierte en `void *` y se pierde.' },
        { pieza: 'tamano', texto: 'Aquí queda cuánto mide, y un `int` y un `float` miden lo mismo.' },
        {
          pieza: 'comparar/direcciones',
          texto: 'Aquí llega sin tipo, y lo tiene que poner quien escribe la función.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: C23, lugar: '§7.24.5.2' }],
};

export default diseccion;
