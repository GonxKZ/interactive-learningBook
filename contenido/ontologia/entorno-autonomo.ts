import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'entorno-autonomo',
  nombre: 'entorno autónomo',
  ingles: 'freestanding environment',
  variantes: ['freestanding'],
  necesidad:
    'Los núcleos de los sistemas operativos y los programas de los microcontroladores se escriben en C sin que haya nadie que dé archivos, memoria dinámica ni una pantalla. Hacía falta decir qué parte del lenguaje y de la biblioteca sigue en pie.',
  definicion:
    'El de una implementación de C o de C++ en la que el programa puede ejecutarse sin ayuda de un sistema operativo. La implementación decide cómo se llama la función por la que se empieza y qué biblioteca da, a partir de un mínimo que fija la norma.',
  frontera:
    'El mínimo se le pide a la implementación entera, con su compilador y su biblioteca. Clang con `-ffreestanding` no trae `memcpy`, aunque C23 obligue a que la haya, porque espera que la ponga la biblioteca que lo acompañe. Y aunque el programa no la use, el compilador puede necesitarla.',
  falsosAmigos: [
    {
      palabra: 'freestanding function',
      idioma: 'en',
      aclaracion:
        'En los textos de C++ también se llama así a una función que no es miembro de ninguna clase. No tiene que ver con el sistema operativo.',
    },
    {
      palabra: 'standalone',
      idioma: 'en',
      aclaracion:
        'Se dice de un programa que no necesita instalar nada más, como un ejecutable con todas sus bibliotecas dentro. Ese programa puede depender del sistema operativo para todo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'C17 pide nueve cabeceras de tipos y constantes. C23 añade `<stdbit.h>`, casi toda `<string.h>` y la función `memalignment`. GCC y Clang entran en este modo con `-ffreestanding`, y `__STDC_HOSTED__` vale 0.',
      codigo:
        '#include <stdint.h>   /* siempre */\n#include <string.h>   /* desde C23, salvo seis funciones */',
    },
    cpp: {
      como: 'Va creciendo en cada edición. C++20 pide 19 cabeceras, C++23, 26, y el borrador de C++26, 48, entre ellas parte de `<algorithm>`, `<optional>` y `<cstring>`.',
    },
    java: {
      noExiste:
        'La norma de Java no tiene un modo sin su biblioteca. Hace falta una máquina virtual que cargue las clases y recoja la memoria.',
    },
    python: {
      noExiste:
        'El lenguaje no lo distingue. Hace falta un intérprete en marcha para ejecutar cualquier línea.',
    },
    rust: {
      como: 'Con el atributo `#![no_std]`, el programa se enlaza con `core` en lugar de con `std`. Se pierden los archivos, los hilos y los tipos que piden memoria, como `String` y `Vec`.',
      codigo: '#![no_std]\n\npub fn mayor(v: &[i32]) -> Option<&i32> {\n    v.iter().max()\n}',
    },
    cuda: {
      noExiste:
        'No es una división de CUDA. En el código de la GPU no hay archivos ni toda la biblioteca de C++, y qué se puede usar lo dice su guía de programación.',
    },
  },
  vecinos: [
    {
      termino: 'entorno-anfitrion',
      vinculo: 'se-distingue-de',
      explicacion: 'El anfitrión da la biblioteca entera y empieza por `main`.',
    },
    {
      termino: 'microcontrolador',
      vinculo: 'se-distingue-de',
      explicacion:
        'Uno es una clase de implementación del lenguaje y el otro, un chip. El núcleo de Linux se compila en modo autónomo y no va en ningún microcontrolador.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§4, párr. 7, y §5.1.2.2' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§16.4.2.5, tabla 27' },
    { recurso: 'rust-2026-embedonomicon', lugar: 'What does #![no_std] mean?' },
  ],
});
