import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'polimorfismo-parametrico',
  nombre: 'polimorfismo paramétrico',
  ingles: 'parametric polymorphism',
  variantes: ['parametric polymorphism', 'función polimórfica', 'función genérica', 'programación genérica'],
  necesidad:
    'Dar la vuelta a una lista de enteros y a una de textos es el mismo trabajo. Si cada función es de un solo tipo, hay que escribirla dos veces y arreglar los fallos en los dos sitios.',
  definicion:
    'Que una sola definición valga para todos los [[tipo|tipos]] y haga lo mismo en todos. El tipo de la función lleva una [[variable-de-tipo|letra]] que se cambia por el que toque.',
  frontera:
    'Lo que se promete es que la función no mira qué le ha tocado. Si el lenguaje deja preguntarlo al ejecutar, como hacen Java y Rust, la promesa se puede romper. Y que haya una definición no dice cuánto código de máquina sale de ella. C++ hace una copia por tipo, y Java, una para todos.',
  falsosAmigos: [
    {
      palabra: 'polimorfismo',
      idioma: 'es',
      aclaracion:
        'En programación con objetos se llama así, a secas, a que un camión valga donde se pide un vehículo. Cardelli y Wegner lo llaman polimorfismo de inclusión.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'Se copia la función, se escribe una macro o se usa `void *` y se pierde la comprobación.',
    },
    cpp: {
      como: 'Las plantillas, con una copia compilada por tipo.',
      codigo: 'template <class T> T ultimo(const std::vector<T> &v);',
    },
    java: { como: 'Los genéricos, con una sola copia compilada.', codigo: 'static <T> T ultimo(List<T> l)' },
    python: { como: 'Cualquier función vale para lo que sea, sin que nadie lo compruebe antes.' },
    rust: {
      como: 'Los genéricos, con una copia por tipo. Con una `T` solo se puede hacer lo que la cabecera pide que tenga.',
      codigo: 'fn ultimo<T>(v: &[T]) -> &T',
    },
    cuda: { como: 'Las plantillas de C++, también en las funciones que corren en la GPU.' },
  },
  vecinos: [
    {
      termino: 'polimorfismo-ad-hoc',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí hay una definición por tipo, y cada una puede hacer algo distinto.',
    },
  ],
  citas: [
    { recurso: '05-1967-strachey-fundamental-concepts-in-programming-languages', lugar: '§3.6.4, p. 37' },
    { recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism', lugar: '§1.3, pp. 4 y 5' },
  ],
});
