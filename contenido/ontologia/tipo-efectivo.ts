import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-efectivo',
  nombre: 'tipo efectivo',
  ingles: 'effective type',
  variantes: ['effective type'],
  necesidad:
    'La memoria que da `malloc` llega sin tipo y se puede usar para cualquier cosa. Para poder decir qué accesos son correctos hace falta saber qué hay en ella en cada momento, aunque nadie lo haya declarado.',
  definicion:
    'El tipo que la norma de C atribuye a un [[objeto]] cada vez que se accede a su valor. Si el objeto se declaró, es el de su declaración. Si está en memoria sin tipo declarado, es el de la última escritura, y si se copió ahí con `memcpy`, el del objeto del que salieron los bytes.',
  frontera:
    'No está guardado en ninguna parte: ningún byte lo lleva escrito y el programa no puede preguntarlo. Tampoco coincide siempre con el tipo del puntero, y cuando no coincide es cuando hace falta la lista de accesos permitidos. Una escritura hecha con un tipo carácter no lo cambia.',
  falsosAmigos: [
    {
      palabra: 'tipo dinámico',
      idioma: 'es',
      aclaracion:
        'Es el que usa la regla de C++, y significa el tipo del objeto que de verdad hay detrás de la expresión. En C++ una escritura no basta para cambiarlo, porque antes hay que crear otro objeto.',
    },
    {
      palabra: 'tipado dinámico',
      idioma: 'es',
      aclaracion:
        'El de Python, donde cada valor lleva su tipo consigo mientras el programa corre. El tipo efectivo de C no está en la memoria y nadie lo comprueba.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Cada acceso al valor de un objeto se juzga con su tipo efectivo. Una variable conserva el de su declaración, y la memoria de `malloc` toma el de cada escritura.',
      codigo:
        'void *p = malloc(4);\n*(int *)p = 7;        /* tipo efectivo: int */\n*(float *)p = 2.5f;   /* tipo efectivo: float */',
    },
    cpp: {
      como: 'La norma no usa esta idea. Habla del tipo del objeto que existe en ese sitio, y para que haya un `float` donde había un `int` hay que crearlo, por ejemplo con `new (p) float`.',
    },
    java: {
      noExiste:
        'No hay memoria sin tipo ni manera de mirar un objeto como si fuera de otra clase: una conversión equivocada lanza `ClassCastException`.',
    },
    python: {
      noExiste:
        'Cada objeto lleva consigo su tipo y se puede preguntar con `type`. No hace falta deducirlo de quién escribió el último.',
    },
    rust: {
      noExiste:
        'Lo que se vigila es quién tiene permiso para acceder. Dentro de `unsafe` se puede escribir en el mismo sitio un `i32` y luego un `f32` con punteros crudos, siempre que la dirección esté alineada.',
    },
    cuda: {
      como: 'El código del dispositivo es C++ y sigue su regla: cuenta el objeto que hay en la memoria, con independencia de en qué memoria esté.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'Es siempre el tipo de un objeto en el momento de un acceso.',
    },
    {
      termino: 'tipo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El tipo de una expresión se sabe leyendo el programa. El efectivo es del objeto, y en la memoria dinámica depende de qué se haya ejecutado antes.',
    },
    {
      termino: 'aliasing-estricto',
      vinculo: 'se-distingue-de',
      explicacion:
        'El tipo efectivo dice de qué tipo es el objeto. El aliasing estricto es lo que se permite suponer a partir de ahí.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.1, párr. 6' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.2.1, párr. 11' },
  ],
});
