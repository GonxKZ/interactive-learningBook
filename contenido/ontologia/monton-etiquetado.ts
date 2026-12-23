import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'monton-etiquetado',
  nombre: 'montón etiquetado',
  ingles: 'tagged heap',
  variantes: ['montones etiquetados', 'tagged heap'],
  necesidad:
    'Con varios fotogramas a medias, cada dato temporal muere en un momento distinto, y llevar la cuenta uno por uno es fácil de hacer mal.',
  definicion:
    'Asignador que reparte bloques grandes, todos del mismo tamaño, y apunta en cada uno una etiqueta. Se devuelven todos los que tengan la misma etiqueta de una vez.',
  frontera: 'No puede devolver un objeto suelto. Lo que vive más que su etiqueta tiene que ir a otro sitio.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arena',
      vinculo: 'alternativa-a',
      explicacion:
        'Una arena se vacía entera y tiene un tamaño fijo. Aquí varias arenas comparten los mismos bloques y cada una crece según le haga falta.',
    },
    {
      termino: 'pagina-enorme',
      vinculo: 'presupone',
      explicacion:
        'El bloque se elige del tamaño de una página grande para que ocupe una sola entrada de la TLB.',
    },
  ],
  citas: [{ recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'pp. 75–92' }],
});
