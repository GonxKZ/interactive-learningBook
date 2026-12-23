import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-en-linea',
  nombre: 'caché en línea',
  ingles: 'inline cache',
  variantes: ['cachés en línea', 'inline cache', 'inline caching'],
  necesidad:
    'En muchos lenguajes hay que buscar qué método toca cada vez que se manda un mensaje, y casi siempre sale el mismo.',
  definicion:
    'Un hueco junto a una instrucción del programa en el que se guarda lo que encontró la última vez y de qué clase era el objeto. Si el siguiente es de la misma clase, no se busca.',
  frontera:
    'Es de un sitio del programa y no de un objeto ni de un método. Dos líneas que mandan el mismo mensaje tienen cada una la suya. No es la caché del procesador, aunque la idea se parezca.',
  falsosAmigos: [
    {
      palabra: 'inline',
      idioma: 'en',
      aclaracion:
        'Quiere decir «en el sitio», porque los datos van metidos entre las instrucciones. No tiene que ver con insertar una función en otra, que también se llama *inline*.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'Las llamadas van directas o por un puntero que ya se conoce.',
    },
    cpp: {
      noExiste: 'Las llamadas virtuales miran una tabla, y eso ya es barato.',
    },
    java: {
      como: 'HotSpot las usa en las llamadas a métodos que se pueden redefinir.',
    },
    python: {
      como: 'CPython deja sitio detrás de las instrucciones y apunta ahí lo que aprende.',
    },
    rust: {
      noExiste: 'Lo mismo que C++.',
    },
    cuda: {
      noExiste: 'No hay.',
    },
  },
  vecinos: [
    {
      termino: 'despacho-dinamico',
      vinculo: 'presupone',
      explicacion: 'Es una manera de no repetir la búsqueda.',
    },
    {
      termino: 'cache',
      vinculo: 'se-distingue-de',
      explicacion: 'La del procesador guarda memoria que se ha usado hace poco, sin saber qué es.',
    },
  ],
  citas: [
    {
      recurso: '05-1984-deutsch-schiffman-efficient-smalltalk80',
      lugar: 'pp. 299 y 300',
    },
    {
      recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler',
      lugar: '§6',
    },
  ],
});
