import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <auto N>
struct Constante {
    static constexpr auto valor = N;
};

Constante<3u> tres;
`;

const diseccion: Diseccion = {
  id: 'dis-constante-auto',
  titulo: 'Un valor de cualquier tipo entre los ángulos',
  pregunta: '¿Qué parte del tipo decide `auto`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para cualquier valor N que se conozca al compilar hay una estructura Constante, con un miembro valor que vale N; tres es un objeto de la que sale con el tres sin signo.',
  tramos: {
    auto: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 15 }],
    ene: [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 17 }],
    clase: [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 17 }],
    estatico: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 21 }],
    valor: [{ linea: 3, columna: 22, lineaFinal: 3, columnaFinal: 36 }],
    argumento: [{ linea: 6, columna: 11, lineaFinal: 6, columnaFinal: 13 }],
  },
  piezas: [
    {
      id: 'auto',
      padre: null,
      nombre: '`auto`',
      categoria: 'norma',
      queEs: 'El tipo del valor, que se saca del argumento.',
      porQue: 'Con `3u` es `unsigned`, como si se escribiera `auto x = 3u;`.',
      sinElla: 'Habría que decir un tipo, como en `template <int N>`, y `3u` se convertiría en `int`.',
      capitulo: 'deduccion-con-auto',
      cita: { recurso: N4950, lugar: '§13.4.3, párr. 1' },
    },
    {
      id: 'ene',
      padre: null,
      nombre: '`N`',
      categoria: 'norma',
      queEs: 'El valor.',
      porQue:
        'Lleva dos cosas consigo, cuánto vale y de qué tipo es, y las dos cuentan para distinguir un `Constante` de otro.',
      sinElla: 'No habría nada que guardar.',
      termino: 'parametro-que-no-es-tipo',
      cita: { recurso: N4950, lugar: '§13.6, párr. 2' },
    },
    {
      id: 'clase',
      padre: null,
      nombre: '`Constante`',
      categoria: 'norma',
      queEs: 'Una plantilla de clase.',
      porQue: 'Sus objetos no guardan nada. Todo lo que hay que saber está en el tipo.',
      termino: 'plantilla-de-clase',
    },
    {
      id: 'estatico',
      padre: null,
      nombre: '`static constexpr`',
      categoria: 'norma',
      queEs: 'Un miembro de la clase, y no de cada objeto.',
      porQue: 'Así se puede leer sin tener ningún objeto, con `Constante<3u>::valor`.',
      sinElla: 'Cada objeto llevaría su copia de un número que ya está en su tipo.',
      termino: 'miembro-estatico',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`auto valor = N`',
      categoria: 'norma',
      queEs: 'Saca el valor del tipo y lo deja con un nombre.',
      porQue: 'Este `auto` es el de siempre, el de las variables.',
      sinElla: '`N` solo se podría usar dentro de la plantilla.',
    },
    {
      id: 'argumento',
      padre: null,
      nombre: '`3u`',
      categoria: 'norma',
      queEs: 'El argumento, un 3 de tipo `unsigned`.',
      porQue: '`Constante<3>` sería otro tipo, aunque el número sea el mismo.',
      sinElla: 'No se sabría de qué `Constante` se habla.',
      detalle: ['Tiene que conocerse al compilar.'],
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'argumento', hacia: 'auto', explicacion: 'De aquí sale el tipo.' },
    { tipo: 'alimenta', desde: 'argumento', hacia: 'ene', explicacion: 'Y de aquí, el valor.' },
    { tipo: 'describe', desde: 'auto', hacia: 'ene', explicacion: 'Dice de qué tipo es.' },
    { tipo: 'describe', desde: 'ene', hacia: 'clase', explicacion: 'Hay una clase por cada `N`.' },
    { tipo: 'necesita', desde: 'valor', hacia: 'ene', explicacion: 'Es lo que copia.' },
    { tipo: 'describe', desde: 'estatico', hacia: 'valor', explicacion: 'Lo pone en la clase.' },
  ],
  recorridos: [
    {
      id: 'tres-y-tres',
      titulo: 'Por qué `3` y `3u` dan tipos distintos',
      pasos: [
        { pieza: 'argumento', texto: 'El 3 lleva una `u`.' },
        { pieza: 'auto', texto: 'El tipo que sale es `unsigned`.' },
        { pieza: 'ene', texto: '`N` es un 3 de tipo `unsigned`.' },
        {
          pieza: 'clase',
          texto: 'La clase es la de ese valor con ese tipo. La de un 3 de tipo `int` es otra.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§13.2, párr. 6' }],
};

export default diseccion;
