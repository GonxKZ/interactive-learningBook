import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ffi',
  nombre: 'FFI',
  ingles: 'foreign function interface',
  variantes: ['interfaz de funciones externas', 'foreign function interface'],
  necesidad:
    'Hay décadas de bibliotecas escritas en C, y reescribirlas en cada lenguaje es tirar el trabajo. Pero cada lenguaje guarda sus datos y llama a sus funciones a su manera.',
  definicion:
    'La parte de un lenguaje que sirve para llamar a funciones compiladas desde otro. Convierte los argumentos a lo que espera el otro lado, coloca cada uno en su registro según la [[abi|ABI]] de C y convierte el resultado de vuelta.',
  frontera:
    'Se cree lo que se le declara. En una biblioteca compartida no queda ni el tipo de los argumentos ni la forma de las estructuras, así que nadie puede comprobar si la declaración es correcta. Tampoco reparte la memoria. Quién libera cada cosa se acuerda aparte.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Es a él a quien llaman los demás, y su propia ABI es la que se usa para hacerlo.' },
    cpp: {
      como: 'Con `extern "C"` declara funciones de C o publica las suyas sin decorar.',
      codigo: 'extern "C" float rapidez(const Particula *p);',
    },
    java: { como: 'Con el paquete `java.lang.foreign`, definitivo desde Java 22. Antes, con JNI.' },
    python: {
      como: 'Con el módulo `ctypes`, de la biblioteca estándar, o con un módulo compilado.',
      codigo: "fisica = CDLL('./libfisica.so')\nfisica.rapidez.restype = c_float",
    },
    rust: {
      como: 'Con un bloque `extern "C"`. Llamar a lo que hay dentro es `unsafe`.',
      codigo: 'unsafe extern "C" {\n    fn rapidez(p: *const Particula) -> f32;\n}',
    },
    cuda: {
      noExiste: 'El código de la GPU no puede llamar a bibliotecas del sistema.',
    },
  },
  vecinos: [
    { termino: 'abi', vinculo: 'presupone', explicacion: 'Las dos partes se encuentran en la de C.' },
    {
      termino: 'biblioteca-compartida',
      vinculo: 'presupone',
      explicacion: 'Es lo que suele haber al otro lado, y se abre mientras el programa corre.',
    },
  ],
  citas: [
    { recurso: '10-2026-rustonomicon-print', lugar: '«Foreign Function Interface»' },
    { recurso: '09-2024-jep-454-foreign-function-memory-api', lugar: '«Summary»' },
  ],
});
