import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plantilla-variadica',
  nombre: 'plantilla variádica',
  ingles: 'variadic template',
  variantes: ['plantillas variádicas', 'variádica', 'variádicas'],
  necesidad:
    'Escribir una función que muestre uno, dos o veinte valores exigía hacer veinte plantillas, cada una con un parámetro más que la anterior.',
  definicion:
    'Una [[plantilla]] que tiene al menos un [[paquete-de-parametros|paquete de parámetros]], y que por eso admite cualquier número de argumentos.',
  frontera:
    'Cada cantidad y cada combinación de tipos da una función distinta. Al ejecutar ya no hay un número variable de nada.',
  falsosAmigos: [
    {
      palabra: 'variádico',
      idioma: 'es',
      aclaracion: 'Es un calco de *variadic*. Quiere decir que admite un número cualquiera de argumentos.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'Una función como `printf` admite argumentos de más y no sabe cuántos son ni de qué tipo.',
    },
    cpp: { como: 'Desde C++11.', codigo: 'template <typename... Ts>\nvoid mostrar(Ts const&... valores);' },
    java: {
      noExiste: 'Con `Object... args` se recibe un array, y todos los elementos tienen el mismo tipo.',
    },
    python: { noExiste: 'Con `*args` una función recibe una tupla al ejecutar.' },
    rust: { noExiste: 'Lo que necesita cualquier número de argumentos es una macro, como `println!`.' },
    cuda: { como: 'Como en C++, también dentro de un kernel.' },
  },
  vecinos: [{ termino: 'plantilla', vinculo: 'es-un', explicacion: 'Es una con un paquete.' }],
  citas: [
    { recurso: '08-paper-2007-n2242-variadic-templates', lugar: '§1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.4, párr. 1' },
  ],
});
