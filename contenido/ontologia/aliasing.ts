import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aliasing',
  nombre: 'aliasing',
  ingles: 'aliasing',
  variantes: [],
  necesidad:
    'Al ver dos punteros, ni quien lee el programa ni el compilador saben si escribir por uno cambia lo que se lee por el otro. De esa duda depende que se pueda guardar un valor en un registro o que haya que volver a leerlo.',
  definicion:
    'Situación en la que dos expresiones distintas dan acceso al mismo sitio de la memoria, entero o en parte. Cada una es un *alias* de la otra.',
  frontera:
    'No es un error. Dos punteros que solo leen el mismo dato no molestan a nadie, y lo delicado empieza cuando por uno se escribe. Tampoco hace falta que apunten a la misma dirección, porque basta con que lo que abarcan se solape.',
  falsosAmigos: [
    {
      palabra: 'aliasing',
      idioma: 'en',
      aclaracion:
        'En gráficos y en sonido, *aliasing* es el defecto que aparece al tomar muy pocas muestras, el de los bordes en escalera. No tiene nada que ver con los punteros.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Dos punteros del mismo tipo pueden ser alias, y el compilador tiene que contar con ello salvo que demuestre lo contrario o se lo prometan con `restrict`.',
      codigo: 'int x = 1;\nint *p = &x;\nint *q = &x;   /* *p y *q son alias */',
    },
    cpp: {
      como: 'Como en C, y además con referencias, porque `int &r = x;` hace de `r` un alias de `x` a propósito.',
    },
    java: {
      como: 'Dos variables pueden referirse al mismo objeto, y lo que se cambia por una se ve por la otra. Dos variables locales de tipo `int` nunca son alias.',
    },
    python: {
      como: 'Es lo que hace el signo igual. Después de `b = a` hay dos nombres para el mismo objeto, y si es una lista, cambiarla por uno se nota en el otro.',
    },
    rust: {
      como: 'El compilador lo vigila. Puede haber muchas referencias que lean o una sola que escriba, y así una `&mut` no tiene alias mientras se usa. `sumar(&mut v, &v[0])` no compila.',
    },
    cuda: {
      como: 'El mismo problema que en C, con el añadido de que miles de hilos leen y escriben a la vez. NVIDIA recomienda `__restrict__` cuando los datos no se pisan.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'Hay alias cuando dos caminos llevan al mismo objeto.',
    },
    {
      termino: 'restrict',
      vinculo: 'se-distingue-de',
      explicacion:
        '`restrict` es la promesa de que, por ese puntero, el aliasing que molesta no va a ocurrir.',
    },
  ],
  citas: [
    { recurso: '10-2026-rustonomicon-print', lugar: 'Aliasing' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.4.1.4' },
  ],
});
