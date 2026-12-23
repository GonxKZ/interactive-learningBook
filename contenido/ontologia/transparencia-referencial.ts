import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transparencia-referencial',
  nombre: 'transparencia referencial',
  ingles: 'referential transparency',
  variantes: ['transparente referencialmente', 'referentially transparent'],
  necesidad:
    'En una fórmula puedes cambiar 3 × 3 por 9 sin mirar el resto de la página. En un programa a veces se puede y a veces no, y para calcular una sola vez, cambiar el orden o repartir el trabajo hay que saber cuándo.',
  definicion:
    'Propiedad de una expresión que se puede cambiar por su valor en cualquier sitio donde aparezca sin que el programa haga otra cosa.',
  frontera:
    'Es de la expresión en su programa, así que basta con cambiar una función a la que llama para que la pierda sin que se note al leerla. Y no cuenta lo que tarda: cambiar la llamada por el valor ahorra tiempo, y eso no se considera hacer otra cosa.',
  falsosAmigos: [
    {
      palabra: 'paso por referencia',
      idioma: 'es',
      aclaracion: 'Habla de cómo recibe una función sus argumentos. Se parecen en el nombre y en nada más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-pura',
      vinculo: 'presupone',
      explicacion:
        'Una llamada se puede cambiar por su valor si la función es pura y sus argumentos no tienen efectos.',
    },
  ],
  citas: [
    { recurso: '09-1989-hughes-why-functional-programming-matters', lugar: 'p. 2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.13.8.3' },
  ],
});
