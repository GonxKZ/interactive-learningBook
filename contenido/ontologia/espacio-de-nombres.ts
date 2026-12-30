import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espacio-de-nombres',
  nombre: 'espacio de nombres',
  ingles: 'namespace',
  variantes: ['espacios de nombres', 'namespace'],
  necesidad:
    'Una biblioteca de sonido y otra de archivos tienen las dos una función `abrir`. Sin nada que las separe, un programa no puede usar las dos.',
  definicion:
    'Un [[ambito|ámbito]] con nombre en el que se declaran funciones, tipos y variables. Desde fuera se llega a ellos con el nombre del espacio delante, `sonido::abrir`.',
  frontera:
    'No esconde nada. Quien escriba el nombre completo llega a todo. Tampoco es una clase, porque no hay objetos suyos y se puede seguir llenando desde otro archivo.',
  falsosAmigos: [
    {
      palabra: 'namespace',
      idioma: 'en',
      aclaracion:
        'En Linux se llama igual a lo que hace que un proceso vea sus propios archivos, procesos o redes, y con eso se hacen los contenedores. Es otra cosa.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Todas las funciones que se ven desde otros archivos comparten el mismo sitio. Cada biblioteca pone un prefijo a las suyas, como `SDL_` o `gl`.',
    },
    cpp: {
      como: 'Se abre con `namespace` y se puede repetir, meter uno dentro de otro o dejar sin nombre.',
      codigo: 'namespace sonido { void abrir(const char* que); }\nsonido::abrir("tambor.wav");',
    },
    java: {
      como: 'Son los paquetes, y siguen a las carpetas. Lo que no lleva `public` ni `protected` no se ve desde otro paquete.',
      codigo: 'package juego.sonido;',
    },
    python: {
      como: 'Cada archivo es un módulo con sus nombres, y se llega a ellos con un punto.',
      codigo: 'import sonido\nsonido.abrir("tambor.wav")',
    },
    rust: {
      como: 'Son los módulos. Además de separar nombres, deciden qué se ve desde fuera.',
      codigo: 'mod sonido { pub fn abrir(que: &str) {} }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'ambito',
      vinculo: 'es-un',
      explicacion: 'Es un ámbito al que se puede llegar desde fuera, porque tiene nombre.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.8.1, párr. 1' }],
});
