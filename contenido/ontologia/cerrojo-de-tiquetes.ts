import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cerrojo-de-tiquetes',
  nombre: 'cerrojo de tiquetes',
  ingles: 'ticket lock',
  variantes: ['cerrojos de tiquetes', 'ticket lock', 'ticket locks'],
  necesidad:
    'Con un cerrojo que se queda el primero que llega a verlo libre, un hilo puede pedirlo mil veces y perderlo mil veces. Hace falta que se respete el orden en que se pidió.',
  definicion:
    '[[cerrojo-giratorio|Cerrojo giratorio]] con dos contadores. Quien llega coge un número sumando uno al primero y espera a que el segundo valga lo mismo. Quien sale suma uno al segundo.',
  frontera:
    'Todos los que esperan miran la misma variable, así que cada salida les quita la línea a todos. Y si el sistema para al que tiene el número siguiente, los de detrás no pueden pasar aunque el cerrojo esté libre.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cerrojo-giratorio',
      vinculo: 'es-un',
      explicacion: 'Espera preguntando, y lo que añade es el orden.',
    },
    {
      termino: 'espera-acotada',
      vinculo: 'presupone',
      explicacion: 'La cumple. Delante de cada uno pasan solo los que tenían número antes.',
    },
    {
      termino: 'algoritmo-de-la-panaderia',
      vinculo: 'se-distingue-de',
      explicacion:
        'La panadería reparte números solo con lecturas y escrituras. Aquí los da una suma indivisible.',
    },
    {
      termino: 'cerrojo-mcs',
      vinculo: 'alternativa-a',
      explicacion: 'Respeta el mismo orden sin que todos miren la misma variable.',
    },
  ],
  citas: [
    { recurso: 'mellor-crummey-scott-1991-mcs', lugar: '§2.2, p. 6 y 7 del PDF' },
    { recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.11, p. 13 y 14' },
  ],
});
