import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'directorio-de-coherencia',
  nombre: 'directorio de coherencia',
  ingles: 'coherence directory',
  variantes: ['coherence directory', 'directory protocol', 'protocolo de directorio'],
  necesidad:
    'Con muchos núcleos, anunciar cada petición a todos llena la red y obliga a cada caché a buscar líneas que casi nunca tiene. Para avisar solo a quien le toca hay que tener apuntado quién tiene qué.',
  definicion:
    'Registro que dice, para cada línea que está en alguna caché, en qué estado está y qué núcleos la tienen. Las peticiones van a él, y él contesta o las reenvía a los núcleos que hace falta.',
  frontera:
    'No es una pieza única ni ocupa siempre lo que dice la cuenta de un bit por núcleo. Se puede repartir por el chip, se puede guardar como una copia de las etiquetas de las cachés y se puede apuntar por grupos de núcleos para gastar menos bits.',
  falsosAmigos: [
    {
      palabra: 'directorio',
      idioma: 'es',
      aclaracion:
        'En un sistema de archivos es una lista de nombres con el archivo que le corresponde a cada uno. No tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coherencia-de-cache',
      vinculo: 'presupone',
      explicacion: 'Es una manera de cumplir lo que promete la coherencia.',
    },
    {
      termino: 'protocolo-de-espionaje',
      vinculo: 'alternativa-a',
      explicacion: 'Con espionaje no hay registro: cada caché oye todas las peticiones y mira si le tocan.',
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§8.1, pp. 151-153, y figura 8.2' },
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§8.6.2, pp. 174-176' },
  ],
});
