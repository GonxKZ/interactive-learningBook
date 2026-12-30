import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contrato',
  nombre: 'contrato',
  ingles: 'contract',
  variantes: ['contratos', 'contract', 'diseño por contrato', 'design by contract'],
  necesidad:
    'Hay condiciones que una función necesita y que los tipos no dicen, como que un argumento sea menor que otro.',
  definicion:
    'Lo que una función pide a quien la llama y lo que da a cambio. Lo primero son sus precondiciones, y lo segundo, sus postcondiciones.',
  frontera:
    'Que no se cumpla es un error de quien ha escrito el programa. Lo que puede salir mal con el programa bien escrito, como un archivo que falta, se cuenta de otra manera.',
  falsosAmigos: [
    {
      palabra: 'contrato de una interfaz',
      idioma: 'es',
      aclaracion:
        'El conjunto de funciones que tiene que ofrecer una clase. Dice cómo se la llama, y casi nunca con qué condiciones.',
    },
  ],
  lenguajes: {
    c: { como: 'En un comentario, y con `assert` dentro de la función.', codigo: 'assert(gasto <= saldo);' },
    cpp: {
      como: 'Con `pre` y `post`, desde C++26.',
      codigo: 'int descontar(int saldo, int gasto) pre(gasto <= saldo);',
    },
    java: {
      como: 'En la documentación, y con `assert` o una excepción al principio del método.',
      codigo: 'assert gasto <= saldo;',
    },
    python: {
      como: 'En la documentación, y con `assert`, que se quita con la opción `-O`.',
      codigo: 'assert gasto <= saldo',
    },
    rust: {
      como: 'En la documentación, y con `assert!` o `debug_assert!`.',
      codigo: 'debug_assert!(gasto <= saldo);',
    },
    cuda: { como: 'En la documentación.' },
  },
  vecinos: [
    {
      termino: 'asercion-de-contrato',
      vinculo: 'se-implementa-con',
      explicacion: 'Una condición del contrato, escrita para que se pueda comprobar.',
    },
    {
      termino: 'codigo-de-error',
      vinculo: 'se-distingue-de',
      explicacion: 'Cuenta un fallo que el programa ya esperaba.',
    },
  ],
  citas: [{ recurso: '08-paper-2025-berne-p2900r14-contracts', lugar: '§2.1' }],
});
