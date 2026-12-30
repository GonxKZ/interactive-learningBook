import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-sin-saltos',
  nombre: 'código sin saltos',
  ingles: 'branchless code',
  variantes: ['sin saltos', 'branchless', 'branchless programming', 'programación sin saltos'],
  necesidad:
    'Un `if` cuya respuesta no se puede adivinar hace que el procesador tire a menudo lo que llevaba adelantado.',
  definicion:
    'Código que hace siempre las mismas instrucciones y usa el resultado de una comparación como un número, para sumar 0 o 1 o para quedarse con un valor u otro.',
  frontera: 'Hace el trabajo de los dos caminos. Si el salto se adivinaba bien casi siempre, sale perdiendo.',
  falsosAmigos: [
    {
      palabra: 'desenrollar un bucle',
      idioma: 'es',
      aclaracion:
        'Quita los saltos del final de cada vuelta, que se adivinan bien. Los de dentro siguen ahí.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con aritmética, y mirando después qué ha hecho el compilador.',
      codigo: 'menores += x < pivote;',
    },
    cpp: {
      como: 'Igual que en C.',
    },
    java: {
      como: 'Lo decide el compilador JIT, según lo que haya visto al ejecutar. No se puede pedir desde el código.',
    },
    python: {
      como: 'No tiene sentido, porque el intérprete salta muchas veces en cada operación.',
    },
    rust: {
      como: 'Con un `bool` convertido en número.',
      codigo: 'menores += usize::from(x < pivote);',
    },
    cuda: {
      como: 'Evita que los hilos de un mismo grupo se separen y tengan que ir por turnos.',
      codigo: 'menores += x < pivote;',
    },
  },
  vecinos: [
    {
      termino: 'salto-condicional',
      vinculo: 'alternativa-a',
      explicacion: 'Cambia un salto por una cuenta.',
    },
    {
      termino: 'movimiento-condicional',
      vinculo: 'se-implementa-con',
      explicacion: 'Se queda con un valor u otro sin saltar.',
    },
  ],
  citas: [
    {
      recurso: 'slotin-2022-alg13-branchless_programming',
      lugar: '«Predication»',
    },
  ],
});
