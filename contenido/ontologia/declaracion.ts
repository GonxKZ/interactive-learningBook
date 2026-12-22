import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'declaracion',
  nombre: 'declaración',
  ingles: 'declaration',
  variantes: ['declaraciones', 'declaration'],
  necesidad:
    'El compilador lee de arriba abajo y tropieza con palabras que ha inventado quien programa. De cada una necesita saber qué es antes de poder comprobar que se usa bien.',
  definicion:
    'Lo que presenta un nombre y dice de qué tipo es la cosa a la que se refiere. Algunas, además, la crean, y entonces se llaman definiciones.',
  frontera:
    'Declarar y crear no van siempre juntos. `int suma = 0;` hace las dos cosas dentro de una función, mientras que `int paso(struct particula *p);` presenta una función que está escrita en otro lugar.',
  falsosAmigos: [
    {
      palabra: 'inicialización',
      idioma: 'es',
      aclaracion:
        'Es dar el primer valor, y es solo una parte de la declaración. `int x;` declara y no da ninguno.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Todo nombre se declara antes de usarse. Una función se puede declarar muchas veces y se define una.',
      codigo:
        'int paso(struct particula *p);  // declara\nint suma = 0;                   // declara y define',
    },
    cpp: {
      como: 'Como en C, con más cosas que se declaran, entre ellas clases, plantillas y espacios de nombres.',
    },
    java: {
      como: 'Los métodos de una clase se pueden escribir en cualquier orden, porque el compilador la lee entera antes de comprobar las llamadas. No hay declaraciones sin cuerpo como las de C.',
    },
    python: {
      como: 'Las variables no se declaran. Un nombre aparece la primera vez que se le da un valor.',
    },
    rust: {
      como: 'Las variables, con `let`. Las funciones se pueden llamar desde antes del lugar donde están escritas.',
    },
    cuda: {
      como: 'Las de C++ con una palabra delante que dice dónde vive cada cosa, como `__global__` en una función o `__shared__` en una variable.',
    },
  },
  vecinos: [
    {
      termino: 'sentencia',
      vinculo: 'se-distingue-de',
      explicacion: 'Una sentencia manda hacer algo. Una declaración presenta un nombre.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.7',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§6.2',
    },
  ],
});
