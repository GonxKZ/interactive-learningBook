import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recoleccion-de-basura',
  nombre: 'recolección de basura',
  ingles: 'garbage collection',
  variantes: [
    'recolector de basura',
    'recolectores de basura',
    'recogida de basura',
    'garbage collection',
    'garbage collector',
    'GC',
  ],
  necesidad:
    'Un programa crea objetos sin parar. Si nadie devuelve los que ya no hacen falta, la memoria se acaba, y quien escribe una función no siempre sabe si alguien sigue usando lo que le han pasado.',
  definicion:
    'Que el propio lenguaje averigüe a qué memoria ya no puede llegar el programa y la vuelva a aprovechar, sin que nadie lo pida.',
  frontera:
    'No sabe qué objetos se van a usar. Sabe cuáles no se pueden encontrar, que son menos. Uno que está guardado y nadie vuelve a mirar se queda.',
  falsosAmigos: [
    {
      palabra: 'basura',
      idioma: 'es',
      aclaracion:
        'Un valor que nadie ha puesto, como el de una variable sin inicializar en C. Aquí es lo contrario, un objeto que estuvo bien y al que ya no se llega.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conteo-de-referencias',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una manera de saber qué sobra, objeto a objeto.',
    },
    {
      termino: 'marcado-y-barrido',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la otra, mirando todo el montón.',
    },
    {
      termino: 'fuga-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'La memoria perdida que un recolector sí recupera es la que ya no está al alcance.',
    },
  ],
  citas: [
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§1 y §2, pp. 1 a 6' },
    { recurso: '06-2021-nystrom-crafting-interpreters-26-garbage-collection', lugar: '§26.1' },
  ],
});
