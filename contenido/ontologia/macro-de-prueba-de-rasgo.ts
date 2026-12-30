import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'macro-de-prueba-de-rasgo',
  nombre: 'macro de prueba de rasgo',
  ingles: 'feature-test macro',
  variantes: ['feature test macro', 'macro de rasgo'],
  necesidad:
    'Tu programa tiene que compilar con el GCC de este año y con el de hace cinco. Preguntar por la versión del compilador obliga a saberse de memoria qué trajo cada una, y con otro compilador ya no sirve.',
  definicion:
    'Nombre que un compilador define solo si sabe hacer una cosa concreta de C++. Casi siempre vale el año y el mes en que el comité votó esa cosa, como `202311L`.',
  frontera:
    'Dice que el compilador sabe hacerlo, no que lo tenga la edición que has pedido. Clang 21 define `__cpp_pack_indexing`, que es de C++26, aunque compiles C++20. Y que falte no quiere decir que no sepa. GCC 15.2 la compila con C++23, con un aviso, y ahí no la define.',
  falsosAmigos: [
    {
      palabra: 'feature test macro',
      idioma: 'en',
      aclaracion:
        'En los manuales de Linux, el mismo nombre se usa para `_GNU_SOURCE` y otras macros que defines tú para pedir funciones. Estas las define el compilador para contestarte.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No hay una por novedad. `__STDC_VERSION__` dice la edición, y unas pocas, como `__STDC_NO_THREADS__`, avisan de lo que falta.',
      codigo: '#ifndef __STDC_NO_THREADS__',
    },
    cpp: {
      como: 'Las del lenguaje empiezan por `__cpp_` y están definidas desde el principio. Las de la biblioteca empiezan por `__cpp_lib_` y hay que incluir `<version>`.',
      codigo: '#if __cpp_pack_indexing >= 202311L',
    },
    java: { noExiste: 'No hay preprocesador. Se elige la versión al compilar, con `--release`.' },
    python: {
      noExiste: 'Se mira `sys.version_info`, o se intenta importar lo que hace falta y se atrapa el error.',
    },
    rust: {
      noExiste: 'Cada paquete dice en `rust-version` cuál es el compilador más viejo con el que funciona.',
    },
    cuda: { como: 'Como en C++. Además, `__NVCC__` dice que quien compila es `nvcc`.' },
  },
  vecinos: [
    {
      termino: 'macro',
      vinculo: 'es-un',
      explicacion: 'Se consulta con `#if` y `#ifdef`, como cualquier otra.',
    },
    {
      termino: 'comite-wg21',
      vinculo: 'presupone',
      explicacion:
        'El número suele ser la fecha de una de sus votaciones. En junio de 2026 hubo dos cambios que tocaban la misma, y el segundo se distinguió con el mes siguiente.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§15.12, tabla 22 y §17.3.2' },
    { recurso: '07-spec-2026-gcc-cxx-status', lugar: 'columna «SD-6 Feature Test»' },
    { recurso: '07-spec-2026-wg21-n5055-editors-report', lugar: '«Multiple feature test macro increments»' },
  ],
});
