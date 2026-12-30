import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rejilla',
  nombre: 'rejilla',
  ingles: 'grid',
  variantes: ['grid', 'rejilla de bloques'],
  necesidad:
    'Hay que decir cuánto trabajo es en total sin saber cuántos bloques caben a la vez en la tarjeta.',
  definicion:
    'Todos los bloques de un lanzamiento. Se numeran en una, dos o tres dimensiones, y se pueden ejecutar en cualquier orden, a la vez o por turnos.',
  frontera:
    'El número de bloques es de quien lanza. Cuántos se ejecutan a la vez depende de la tarjeta y de lo que pida cada uno.',
  falsosAmigos: [
    {
      palabra: 'rejilla',
      idioma: 'es',
      aclaracion:
        'La de una simulación es la malla de casillas del problema. Pueden tener formas distintas, y muchas veces a un bloque le tocan varias casillas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloque-de-hilos',
      vinculo: 'se-distingue-de',
      explicacion: 'Los hilos de un bloque cooperan. Los bloques de una rejilla no se conocen.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.2.2.1' }],
});
