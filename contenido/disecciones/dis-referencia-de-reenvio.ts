import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
void mostrador(T&& maleta) {
    facturar(std::forward<T>(maleta));
}
`;

const diseccion: Diseccion = {
  id: 'dis-referencia-de-reenvio',
  titulo: 'Un mostrador que no se nota',
  pregunta: '¿Qué hace cada `&&` y cada `T`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Mostrador es una plantilla de función. Recibe cualquier cosa por referencia y se la entrega a facturar como ha llegado.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    parametro: [{ linea: 2, columna: 16, lineaFinal: 2, columnaFinal: 26 }],
    'parametro/signos': [{ linea: 2, columna: 17, lineaFinal: 2, columnaFinal: 19 }],
    entrega: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 38 }],
    'entrega/forward': [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 29 }],
    'entrega/nombre': [{ linea: 3, columna: 30, lineaFinal: 3, columnaFinal: 36 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El hueco.',
      porQue: 'Se rellena en cada llamada. Con una variable será `Maleta&`, y con un temporal, `Maleta`.',
      sinElla: '`T` sería un tipo ya decidido, y `T&&` solo aceptaría temporales.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'parametro',
      padre: null,
      nombre: '`T&& maleta`',
      categoria: 'norma',
      queEs: 'Una referencia de reenvío.',
      porQue: 'Acepta cualquier argumento, y no lo copia.',
      sinElla: 'Con `T maleta` se copiaría todo al entrar.',
      termino: 'referencia-de-reenvio',
      cita: { recurso: N4950, lugar: '§13.10.3.2, párr. 3' },
    },
    {
      id: 'parametro/signos',
      padre: 'parametro',
      nombre: '`&&`',
      categoria: 'norma',
      queEs: 'Los dos signos de la referencia.',
      porQue:
        'Van pegados a una `T` que se deduce, sin `const` y sin nada alrededor. Con otra cosa delante serían los de una referencia a rvalue.',
      sinElla: 'Con un solo `&` no entraría un temporal.',
      cita: { recurso: N4950, lugar: '§13.10.3.2, párr. 3' },
    },
    {
      id: 'entrega',
      padre: null,
      nombre: '`facturar(…)`',
      categoria: 'norma',
      queEs: 'La llamada a la función de verdad.',
      porQue: 'Es el último sitio en el que se usa `maleta`, y por eso se puede dar permiso para vaciarla.',
    },
    {
      id: 'entrega/forward',
      padre: 'entrega',
      nombre: '`std::forward<T>`',
      categoria: 'norma',
      queEs: 'El molde que le devuelve lo que era.',
      porQue: 'Mira en `T` si había llegado una variable o un temporal.',
      sinElla: 'Con `facturar(maleta)` se copiaría siempre, porque `maleta` es un nombre.',
      termino: 'reenvio-perfecto',
      cita: { recurso: N4950, lugar: '§22.2.4' },
    },
    {
      id: 'entrega/nombre',
      padre: 'entrega',
      nombre: '`maleta`',
      categoria: 'norma',
      queEs: 'El nombre del parámetro.',
      porQue: 'Como cualquier nombre, es un lvalue.',
      termino: 'lvalue',
      cita: { recurso: N4950, lugar: '§7.5.4.2' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'hueco',
      hacia: 'parametro',
      explicacion: 'De `T` y de `&&` sale el tipo del parámetro.',
    },
    { tipo: 'describe', desde: 'parametro/signos', hacia: 'parametro', explicacion: 'Lo hacen referencia.' },
    {
      tipo: 'alimenta',
      desde: 'parametro',
      hacia: 'entrega/nombre',
      explicacion: 'Es lo que se ha recibido.',
    },
    {
      tipo: 'necesita',
      desde: 'entrega/forward',
      hacia: 'hueco',
      explicacion: 'Lee en `T` cómo ha llegado.',
    },
    {
      tipo: 'transforma',
      desde: 'entrega/forward',
      hacia: 'entrega/nombre',
      explicacion: 'Convierte el nombre en lo que era.',
    },
    {
      tipo: 'alimenta',
      desde: 'entrega/forward',
      hacia: 'entrega',
      explicacion: 'Lo que da es el argumento.',
    },
  ],
  recorridos: [
    {
      id: 'una-variable',
      titulo: '`mostrador(mia)`, con una variable',
      pasos: [
        { pieza: 'hueco', texto: '`T` es `Maleta&`.' },
        { pieza: 'parametro', texto: '`T&&` se queda en `Maleta&`, y se refiere a `mia`.' },
        { pieza: 'entrega/forward', texto: 'Da un `Maleta&`.' },
        { pieza: 'entrega', texto: '`facturar` recibe una variable, y la copia.' },
      ],
    },
    {
      id: 'un-temporal',
      titulo: '`mostrador(Maleta{})`, con un temporal',
      pasos: [
        { pieza: 'hueco', texto: '`T` es `Maleta`.' },
        { pieza: 'parametro', texto: 'Es un `Maleta&&`.' },
        { pieza: 'entrega/nombre', texto: 'Aquí dentro ya tiene nombre, y es un lvalue.' },
        { pieza: 'entrega/forward', texto: 'Da un `Maleta&&`.' },
        { pieza: 'entrega', texto: '`facturar` recibe algo que se puede vaciar, y lo mueve.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.10.3.2, párr. 3' },
    { recurso: N4950, lugar: '§22.2.4' },
  ],
};

export default diseccion;
