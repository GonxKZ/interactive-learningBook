import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'capacidad-de-cheri',
  nombre: 'Capacidad de CHERI',
  ingles: 'CHERI capability',
  variantes: ['capacidad', 'capacidades', 'capacidades de CHERI', 'capability'],
  necesidad:
    'Un puntero corriente es un número. Cualquier parte del programa puede fabricar uno, a propósito o por un error, y con él llegar a toda la memoria del proceso.',
  definicion:
    'Puntero que lleva, además de la dirección, entre qué límites vale y qué permite hacer. Un bit aparte, que los datos no pueden cambiar, dice si es de verdad una capacidad. El procesador lo comprueba todo en cada acceso.',
  frontera:
    'Dice qué bytes se pueden tocar y no de quién son ahora. Para que deje de valer al liberar el bloque hace falta buscarla y anularla. Tampoco separa los miembros de una `struct` si no se pide.',
  falsosAmigos: [
    {
      palabra: 'capabilities',
      idioma: 'en',
      aclaracion:
        'En Linux, las *capabilities* son los permisos de administrador partidos en trozos, que se dan a un proceso entero.',
    },
    {
      palabra: 'capacidad de un vector',
      idioma: 'es',
      aclaracion: 'Es cuántos elementos caben en un vector sin pedir más memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'etiquetado-de-memoria',
      vinculo: 'alternativa-a',
      explicacion:
        'Compara un número de cuatro bits que se puede acertar por casualidad. Aquí los límites están en el puntero y no hay azar.',
    },
    {
      termino: 'desbordamiento-de-bufer',
      vinculo: 'presupone',
      explicacion: 'El acceso que se sale de los límites falla antes de leer o escribir.',
    },
  ],
  citas: [{ recurso: '04-paper-2019-watson-cheri-intro-2019', lugar: 'págs. 8 y 9' }],
});
