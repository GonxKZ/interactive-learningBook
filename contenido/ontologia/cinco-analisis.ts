import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cinco-analisis',
  nombre: 'cinco análisis de una línea',
  ingles: 'five analyses of a line',
  variantes: ['los cinco análisis', 'cinco análisis'],
  necesidad:
    'Una línea se entiende mal casi siempre porque se contesta a una pregunta con la respuesta de otra. Se ve un `&&`, que es de los tipos, y se da por hecho que algo se mueve, que es de las operaciones.',
  definicion:
    'Las cinco preguntas con las que este libro lee una línea. Qué va con qué, quién es cada nombre, qué tipo tiene cada cosa, qué operación se elige y qué ocurre al ejecutarla.',
  frontera:
    'Son una manera de leer, y no las fases del compilador. Él las mezcla, porque para saber qué va con qué a veces tiene que buscar antes un nombre.',
  falsosAmigos: [
    {
      palabra: 'análisis',
      idioma: 'es',
      aclaracion:
        'El léxico, el sintáctico y el semántico son partes de un compilador. Estos cinco los hace quien lee.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'lectura-en-varias-pasadas',
      vinculo: 'se-distingue-de',
      explicacion:
        'Las pasadas ordenan lo que se mira en una declaración. Estas preguntas valen para cualquier línea.',
    },
    {
      termino: 'arbol-de-sintaxis-abstracta',
      vinculo: 'se-distingue-de',
      explicacion: 'El de Clang enseña las respuestas a las cuatro primeras.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§5.2, párr. 1' }],
});
