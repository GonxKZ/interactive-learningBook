import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variable-de-tipo',
  nombre: 'variable de tipo',
  ingles: 'type variable',
  variantes: ['variables de tipo', 'type variables', 'incógnita de tipo'],
  necesidad:
    'Una función devuelve lo que le dan. Su tipo no es `int -> int`, porque también vale para textos, y hay que poder decir que lo que sale es igual que lo que entra sin decir qué es.',
  definicion:
    'Un nombre que está en el lugar de un [[tipo]] que no se conoce o que puede ser cualquiera. Si sale dos veces, las dos son el mismo.',
  frontera:
    'La misma letra hace dos papeles. Mientras se deduce es una incógnita, y acabará siendo algo. Cuando ya no queda nada que pueda decir más de ella, quiere decir «para cualquier tipo», y en cada uso se cambia por uno distinto.',
  falsosAmigos: [
    {
      palabra: 'variable',
      idioma: 'es',
      aclaracion:
        'Las del programa guardan valores mientras se ejecuta. Las de tipo solo existen al compilar.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Con `void *` se renuncia a decir el tipo, y no se puede pedir que dos sean el mismo.' },
    cpp: { como: 'El parámetro de una plantilla.', codigo: 'template <class T> T igual(T x) { return x; }' },
    java: {
      como: 'El parámetro de un método o de una clase genéricos.',
      codigo: 'static <T> T igual(T x) { return x; }',
    },
    python: {
      como: 'En las anotaciones, que leen las herramientas y no el intérprete.',
      codigo: 'def igual[T](x: T) -> T: return x',
    },
    rust: { como: 'El parámetro de tipo de una función.', codigo: 'fn igual<T>(x: T) -> T { x }' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'unificacion',
      vinculo: 'presupone',
      explicacion: 'Es lo que decide qué hay que poner en su lugar.',
    },
    {
      termino: 'polimorfismo-parametrico',
      vinculo: 'parte-de',
      explicacion: 'Un tipo es paramétrico cuando le quedan letras de estas.',
    },
  ],
  citas: [{ recurso: '05-1978-milner-theory-of-type-polymorphism', lugar: 'pp. 351 y 359' }],
});
