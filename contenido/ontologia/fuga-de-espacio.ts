import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fuga-de-espacio',
  nombre: 'fuga de espacio',
  ingles: 'space leak',
  variantes: ['fugas de espacio', 'space leak', 'space leaks'],
  necesidad:
    'Un programa perezoso da el resultado correcto y ocupa mil veces más memoria de lo que parece necesitar. No se ha perdido nada: todo lo guardado se sigue pudiendo usar.',
  definicion:
    'Memoria de más que ocupa un programa perezoso por lo que guarda para luego, sean cuentas sin hacer o resultados que quizá se vuelvan a pedir.',
  frontera:
    'El recolector no puede hacer nada, porque todo lo guardado se puede llegar a usar. Las cuentas sin hacer se arreglan forzándolas antes. Los resultados guardados, escribiendo el programa de una manera menos perezosa.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fuga-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí se retiene algo que ya no va a usar nadie. Aquí todo se puede usar todavía.',
    },
    {
      termino: 'thunk',
      vinculo: 'presupone',
      explicacion: 'Las cuentas que se acumulan están guardadas en ellos.',
    },
  ],
  citas: [
    {
      recurso: '09-1987-peyton-jones-implementation-of-functional-programming-languages',
      lugar: 'pp. 400 a 402',
    },
  ],
});
