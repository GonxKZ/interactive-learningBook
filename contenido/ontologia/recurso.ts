import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recurso',
  nombre: 'recurso',
  ingles: 'resource',
  variantes: ['recursos'],
  necesidad:
    'Un programa que olvida cerrar archivos deja de poder abrirlos, y ningún detector de fugas de memoria dice nada, porque no se ha perdido memoria. Hacía falta una palabra para todo lo que se puede perder así.',
  definicion:
    'Algo que un programa consigue de otro, que hay en cantidad limitada y que tiene que liberar cuando acaba con ello. La memoria dinámica es uno. También lo son un archivo abierto, un cerrojo echado, una conexión o una transacción a medias.',
  frontera:
    'Hay cosas que se deshacen igual y no se agotan, como un modo de imprimir o el directorio en el que se está. Se pueden tratar con las mismas herramientas. Lo que no es un recurso es el resultado de una cuenta, que nadie espera que vuelva.',
  falsosAmigos: [
    {
      palabra: 'recurso',
      idioma: 'es',
      aclaracion:
        'En una web es lo que hay detrás de una dirección. En un juego o en una aplicación, un archivo de imagen o de sonido que viaja con el programa. Aquí es algo que hay que liberar.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Los da y los recoge un par de funciones, como `malloc` y `free`, `open` y `close` o `mtx_lock` y `mtx_unlock`. Que se llame a la segunda depende de quien escribe.',
    },
    cpp: {
      como: 'Se le da a un objeto cuyo destructor lo libera. La biblioteca trae clases para la memoria, los archivos y los cerrojos.',
      codigo: 'std::ifstream notas{"notas.txt"}; // se cierra solo',
    },
    java: {
      como: 'La memoria la recoge el recolector. Los demás tienen un método `close()` y se usan dentro de un `try` con recursos.',
      codigo: 'try (var lector = Files.newBufferedReader(ruta)) {\n    // …\n}',
    },
    python: {
      como: 'CPython cierra un archivo cuando desaparece la última referencia a él, y otras implementaciones pueden tardar más. Con `with` el momento está fijado.',
      codigo: 'with open("notas.txt") as notas:\n    ...',
    },
    rust: { como: 'Cada valor tiene un dueño, y al acabar se ejecuta su `drop`.' },
    cuda: {
      como: 'La memoria de la GPU se pide y se libera con llamadas de C, `cudaMalloc` y `cudaFree`. Quien quiera que se libere sola tiene que envolverla en una clase.',
    },
  },
  vecinos: [
    {
      termino: 'raii',
      vinculo: 'se-distingue-de',
      explicacion: 'El recurso es lo que hay que liberar. RAII es una manera de asegurarse de que se libera.',
    },
    {
      termino: 'fuga-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que pasa cuando se pierde uno de ellos, la memoria.',
    },
  ],
  citas: [
    { recurso: '07-paper-2001-stroustrup-exception-safety', lugar: '§2, p. 2' },
    { recurso: '07-paper-2015-stroustrup-resource-model', lugar: 'p. 3' },
  ],
});
