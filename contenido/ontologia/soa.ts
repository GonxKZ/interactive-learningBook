import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'soa',
  nombre: 'SoA',
  ingles: 'structure of arrays',
  variantes: ['struct de arrays', 'estructura de arrays', 'struct of arrays', 'guardar en columnas'],
  necesidad:
    'Un bucle recorre un millón de objetos y usa dos de sus veinte campos. Con los objetos enteros, los otros dieciocho viajan para nada.',
  definicion:
    'Manera de guardar muchos objetos con un array por campo. El objeto número `i` está repartido entre las posiciones `i` de todos los arrays.',
  frontera:
    'Va bien al recorrer muchos objetos usando pocos campos. Para coger uno solo hay que ir a tantas [[linea-de-cache|líneas]] como campos se usen, y si los arrays miden una potencia de dos grande pueden estorbarse en la caché.',
  falsosAmigos: [
    {
      palabra: 'SOA',
      idioma: 'en',
      aclaracion:
        'En arquitectura de programas es *service-oriented architecture*, repartir un sistema en servicios.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'aos',
      vinculo: 'alternativa-a',
      explicacion: 'Los mismos datos, con cada objeto entero.',
    },
    {
      termino: 'asociatividad-de-cache',
      vinculo: 'presupone',
      explicacion: 'Es la que hace que varias columnas del mismo tamaño se estorben.',
    },
  ],
  citas: [{ recurso: 'slotin-2022-alg-02_aos_soa', lugar: 'Experiment' }],
});
