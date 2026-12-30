import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'x86-tso',
  nombre: 'x86-TSO',
  ingles: 'x86-TSO',
  variantes: ['máquina de x86-TSO'],
  necesidad:
    'Los manuales de Intel y AMD contaban el orden de la memoria con frases y ejemplos, y había finales que no se sabía si estaban permitidos. En alguno, el procesador hacía lo que el manual prohibía.',
  definicion:
    'Máquina imaginaria que da los mismos finales que un x86. Cada hilo tiene una cola de escrituras que se vacía por orden, la memoria es una para todos y hay un cerrojo para las instrucciones que llevan `lock`.',
  frontera:
    'Dice qué se puede ver, y no cómo está hecho el procesador, que por dentro tiene cachés y adelanta lecturas. Vale para la memoria corriente. Deja fuera las escrituras no temporales, los accesos que se salen de su línea y la memoria de los aparatos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tso',
      vinculo: 'se-distingue-de',
      explicacion:
        'TSO es el modelo, y lo cumplen también otros procesadores. Esta es la máquina con la que se cuenta el de x86, con sus vallas y su `lock`.',
    },
    {
      termino: 'bufer-de-almacenamiento',
      vinculo: 'presupone',
      explicacion: 'La cola de cada hilo hace el papel del búfer del núcleo.',
    },
  ],
  citas: [{ recurso: 'sewell-2010-x86tso', lugar: '§3.1, pp. 4 y 5' }],
});
