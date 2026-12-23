import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'copia-cero',
  nombre: 'copia cero',
  ingles: 'zero-copy',
  variantes: ['zero-copy', 'zero copy'],
  necesidad:
    'Un servidor que manda archivos copia cada byte del núcleo al programa y otra vez al núcleo, sin mirarlo. Con archivos grandes el procesador se pasa el día copiando.',
  definicion:
    'Llevar datos de un sitio a otro sin que el procesador los copie entre el núcleo y el programa. En vez de los bytes se pasa la dirección de las páginas donde están. En Linux lo hacen `sendfile` y `splice`, si el destino sabe.',
  frontera:
    'No quiere decir ninguna copia. El disco sigue dejando los bytes en la memoria y la tarjeta de red sigue leyéndolos. A cambio, los datos no se pueden cambiar hasta que el otro lado los haya leído. Con envíos pequeños cuesta más organizarlo que copiar.',
  falsosAmigos: [
    {
      palabra: 'zero-copy memory',
      idioma: 'en',
      aclaracion:
        'En CUDA es memoria de la CPU que la GPU lee por el bus mientras trabaja, sin traerla antes a la suya. También ahorra una copia, y es otra.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con llamadas de Linux como `sendfile`, `splice` o `send` con `MSG_ZEROCOPY`.',
      codigo: 'sendfile(cliente, archivo, &desde, cuantos);',
    },
    cpp: { como: 'Con las mismas llamadas que en C.' },
    java: {
      como: '`FileChannel.transferTo` usa `sendfile` cuando puede.',
      codigo: 'archivo.transferTo(0, archivo.size(), cliente);',
    },
    python: { como: 'El método `sendfile` de un socket usa la llamada del sistema si está disponible.' },
    rust: {
      como: 'Con la crate `libc`. En Rust 1.98, `std::io::copy` de un archivo a un socket lee y escribe a trozos.',
    },
    cuda: {
      como: 'El nombre se usa para otra cosa, la memoria de la CPU que la tarjeta lee directamente por el bus.',
    },
  },
  vecinos: [
    {
      termino: 'cache-de-paginas',
      vinculo: 'presupone',
      explicacion: 'Las páginas que se mandan son las de la caché, y no una copia suya.',
    },
    {
      termino: 'dma',
      vinculo: 'se-implementa-con',
      explicacion: 'Las copias que quedan las hacen los aparatos, sin el procesador.',
    },
  ],
  citas: [
    { recurso: 'man-pages-2026-sendfile', lugar: '«NOTES»' },
    { recurso: 'linux-2025-msg-zerocopy-6-18', lugar: '«Opportunity and Caveats»' },
    { recurso: '16_gui_1999_kegel_the_c10k_problem', lugar: '«Other tips»' },
  ],
});
