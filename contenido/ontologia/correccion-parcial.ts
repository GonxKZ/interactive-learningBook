import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'correccion-parcial',
  nombre: 'corrección parcial',
  ingles: 'partial correctness',
  variantes: ['partial correctness', 'corrección total', 'total correctness'],
  necesidad:
    'Se puede demostrar que un bucle nunca da un resultado malo sin saber si llegará a dar alguno. Son dos garantías, se demuestran de maneras distintas y conviene no confundirlas.',
  definicion:
    'Un programa la tiene si, siempre que empieza con la precondición cumplida y acaba, su resultado cumple la postcondición. Si además acaba siempre, la corrección es total.',
  frontera:
    'Un programa que no acaba nunca tiene corrección parcial respecto a cualquier [[especificacion|especificación]], porque jamás da un resultado malo. Hoare señalaba en 1969 otra salvedad. El programa también puede quedarse a medias por un límite de la máquina, como el tamaño de los números o la memoria.',
  falsosAmigos: [
    {
      palabra: 'parcial',
      idioma: 'es',
      aclaracion:
        'No quiere decir «correcto a medias» ni «correcto con casi todas las entradas». Cuando el programa acaba, el resultado es bueno del todo. Lo que falta es saber que acaba.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'especificacion',
      vinculo: 'presupone',
      explicacion: 'Ningún programa es correcto a secas. Lo es respecto a lo que se le pidió.',
    },
    {
      termino: 'invariante',
      vinculo: 'se-distingue-de',
      explicacion:
        'La corrección es lo que se quiere demostrar y el invariante, la herramienta con la que se demuestra en un bucle.',
    },
  ],
  citas: [
    { recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: '§4, p. 579' },
    {
      recurso: 'cornell-cs2112-2021-loop-invariants',
      lugar: '«Using loop invariants to show code is correct»',
    },
  ],
});
