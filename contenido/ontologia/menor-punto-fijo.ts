import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'menor-punto-fijo',
  nombre: 'menor punto fijo',
  ingles: 'least fixed point',
  variantes: ['menores puntos fijos', 'mínimo punto fijo'],
  necesidad:
    'En un bucle, lo que se sabe de un bloque depende de lo que se sepa de otro que depende de él. Las ecuaciones pueden cumplirse de varias maneras, y solo una es la más precisa.',
  definicion:
    'De todos los valores que una función deja como están, el que queda por debajo de los demás. En un análisis es la solución que no afirma nada sin un motivo.',
  frontera:
    'No siempre existe. Si la función es monótona y el [[reticulo]] tiene altura finita, existe y se llega a él aplicándola una y otra vez desde el elemento más bajo.',
  falsosAmigos: [
    {
      palabra: 'punto fijo',
      idioma: 'es',
      aclaracion:
        'La aritmética de punto fijo es otra cosa. Es guardar decimales en un entero, con la coma siempre en el mismo sitio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reticulo',
      vinculo: 'presupone',
      explicacion: 'Para decir cuál es el menor hace falta un orden.',
    },
  ],
  citas: [{ recurso: '06-2026-moller-schwartzbach-static-program-analysis', lugar: '§4.4, págs. 46 a 48' }],
});
