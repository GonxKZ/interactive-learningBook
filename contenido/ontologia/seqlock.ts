import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'seqlock',
  nombre: 'seqlock',
  ingles: 'sequence lock',
  variantes: ['seqlocks', 'sequence lock', 'sequence locks'],
  necesidad:
    'Un hilo cambia la hora mil veces por segundo y cientos la leen. Cada lectora que apunta que ha entrado se lleva la línea de caché de las demás, y son ellas las que se estorban.',
  definicion:
    'Manera de leer unos datos sin escribir nada. Un número sube antes y después de cada cambio, y quien lee lo mira antes y después de copiar. Si ha cambiado, o si es impar, tira la copia y repite.',
  frontera:
    'Escribe un solo [[hilo|hilo]] a la vez. Lo que se copia puede estar a medias hasta que se comprueba, así que no se puede seguir un puntero que venga ahí dentro.',
  falsosAmigos: [
    {
      palabra: 'secuencia',
      idioma: 'es',
      aclaracion:
        'El número no ordena a los que esperan, como el de un cerrojo de tiquetes. Solo dice si ha habido un cambio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cerrojo-de-lectores-y-escritores',
      vinculo: 'alternativa-a',
      explicacion: 'Con él, quien lee deja fuera a quien escribe. Aquí no.',
    },
    {
      termino: 'coherencia-de-cache',
      vinculo: 'presupone',
      explicacion: 'Lo que ahorra son viajes de una línea entre los núcleos que leen.',
    },
  ],
  citas: [{ recurso: 'mckenney-2026-perfbook', lugar: '§9.4, p. 155 del PDF' }],
});
