import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-funciones',
  nombre: 'tabla de funciones',
  ingles: 'function table',
  variantes: ['tablas de funciones', 'function table', 'dispatch table'],
  necesidad:
    'Según un número hay que hacer una cosa u otra, y con un `switch` cada caso nuevo se escribe en el bucle que las hace todas.',
  definicion:
    '[[array|Array]] de [[puntero-a-funcion|punteros a función]], todas con los mismos parámetros. El número se usa como índice, y se llama a la función que haya en ese sitio.',
  frontera:
    'Un número que se salga del array hace saltar a cualquier parte, y nadie lo comprueba. El compilador no suele poder meter en el bucle el código de la función, y el procesador tiene que adivinar a cuál se va a llamar.',
  falsosAmigos: [
    {
      palabra: 'jump table',
      idioma: 'en',
      aclaracion:
        'La hace el compilador para un `switch`, con direcciones que están dentro de una misma función. La de funciones la escribe quien programa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un array de punteros a función, casi siempre `const`.',
      codigo: 'static void (*const mover[])(struct particula *) = {\n    mover_chispa, mover_humo,\n};',
    },
    cpp: { como: 'Igual que en C. Con `constexpr` está hecha antes de arrancar el programa.' },
    java: { como: 'Un array o un `EnumMap` de lambdas.' },
    python: {
      como: 'Un diccionario con funciones.',
      codigo: "MOVER = {'chispa': mueve_chispa, 'humo': mueve_humo}",
    },
    rust: { como: 'Un array de `fn(&mut Particula)`. Lo corriente es un `match`.' },
    cuda: {
      como: 'Se puede, con direcciones de funciones `__device__` tomadas en la GPU. Las de la CPU no valen allí.',
    },
  },
  vecinos: [
    {
      termino: 'vtable',
      vinculo: 'se-distingue-de',
      explicacion:
        'La tabla virtual tiene una fila por función y hay una para cada clase. La de funciones tiene una fila por clase, y hay una sola para una operación.',
    },
    {
      termino: 'tabla-de-saltos',
      vinculo: 'se-distingue-de',
      explicacion: 'La tabla de saltos tiene direcciones de trozos de código dentro de una función.',
    },
    {
      termino: 'puntero-a-funcion',
      vinculo: 'presupone',
      explicacion: 'Cada sitio de la tabla guarda uno.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_2014_nystrom_gpp_type_object',
      lugar: '«It’s harder to define behavior for each type»',
    },
  ],
});
