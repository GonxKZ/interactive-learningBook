import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'solidez',
  nombre: 'solidez',
  ingles: 'soundness, type safety',
  variantes: ['sólido', 'sólida', 'seguridad de tipos'],
  necesidad:
    'Un compilador acepta un programa y dice que los tipos están bien. Hace falta saber qué se puede dar por seguro a partir de ahí.',
  definicion:
    'La propiedad de un sistema de tipos que cumple lo que promete. Todo programa que acepta se ejecuta sin caer en los errores que el sistema dice evitar.',
  frontera:
    'No dice que el programa haga lo que se quería, ni que acabe, ni que no pueda fallar de una manera prevista, como con una excepción. Y es una afirmación sobre un lenguaje entero, que hay que demostrar.',
  falsosAmigos: [
    {
      palabra: 'sound',
      idioma: 'en',
      aclaracion: 'Como adjetivo significa sólido o bien fundado. No tiene que ver con el sonido.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Los moldes, las uniones y los punteros permiten leer un objeto con un tipo que no es el suyo.',
    },
    cpp: { noExiste: 'Hereda lo de C. Un programa sin avisos puede tener comportamiento indefinido.' },
    java: {
      como: 'Lo que no se puede comprobar al compilar se comprueba al ejecutar, y acaba en una excepción.',
    },
    python: {
      como: 'No hay comprobación antes de ejecutar. Cada operación mira sus operandos y lanza `TypeError`.',
    },
    rust: { como: 'Es lo que promete el código sin `unsafe`.' },
    cuda: { noExiste: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Es una propiedad de las reglas que reparten los tipos.',
    },
  ],
  citas: [
    { recurso: '05-1978-milner-theory-of-type-polymorphism', lugar: 'pág. 348' },
    {
      recurso: '05-2016-harper-practical-foundations-programming-languages-abridged',
      lugar: 'cap. 6, teorema 6.1',
    },
    { recurso: '08-paper-1996-cardelli-type-systems', lugar: 'pág. 3' },
  ],
});
