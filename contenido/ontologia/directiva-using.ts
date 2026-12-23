import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'directiva-using',
  nombre: 'directiva `using`',
  ingles: 'using-directive',
  variantes: ['directiva using', 'directivas using', 'using namespace'],
  necesidad:
    'Un ejemplo de diez líneas que usa seis cosas de `std` se lee mejor sin el `std::`. Traerlas de una en una ocupa más que el ejemplo.',
  definicion:
    'Una línea, `using namespace archivos;`, que hace que los nombres de un [[espacio-de-nombres]] se encuentren desde aquí sin apellido.',
  frontera:
    'No declara nada. Los nombres se ven como si estuvieran en el espacio que contiene a los dos, así que uno local los tapa y uno global igual los hace ambiguos.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay espacios de nombres.' },
    cpp: {
      como: 'Vale hasta que acaba el bloque o el espacio donde está. En una cabecera, afecta a todo el que la incluya.',
      codigo: 'using namespace std::chrono_literals;',
    },
    java: { como: 'Se le parece el `import` con asterisco.', codigo: 'import java.util.*;' },
    python: {
      como: 'Se le parece `from … import *`, que sí copia los nombres.',
      codigo: 'from archivos import *',
    },
    rust: { como: 'Se le parece el `use` con asterisco.', codigo: 'use archivos::*;' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'declaracion-using',
      vinculo: 'se-distingue-de',
      explicacion: 'La declaración trae un nombre, y lo trae a este mismo ámbito.',
    },
    {
      termino: 'espacio-de-nombres',
      vinculo: 'presupone',
      explicacion: 'Es lo que se abre.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.8.4, párrs. 1 a 3' }],
});
