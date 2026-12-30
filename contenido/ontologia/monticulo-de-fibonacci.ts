import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'monticulo-de-fibonacci',
  nombre: 'montículo de Fibonacci',
  ingles: 'Fibonacci heap',
  variantes: ['montículos de Fibonacci', 'Fibonacci heap', 'Fibonacci heaps'],
  necesidad:
    'Hay algoritmos de grafos que piden bajar claves muchas más veces que sacar el menor. En un montículo binario cada bajada puede tener que subir todos los pisos.',
  definicion:
    'Cola de prioridad hecha de muchos árboles sueltos, con un puntero al menor. Meter es dejar suelto un nodo, y bajar una clave, cortarlo de su padre. El trabajo de juntar los árboles se deja para cuando haya que sacar.',
  frontera:
    'Sacar el menor cuesta como en los demás, y una operación suelta puede tardar mucho. Lo que está acotado es el total. En la práctica casi siempre pierde contra un montículo en un array, porque cada nodo tiene cuatro punteros y está en cualquier parte de la memoria.',
  falsosAmigos: [
    {
      palabra: 'sucesión de Fibonacci',
      idioma: 'es',
      aclaracion:
        'Aparece al contar los nodos que puede llegar a perder un árbol. En el programa no hay ninguna suma de Fibonacci.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cola-de-prioridad',
      vinculo: 'es-un',
      explicacion: 'Hace lo mismo que las demás y además baja claves deprisa.',
    },
    {
      termino: 'analisis-amortizado',
      vinculo: 'presupone',
      explicacion: 'Sin él no se puede decir lo que cuesta.',
    },
    { termino: 'decrease-key', vinculo: 'presupone', explicacion: 'Es la operación para la que se inventó.' },
  ],
  citas: [
    { recurso: 'stanford-cs166-2014-fib', lugar: 'pp. 59 y 66 a 72' },
    { recurso: 'morin-ods-2015', lugar: 'p. 222' },
  ],
});
