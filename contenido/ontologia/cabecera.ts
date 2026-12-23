import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cabecera',
  nombre: 'cabecera',
  ingles: 'header file',
  variantes: ['cabeceras', 'archivo de cabecera', 'header', '.h'],
  necesidad:
    'Dos archivos que hablan de la misma función tienen que decir lo mismo de ella. Si cada uno copia la declaración a mano, un día una copia se queda atrás.',
  definicion:
    'Un archivo con las declaraciones, los tipos y las [[macro|macros]] que comparten varias [[unidad-de-traduccion|unidades de traducción]]. Cada una lo pide con `#include`, y el [[preprocesador]] pega allí su texto.',
  frontera:
    'Para el compilador no es nada especial. Es texto, y podría llevar cualquier cosa. Que solo tenga declaraciones es una costumbre, y la impone lo que pasa al enlazar cuando no se sigue. Tampoco dice en qué archivo está lo que declara.',
  falsosAmigos: [
    {
      palabra: 'header',
      idioma: 'en',
      aclaracion:
        'También es la cabecera de un paquete de red o de un archivo, los primeros bytes, que describen los que vienen detrás.',
    },
    {
      palabra: 'biblioteca',
      idioma: 'es',
      aclaracion:
        '`<math.h>` es una cabecera y solo presenta `hypotf`. Sus instrucciones están en la biblioteca, que se pide aparte, con `-lm`.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un `.h`. Las del sistema se piden entre `<` y `>`, y las tuyas entre comillas.',
      codigo: '#include <math.h>\n#include "particulas.h"',
    },
    cpp: {
      como: 'Igual, y las de la biblioteca de C++ no llevan extensión, como `<vector>`. Las plantillas suelen ir enteras en la cabecera. Desde C++20 se puede además importar.',
    },
    java: {
      noExiste: 'El compilador saca lo que necesita de los `.class` o de los otros `.java`.',
    },
    python: {
      noExiste:
        'Se importa el propio módulo. Los archivos `.pyi`, que solo tienen tipos, se le parecen, pero los lee el comprobador de tipos y nadie más.',
    },
    rust: {
      noExiste: 'Lo que se ofrece a los demás lleva `pub` en su propio archivo.',
    },
    cuda: {
      como: 'Como en C++. Una función que se quiera usar en la CPU y en la GPU se escribe en ella con `__host__ __device__`.',
    },
  },
  vecinos: [
    {
      termino: 'declaracion',
      vinculo: 'presupone',
      explicacion: 'Es sobre todo una lista de ellas.',
    },
    {
      termino: 'modulo',
      vinculo: 'alternativa-a',
      explicacion:
        'Un módulo de C++ se compila una vez y dice qué ofrece. La cabecera se vuelve a leer en cada unidad.',
    },
    {
      termino: 'guarda-de-inclusion',
      vinculo: 'presupone',
      explicacion: 'Casi todas llevan una para que no moleste incluirlas dos veces.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.10.3' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'SF.2 y SF.5' },
  ],
});
