import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cauce-grafico',
  nombre: 'cauce gráfico',
  ingles: 'graphics pipeline',
  variantes: ['graphics pipeline', 'pipeline gráfico'],
  necesidad:
    'Hay tres vértices en la memoria y hacen falta los colores de los píxeles que tapan, y eso para un millón de triángulos en unos milisegundos.',
  definicion:
    'La cadena de etapas por la que pasa cada triángulo en una GPU, desde los bytes de sus vértices hasta los píxeles. Cada etapa recibe lo que deja la anterior, y todas trabajan a la vez con triángulos distintos.',
  frontera:
    'Unas etapas son circuitos que solo se configuran y otras ejecutan un programa propio. El orden en el que están no se puede cambiar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'segmentacion-de-instrucciones',
      vinculo: 'se-distingue-de',
      explicacion:
        'La misma idea aplicada a otra cosa. Allí avanzan instrucciones, y aquí, vértices y píxeles.',
    },
    {
      termino: 'sombreador',
      vinculo: 'se-implementa-con',
      explicacion: 'Son los programas de las etapas que se pueden programar.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 5, p. 26' },
    { recurso: '15_lib_2004_nvidia_gpugems1_ch28_graphics_pipeline_performance', lugar: '§ 28.1.1' },
  ],
});
