import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sin-biblioteca-estandar',
  nombre: 'programa no_std',
  ingles: 'no_std',
  variantes: ['`no_std`', '`#![no_std]`', 'sin biblioteca estándar'],
  necesidad:
    'La biblioteca estándar necesita un sistema operativo que le dé memoria, archivos e hilos. En un microcontrolador o dentro del propio sistema no hay ninguno.',
  definicion:
    'Un programa o una biblioteca de Rust que renuncia a `std` y se queda con `core`, la parte de la biblioteca que no necesita sistema operativo.',
  frontera:
    'No quiere decir que no haya sistema operativo debajo. Se puede compilar así un programa corriente de Linux.',
  falsosAmigos: [
    {
      palabra: 'std',
      idioma: 'en',
      aclaracion: 'Es la abreviatura de «standard», y aquí es el nombre de una biblioteca concreta.',
    },
  ],
  lenguajes: {
    c: { como: 'Lo que la norma llama un entorno independiente.', codigo: 'gcc -ffreestanding' },
    cpp: { como: 'Como en C.' },
    java: { noExiste: 'Un programa necesita la máquina virtual y sus clases.' },
    python: { noExiste: 'Hay intérpretes pequeños para microcontroladores, con su propia biblioteca.' },
    rust: { como: 'Con un atributo al principio del archivo.', codigo: '#![no_std]' },
    cuda: { como: 'El código de la tarjeta solo puede usar una parte de la biblioteca de C++.' },
  },
  vecinos: [
    {
      termino: 'entorno-autonomo',
      vinculo: 'se-distingue-de',
      explicacion: 'El entorno autónomo es donde se ejecuta, y esto es a qué renuncia el programa.',
    },
  ],
  citas: [{ recurso: '10-2026-rustonomicon-print', lugar: '«Beneath std»' }],
});
