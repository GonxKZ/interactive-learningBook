import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'preprocesador',
  nombre: 'preprocesador',
  ingles: 'preprocessor',
  variantes: ['preprocesar', 'preprocesado', 'cpp'],
  necesidad:
    'Dos archivos de C necesitan las mismas declaraciones, y el lenguaje no tenía manera de pedírselas a un tercero. También hace falta que un mismo texto sirva para dos sistemas que no se parecen.',
  definicion:
    'La parte de la traducción de C y C++ que cumple las líneas que empiezan por `#`. Pega archivos, cambia unas fichas por otras y quita trozos. Trabaja antes que el [[compilador]] propiamente dicho, y lo que deja es la [[unidad-de-traduccion|unidad de traducción]].',
  frontera:
    'No sabe C. No conoce los tipos, ni las variables, ni dónde empieza una función. Por eso no puede contestar a `#if sizeof(int) == 4`. Tampoco trabaja con letras sueltas, porque para entonces el texto ya está cortado en fichas.',
  falsosAmigos: [
    {
      palabra: 'cpp',
      idioma: 'en',
      aclaracion:
        'El programa `cpp` es el preprocesador de C, *C preprocessor*. La extensión `.cpp` es de C++, *C plus plus*.',
    },
    {
      palabra: 'preprocesar datos',
      idioma: 'es',
      aclaracion:
        'En estadística y en aprendizaje automático es limpiar los datos antes de usarlos. No tiene que ver con este.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Sus directivas son `#include`, `#define`, `#if`, `#embed` y unas pocas más. `gcc -E` enseña lo que deja.',
      codigo: '#include "particulas.h"\n#if GRAVEDAD > 9\n    /* … */\n#endif',
    },
    cpp: {
      como: 'Es casi el mismo. Reconoce además las líneas que empiezan por `import` y `module`, que tiene que ver para saber qué macros llegan.',
    },
    java: {
      noExiste:
        '`import` solo sirve para escribir los nombres más cortos. Las diferencias entre sistemas se resuelven con `if` corrientes al ejecutar.',
    },
    python: {
      noExiste: '`import` es una sentencia, y se ejecuta como las demás cuando el programa pasa por ella.',
    },
    rust: {
      noExiste:
        'Sus [[macro|macros]] trabajan con fichas dentro del propio compilador. Los trozos que dependen del sistema se eligen con el atributo `#[cfg(…)]`.',
    },
    cuda: {
      como: 'Es el del compilador de C++ que usa `nvcc`. Hay macros propias, como `__CUDA_ARCH__`, para saber si el trozo se está compilando para la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'macro',
      vinculo: 'presupone',
      explicacion: 'Sustituir macros es una de las cosas que hace.',
    },
    {
      termino: 'compilador',
      vinculo: 'parte-de',
      explicacion:
        'En GCC y en Clang está dentro del mismo programa que traduce. Al principio era uno aparte, que se podía no usar.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.10, y §5.1.1.2, fase 4' },
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'pág. 8' },
  ],
});
