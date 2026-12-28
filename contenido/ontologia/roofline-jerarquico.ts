import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'roofline-jerarquico',
  nombre: 'Roofline jerárquico',
  ingles: 'hierarchical Roofline',
  variantes: ['hierarchical Roofline', 'gráfico de techos jerárquico'],
  necesidad:
    'Con un solo techo para la memoria, un kernel que aprovecha las cachés sale por encima de él, y el gráfico no dice cuál de ellas le ha ayudado.',
  definicion:
    'Un gráfico de techos con una línea inclinada para cada nivel de memoria. Cada kernel tiene un punto por nivel, con las operaciones que hace por cada byte que sale de ahí.',
  frontera:
    'Los puntos de un kernel están todos a la misma altura, porque su velocidad es una. Lo que cambia de un nivel a otro es a qué distancia quedan de su línea.',
  falsosAmigos: [
    {
      palabra: 'ceiling',
      idioma: 'en',
      aclaracion:
        'En el artículo de 2008 los *ceilings* son líneas por debajo del tejado, una por cada optimización que falta. Aquí las líneas de más son de otras memorias.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Entre dos niveles viajan líneas o trozos de línea, y esos son los bytes que se cuentan.',
    },
    {
      termino: 'bytes-en-vuelo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El gráfico da el máximo de cada nivel. Los bytes en vuelo dicen si se está pidiendo bastante para llegar a él.',
    },
  ],
  citas: [
    { recurso: '17-2020-yang-hierarchical-roofline-gpus-nersc', lugar: '§I' },
    { recurso: '17-2026-nvidia-nsight-compute-guide', lugar: '§Rooflines' },
  ],
});
