import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'polimorfismo',
  nombre: 'polimorfismo',
  ingles: 'polymorphism',
  variantes: ['polimórfica', 'polimórfico'],
  necesidad:
    'Ordenar una lista de números y ordenar una de nombres es el mismo trabajo. En un lenguaje en el que cada función acepta un solo tipo hay que escribirlo dos veces.',
  definicion: 'Que un mismo nombre, una misma función o un mismo valor se pueda usar con más de un tipo.',
  frontera:
    'Es una palabra para cosas que se parecen por fuera. Una plantilla, una función virtual, dos funciones con el mismo nombre y una conversión automática son polimorfismo, y por dentro no tienen nada en común.',
  falsosAmigos: [
    {
      palabra: 'polimorfismo',
      idioma: 'es',
      aclaracion:
        'En programación orientada a objetos se llama así, a secas, a las funciones virtuales. Aquí son una de las cuatro clases.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Hay conversiones automáticas y operadores que valen para varios tipos. Desde C11, `_Generic` elige según el tipo.',
    },
    cpp: { como: 'Las cuatro clases. Plantillas, herencia, sobrecarga y conversiones.' },
    java: { como: 'Las cuatro clases. Genéricos, herencia, sobrecarga y conversiones entre primitivos.' },
    python: { como: 'Cualquier función acepta cualquier objeto, y falla al usarlo si no sirve.' },
    rust: {
      como: 'Genéricos con rasgos, y `dyn` para decidir al ejecutar. No hay sobrecarga de funciones, y casi ninguna conversión automática.',
    },
    cuda: { como: 'Las de C++ en el código de la GPU, con límites en las funciones virtuales.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Solo se puede hablar de «más de un tipo» si cada valor tiene el suyo.',
    },
  ],
  citas: [
    { recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism', lugar: '§1.3, págs. 4 y 5' },
  ],
});
