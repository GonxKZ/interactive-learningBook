import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'alias-de-tipo',
  nombre: 'alias de tipo',
  ingles: 'type alias',
  variantes: ['alias de tipos', 'type alias', 'typedef', 'typedef-name'],
  necesidad:
    'El tipo de un iterador ocupa una línea entera, y el entero de 32 bits se llama de una forma en cada máquina. Hace falta un nombre corto, o uno que se pueda cambiar en un solo sitio.',
  definicion:
    'Otro nombre para un tipo que ya existe. El compilador trata los dos nombres como el mismo tipo.',
  frontera:
    'No separa nada. Si `IdUsuario` e `IdProyecto` son alias de `int`, se puede pasar uno donde se espera el otro sin que nadie avise.',
  falsosAmigos: [
    {
      palabra: 'alias',
      idioma: 'es',
      aclaracion:
        'En inglés, *aliasing* es que dos punteros lleguen al mismo sitio de la memoria. Aquí se habla de dos nombres para un tipo, y no hay ningún objeto.',
    },
    {
      palabra: 'typedef',
      idioma: 'en',
      aclaracion: 'Parece decir que define un tipo. Lo que define es un nombre.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con `typedef`. Se escribe igual que la declaración de una variable, y el sitio de la variable es el del nombre nuevo.',
      codigo: 'typedef int id_usuario;',
    },
    cpp: {
      como: 'Con `using` o con `typedef`, que hacen lo mismo. Solo `using` admite plantillas.',
      codigo: 'using IdUsuario = int;',
    },
    java: { noExiste: 'Cada tipo tiene un solo nombre. Con `import` se ahorra escribir el paquete.' },
    python: {
      como: 'Una asignación corriente ya da otro nombre a una clase. Desde Python 3.12 la orden `type` crea un alias para las anotaciones.',
      codigo: 'type IdUsuario = int',
    },
    rust: {
      como: 'Con `type`, y tampoco crea un tipo distinto.',
      codigo: 'type IdUsuario = u32;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'tipo-fuerte',
      vinculo: 'se-distingue-de',
      explicacion:
        'El alias pone un nombre. El tipo fuerte crea un tipo que el compilador separa de los demás.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.2.4, párrs. 1 y 2' }],
});
