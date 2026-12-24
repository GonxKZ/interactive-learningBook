import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'borrado-de-tipos',
  nombre: 'borrado de tipos',
  ingles: 'type erasure',
  variantes: ['borrar el tipo'],
  necesidad:
    'Se quiere una lista con cosas de tipos distintos, y no se puede o no se quiere que hereden todas de la misma clase.',
  definicion:
    'Guardar un valor de cualquier tipo detrás de una interfaz fija. Al guardarlo, una plantilla escribe las funciones que lo manejan, y desde entonces solo se usan esas funciones y el tipo no aparece.',
  frontera:
    'Desde fuera solo se puede hacer lo que la interfaz traía. Si el objeto sabía hacer algo más, ahí no se llega.',
  falsosAmigos: [
    {
      palabra: 'type erasure',
      idioma: 'en',
      aclaracion:
        'En Java se llama igual a otra cosa. El compilador quita los argumentos de los genéricos después de comprobarlos, siempre y para todos.',
    },
  ],
  lenguajes: {
    c: { como: 'Un `void*` y una `struct` de punteros a función, escritos a mano para cada tipo.' },
    cpp: {
      como: '`std::function` y `std::any` están hechos así, y se pueden escribir otros.',
      codigo: 'std::function<int(int)> f = [](int n) { return n + 1; };',
    },
    java: {
      como: 'Una variable de un tipo interfaz esconde la clase del objeto, y la clase tiene que haber declarado que la cumple.',
    },
    python: { noExiste: 'No hace falta, porque una variable no tiene tipo.' },
    rust: {
      como: '`Box<dyn Rasgo>`, que lleva la dirección del dato y la de la tabla.',
      codigo: 'let f: Box<dyn Fn(i32) -> i32> = Box::new(|n| n + 1);',
    },
    cuda: {
      como: 'Se puede, si la caja se crea en la tarjeta. Las direcciones de funciones de la CPU no sirven allí.',
    },
  },
  vecinos: [
    {
      termino: 'tipo-existencial',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquel es la idea, un tipo que no se dice. Este es la manera de tenerlo en C++.',
    },
    {
      termino: 'polimorfismo-dinamico',
      vinculo: 'es-un',
      explicacion: 'Qué función se llama se sabe al ejecutar.',
    },
  ],
  citas: [
    { recurso: '08-paper-2000-henney-valued-conversions', lugar: 'pág. 38' },
    { recurso: '07-paper-2017-sean-parent-runtime-polymorphism', lugar: 'pág. 260' },
  ],
});
