import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'entorno-anfitrion',
  nombre: 'entorno anfitrión',
  ingles: 'hosted environment',
  variantes: ['hosted'],
  necesidad:
    'Un mismo programa en C puede contar con `printf`, `malloc` y los archivos en un ordenador, y no encontrar nada de eso en un chip. La norma necesitaba decir con qué puede contar quien escribe en cada caso.',
  definicion:
    'El de una implementación de C o de C++ que da la biblioteca estándar completa y en la que el programa empieza por la función `main`.',
  frontera:
    'Casi siempre hay un sistema operativo debajo, pero la definición no lo pide. Lo que la norma exige es la biblioteca entera y un arranque por `main`, los dé quien los dé.',
  falsosAmigos: [
    {
      palabra: 'host',
      idioma: 'en',
      aclaracion:
        'En la compilación cruzada, *host* es la máquina en la que se ejecuta el compilador, y *target*, aquella para la que compila. En CUDA, *host* es la CPU que manda trabajo a la GPU. Ninguna de las dos habla de la biblioteca.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La macro `__STDC_HOSTED__` vale 1. El programa empieza en `main` y puede usar todas las cabeceras de la norma.',
      codigo: '#if __STDC_HOSTED__\n#include <stdio.h>   /* solo si hay biblioteca */\n#endif',
    },
    cpp: {
      como: 'Tiene la misma división. La macro se llama igual, y en un entorno anfitrión están todas las cabeceras de la biblioteca.',
    },
    java: {
      noExiste:
        'La norma de Java no separa dos clases de entorno. Un programa de Java cuenta con su máquina virtual y con su biblioteca.',
    },
    python: {
      noExiste:
        'El lenguaje no hace esta distinción. Cuenta con su intérprete y con la biblioteca que lo acompaña.',
    },
    rust: {
      como: 'No usa esta palabra. Lo que corresponde es un programa que se enlaza con `std`, que es lo que ocurre si no se dice nada.',
    },
    cuda: {
      como: 'El código de la CPU está en un entorno anfitrión corriente. El de la GPU no tiene a mano toda la biblioteca de C++.',
    },
  },
  vecinos: [
    {
      termino: 'entorno-autonomo',
      vinculo: 'se-distingue-de',
      explicacion:
        'En el autónomo, la implementación solo está obligada a dar una parte pequeña de la biblioteca, y ella decide por qué función se empieza.',
    },
    {
      termino: 'biblioteca-estandar',
      vinculo: 'presupone',
      explicacion: 'Lo que lo define es que la biblioteca esté entera.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§4, párr. 7' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§16.4.2.5' },
  ],
});
