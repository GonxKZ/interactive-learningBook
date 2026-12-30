import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-inmediata',
  nombre: 'función inmediata',
  ingles: 'immediate function',
  variantes: ['funciones inmediatas', 'consteval'],
  necesidad:
    'Un color escrito `#d01c1g` está mal, y se sabe con leerlo. Si la función que lo traduce puede llamarse también al ejecutar, la errata puede esperar hasta que alguien abra esa pantalla.',
  definicion:
    'Una función con `consteval` delante. Cada llamada la hace el compilador y deja en su sitio el resultado. Si no puede, la línea no compila.',
  frontera:
    'Solo se puede llamar. No se puede guardar su dirección, porque en el programa no queda ninguna función. Desde otra función inmediata sí admite datos que aún no se conocen.',
  falsosAmigos: [
    {
      palabra: 'inmediato',
      idioma: 'es',
      aclaracion:
        'En ensamblador, un *inmediato* es un número escrito dentro de la propia instrucción. No tiene que ver.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Lo que más se acerca es una macro, que no comprueba nada.' },
    cpp: { como: 'Desde C++20.', codigo: 'consteval int doble(int n) { return 2 * n; }' },
    java: {
      noExiste: 'El código que se ejecuta al compilar se escribe aparte, en un procesador de anotaciones.',
    },
    python: { noExiste: 'No hay ningún momento anterior a la ejecución.' },
    rust: {
      como: 'Una `const fn` se puede llamar siempre. Para obligar, la llamada se mete en un bloque `const`.',
      codigo: 'let rojo = const { color("#d01c1c") };',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'funcion-constexpr',
      vinculo: 'es-un',
      explicacion: 'También vale en una expresión constante, y además no vale fuera de una.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.2.6, párr. 2, y §7.7, párrs. 14 y 15' }],
});
