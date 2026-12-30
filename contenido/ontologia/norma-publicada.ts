import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'norma-publicada',
  nombre: 'norma publicada',
  ingles: 'published standard',
  variantes: ['norma ISO', 'international standard'],
  necesidad:
    'Dos compiladores tratan de forma distinta el mismo programa y hay que decidir cuál se equivoca. Hace falta un texto que no cambie mientras se discute y que no haya escrito ninguno de los dos.',
  definicion:
    'Documento que un organismo de normalización ha aprobado por votación y ha publicado con número y año. Cada edición de C es una. La última es ISO/IEC 9899:2024.',
  frontera:
    'Publicarla no cambia ningún compilador. Quien hace uno decide si la sigue y cuándo, y puede tardar años en llegar a todo lo que dice.',
  falsosAmigos: [
    {
      palabra: 'estándar',
      idioma: 'es',
      aclaracion:
        'En la calle quiere decir «lo corriente». En «C estándar» quiere decir lo que está en la norma, lo use mucha gente o casi nadie.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'borrador-de-trabajo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El borrador puede cambiar en la próxima reunión. La norma publicada se queda como está, y sus errores se corrigen con otro documento o en la edición siguiente.',
    },
    {
      termino: 'comite-wg14',
      vinculo: 'presupone',
      explicacion: 'La de C la prepara ese grupo de trabajo, y la aprueban los países que votan.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg14-projects', lugar: '«Revision of the C standard»' },
    { recurso: '04-especificacion-2011-wg14-c11-n1570', lugar: 'prólogo, párr. 3' },
  ],
});
