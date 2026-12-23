import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variable-de-flujo-de-datos',
  nombre: 'variable de flujo de datos',
  ingles: 'dataflow variable',
  variantes: ['variables de flujo de datos', 'dataflow variables'],
  necesidad:
    'Un hilo calcula un número y otro lo necesita. Si el segundo llega antes, se encuentra lo que hubiera en la variable, y si el primero la cambia dos veces, no se sabe cuál de los dos valores ha leído.',
  definicion:
    'Variable que empieza sin valor, lo recibe una sola vez y detiene a quien intenta leerla hasta que lo tiene.',
  frontera:
    'Con ellas no hay carreras, porque nadie lee antes de tiempo ni ve dos valores distintos. Se puede esperar para siempre, si dos hilos necesitan cada uno el valor que tiene que dar el otro.',
  falsosAmigos: [
    {
      palabra: 'análisis de flujo de datos',
      idioma: 'es',
      aclaracion:
        'Lo hace un compilador, sin ejecutar el programa, para saber qué valores pueden llegar a cada línea.',
    },
    {
      palabra: 'constante',
      idioma: 'es',
      aclaracion:
        'Tampoco cambia, pero tiene su valor desde que existe, así que leerla no hace esperar a nadie.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'unificacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La incógnita de un programa lógico también recibe un solo valor, pero quien la usa antes no se para: sigue con la incógnita a cuestas.',
    },
    {
      termino: 'carrera-de-datos',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que no puede pasar con estas variables.',
    },
  ],
  citas: [{ recurso: '09-2009-van-roy-programming-paradigms-for-dummies', lugar: 'pp. 37 y 38' }],
});
