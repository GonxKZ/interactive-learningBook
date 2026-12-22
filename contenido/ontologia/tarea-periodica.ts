import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tarea-periodica',
  nombre: 'tarea periódica',
  ingles: 'periodic task',
  variantes: ['tareas periódicas', 'periodic tasks'],
  necesidad:
    'Leer un sensor cada 7 ms o mover un motor cada 5 son trabajos que no se acaban nunca. Para echar cuentas con ellos hay que poder describirlos con pocos números.',
  definicion:
    'Tarea que recibe un trabajo nuevo cada cierto tiempo fijo. Se describe con su tiempo de cómputo C, que es lo que necesita del procesador cada vez en el peor caso, su periodo T, que es lo que pasa entre un trabajo y el siguiente, y su plazo D.',
  frontera:
    'Muchas tareas no son así. Una que atiende un botón no tiene periodo. Para meterla en la cuenta se toma lo menos que puede pasar entre dos pulsaciones, y se la trata como si llegara siempre a ese ritmo. El resultado sigue siendo seguro, aunque le reserva un procesador que casi nunca usa.',
  falsosAmigos: [
    {
      palabra: 'cron job',
      idioma: 'en',
      aclaracion:
        'También se repite, pero `cron` solo promete lanzarlo más o menos a su hora. No hay ningún plazo para acabar ni nadie que compruebe si cabe.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'plazo',
      vinculo: 'presupone',
      explicacion: 'Si no se dice otra cosa, el de cada trabajo es el momento en que llega el siguiente.',
    },
    {
      termino: 'wcet',
      vinculo: 'presupone',
      explicacion: 'El número que se pone en C es una cota de lo que tarda en el peor caso.',
    },
    {
      termino: 'utilizacion-del-procesador',
      vinculo: 'se-distingue-de',
      explicacion:
        'La utilización es solo el cociente C/T. Dos tareas con el mismo cociente pueden portarse de forma muy distinta: 1 ms cada 5 deja huecos que 20 ms cada 100 no deja.',
    },
  ],
  citas: [{ recurso: 'liu-layland-1973-hard-real-time', lugar: '§3, p. 48 de la revista (3 del PDF)' }],
});
