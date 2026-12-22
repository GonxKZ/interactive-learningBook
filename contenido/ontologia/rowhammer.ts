import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rowhammer',
  nombre: 'RowHammer',
  ingles: 'RowHammer',
  variantes: ['Rowhammer', 'row hammer'],
  necesidad:
    'Un programa puede cambiar bits que no son suyos sin escribir en ellos y sin saltarse ningún permiso. Los nombres que había, error de memoria o fallo de seguridad, no decían cómo.',
  definicion:
    'Fallo de la [[dram|DRAM]] por el que abrir y cerrar muchas veces una fila descarga celdas de las filas vecinas y cambia sus bits antes de que llegue el [[refresco]].',
  frontera:
    'La culpa es de abrir la fila. Leer muchas veces de una fila que ya está abierta no molesta a nadie, y escribir golpea igual que leer. Tampoco es cualquier celda: solo algunas pierden tanto, y suelen ser siempre las mismas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'refresco',
      vinculo: 'presupone',
      explicacion:
        'El fallo aparece si los golpes que caben entre dos refrescos bastan para vaciar la celda.',
    },
    {
      termino: 'ecc',
      vinculo: 'se-distingue-de',
      explicacion:
        'El código corrector arregla un bit cambiado por palabra. RowHammer puede cambiar dos, tres o cuatro en la misma.',
    },
    {
      termino: 'banco-de-memoria',
      vinculo: 'presupone',
      explicacion: 'Para golpear hacen falta dos filas del mismo banco, que se cierren la una a la otra.',
    },
  ],
  citas: [
    { recurso: 'kim-mutlu-2014-rowhammer', lugar: '§3, §4 y §6.3, pp. 3-4 y 8-9' },
    { recurso: 'mutlu-kim-2020-rowhammer-retrospective', lugar: '§II y §III, pp. 1556-1559' },
  ],
});
