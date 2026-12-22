import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-de-cache',
  nombre: 'fallo de caché',
  ingles: 'cache miss',
  variantes: ['cache miss', 'fallos de caché', 'fallo de la caché'],
  necesidad:
    'El tiempo de un programa que usa mucha memoria depende sobre todo de cuántas veces no encuentra lo que busca. Para contarlas hay que darles nombre.',
  definicion:
    'Acceso a una dirección cuya [[linea-de-cache|línea]] no está en la caché en ese momento, de modo que hay que pedirla a la memoria que haya detrás.',
  frontera:
    'Fallar en una caché no es ir a la memoria principal, porque detrás puede haber otra caché que sí la tenga. Un fallo tampoco cuesta siempre lo mismo. El núcleo puede adelantar trabajo mientras espera, y varios fallos pueden estar en camino a la vez.',
  falsosAmigos: [
    {
      palabra: 'fallo',
      idioma: 'es',
      aclaracion: 'No es un error. El programa hace lo que tiene que hacer y solo tarda más.',
    },
    {
      palabra: 'fallo de página',
      idioma: 'es',
      aclaracion:
        'También es no encontrar algo, pero lo que falta es la traducción de una dirección. Lo atiende el sistema operativo y cuesta miles de ciclos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'presupone',
      explicacion:
        'Solo se puede fallar en una caché concreta. El mismo acceso puede fallar en la primera y acertar en la segunda.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Lo que falta, y lo que se trae, es una línea entera.',
    },
  ],
  citas: [
    {
      recurso: 'cmu-15213-2015-11-memory-hierarchy',
      lugar: 'p. 55',
    },
    {
      recurso: 'cmu-15213-2015-12-cache-memories',
      lugar: 'pp. 18 y 19',
    },
  ],
});
