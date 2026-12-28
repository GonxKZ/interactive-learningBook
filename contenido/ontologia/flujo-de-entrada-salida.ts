import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'flujo-de-entrada-salida',
  nombre: 'flujo de entrada y salida',
  ingles: 'I/O stream',
  variantes: [
    'flujos de entrada y salida',
    'flujo de entrada',
    'flujo de salida',
    'I/O stream',
    'I/O streams',
    'InputStream',
    'OutputStream',
  ],
  necesidad:
    'Un programa lee igual de un archivo, de una conexión o del teclado, y a veces lo que llega no cabe en la memoria. Hace falta una sola manera de pedir los datos poco a poco.',
  definicion:
    'Un objeto por el que se leen o se escriben datos por orden, unos pocos cada vez, sin tenerlos todos en la memoria.',
  frontera:
    'No es la [[tuberia-de-stream|tubería]] de `java.util.stream`, aunque en inglés las dos se llamen *stream*. Un flujo da bytes o letras y suele tener detrás algo que hay que cerrar.',
  falsosAmigos: [
    {
      palabra: 'stream',
      idioma: 'en',
      aclaracion:
        'En Java es también una fila de operaciones sobre los elementos de una colección, y en HTTP/2, una petición con su respuesta dentro de una conexión compartida.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es un `FILE *`. Lleva su búfer dentro, y no hace falta ponerle otra capa.',
      codigo: 'FILE *f = fopen("nota.txt", "r");',
    },
    cpp: {
      como: 'Los de `<iostream>`. Las capas son otras, porque el búfer es un objeto aparte que el flujo lleva dentro.',
      codigo: 'std::ifstream f{"nota.txt"};',
    },
    java: {
      como: '`InputStream` y `OutputStream` son de bytes. `Reader` y `Writer`, de letras.',
      codigo: 'InputStream f = new FileInputStream("nota.txt");',
    },
    python: {
      como: 'Lo que devuelve `open`. Con `"rb"` da bytes, y sin la `b`, texto.',
      codigo: 'f = open("nota.txt", encoding="utf-8")',
    },
    rust: {
      como: 'Cualquier tipo que cumpla el rasgo `Read` o el rasgo `Write`. El búfer se añade con una capa.',
      codigo: 'let f = BufReader::new(File::open("nota.txt")?);',
    },
    cuda: { noExiste: 'Una función que corre en la GPU no abre archivos. Los lee el programa de la CPU.' },
  },
  vecinos: [
    {
      termino: 'descriptor-de-archivo',
      vinculo: 'se-implementa-con',
      explicacion: 'El flujo que lee de un archivo lleva dentro el número que le dio el sistema al abrirlo.',
    },
    {
      termino: 'tuberia-de-stream',
      vinculo: 'se-distingue-de',
      explicacion: 'La tubería lleva objetos de una operación a otra, y no abre ni cierra nada.',
    },
  ],
  citas: [
    {
      recurso: '09-2022-eck-introduction-to-programming-using-java-9th-edition',
      lugar: '§11.1, pp. 565 a 567',
    },
  ],
});
