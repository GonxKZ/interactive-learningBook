import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ley-universal-de-escalabilidad',
  nombre: 'ley universal de escalabilidad',
  ingles: 'universal scalability law',
  variantes: ['universal scalability law', 'USL'],
  necesidad:
    'Hay programas que con ocho hilos rinden menos que con cuatro. La ley de Amdahl no lo puede contar, porque en ella un procesador más nunca estorba.',
  definicion:
    'Una fórmula con dos números que da cuánto rinde un sistema con más hilos. Uno cuenta lo que se espera por turno, y el otro, lo que cuesta que los hilos se pongan de acuerdo por parejas. El segundo hace que el rendimiento tenga un máximo y luego baje.',
  frontera:
    'Los dos números se sacan de medidas y valen para ese programa en esa máquina. La fórmula dice cuántos hilos son demasiados, y no por qué cuestan tanto.',
  falsosAmigos: [
    {
      palabra: 'universal',
      idioma: 'en',
      aclaracion:
        'Su autor la llama así porque sirve para programas y máquinas de muchas clases. No quiere decir que cualquier curva medida encaje en ella.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ley-de-amdahl',
      vinculo: 'se-distingue-de',
      explicacion: 'La de Amdahl solo tiene el primero de los dos números, y nunca baja.',
    },
    {
      termino: 'coherencia-de-cache',
      vinculo: 'presupone',
      explicacion:
        'Entre núcleos, ponerse de acuerdo es sobre todo pasarse las líneas de caché que varios escriben.',
    },
  ],
  citas: [{ recurso: 'gunther-2008-usl', lugar: '§2.3, p. 3, y tabla 1, p. 4' }],
});
