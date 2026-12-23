import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'declaracion-using',
  nombre: 'declaración `using`',
  ingles: 'using-declaration',
  variantes: ['declaración using', 'declaraciones using'],
  necesidad:
    'Escribir `archivos::abrir` veinte veces en la misma función cansa, y traerse la biblioteca entera para no hacerlo es mucho.',
  definicion:
    'Una línea que trae a este [[ambito|ámbito]] un nombre de otro sitio, `using archivos::abrir;`. Desde ahí se puede escribir sin apellido.',
  frontera:
    'Trae el nombre que se le pide, y con él todas las funciones que se llamen así. Cuenta como una declaración de aquí, y por eso choca con otra variable del mismo nombre en el mismo ámbito.',
  falsosAmigos: [
    {
      palabra: 'using',
      idioma: 'en',
      aclaracion:
        '`using Metros = double;` empieza igual y es otra cosa, un alias de tipo. Y `using namespace archivos;` no trae un nombre, los deja ver todos.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay espacios de nombres de los que traer nada.' },
    cpp: {
      como: 'Dentro de una clase sirve para traer los nombres de la clase de la que se parte.',
      codigo: 'using archivos::abrir;\nabrir("nivel-1.txt");',
    },
    java: { como: 'Es el `import` de un solo nombre.', codigo: 'import java.util.List;' },
    python: { como: 'Es `from … import …`.', codigo: 'from archivos import abrir' },
    rust: { como: 'Es `use`.', codigo: 'use archivos::abrir;' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'directiva-using',
      vinculo: 'se-distingue-de',
      explicacion: 'La directiva deja ver todos los nombres de un espacio y no declara ninguno.',
    },
    { termino: 'espacio-de-nombres', vinculo: 'presupone', explicacion: 'Suele ser de donde se trae.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.9' }],
});
