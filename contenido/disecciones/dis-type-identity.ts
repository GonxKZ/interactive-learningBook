import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
void escalar(std::vector<T>& notas,
             std::type_identity_t<T> cuanto);
`;

const diseccion: Diseccion = {
  id: 'dis-type-identity',
  titulo: 'Un parámetro que no opina',
  pregunta: '¿De dónde sale `T` en esta función?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Escalar es una plantilla de función con un hueco T. Recibe una referencia a un vector de T y otro T, que no sirve para deducir nada. No devuelve nada.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    notas: [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 35 }],
    cuanto: [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 44 }],
    'cuanto/rodeo': [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 34 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El hueco.',
      porQue: 'Sale dos veces más abajo, y solo se rellena desde una de ellas.',
      sinElla: 'No habría plantilla.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'notas',
      padre: null,
      nombre: '`std::vector<T>& notas`',
      categoria: 'norma',
      queEs: 'El parámetro del que sale `T`.',
      porQue: 'Con un vector de `double` delante, `T` es `double`, y no hay más que hablar.',
      sinElla: 'No se podría deducir `T`, porque del otro no sale.',
      cita: { recurso: N4950, lugar: '§13.10.3.6, párr. 8' },
    },
    {
      id: 'cuanto',
      padre: null,
      nombre: '`std::type_identity_t<T> cuanto`',
      categoria: 'norma',
      queEs: 'Un parámetro de tipo `T`, escrito dando un rodeo.',
      porQue: 'Cuando `T` ya se sabe, es exactamente `T`.',
      detalle: ['El 2 que se le da es un `int`, y se convierte en 2.0 al llamar.'],
    },
    {
      id: 'cuanto/rodeo',
      padre: 'cuanto',
      nombre: '`std::type_identity_t`',
      categoria: 'norma',
      queEs: 'Otro nombre de `typename std::type_identity<T>::type`.',
      porQue: 'Lo que va a la izquierda de `::` no se deduce, y ahí es donde queda `T`.',
      sinElla: 'Con `T cuanto`, el 2 diría que `T` es `int`, y la llamada no compilaría.',
      termino: 'contexto-no-deducido',
      cita: { recurso: N4950, lugar: '§13.10.3.6, párr. 5.1' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'notas', hacia: 'hueco', explicacion: 'De aquí sale `T`.' },
    {
      tipo: 'necesita',
      desde: 'cuanto',
      hacia: 'notas',
      explicacion: 'Usa el `T` que se ha deducido en el otro.',
    },
    { tipo: 'controla', desde: 'cuanto/rodeo', hacia: 'cuanto', explicacion: 'Impide que participe.' },
  ],
  recorridos: [
    {
      id: 'con-un-dos',
      titulo: '`escalar(notas, 2)`, con un vector de `double`',
      pasos: [
        { pieza: 'notas', texto: 'El vector dice que `T` es `double`.' },
        { pieza: 'cuanto/rodeo', texto: 'De aquí no se saca nada, aunque haya un `int`.' },
        { pieza: 'hueco', texto: '`T` es `double`.' },
        { pieza: 'cuanto', texto: 'El parámetro es un `double`, y el 2 se convierte.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§13.10.3.6, párr. 5' }],
};

export default diseccion;
