import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'slab',
  nombre: 'slab',
  ingles: 'slab',
  variantes: ['slab allocator'],
  necesidad:
    'Muchos objetos del núcleo de un sistema operativo llevan cerrojos y contadores que cuesta más preparar que encontrarles sitio. Al liberarlos ya estaban como al principio, y ese trabajo se tiraba.',
  definicion:
    'Una o varias páginas seguidas, divididas en casillas para objetos de un solo tipo, con una ficha que lleva la lista de casillas libres y la cuenta de las que están en uso. Los slabs de un mismo tipo forman una *caché de objetos*, que puede guardar los objetos libres ya construidos.',
  frontera:
    'Una sola casilla en uso retiene todo su slab, así que la memoria a medio llenar no desaparece. Y guardar objetos construidos obliga a quien libera a dejarlos como nuevos, cosa que el asignador no comprueba.',
  falsosAmigos: [
    {
      palabra: 'caché',
      idioma: 'es',
      aclaracion:
        'Bonwick llamó *cachés* a los conjuntos de slabs de un mismo tipo, porque guardan objetos para reutilizarlos. No tienen que ver con las memorias caché del procesador, aunque los colores de los slabs estén pensados para ellas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pool',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los dos reparten casillas iguales. El pool no sabe cuántas hay ocupadas en cada página y por eso no puede entregarlas.',
    },
    {
      termino: 'sistema-buddy',
      vinculo: 'se-implementa-con',
      explicacion:
        'En Linux, las páginas de cada slab salen del asignador de páginas, que es un sistema buddy.',
    },
    {
      termino: 'fragmentacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'El slab la reduce porque agrupa objetos del mismo tamaño, pero deja la de las páginas a medio llenar.',
    },
  ],
  citas: [
    { recurso: '04-paper-1994-bonwick-slab-1994', lugar: '§2.2, §3.2 y §3.4' },
    { recurso: '03-especificacion-2025-kdoc-mm-api', lugar: '«The Slab Cache»' },
  ],
});
