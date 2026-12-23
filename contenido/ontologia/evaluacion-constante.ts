import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'evaluacion-constante',
  nombre: 'evaluación constante',
  ingles: 'constant evaluation',
  variantes: ['evaluación al compilar', 'evaluador de constantes', 'evaluar al compilar'],
  necesidad:
    'La misma función puede correr en dos sitios, dentro del compilador o dentro del programa. A veces interesa que haga una cosa distinta en cada uno, y hay que poder nombrarlos.',
  definicion:
    'Lo que hace el compilador cuando calcula una [[expresion-constante|expresión constante]]. Va paso a paso, como un intérprete, y si la cuenta hace algo prohibido se para y da un error.',
  frontera:
    'No es lo mismo que optimizar. El optimizador también adelanta cuentas, pero puede no hacerlo, y si no puede no pasa nada.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'La hay para los tamaños, los `case` y los valores iniciales de las variables globales.' },
    cpp: {
      como: 'Una función puede preguntar si está en una con `if consteval`.',
      codigo: 'if consteval { return lenta(x); }',
    },
    java: { como: 'Solo para las constantes de números y textos. El compilador las copia donde se usan.' },
    python: { como: 'CPython adelanta alguna suma de números al preparar el código, y no se puede pedir.' },
    rust: { como: 'La hace un intérprete que está dentro del compilador.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [{ termino: 'compilador', vinculo: 'parte-de', explicacion: 'Es uno de sus trabajos.' }],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.7, párrs. 19 y 20' }],
});
