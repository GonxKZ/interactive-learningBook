import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'palabra-ram',
  nombre: 'palabra-RAM',
  ingles: 'word RAM',
  variantes: ['word RAM', 'modelo de palabra-RAM'],
  necesidad:
    'Si en una celda de memoria cupiera cualquier número, sumar dos de un millón de cifras costaría lo mismo que sumar 2 y 3. Las cuentas hechas así prometen cosas que ningún ordenador cumple.',
  definicion:
    '[[modelo-de-coste]] con una memoria de celdas numeradas en el que cada celda guarda un número de `w` cifras binarias. Leer o escribir una celda y hacer una operación con dos números que caben en ella cuesta un paso.',
  frontera:
    'No dice nada de lo lejos que está cada celda. Todas cuestan lo mismo, y en eso no se parece a un ordenador con cachés.',
  falsosAmigos: [
    {
      palabra: 'memoria RAM',
      idioma: 'es',
      aclaracion:
        'Las siglas son las mismas y lo que nombran no. La memoria RAM es una pieza del ordenador. En el modelo, RAM es *random-access machine*, una máquina imaginaria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'modelo-de-coste',
      vinculo: 'es-un',
      explicacion: 'Dice qué operaciones hay y que cada una cuesta uno.',
    },
    {
      termino: 'modelo-de-memoria-externa',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno cuenta instrucciones y el otro, viajes a la memoria lejana.',
    },
  ],
  citas: [
    {
      recurso: 'erickson-algorithms-2019',
      lugar: 'p. 384, nota 6',
    },
    {
      recurso: 'mit-6851-lec7',
      lugar: 'p. 1',
    },
  ],
});
