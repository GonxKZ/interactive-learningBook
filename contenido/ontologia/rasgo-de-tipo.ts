import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rasgo-de-tipo',
  nombre: 'rasgo de tipo',
  ingles: 'type trait',
  variantes: ['rasgos de tipo', 'type traits'],
  necesidad:
    'El código de una plantilla vale para cualquier `T`, y a veces necesita saber algo de él, como si es un puntero o si se puede copiar.',
  definicion:
    'Una plantilla que contesta una pregunta sobre un tipo mientras se compila. La respuesta puede ser un sí o un no, en `value`, u otro tipo, en `type`. En la biblioteca, las abreviaturas acaban en `_v` y en `_t`.',
  frontera:
    'No es un rasgo de Rust. Aquel dice lo que un tipo tiene que saber hacer, y este contesta algo sobre un tipo que ya está hecho.',
  falsosAmigos: [
    {
      palabra: 'trait',
      idioma: 'en',
      aclaracion: 'En Rust es una lista de métodos que un tipo promete tener. En C++, una pregunta.',
    },
  ],
  lenguajes: {
    c: { como: '`_Generic` escoge una expresión según el tipo de otra, y es lo más cercano.' },
    cpp: {
      como: 'Los de la cabecera `<type_traits>`, y los que se escriban.',
      codigo: 'std::is_integral_v<int>',
    },
    java: { como: 'Con reflexión se pregunta al ejecutar, por ejemplo con `Class.isPrimitive()`.' },
    python: { como: 'Se pregunta al ejecutar, con `isinstance` o con `hasattr`.' },
    rust: {
      noExiste:
        'Hay unas pocas preguntas hechas, como `size_of` y `needs_drop`. Si un tipo cualquiera cumple un rasgo no se puede preguntar. Se le pide por adelantado.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'especializacion-parcial',
      vinculo: 'se-implementa-con',
      explicacion: 'La general dice que no, y las especializaciones, que sí.',
    },
    { termino: 'plantilla-de-clase', vinculo: 'es-un', explicacion: 'Casi todos lo son.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§21.3.2' },
    { recurso: '08-spec-2026-eel-meta-trans-other', lugar: 'tabla de «Other transformations»' },
  ],
});
