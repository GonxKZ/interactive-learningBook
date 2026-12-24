import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <class R>
    requires std::ranges::input_range<R>
auto transformar(R&& rango) -> std::vector<std::ranges::range_value_t<R>>;
`;

const diseccion: Diseccion = {
  id: 'dis-transformar',
  titulo: 'La declaración, pasada a pasada',
  pregunta: '¿Qué dice esta declaración, y qué se calla?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una plantilla de función llamada `transformar`. Para cada tipo `R` que se pueda recorrer, recibe un `R` y devuelve un vector con el tipo de sus elementos.',
  tramos: {
    nombre: [{ linea: 3, columna: 6, lineaFinal: 3, columnaFinal: 17 }],
    plantilla: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 19 }],
    requisito: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 41 }],
    parametro: [{ linea: 3, columna: 18, lineaFinal: 3, columnaFinal: 27 }],
    hueco: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 5 }],
    vector: [
      { linea: 3, columna: 32, lineaFinal: 3, columnaFinal: 44 },
      { linea: 3, columna: 73, lineaFinal: 3, columnaFinal: 75 },
    ],
    elemento: [{ linea: 3, columna: 44, lineaFinal: 3, columnaFinal: 73 }],
    final: [{ linea: 3, columna: 74, lineaFinal: 3, columnaFinal: 75 }],
  },
  piezas: [
    {
      id: 'nombre',
      padre: null,
      nombre: '`transformar`',
      categoria: 'norma',
      queEs: 'El nombre de lo que se declara.',
      porQue: 'Con un paréntesis detrás, es una función. Con `template` delante, una plantilla.',
      sinElla: 'No se podría llamar.',
      cita: { recurso: NORMA, lugar: '§9.3.4.1, párr. 1' },
    },
    {
      id: 'plantilla',
      padre: null,
      nombre: '`template <class R>`',
      categoria: 'norma',
      queEs: 'Lo que recibe la plantilla, un tipo.',
      porQue: '`class` aquí vale para cualquier tipo, también para `int`.',
      sinElla: '`R` sería un nombre sin declarar.',
    },
    {
      id: 'requisito',
      padre: null,
      nombre: 'El requisito',
      categoria: 'norma',
      queEs: 'Pide que `R` se pueda recorrer.',
      porQue: 'Si no se cumple, el error sale en la llamada, y no dentro del cuerpo.',
      sinElla: 'Con un `int` se elegiría igual, y fallaría al calcular lo que devuelve.',
      cita: { recurso: NORMA, lugar: '§26.4.5' },
    },
    {
      id: 'parametro',
      padre: null,
      nombre: '`R&& rango`',
      categoria: 'norma',
      queEs: 'Lo que recibe la función.',
      porQue: '`R` se deduce en la propia llamada, y por eso el `&&` admite también un rango con nombre.',
      sinElla: 'No habría nada que transformar.',
      detalle: ['Con un vector con nombre, `R` es `std::vector<…>&`.', 'Con uno temporal, `std::vector<…>`.'],
      termino: 'referencia-de-reenvio',
      cita: { recurso: NORMA, lugar: '§13.10.3.2, párr. 3' },
    },
    {
      id: 'hueco',
      padre: null,
      nombre: '`auto`',
      categoria: 'norma',
      queEs: 'Guarda el sitio de lo que devuelve.',
      porQue: 'El tipo de verdad va detrás de la flecha.',
      sinElla: 'Una función tiene que decir delante algo de lo que devuelve.',
      detalle: ['Escrito detrás, puede usar los nombres de los parámetros.'],
    },
    {
      id: 'vector',
      padre: null,
      nombre: 'El vector',
      categoria: 'norma',
      queEs: 'Lo que devuelve.',
      porQue: 'Es otro vector, nuevo.',
      sinElla: 'No se sabría qué hacer con el resultado.',
    },
    {
      id: 'elemento',
      padre: 'vector',
      nombre: '`range_value_t<R>`',
      categoria: 'norma',
      queEs: 'El tipo de lo que hay en el rango, sin `const` ni referencias.',
      porQue: 'Con un vector de textos es `std::string`.',
      sinElla: 'Habría que pedirle el tipo a quien llama.',
      cita: { recurso: NORMA, lugar: '§26.2' },
    },
    {
      id: 'final',
      padre: null,
      nombre: 'El punto y coma',
      categoria: 'norma',
      queEs: 'Aquí se acaba, y no hay cuerpo.',
      porQue: 'No se sabe qué hace con los elementos.',
      sinElla: 'Seguiría una llave, con lo que hace.',
    },
  ],
  relaciones: [
    { tipo: 'necesita', desde: 'requisito', hacia: 'plantilla', explicacion: 'Habla de `R`.' },
    { tipo: 'necesita', desde: 'parametro', hacia: 'plantilla', explicacion: 'Usa el mismo `R`.' },
    {
      tipo: 'protege',
      desde: 'requisito',
      hacia: 'elemento',
      explicacion: 'Si `R` no se puede recorrer, no hay tipo que sacar.',
    },
    { tipo: 'describe', desde: 'vector', hacia: 'hueco', explicacion: 'Es el tipo que faltaba delante.' },
    { tipo: 'necesita', desde: 'elemento', hacia: 'plantilla', explicacion: 'Lo saca de `R`.' },
    { tipo: 'describe', desde: 'final', hacia: 'nombre', explicacion: 'De su cuerpo no hay nada.' },
  ],
  recorridos: [
    {
      id: 'las-pasadas',
      titulo: 'En el orden en que se lee',
      pasos: [
        { pieza: 'nombre', texto: 'Qué se declara.' },
        { pieza: 'plantilla', texto: 'Qué recibe la plantilla.' },
        { pieza: 'requisito', texto: 'Qué le pide.' },
        { pieza: 'parametro', texto: 'Qué recibe la función.' },
        { pieza: 'vector', texto: 'Qué devuelve.' },
        { pieza: 'elemento', texto: 'Y de qué.' },
        { pieza: 'final', texto: 'Qué hace, no se sabe.' },
      ],
    },
    {
      id: 'con-tres-notas',
      titulo: 'Con un vector de textos',
      pasos: [
        { pieza: 'parametro', texto: '`R` es `std::vector<std::string>&`.' },
        { pieza: 'requisito', texto: 'Se puede recorrer.' },
        { pieza: 'elemento', texto: 'Lo que hay en él es `std::string`.' },
        { pieza: 'vector', texto: 'Devuelve un `std::vector<std::string>`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: NORMA, lugar: '§9.3.4.1, párr. 1' },
    { recurso: NORMA, lugar: '§13.10.3.2, párr. 3' },
  ],
};

export default diseccion;
