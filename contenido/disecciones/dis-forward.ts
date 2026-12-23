import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
constexpr T&& forward(std::remove_reference_t<T>& t) noexcept {
    return static_cast<T&&>(t);
}
`;

const diseccion: Diseccion = {
  id: 'dis-forward',
  titulo: '`std::forward`, entero',
  pregunta: '¿Dónde está la pregunta?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Forward recibe una referencia a algo y devuelve una referencia a lo mismo. Será a lvalue si T es una referencia a lvalue, y a rvalue si no lo es.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    devuelve: [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 14 }],
    parametro: [{ linea: 2, columna: 23, lineaFinal: 2, columnaFinal: 52 }],
    'parametro/quitar': [{ linea: 2, columna: 23, lineaFinal: 2, columnaFinal: 49 }],
    promesa: [{ linea: 2, columna: 54, lineaFinal: 2, columnaFinal: 62 }],
    molde: [{ linea: 3, columna: 12, lineaFinal: 3, columnaFinal: 31 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'Lo que dice cómo había llegado el argumento.',
      porQue: 'Lo escribe quien llama, copiándolo de su propia `T`.',
      sinElla: 'No habría manera de saber si era una variable o un temporal.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'devuelve',
      padre: null,
      nombre: '`T&&`',
      categoria: 'norma',
      queEs: 'El tipo de lo que devuelve.',
      porQue: 'Con `T` igual a `Maleta&` se queda en `Maleta&`. Con `T` igual a `Maleta` es `Maleta&&`.',
      sinElla: 'Con `T` a secas devolvería una copia de los temporales.',
      termino: 'colapso-de-referencias',
      cita: { recurso: N4950, lugar: '§9.3.4.3, párr. 6' },
    },
    {
      id: 'parametro',
      padre: null,
      nombre: '`std::remove_reference_t<T>& t`',
      categoria: 'norma',
      queEs: 'Una referencia corriente al parámetro que se reenvía.',
      porQue: 'Lo que se le da es siempre un nombre, y un nombre siempre se liga a un `&`.',
      detalle: ['La biblioteca tiene otra versión con `&&` para lo que no tiene nombre.'],
      cita: { recurso: N4950, lugar: '§22.2.4, párr. 2' },
    },
    {
      id: 'parametro/quitar',
      padre: 'parametro',
      nombre: '`std::remove_reference_t<T>`',
      categoria: 'norma',
      queEs: '`T` sin su referencia, si la tenía.',
      porQue: 'Además de quitarla, impide que `T` se deduzca del argumento.',
      sinElla: 'Con `T& t` se podría llamar sin decir `T`, y trataría todo como una variable.',
      termino: 'contexto-no-deducido',
      cita: { recurso: N4950, lugar: '§13.10.3.6, párr. 5.1' },
    },
    {
      id: 'promesa',
      padre: null,
      nombre: '`noexcept`',
      categoria: 'norma',
      queEs: 'Promete no lanzar.',
      porQue: 'Un molde entre referencias no puede fallar.',
      sinElla: 'Quien lo usa perdería la promesa de la función a la que llama.',
      termino: 'especificacion-noexcept',
    },
    {
      id: 'molde',
      padre: null,
      nombre: '`static_cast<T&&>(t)`',
      categoria: 'norma',
      queEs: 'Todo lo que hace.',
      porQue: 'Cambia el tipo de la referencia y no toca el objeto.',
      sinElla: 'Con `return t` y `T` igual a `Maleta` no compilaría, porque un nombre no se liga a un `&&`.',
      cita: { recurso: N4950, lugar: '§22.2.4, párr. 3' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'hueco',
      hacia: 'devuelve',
      explicacion: 'Si `T` lleva un `&`, devuelve un `&`.',
    },
    { tipo: 'controla', desde: 'hueco', hacia: 'molde', explicacion: 'Convierte al mismo tipo.' },
    { tipo: 'necesita', desde: 'parametro/quitar', hacia: 'hueco', explicacion: 'Le quita la referencia.' },
    { tipo: 'alimenta', desde: 'parametro', hacia: 'molde', explicacion: 'Es lo que se convierte.' },
    { tipo: 'describe', desde: 'promesa', hacia: 'molde', explicacion: 'No puede lanzar.' },
    { tipo: 'alimenta', desde: 'molde', hacia: 'devuelve', explicacion: 'Es lo que sale.' },
  ],
  recorridos: [
    {
      id: 'de-variable',
      titulo: 'Con `T` igual a `Maleta&`',
      pasos: [
        { pieza: 'hueco', texto: 'Había llegado una variable.' },
        { pieza: 'parametro/quitar', texto: 'Queda `Maleta`, y el parámetro es un `Maleta&`.' },
        { pieza: 'molde', texto: '`Maleta& &&` se queda en `Maleta&`.' },
        { pieza: 'devuelve', texto: 'Sale lo mismo que ha entrado.' },
      ],
    },
    {
      id: 'de-temporal',
      titulo: 'Con `T` igual a `Maleta`',
      pasos: [
        { pieza: 'hueco', texto: 'Había llegado un temporal.' },
        { pieza: 'parametro', texto: 'El parámetro es también un `Maleta&`.' },
        { pieza: 'molde', texto: 'Lo convierte en `Maleta&&`.' },
        { pieza: 'devuelve', texto: 'Sale algo que se puede vaciar.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§22.2.4' }],
};

export default diseccion;
