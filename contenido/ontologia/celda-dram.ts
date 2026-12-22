import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'celda-dram',
  nombre: 'celda de DRAM',
  ingles: 'DRAM cell',
  variantes: ['celda de DRAM', 'celdas de DRAM', 'celda 1T1C'],
  necesidad:
    'El precio de un bit depende del trozo de silicio que ocupa. Para entender por qué la memoria principal es grande, barata y lenta hay que mirar la pieza que se repite.',
  definicion:
    'Un transistor y un condensador que guardan un bit. El condensador tiene carga o no la tiene, y el transistor lo une con la línea de bit cuando la línea de palabra de su fila tiene tensión.',
  frontera:
    'Que la carga sea un 1 es una costumbre. En muchos chips, una parte de las celdas guarda el 1 como ausencia de carga. Por fuera no se nota, salvo cuando una celda falla, porque el error va casi siempre hacia el lado sin carga.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dram',
      vinculo: 'parte-de',
      explicacion: 'Es la pieza con la que está hecho el chip.',
    },
    {
      termino: 'celda-sram',
      vinculo: 'alternativa-a',
      explicacion: 'Guarda lo mismo con seis transistores, sin perderlo al leer.',
    },
    {
      termino: 'refresco',
      vinculo: 'presupone',
      explicacion: 'Sin alguien que la repase, la celda olvida su bit.',
    },
  ],
  citas: [
    { recurso: 'drepper-2007-memory', lugar: '§2.1.2 y figura 2.5, p. 5' },
    { recurso: 'kim-mutlu-2014-rowhammer', lugar: '§6.4, p. 9' },
  ],
});
