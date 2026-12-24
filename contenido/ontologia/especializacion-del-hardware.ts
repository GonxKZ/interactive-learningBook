import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especializacion-del-hardware',
  nombre: 'especialización del hardware',
  ingles: 'hardware specialization',
  variantes: ['hardware especializado', 'hardware specialization', 'fixed-function hardware'],
  necesidad:
    'Un núcleo que vale para todo gasta mucha energía en averiguar qué le toca hacer. Si hay un trabajo que se repite sin parar, ese gasto se puede quitar.',
  definicion:
    'Poner en el chip unidades que solo saben hacer un trabajo, o una familia de trabajos parecidos, para que cada operación cueste menos tiempo y menos energía.',
  frontera:
    'Lo que se gana solo se nota en la parte del programa que usa esa unidad. Y lo que no encaja en ella se queda como estaba, o hay que cambiar el programa hasta que encaje.',
  falsosAmigos: [
    {
      palabra: 'especialización',
      idioma: 'es',
      aclaracion:
        'En las plantillas de C++ es dar otra versión del código para un tipo concreto, y en CPython, cambiar una instrucción por otra que solo vale para los tipos que se han visto. La idea se parece, pero ahí lo que cambia es el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'computacion-orientada-a-caudal',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una GPU renuncia a acabar pronto cada trabajo y sigue sirviendo para trabajos muy distintos.',
    },
    {
      termino: 'computacion-heterogenea',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa es usar juntas varias clases de procesador. Esta es hacer una de esas clases.',
    },
    {
      termino: 'tensor-core',
      vinculo: 'se-implementa-con',
      explicacion: 'Solo multiplica matrices pequeñas y suma lo que sale.',
    },
  ],
  citas: [
    { recurso: '17-2023-cmu-15418-lec20-heterogeneity', lugar: 'PDF p. 28 y p. 52' },
    { recurso: '17-2025-stanford-cs149-syllabus', lugar: 'clase del 23 de octubre' },
  ],
});
