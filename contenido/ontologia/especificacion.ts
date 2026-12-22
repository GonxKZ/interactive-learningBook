import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especificacion',
  nombre: 'especificación',
  ingles: 'specification',
  variantes: ['specification', 'precondición', 'postcondición', 'precondition', 'postcondition'],
  necesidad:
    'Un letrero marca 3 con dos coches dentro. Para poder decir que está mal, y no que «lo hicieron así», alguien tiene que haber escrito antes qué debía marcar.',
  definicion:
    'Lo que se le pide a un cálculo, en dos partes. La precondición dice qué entradas se admiten, y la postcondición, qué resultado es correcto para cada una.',
  frontera:
    'Fuera de la precondición no hay resultado correcto ni incorrecto, porque no se ha prometido nada. Y una especificación también puede estar mal. Un programa que la cumple al pie de la letra hará lo que dice, aunque no fuera lo que querías.',
  falsosAmigos: [
    {
      palabra: 'especificaciones',
      idioma: 'es',
      aclaracion:
        'En la caja de un ordenador son sus características, como la memoria o el peso. Describen un aparato que ya existe. Una especificación dice qué debe cumplir algo, exista o no.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [
    { recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: '§3, p. 577' },
    {
      recurso: 'cornell-cs2112-2021-loop-invariants',
      lugar: '«Binary search via iteration»',
    },
  ],
});
