import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'alcanzabilidad',
  nombre: 'alcanzabilidad',
  ingles: 'reachability',
  variantes: [
    'alcanzable',
    'alcanzables',
    'inalcanzable',
    'inalcanzables',
    'reachable',
    'reachability',
    'unreachable',
  ],
  necesidad:
    'Lo que interesa es qué objetos se van a usar, y eso depende de lo que el programa haga después. Hace falta otra pregunta que se pueda contestar mirando la memoria.',
  definicion: 'Un objeto es alcanzable si hay un camino de referencias que lleva hasta él desde una raíz.',
  frontera:
    'Lo que no es alcanzable no se puede usar nunca más. Al revés no vale, porque un objeto alcanzable puede no volver a usarse.',
  falsosAmigos: [
    {
      palabra: 'vivo',
      idioma: 'es',
      aclaracion:
        'Muchos textos llaman vivo a lo alcanzable. En un compilador, una variable viva es la que se va a leer, que es más estricto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'conjunto-raiz', vinculo: 'presupone', explicacion: 'Es de donde salen los caminos.' },
    { termino: 'recoleccion-de-basura', vinculo: 'parte-de', explicacion: 'Es lo que decide qué se queda.' },
  ],
  citas: [
    { recurso: '06-2021-nystrom-crafting-interpreters-26-garbage-collection', lugar: '§26.1' },
    { recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc', lugar: 'EWD520-1' },
  ],
});
