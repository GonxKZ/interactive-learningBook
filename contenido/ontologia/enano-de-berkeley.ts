import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enano-de-berkeley',
  nombre: 'enano de Berkeley',
  ingles: 'dwarf',
  variantes: ['enanos de Berkeley', 'Berkeley dwarf', 'Berkeley dwarfs'],
  necesidad:
    'Para saber si una máquina paralela es buena hay que probarla con algo, y los programas que ya existen están escritos para las máquinas de antes. Hace falta hablar de lo que se calcula sin hablar de un programa.',
  definicion:
    'Clase de cálculos que se parecen en lo que calculan y en cómo mueven los datos. En la lista de 2006 hay trece, y se numeran del 1 al 13.',
  frontera:
    'Un programa de verdad suele llevar varios, y cómo se juntan importa tanto como cuáles son. La lista se hizo mirando los programas de 2006, y quienes la escribieron ya contaban con que creciera.',
  falsosAmigos: [
    {
      palabra: 'DWARF',
      idioma: 'en',
      aclaracion: 'En mayúsculas es el formato en que el compilador guarda la información para depurar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reduccion-paralela',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una forma de juntar resultados, y la usan varios enanos.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2006_asanovic_keutzer_patterson_view_from_berkeley_parallel_patterns',
      lugar: 'p. 1 y 7 a 16 (PDF 3 y 9 a 18)',
    },
  ],
});
