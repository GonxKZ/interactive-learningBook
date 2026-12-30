import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-completo',
  nombre: 'tipo completo',
  ingles: 'complete type',
  variantes: ['tipos completos', 'complete type', 'complete types'],
  necesidad:
    'Para reservar sitio a una variable hay que saber cuántos bytes mide, y eso solo se sabe cuando se ha visto la definición entera de su tipo. Las reglas que lo exigen necesitan una palabra corta.',
  definicion:
    'Un [[tipo|tipo]] de objeto del que, en ese punto del archivo, ya se sabe el tamaño y qué hay dentro.',
  frontera:
    'Depende del sitio. `Motor` puede estar completo al final de un archivo e incompleto al principio, y en otro archivo no llegar a estarlo nunca. El tipo es el mismo en todos.',
  falsosAmigos: [
    {
      palabra: 'complete object',
      idioma: 'en',
      aclaracion: 'Es otra cosa, un objeto que no es parte de ningún otro. Habla de objetos y no de tipos.',
    },
  ],
  lenguajes: {
    c: { como: 'Una `struct` lo está a partir de la llave que cierra su definición.' },
    cpp: {
      como: 'Igual. Una plantilla de clase se completa cuando hace falta, al generar esa versión.',
      codigo: 'struct Motor { int potencia; };\nMotor m;   // ya se puede',
    },
    java: { noExiste: 'Todas las clases lo están, así que la palabra no hace falta.' },
    python: { noExiste: 'No se declara nada antes de tenerlo.' },
    rust: {
      noExiste:
        'Todos los tipos se definen enteros. Lo que se distingue es si su tamaño se conoce al compilar, con el rasgo `Sized`.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'es-un',
      explicacion: 'Es la situación en la que se puede hacer todo con un tipo.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.1, párr. 6' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.2, párr. 5' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 1' },
  ],
});
