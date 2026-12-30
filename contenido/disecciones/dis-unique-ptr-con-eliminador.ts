import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `struct Cerrar {
    void operator()(FILE* f) const noexcept { std::fclose(f); }
};
std::unique_ptr<FILE, Cerrar> archivo{std::fopen("partida.txt", "w")};
`;

const diseccion: Diseccion = {
  id: 'dis-unique-ptr-con-eliminador',
  titulo: 'Un dueño que cierra en lugar de borrar',
  pregunta: '¿Cómo se le dice a un `std::unique_ptr` que lo suyo no se suelta con `delete`?',
  gramatica: 'cpp',
  texto,
  seLee:
    '`archivo` es el dueño de lo que devuelva `fopen`. Cuando termine, si hay algo, lo cierra con `fclose`.',
  tramos: {
    clase: [{ linea: 1, columna: 1, lineaFinal: 3, columnaFinal: 3 }],
    'clase/llamada': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 44 }],
    'clase/cierre': [{ linea: 2, columna: 47, lineaFinal: 2, columnaFinal: 62 }],
    dueno: [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 38 }],
    'dueno/que': [{ linea: 4, columna: 17, lineaFinal: 4, columnaFinal: 21 }],
    'dueno/como': [{ linea: 4, columna: 23, lineaFinal: 4, columnaFinal: 29 }],
    inicio: [{ linea: 4, columna: 39, lineaFinal: 4, columnaFinal: 69 }],
  },
  piezas: [
    {
      id: 'clase',
      padre: null,
      nombre: 'El eliminador',
      ingles: 'deleter',
      categoria: 'norma',
      queEs: 'Una clase sin ningún miembro, que solo sabe hacer una cosa.',
      porQue: 'Como está vacía, no añade ni un byte al puntero.',
      sinElla: 'Se llamaría a `delete` con algo que no se ha creado con `new`.',
      termino: 'eliminador',
      cita: cpp23('§20.3.1.1, párr. 2'),
    },
    {
      id: 'clase/llamada',
      padre: 'clase',
      nombre: 'El operador de llamada',
      categoria: 'norma',
      queEs: 'Deja usar un objeto `Cerrar` como si fuera una función.',
      porQue: 'El `std::unique_ptr` escribe `d(p)`, y a eso contesta este operador.',
    },
    {
      id: 'clase/cierre',
      padre: 'clase',
      nombre: 'Lo que hace',
      categoria: 'norma',
      queEs: 'Cierra el archivo.',
      porQue: 'No hay que preguntar antes si `f` es nulo. Con un nulo no se llama al eliminador.',
      cita: cpp23('§20.3.1.3.3, párr. 1'),
    },
    {
      id: 'dueno',
      padre: null,
      nombre: 'El dueño',
      categoria: 'norma',
      queEs: 'Un `std::unique_ptr` como los demás, que se mueve y no se copia.',
      porQue: 'Cierra el archivo salga por donde salga la función.',
      termino: 'propiedad-exclusiva',
    },
    {
      id: 'dueno/que',
      padre: 'dueno',
      nombre: 'Qué guarda',
      categoria: 'norma',
      queEs: 'Un `FILE*`.',
      porQue: 'Se escribe sin el asterisco.',
    },
    {
      id: 'dueno/como',
      padre: 'dueno',
      nombre: 'Cómo se suelta',
      categoria: 'norma',
      queEs: 'El tipo del eliminador, que forma parte del tipo del puntero.',
      porQue: 'El compilador sabe qué función es y la puede poner directamente en su sitio.',
      detalle: ['Dos `std::unique_ptr<FILE>` con distinto eliminador son dos tipos distintos.'],
    },
    {
      id: 'inicio',
      padre: null,
      nombre: 'Lo que se guarda',
      categoria: 'norma',
      queEs: 'Lo que devuelve `fopen`, que es un nulo si no se ha podido abrir.',
      porQue: 'Entra en el dueño nada más salir de la función.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'inicio', hacia: 'dueno', explicacion: 'Desde aquí, el archivo es suyo.' },
    {
      tipo: 'controla',
      desde: 'clase',
      hacia: 'dueno/como',
      explicacion: 'Es lo que se ejecutará al final.',
    },
    {
      tipo: 'necesita',
      desde: 'dueno',
      hacia: 'clase',
      explicacion: 'Lo que no se creó con `new` no se puede soltar con `delete`.',
    },
    {
      tipo: 'transforma',
      desde: 'clase/llamada',
      hacia: 'clase/cierre',
      explicacion: 'Convierte la llamada al eliminador en un `fclose`.',
    },
    {
      tipo: 'describe',
      desde: 'dueno/que',
      hacia: 'inicio',
      explicacion: '`fopen` da un `FILE*`, y es lo que se espera.',
    },
  ],
  recorridos: [
    {
      id: 'abrir-y-cerrar',
      titulo: 'Abrir y cerrar',
      pasos: [
        { pieza: 'inicio', texto: 'Se abre el archivo.' },
        { pieza: 'dueno', texto: 'Ya tiene dueño.' },
        { pieza: 'dueno/como', texto: 'Al destruirse mira si guarda algo y llama a su eliminador.' },
        { pieza: 'clase/cierre', texto: 'Y el archivo se cierra.' },
      ],
    },
  ],
  fuentes: [cpp23('§20.3.1.1 y §20.3.1.3.3')],
};

export default diseccion;
