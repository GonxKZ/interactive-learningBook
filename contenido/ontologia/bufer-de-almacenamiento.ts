import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bufer-de-almacenamiento',
  nombre: 'búfer de almacenamiento',
  ingles: 'store buffer',
  variantes: ['store buffer', 'write buffer', 'store queue', 'cola de escrituras', 'búfer de escritura'],
  necesidad:
    'Para escribir en la caché hace falta tener la línea con permiso, y conseguirla puede tardar decenas de nanosegundos. El núcleo no necesita nada de vuelta, así que pararlo ese rato era perder el tiempo.',
  definicion:
    'Cola que hay entre cada núcleo y su caché, donde las escrituras ya ejecutadas esperan a poder hacerse. El núcleo que las hizo las lee de ahí. Los demás no pueden verlas hasta que salen.',
  frontera:
    'No es una caché: guarda operaciones pendientes, no copias de la memoria, y a los protocolos de coherencia no les llega nada de lo que contiene. En x86 se vacía por orden. En otras máquinas puede no hacerlo.',
  falsosAmigos: [
    {
      palabra: 'almacenamiento',
      idioma: 'es',
      aclaracion:
        'Aquí es la acción de escribir en memoria, *store*. No tiene que ver con el disco ni con la duración de almacenamiento de una variable.',
    },
    {
      palabra: 'búfer',
      idioma: 'es',
      aclaracion:
        'El búfer de un archivo es memoria corriente que el programa reserva para juntar escrituras. Este es una pieza del núcleo, y ningún programa puede leerlo ni saber qué tiene.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coherencia-de-cache',
      vinculo: 'se-distingue-de',
      explicacion: 'La coherencia empieza cuando la escritura sale de aquí y llega a la caché.',
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§4.1, pp. 39-40' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.3.5' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.12, p. 39' },
  ],
});
