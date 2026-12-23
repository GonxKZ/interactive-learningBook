import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `const auto ritmo = numero(t)
    .and_then(posible)
    .transform(por_km)
    .transform_error(explica);
`;

const diseccion: Diseccion = {
  id: 'dis-una-cadena-de-expected',
  titulo: 'Una cadena, eslabón por eslabón',
  pregunta: '¿Qué recibe y qué devuelve cada llamada de la cadena?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Ritmo es lo que sale de leer un número de t, comprobar que es posible, pasarlo a segundos por kilómetro y, si algo ha ido mal, explicar qué.',
  tramos: {
    resultado: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 17 }],
    primero: [{ linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 29 }],
    ata: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 23 }],
    'ata/funcion': [{ linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 22 }],
    transforma: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 23 }],
    'transforma/funcion': [{ linea: 3, columna: 16, lineaFinal: 3, columnaFinal: 22 }],
    errores: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 30 }],
    'errores/funcion': [{ linea: 4, columna: 22, lineaFinal: 4, columnaFinal: 29 }],
  },
  piezas: [
    {
      id: 'resultado',
      padre: null,
      nombre: 'Lo que queda al final',
      categoria: 'norma',
      queEs: 'Otro `std::expected<int, std::string>`, con el ritmo o con la explicación.',
      porQue: 'Quien lo recibe tiene que mirar si hay valor antes de usarlo.',
      sinElla: 'El resultado de la cadena se perdería.',
    },
    {
      id: 'primero',
      padre: null,
      nombre: 'El primer paso',
      categoria: 'norma',
      queEs: 'Una función que recibe un texto y devuelve un número o un error.',
      porQue: 'Es lo único que no va detrás de un punto, porque todavía no hay ningún `expected`.',
      sinElla: 'No habría de dónde colgar los demás.',
    },
    {
      id: 'ata',
      padre: null,
      nombre: 'Seguir con algo que puede fallar',
      categoria: 'norma',
      queEs:
        'Si hay valor, se lo da a la función y devuelve lo que ella diga. Si hay un error, lo devuelve tal cual.',
      porQue: 'La función decide si la cadena sigue.',
      detalle: ['En Rust se llama igual, y `?` hace algo parecido saliendo de la función.'],
      sinElla: 'Haría falta un `if` con su `return`.',
      termino: 'monada',
    },
    {
      id: 'ata/funcion',
      padre: 'ata',
      nombre: 'Una función que devuelve un `expected`',
      categoria: 'norma',
      queEs: 'Recibe un `int` y devuelve un `std::expected<int, std::string>`.',
      porQue: 'El tipo del error tiene que ser el mismo que traía la cadena.',
      sinElla: 'No se comprobaría si alguien ha corrido demasiado deprisa.',
    },
    {
      id: 'transforma',
      padre: null,
      nombre: 'Seguir con algo que no falla',
      categoria: 'norma',
      queEs: 'Si hay valor, le aplica la función y vuelve a guardar el resultado. El error pasa sin tocar.',
      porQue: 'La cuenta de los segundos por kilómetro siempre se puede hacer.',
      detalle: ['En Rust se llama `map`.'],
      sinElla: 'Habría que envolver a mano lo que devuelve `por_km`.',
      termino: 'funtor',
    },
    {
      id: 'transforma/funcion',
      padre: 'transforma',
      nombre: 'Una función corriente',
      categoria: 'norma',
      queEs: 'Recibe un `int` y devuelve otro. No sabe nada de errores.',
      porQue: 'Así se puede usar también fuera de la cadena, y probarla sola.',
      detalle: ['Si devolviera un `expected`, saldría uno dentro de otro.'],
      sinElla: 'La cadena daría minutos en vez de ritmo.',
    },
    {
      id: 'errores',
      padre: null,
      nombre: 'Seguir solo con el error',
      categoria: 'norma',
      queEs: 'Hace lo contrario que la de antes. Aplica la función al error y deja el valor en paz.',
      porQue: 'Está al final, así que le llega el error de cualquiera de los pasos.',
      sinElla: 'Cada comprobación tendría que escribir el mensaje completo.',
    },
    {
      id: 'errores/funcion',
      padre: 'errores',
      nombre: 'Otra función corriente',
      categoria: 'norma',
      queEs: 'Recibe el error y devuelve el que lo sustituye, que puede ser de otro tipo.',
      porQue: 'Aquí le pone delante «línea mala».',
      sinElla: 'El mensaje no diría de dónde viene.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'primero',
      hacia: 'ata',
      explicacion: 'Le da un número, o el error por el que no lo hay.',
    },
    {
      tipo: 'alimenta',
      desde: 'ata',
      hacia: 'transforma',
      explicacion: 'Le da el mismo número ya comprobado, o uno de los dos errores.',
    },
    { tipo: 'alimenta', desde: 'transforma', hacia: 'errores', explicacion: 'Le da el ritmo o el error.' },
    {
      tipo: 'alimenta',
      desde: 'errores',
      hacia: 'resultado',
      explicacion: 'Es el último, y lo que da se guarda.',
    },
    {
      tipo: 'controla',
      desde: 'ata/funcion',
      hacia: 'ata',
      explicacion: 'Puede convertir un número en un error, y entonces los pasos que siguen no se hacen.',
    },
    {
      tipo: 'alimenta',
      desde: 'transforma/funcion',
      hacia: 'transforma',
      explicacion: 'Le da los segundos por kilómetro, y `transform` los vuelve a guardar en un `expected`.',
    },
    {
      tipo: 'alimenta',
      desde: 'errores/funcion',
      hacia: 'errores',
      explicacion: 'Le da el error nuevo, que ocupa el sitio del que había.',
    },
  ],
  recorridos: [
    {
      id: 'con-un-doce',
      titulo: 'Un corredor que dice haber tardado doce minutos',
      pasos: [
        { pieza: 'primero', texto: 'El texto es «12», y sale un `expected` con el número 12.' },
        { pieza: 'ata', texto: 'Hay valor, y se lo pasa a `posible`.' },
        {
          pieza: 'ata/funcion',
          texto: 'Diez kilómetros en doce minutos no los corre nadie. Devuelve un error.',
        },
        { pieza: 'transforma', texto: 'No hay valor. `por_km` no se llama, y el error sigue adelante.' },
        { pieza: 'errores', texto: 'Hay error, y se lo pasa a `explica`.' },
        { pieza: 'resultado', texto: 'Queda «línea mala: nadie corre tanto».' },
      ],
    },
  ],
  fuentes: [{ recurso: '08-paper-2022-botet-p0323r12-std-expected', lugar: '§2' }],
};

export default diseccion;
