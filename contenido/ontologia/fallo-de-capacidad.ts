import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-de-capacidad',
  nombre: 'fallo de capacidad',
  ingles: 'capacity miss',
  variantes: ['fallos de capacidad', 'capacity miss'],
  necesidad:
    'Cuando un programa da vueltas a más datos de los que caben, ni las vías ni cambiar los datos de sitio lo arreglan. Hace falta distinguir ese caso.',
  definicion:
    '[[fallo-de-cache|Fallo de caché]] que no es [[fallo-obligatorio|obligatorio]] y que tendría también una caché totalmente asociativa del mismo tamaño, porque desde el último uso de la línea se han usado más líneas de las que caben.',
  frontera:
    'Depende de la regla de reemplazo que se le suponga a esa caché imaginaria. Hill y Smith usan LRU. Con la mejor regla posible, algunos dejarían de contar como fallos de capacidad.',
  falsosAmigos: [
    {
      palabra: 'caché llena',
      idioma: 'es',
      aclaracion:
        'Una caché en marcha está llena casi siempre, y eso no es malo. El fallo de capacidad aparece cuando el programa vuelve a algo que ya no cupo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-de-cache',
      vinculo: 'es-un',
      explicacion: 'Es una de las tres clases en que los reparten Hill y Smith.',
    },
    {
      termino: 'fallo-de-conflicto',
      vinculo: 'se-distingue-de',
      explicacion:
        'El de conflicto desaparece en una caché del mismo tamaño que deje poner cada línea en cualquier sitio. El de capacidad, no.',
    },
  ],
  citas: [
    {
      recurso: 'hill-smith-1989-cache-associativity',
      lugar: '§V.A, p. 1624',
    },
    {
      recurso: 'mutlu-eth-2022-lec23-caches',
      lugar: 'pp. 135 y 136',
    },
  ],
});
