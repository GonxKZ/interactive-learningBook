import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'alcance-de-la-tlb',
  nombre: 'alcance de la TLB',
  ingles: 'TLB reach',
  variantes: ['alcance de la TLB', 'alcance de una TLB', 'TLB reach', 'TLB coverage'],
  necesidad:
    'El número de entradas de una TLB no dice por sí solo si a un programa le va a bastar. Hay que saber cuánta memoria cubren.',
  definicion:
    'Cantidad de memoria que un programa puede usar sin que le falte ninguna traducción en la [[tlb|TLB]]. Es el número de entradas por el tamaño de [[pagina|página]].',
  frontera:
    'Es un máximo. Se cumple si todas las entradas son para ese programa y si usa bien cada página. Un programa que toca un byte de cada página agota las mismas entradas que uno que las lee enteras.',
  falsosAmigos: [
    {
      palabra: 'tamaño de la TLB',
      idioma: 'es',
      aclaracion:
        'El tamaño es el número de entradas y no cambia. El alcance depende además del tamaño de página, y con páginas de 2 MiB es 512 veces mayor con las mismas entradas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tlb',
      vinculo: 'presupone',
      explicacion: 'Es una propiedad suya, la más útil para saber si a un programa le va a bastar.',
    },
    {
      termino: 'conjunto-de-trabajo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El conjunto de trabajo son las páginas que un programa usa durante un rato, y depende del programa. El alcance es lo que la TLB puede cubrir, y depende de la máquina. Cuando el primero es mayor, faltan traducciones.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-19-vm-tlbs', lugar: '§19.8' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.7' },
  ],
});
