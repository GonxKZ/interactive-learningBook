import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cero-sobrecoste',
  nombre: 'cero sobrecoste',
  ingles: 'zero-overhead principle',
  variantes: ['principio de cero sobrecoste', 'abstracción de coste cero'],
  necesidad:
    'Una clase, una plantilla o un `for` que recorre un vector se leen mejor que su versión con punteros. Si además costaran más, en un núcleo o en un microcontrolador nadie los usaría.',
  definicion:
    'Regla con la que se diseña C++. Lo que no usas no lo pagas, y lo que usas no lo podrías escribir mejor a mano.',
  frontera:
    'Es un objetivo, y a veces no se llega. `dynamic_cast` suele perder contra la versión a mano, y pasar un `std::unique_ptr` cuesta más que pasar un puntero.',
  falsosAmigos: [
    {
      palabra: 'zero cost',
      idioma: 'en',
      aclaracion:
        '«Coste cero» se entiende a menudo como «gratis». Lo que se promete es no gastar más que la versión a mano, y esa también gasta. Tampoco dice nada de cuánto tarda en compilar.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Hay poco que quitar. Una función o una `struct` se parecen ya mucho a lo que hace el procesador.',
    },
    cpp: {
      como: 'Se comprueba comparando el ensamblador de las dos versiones con las mismas opciones. Con `-O0` casi nunca se cumple.',
    },
    java: {
      noExiste:
        'Los objetos llevan cabecera y viven en el montón. La máquina virtual quita lo que puede mientras el programa corre, y no lo promete.',
    },
    python: {
      noExiste:
        'Cada operación mira de qué tipo son los objetos al ejecutarse, y ese trabajo se paga siempre.',
    },
    rust: {
      como: 'Tiene el mismo objetivo y lo llama «zero-cost abstractions». Un `for` sobre un vector acaba en las mismas instrucciones que con índices.',
    },
    cuda: { como: 'Como en C++, con más motivo. Lo que sobra en un núcleo se repite en cada hilo.' },
  },
  vecinos: [
    {
      termino: 'comportamiento-observable',
      vinculo: 'presupone',
      explicacion:
        'El compilador puede deshacer la abstracción porque solo le obligan los efectos que se ven desde fuera.',
    },
  ],
  citas: [
    { recurso: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020', lugar: '§1, p. 5' },
    { recurso: '05-2007-stroustrup-hopl3-evolving-cpp-1991-2006', lugar: 'p. 3' },
    { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: 'p. 5' },
  ],
});
