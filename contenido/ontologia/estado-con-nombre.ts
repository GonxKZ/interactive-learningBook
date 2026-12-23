import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estado-con-nombre',
  nombre: 'estado con nombre',
  ingles: 'named state',
  variantes: ['named state'],
  necesidad:
    'Dos funciones que no se llaman entre sí tienen que compartir una cuenta, y que la segunda se encuentre lo que dejó la primera. Pasarla por argumentos obliga a cambiar todas las funciones que hay entre las dos.',
  definicion:
    'Una variable que recuerda el último valor que le dieron y que puede leer y cambiar cualquier parte del programa que tenga su nombre o una referencia a ella.',
  frontera:
    'Una variable que solo vive dentro de una llamada también cambia, pero no comunica a nadie con nadie. Lo que complica un programa es que varias partes lleguen a la misma, y con hilos el resultado puede depender además de cuál llegue antes.',
  falsosAmigos: [
    {
      palabra: 'estado de un proceso',
      idioma: 'es',
      aclaracion:
        'El que dice si un proceso está listo, en marcha o esperando. Lo lleva el núcleo del sistema operativo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estado',
      vinculo: 'es-un',
      explicacion: 'Es estado al que se llega por un nombre, y no por los argumentos que se van pasando.',
    },
    {
      termino: 'transparencia-referencial',
      vinculo: 'se-distingue-de',
      explicacion:
        'En cuanto una función cambia una variable compartida, su llamada ya no se puede cambiar por su valor.',
    },
    {
      termino: 'funcion-pura',
      vinculo: 'se-distingue-de',
      explicacion: 'Una función pura ni lo lee ni lo cambia.',
    },
  ],
  citas: [
    { recurso: '09-2009-van-roy-programming-paradigms-for-dummies', lugar: 'p. 14, «Named state»' },
    { recurso: '09-2009-van-roy-programming-paradigms-for-dummies', lugar: 'p. 17' },
  ],
});
