import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'restrict',
  nombre: 'restrict',
  ingles: 'restrict',
  variantes: [],
  necesidad:
    'Quien escribe una función sabe a menudo que los dos arrays que recibe no se pisan. El compilador solo ve dos direcciones, y sin manera de decírselo genera código para un caso que no va a darse.',
  definicion:
    'Calificador que se pone a un puntero en C desde C99. Promete que, mientras dure el bloque en el que está declarado, si un objeto al que se llega con él se modifica, todos los accesos a ese objeto se hacen a partir de ese puntero.',
  frontera:
    'Es una promesa del programador que nadie comprueba. Si es falsa, el comportamiento es indefinido. Si se quita de un programa correcto, el programa sigue haciendo lo mismo, quizá más despacio. No prohíbe que dos punteros `restrict` lean el mismo dato si nadie lo modifica.',
  falsosAmigos: [
    {
      palabra: 'const',
      idioma: 'en',
      aclaracion:
        '`const` impide escribir a través de ese puntero, y el compilador lo hace cumplir. No dice si otro puede escribir en el mismo sitio, que es de lo que habla `restrict`.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe después del asterisco. Lo llevan muchas funciones de la biblioteca, entre ellas `memcpy`, y `memmove` no, porque admite que las dos zonas se pisen.',
      codigo: 'void sumar(int *restrict v, const int *restrict n, int cuantos);',
    },
    cpp: {
      noExiste: 'La norma de C++ no lo tiene. GCC, Clang y MSVC ofrecen `__restrict` como extensión.',
    },
    java: {
      noExiste: 'No hay forma de prometerlo. La máquina virtual lo deduce o lo comprueba por su cuenta.',
    },
    python: { noExiste: 'El lenguaje no tiene nada parecido, porque no hay punteros que calificar.' },
    rust: {
      como: 'No hace falta escribirlo. Una referencia `&mut` ya implica que nadie más usa el dato mientras tanto, y el compilador lo comprueba.',
    },
    cuda: {
      como: '`__restrict__`, que `nvcc` admite en los punteros de una función y que hace el mismo trabajo.',
    },
  },
  vecinos: [
    {
      termino: 'aliasing',
      vinculo: 'presupone',
      explicacion: 'Solo tiene sentido porque dos punteros pueden llegar al mismo objeto.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.4.2, párr. 4' },
    { recurso: '04-especificacion-2003-wg14-c99-rationale', lugar: '§6.7.3.1' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.4.1.4' },
  ],
});
