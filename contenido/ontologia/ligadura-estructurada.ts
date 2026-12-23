import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ligadura-estructurada',
  nombre: 'ligadura estructurada',
  ingles: 'structured binding',
  variantes: ['ligaduras estructuradas'],
  necesidad:
    'De un par se sacan `.first` y `.second`, y al leer la línea hay que acordarse de cuál era cada uno.',
  definicion:
    'Una declaración que da nombre a las partes de un objeto de una vez. El compilador crea un objeto sin nombre con el valor inicial, y cada nombre de los corchetes designa una de sus partes.',
  frontera:
    'Los nombres no son variables sueltas. El `auto` y el `&` de delante hablan del objeto que no se ve, así que con `auto` se copia entero aunque solo se use una parte.',
  falsosAmigos: [
    {
      palabra: 'desestructurar',
      idioma: 'es',
      aclaracion:
        'En Python y en JavaScript se reparten los valores entre variables que son independientes. En C++ siguen siendo partes del mismo objeto.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Los campos se sacan uno a uno.' },
    cpp: { como: 'Desde C++17, con arrays, tuplas y clases.', codigo: 'auto& [nombre, nota] = alumno;' },
    java: {
      como: 'Un `record` se puede abrir en un `switch` o detrás de `instanceof`.',
      codigo: 'if (o instanceof Punto(int x, int y)) { … }',
    },
    python: { como: 'Reparte los valores entre variables nuevas.', codigo: 'nombre, nota = alumno' },
    rust: {
      como: 'Un `let` admite un patrón. Cada nombre sí es una variable, y lo que no se copia se mueve a ella.',
      codigo: 'let Alumno { nombre, nota } = alumno;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'especificador-auto',
      vinculo: 'presupone',
      explicacion: 'Delante de los corchetes solo puede ir `auto`, con sus `const` y sus `&`.',
    },
    {
      termino: 'referencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una referencia es otro nombre para un objeto entero. Aquí cada nombre lo es de una parte.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.6, párrs. 1, 3, 4 y 5' }],
});
