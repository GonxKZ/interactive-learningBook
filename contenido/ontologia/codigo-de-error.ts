import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-de-error',
  nombre: 'código de error',
  ingles: 'error code',
  variantes: ['códigos de error', 'código de retorno', 'error code', 'return code'],
  necesidad: 'Quien llama tiene que saber si ha ido bien, y en C no hay otra manera de decírselo.',
  definicion:
    'Valor que devuelve una función para decir si ha podido hacer su trabajo y, si no, qué ha pasado.',
  frontera:
    'Que se devuelva no quiere decir que se mire. Si nadie lo hace, el programa sigue como si todo hubiera ido bien.',
  falsosAmigos: [
    {
      palabra: 'código de salida',
      idioma: 'es',
      aclaracion: 'El número que deja un programa entero al terminar. Lo lee quien lo ha puesto en marcha.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un entero, o un puntero nulo y el motivo en `errno`.',
      codigo: 'if (fopen(ruta, "r") == NULL) perror(ruta);',
    },
    cpp: {
      como: 'Un `enum class`, o `std::error_code` si viene del sistema.',
      codigo: 'std::error_code fallo;',
    },
    java: { como: 'Se puede, y lo corriente es lanzar.' },
    python: { como: 'Se puede, y lo corriente es lanzar.' },
    rust: { como: 'El `E` de un `Result`.', codigo: 'Err(Fallo::NoSeAbre)' },
    cuda: {
      como: 'Las funciones de CUDA devuelven un `cudaError_t`.',
      codigo: 'cudaError_t e = cudaMalloc(&p, n);',
    },
  },
  vecinos: [
    {
      termino: 'excepcion',
      vinculo: 'alternativa-a',
      explicacion: 'La que no se puede ignorar sin que se acabe el programa.',
    },
    {
      termino: 'tipo-resultado',
      vinculo: 'se-distingue-de',
      explicacion: 'Lleva el código y el valor juntos.',
    },
  ],
  citas: [
    { recurso: '07-paper-1989-koenig-stroustrup-exceptions', lugar: 'pp. 19 y 20' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§19.5' },
  ],
});
