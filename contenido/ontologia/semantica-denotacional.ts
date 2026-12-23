import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semantica-denotacional',
  nombre: 'semántica denotacional',
  ingles: 'denotational semantics',
  variantes: ['semánticas denotacionales', 'semántica matemática'],
  necesidad:
    'Dos programas pueden llegar a lo mismo por caminos distintos. Para saber si se puede cambiar uno por otro hace falta un significado en el que el camino no cuente.',
  definicion:
    'Dar a cada trozo de programa un objeto matemático, que suele ser una función del estado de antes al de después. El de un programa entero se obtiene combinando los de sus partes.',
  frontera:
    'No dice cómo se calcula nada. Los bucles y la recursión dan una ecuación en la que lo que se busca sale a los dos lados, y para resolverla hacen falta puntos fijos.',
  falsosAmigos: [
    {
      palabra: 'función',
      idioma: 'es',
      aclaracion:
        'Es una función de las matemáticas. Con la misma entrada da siempre la misma salida, y no hace nada más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'semantica-operacional',
      vinculo: 'alternativa-a',
      explicacion: 'Cuenta los pasos. Si las dos están bien, llegan a lo mismo.',
    },
  ],
  citas: [
    { recurso: '06-1971-scott-strachey-toward-mathematical-semantics', lugar: 'pág. 1' },
    { recurso: '06-1992-nielson-nielson-semantics-with-applications', lugar: '§1.1, pág. 2' },
  ],
});
