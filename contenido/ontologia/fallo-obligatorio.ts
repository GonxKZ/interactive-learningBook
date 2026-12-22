import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-obligatorio',
  nombre: 'fallo obligatorio',
  ingles: 'compulsory miss',
  variantes: ['fallos obligatorios', 'compulsory miss', 'cold miss', 'fallo en frío'],
  necesidad:
    'Hay fallos que no se quitan con ninguna caché, por grande que sea. Conviene separarlos para no gastar esfuerzo en ellos.',
  definicion:
    '[[fallo-de-cache|Fallo de caché]] que se produce la primera vez que un programa usa una [[linea-de-cache|línea]]. Fallaría también una caché infinita.',
  frontera:
    '«Obligatorio» supone que nadie trae la línea antes de que se pida y que las líneas miden lo que miden. Con prebúsqueda o con líneas más largas hay menos.',
  falsosAmigos: [
    {
      palabra: 'cold miss',
      idioma: 'en',
      aclaracion:
        'Se usa como sinónimo. A veces incluye también los fallos que siguen a un cambio de proceso, cuando la caché está llena de datos de otro, y esos no son obligatorios en el sentido de Hill y Smith.',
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
      termino: 'fallo-de-capacidad',
      vinculo: 'se-distingue-de',
      explicacion: 'En el de capacidad la línea ya había estado en la caché.',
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
