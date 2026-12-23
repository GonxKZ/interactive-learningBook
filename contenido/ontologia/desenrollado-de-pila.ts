import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desenrollado-de-pila',
  nombre: 'desenrollado de la pila',
  ingles: 'stack unwinding',
  variantes: ['desenrollar la pila', 'stack unwinding', 'unwinding'],
  necesidad:
    'Una excepción puede saltar desde una función a otra que está seis llamadas más arriba. En medio quedan variables que tenían archivos abiertos y memoria pedida, y alguien tiene que destruirlas antes de tirar sus marcos.',
  definicion:
    'Lo que ocurre entre que se lanza una excepción y se entra en el `catch` que la atiende. Se abandonan uno a uno los bloques y las funciones que hay por el camino, y en cada uno se destruyen, del último al primero, los objetos automáticos que ya estaban construidos.',
  frontera:
    'Lo que no había terminado de construirse no se destruye, y tampoco lo que se pidió con `new` y solo lo señala un puntero. Si no hay ningún `catch` que atienda la excepción, el compilador puede no desenrollar nada, y GCC y Clang en Linux no lo hacen.',
  falsosAmigos: [
    {
      palabra: 'desenrollar un bucle',
      idioma: 'es',
      aclaracion:
        'El compilador desenrolla un bucle cuando copia su cuerpo varias veces para dar menos vueltas. No tiene que ver con las excepciones.',
    },
    {
      palabra: 'traza de la pila',
      idioma: 'es',
      aclaracion:
        'Un depurador también recorre los marcos de abajo arriba, para enseñar qué función llamó a cuál. No destruye nada.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'No hay excepciones. `longjmp` también salta varias funciones hacia arriba y no ejecuta nada por el camino. En C++, si se salta por encima de un objeto con destructor, el comportamiento es indefinido.',
    },
    cpp: { como: 'Lo hacen la biblioteca del compilador y unas tablas que van dentro del ejecutable.' },
    java: {
      noExiste:
        'La excepción sube igual y se abandonan los marcos, pero no hay destructores que llamar. Por el camino solo se ejecutan los `finally` y los `close()` de los `try` con recursos.',
    },
    python: {
      noExiste:
        'Se sube por las llamadas ejecutando los `finally` y los `__exit__`. La traza de la excepción mantiene vivos los marcos y sus variables mientras alguien la guarde.',
    },
    rust: {
      como: 'Un `panic` desenrolla la pila y llama al `drop` de cada valor. Compilando con `panic=abort` el programa termina sin hacerlo.',
    },
    cuda: { noExiste: 'En el código que se ejecuta en la GPU no se puede lanzar una excepción.' },
  },
  vecinos: [
    {
      termino: 'raii',
      vinculo: 'se-distingue-de',
      explicacion: 'El desenrollado llama a los destructores. RAII es poner en ellos lo que hay que liberar.',
    },
    { termino: 'marco-de-llamada', vinculo: 'presupone', explicacion: 'Es lo que se va abandonando.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§14.3, párr. 1 y 2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§14.6.2, párr. 2' },
    { recurso: '07-paper-1989-koenig-stroustrup-exceptions', lugar: '§5, p. 9' },
  ],
});
