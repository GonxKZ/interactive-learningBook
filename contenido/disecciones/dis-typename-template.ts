import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename B>
void probar(B const* bolsa) {
    typename B::template De<int> una{9};
    bolsa->template sacar<int>();
}
`;

const diseccion: Diseccion = {
  id: 'dis-typename-template',
  titulo: 'Dos palabras que dicen qué viene detrás',
  pregunta: '¿Qué hacen `typename` y `template` en medio de una línea?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una es una variable de tipo De de int, y De es una plantilla que hay dentro de B. Después se llama a sacar de int, que es otra plantilla, en el objeto al que apunta bolsa.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    tipo: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 33 }],
    'tipo/es-tipo': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 13 }],
    'tipo/dueno': [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 17 }],
    'tipo/es-plantilla': [{ linea: 3, columna: 17, lineaFinal: 3, columnaFinal: 25 }],
    'tipo/plantilla': [{ linea: 3, columna: 26, lineaFinal: 3, columnaFinal: 33 }],
    variable: [{ linea: 3, columna: 34, lineaFinal: 3, columnaFinal: 40 }],
    llamada: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 33 }],
    'llamada/objeto': [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 12 }],
    'llamada/es-plantilla': [{ linea: 4, columna: 12, lineaFinal: 4, columnaFinal: 20 }],
    'llamada/metodo': [{ linea: 4, columna: 21, lineaFinal: 4, columnaFinal: 31 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename B`',
      categoria: 'norma',
      queEs: 'El hueco.',
      porQue:
        'Este `typename` es el de siempre, el que declara un parámetro. Ahí se puede escribir también `class`.',
      sinElla: '`B` tendría que ser un tipo ya conocido, y no haría falta aclarar nada.',
      termino: 'parametro-de-plantilla',
      cita: { recurso: N4950, lugar: '§13.2, párr. 2' },
    },
    {
      id: 'tipo',
      padre: null,
      nombre: '`typename B::template De<int>`',
      categoria: 'norma',
      queEs: 'El tipo de la variable.',
      porQue:
        'Hacen falta las dos palabras, porque hay que decir que `De` es una plantilla y que `De<int>` es un tipo.',
    },
    {
      id: 'tipo/es-tipo',
      padre: 'tipo',
      nombre: '`typename`',
      categoria: 'norma',
      queEs: 'Dice que todo lo que viene es el nombre de un tipo.',
      porQue: 'Dentro de una función, el compilador lo leería como un valor.',
      sinElla: 'La línea no sería una declaración, y `una` no existiría.',
      cita: { recurso: N4950, lugar: '§13.8.1, párrs. 4 y 5' },
    },
    {
      id: 'tipo/dueno',
      padre: 'tipo',
      nombre: '`B::`',
      categoria: 'norma',
      queEs: 'Dónde está.',
      porQue: 'Como depende del hueco, no se puede ir a mirar.',
      sinElla: 'Se buscaría un `De` de fuera.',
      termino: 'nombre-dependiente',
      cita: { recurso: N4950, lugar: '§13.8.3.2, párr. 5' },
    },
    {
      id: 'tipo/es-plantilla',
      padre: 'tipo',
      nombre: '`template`',
      categoria: 'norma',
      queEs: 'Dice que `De` es una plantilla.',
      porQue: 'Con ella, el `<` abre una lista de argumentos.',
      sinElla: 'El `<` sería un «menor que».',
      cita: { recurso: N4950, lugar: '§13.3, párr. 3' },
    },
    {
      id: 'tipo/plantilla',
      padre: 'tipo',
      nombre: '`De<int>`',
      categoria: 'norma',
      queEs: 'La plantilla y su argumento.',
      porQue: 'Es un tipo de los que fabrica la plantilla `De`.',
      termino: 'argumento-de-plantilla',
    },
    {
      id: 'variable',
      padre: null,
      nombre: '`una{9}`',
      categoria: 'norma',
      queEs: 'La variable y su valor.',
      porQue: 'Es lo que declara la línea.',
    },
    {
      id: 'llamada',
      padre: null,
      nombre: '`bolsa->template sacar<int>()`',
      categoria: 'norma',
      queEs: 'Una llamada a un método que es una plantilla.',
      porQue: 'Aquí no hay ningún tipo que anunciar, y basta con una de las dos palabras.',
    },
    {
      id: 'llamada/objeto',
      padre: 'llamada',
      nombre: '`bolsa->`',
      categoria: 'norma',
      queEs: 'El objeto.',
      porQue: 'Es un `B`, y tampoco se sabe qué lleva dentro.',
      sinElla: 'No habría a quién llamar.',
    },
    {
      id: 'llamada/es-plantilla',
      padre: 'llamada',
      nombre: '`template`',
      categoria: 'norma',
      queEs: 'La misma aclaración que en la línea de arriba.',
      porQue: 'Vale igual detrás de `->`, de un punto y de `::`.',
      sinElla: 'Se compararía `bolsa->sacar` con `int`, y eso no compila.',
      cita: { recurso: N4950, lugar: '§13.3, párr. 3' },
    },
    {
      id: 'llamada/metodo',
      padre: 'llamada',
      nombre: '`sacar<int>`',
      categoria: 'norma',
      queEs: 'El método, con el tipo que se le pide.',
      porQue: 'De los paréntesis vacíos no se puede deducir, y hay que escribirlo.',
      termino: 'metodo',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'hueco', hacia: 'tipo/dueno', explicacion: 'Es el tipo que se rellena.' },
    {
      tipo: 'describe',
      desde: 'tipo/es-tipo',
      hacia: 'tipo',
      explicacion: 'Anuncia que el conjunto es un tipo.',
    },
    {
      tipo: 'describe',
      desde: 'tipo/es-plantilla',
      hacia: 'tipo/plantilla',
      explicacion: 'Anuncia que `De` es una plantilla.',
    },
    { tipo: 'necesita', desde: 'tipo/plantilla', hacia: 'tipo/dueno', explicacion: 'Está dentro de `B`.' },
    { tipo: 'describe', desde: 'tipo', hacia: 'variable', explicacion: 'Es el tipo de `una`.' },
    { tipo: 'necesita', desde: 'llamada/metodo', hacia: 'llamada/objeto', explicacion: 'Es un método suyo.' },
    {
      tipo: 'describe',
      desde: 'llamada/es-plantilla',
      hacia: 'llamada/metodo',
      explicacion: 'Anuncia que `sacar` es una plantilla.',
    },
  ],
  recorridos: [
    {
      id: 'al-declarar',
      titulo: 'Lo que hay que decir al declarar',
      pasos: [
        { pieza: 'tipo/dueno', texto: '`B` no se conoce, así que de `De` no se sabe nada.' },
        { pieza: 'tipo/es-plantilla', texto: 'Se dice que es una plantilla.' },
        { pieza: 'tipo/plantilla', texto: 'Con su argumento, `De<int>` está completo.' },
        { pieza: 'tipo/es-tipo', texto: 'Y se dice que eso es un tipo.' },
        { pieza: 'variable', texto: 'Ya se puede declarar algo con él.' },
      ],
    },
    {
      id: 'al-llamar',
      titulo: 'Lo que hay que decir al llamar',
      pasos: [
        { pieza: 'llamada/objeto', texto: 'El objeto también es un `B`.' },
        { pieza: 'llamada/es-plantilla', texto: 'Se dice que `sacar` es una plantilla.' },
        { pieza: 'llamada/metodo', texto: 'Y entonces `<int>` es su argumento.' },
        { pieza: 'llamada', texto: 'Lo que queda es una llamada corriente.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.8.1, párrs. 4 y 5' },
    { recurso: N4950, lugar: '§13.3, párr. 3' },
  ],
};

export default diseccion;
