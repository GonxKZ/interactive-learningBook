import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bandera-de-drop',
  nombre: 'bandera de `drop`',
  ingles: 'drop flag',
  variantes: ['banderas de `drop`', 'drop flag'],
  necesidad:
    'Un valor que se mueve solo dentro de un `if` puede seguir en su variable al llegar a la llave o no. Mirando el texto no se sabe, y destruirlo dos veces o ninguna sería un error.',
  definicion:
    'Variable de un bit que el compilador de Rust añade a una función para saber, al ejecutarla, si queda algo que destruir en otra variable. Se pone al darle valor, se quita al moverlo y se mira al salir del bloque.',
  frontera:
    'Solo aparece cuando hace falta. Si el valor se mueve por todos los caminos, o por ninguno, el compilador ya sabe qué hacer y no hay bandera.',
  falsosAmigos: [
    {
      palabra: 'flag',
      idioma: 'en',
      aclaracion:
        'Las banderas del procesador las cambian las instrucciones de cuentas. Esta es una variable corriente, en la pila de la función.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe a mano. Es poner el puntero a `NULL` después de entregarlo, para que el `free` del final no haga nada.',
      codigo: 'guardar(p);\np = NULL;\n/* … */\nfree(p);',
    },
    cpp: {
      como: 'Va dentro de cada objeto. Un `std::unique_ptr` vaciado tiene un puntero nulo, y su destructor lo mira.',
    },
    java: { noExiste: 'Las variables no destruyen nada.' },
    python: { noExiste: 'CPython cuenta referencias, y con la cuenta basta.' },
    rust: {
      como: 'La pone el compilador y no se ve en el programa. Está en el MIR, como una variable `bool`.',
    },
    cuda: { noExiste: 'Vale lo mismo que en C++.' },
  },
  vecinos: [
    {
      termino: 'movimiento-destructivo',
      vinculo: 'presupone',
      explicacion: 'Existe porque un valor movido no se destruye en su sitio de antes.',
    },
    {
      termino: 'destructor',
      vinculo: 'presupone',
      explicacion: 'La bandera decide si se llama.',
    },
  ],
  citas: [{ recurso: '10-2026-rustonomicon-print', lugar: '«Drop Flags»' }],
});
