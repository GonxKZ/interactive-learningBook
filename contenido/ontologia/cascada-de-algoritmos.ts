import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cascada-de-algoritmos',
  nombre: 'cascada de algoritmos',
  ingles: 'algorithm cascading',
  variantes: ['algorithm cascading', 'cascada de algoritmos'],
  necesidad:
    'El algoritmo que menos pasos da suele necesitar tantos hilos como datos, y casi todos se pasan el rato esperando. El secuencial no desperdicia nada y solo usa uno. Hacía falta una manera de quedarse con lo bueno de cada uno.',
  definicion:
    'Resolver un problema con dos algoritmos seguidos. Primero, uno secuencial que cada hilo aplica a su parte sin esperar a nadie. Después, con lo poco que queda, uno paralelo que junta los resultados.',
  frontera:
    'Reparte mejor el trabajo cuando sobran datos para todos. Con tan pocos que a cada hilo le toca uno, es el algoritmo paralelo a secas. Cuántos datos conviene dar a cada hilo se mide, porque depende de lo que cueste esperar en esa máquina.',
  falsosAmigos: [
    {
      palabra: 'cascada',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con el desarrollo «en cascada» de un proyecto ni con las hojas de estilo en cascada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reduccion-paralela',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es una de las maneras de organizar una reducción. Cada hilo suma varios números y el árbol junta los parciales.',
    },
    {
      termino: 'bucle-de-paso-de-rejilla',
      vinculo: 'se-implementa-con',
      explicacion: 'En CUDA, la parte secuencial de cada hilo se escribe con ese bucle.',
    },
  ],
  citas: [{ recurso: '17-2007-harris-reduction-cuda', lugar: 'p. 30 y 31' }],
});
