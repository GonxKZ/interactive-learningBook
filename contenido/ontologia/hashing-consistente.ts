import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hashing-consistente',
  nombre: 'hashing consistente',
  ingles: 'consistent hashing',
  variantes: ['hash consistente', 'anillo de hashing', 'consistent hashing'],
  necesidad:
    'Se añade una máquina y, con el resto de dividir, casi todos los datos tienen que cambiar de sitio.',
  definicion:
    'Reparto que coloca las máquinas y las claves en un mismo círculo con funciones hash, y da cada clave a la primera máquina que hay hacia delante. Al entrar una máquina solo se mueven claves hacia ella.',
  frontera:
    'Dice de quién es cada clave. De copiar los datos, de que las copias coincidan y de saber qué máquinas siguen vivas se tienen que encargar otros.',
  falsosAmigos: [
    {
      palabra: 'consistent',
      idioma: 'en',
      aclaracion:
        'No tiene que ver con que las copias de un dato coincidan. Aquí quiere decir que el reparto cambia poco cuando cambian las máquinas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-hash',
      vinculo: 'presupone',
      explicacion: 'Las posiciones del círculo salen de una.',
    },
    {
      termino: 'nodo-virtual',
      vinculo: 'se-implementa-con',
      explicacion: 'Con un solo punto por máquina el reparto sale muy desigual.',
    },
  ],
  citas: [
    { recurso: '16_pap_1997_karger_consistent_hashing_random_trees_stoc', lugar: '§4, pp. 5-7' },
    { recurso: '16_pap_2001_stoica_morris_karger_chord_sigcomm', lugar: '§4.2, pp. 3-4' },
  ],
});
