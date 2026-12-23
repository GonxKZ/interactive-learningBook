import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-temporal',
  nombre: 'objeto temporal',
  ingles: 'temporary object',
  variantes: ['objetos temporales', 'temporary object'],
  necesidad:
    'En `abrir().datos()` hay una caja de la que nadie ha dicho el nombre. En algún sitio tiene que estar, y hay que saber hasta cuándo.',
  definicion:
    'Un [[objeto]] que el compilador crea en mitad de una expresión, sin nombre, para guardar un resultado que hace falta mientras se acaba de calcular.',
  frontera:
    'Desaparece al terminar la expresión entera, que casi siempre es el punto y coma. Hay casos en los que no llega a crearse, porque el resultado va derecho a la variable.',
  falsosAmigos: [
    {
      palabra: 'variable temporal',
      idioma: 'es',
      aclaracion:
        'Se le llama así a una variable que se usa un rato, como `aux`. Tiene nombre, y no es un temporal.',
    },
    {
      palabra: 'error temporal',
      idioma: 'es',
      aclaracion: 'Es usar un objeto fuera de su tiempo. Habla del reloj y no de esta clase de objetos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Solo la `struct` con un array dentro que devuelve una función. Lo demás son valores sin objeto.',
      codigo: 'leer().datos[0]',
    },
    cpp: {
      como: 'Aparece al convertir, al llamar a una función con un valor y al usar lo que otra devuelve.',
      codigo: 'int const& r = doble(4);',
    },
    java: { noExiste: 'Todos los objetos duran mientras alguien llegue a ellos.' },
    python: { noExiste: 'Todos los objetos duran mientras alguien llegue a ellos.' },
    rust: {
      como: 'También los hay, con reglas parecidas para alargarles la vida.',
      codigo: 'let r: &String = &String::from("hola");',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'objeto', vinculo: 'es-un', explicacion: 'Se construye y se destruye como los demás.' },
    {
      termino: 'prolongacion-de-vida',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que hace que uno dure más de la cuenta.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.7, párrs. 1 a 5' }],
});
