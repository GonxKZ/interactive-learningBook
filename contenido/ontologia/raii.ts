import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'raii',
  nombre: 'RAII',
  ingles: 'resource acquisition is initialization',
  variantes: [
    'adquirir un recurso es inicializar',
    'resource acquisition is initialization',
    'adquisición de recursos es inicialización',
  ],
  necesidad:
    'En una función con cinco salidas hay que acordarse cinco veces de liberar lo que se ha conseguido, y una excepción es una salida que no se ve en el texto. El lenguaje ya sabe por dónde se sale de cada bloque. Faltaba encargarle la limpieza.',
  definicion:
    'Darle un [[recurso]] a un objeto para que dure lo mismo que él. El constructor lo consigue y el destructor lo libera. Como el lenguaje destruye las variables de un bloque al salir de él, por el final, por un `return` o por una excepción, el recurso se libera por todos esos caminos sin que nadie lo escriba.',
  frontera:
    'Decide quién libera y cuándo. No impide que otro se quede con un puntero o con un número que apunta a lo que ya se ha liberado. Tampoco sirve de nada si el programa acaba sin salir de los bloques, con `std::exit`, con `std::abort` o con una excepción que nadie atiende.',
  falsosAmigos: [
    {
      palabra: 'initialization',
      idioma: 'en',
      aclaracion:
        'El nombre habla de la mitad que menos importa. Lo que resuelve el problema es la destrucción, y por eso hay quien lo llama «gestión de recursos atada al ámbito».',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'No hay destructores. Se limpia con `goto` a una etiqueta o con la extensión `cleanup` de GCC y Clang. La especificación técnica de `defer` lo pondrá en el lenguaje, y habrá que escribirlo en cada uso.',
    },
    cpp: {
      como: 'Es la manera corriente de trabajar. Lo hacen `std::vector`, `std::string`, `std::ofstream`, `std::lock_guard` y `std::unique_ptr`.',
      codigo: 'std::lock_guard guardian{cerrojo};\n// al salir del bloque, se abre',
    },
    java: {
      noExiste:
        'Los objetos no tienen destructor. El `try` con recursos llama a `close()` al salir del bloque, si quien escribe se acuerda de usarlo.',
    },
    python: {
      noExiste:
        'Un objeto no se destruye en un momento fijado por el lenguaje. Se usa `with`, que llama a `__exit__` al salir del bloque.',
    },
    rust: {
      como: 'Funciona como en C++, con el rasgo `Drop`. El compilador impide además usar lo que ya se ha liberado.',
      codigo: 'impl Drop for Puerta {\n    fn drop(&mut self) { /* liberar */ }\n}',
    },
    cuda: {
      como: 'Sirve en el código de la CPU. `cudaMalloc` y `cudaFree` son funciones de C, y la clase que las junte la escribe cada uno.',
    },
  },
  vecinos: [
    { termino: 'recurso', vinculo: 'presupone', explicacion: 'Es lo que se ata al objeto.' },
    {
      termino: 'destructor',
      vinculo: 'se-implementa-con',
      explicacion:
        'El destructor es la función que libera. Que se ejecute siempre al salir del bloque lo garantiza el lenguaje.',
    },
    {
      termino: 'desenrollado-de-pila',
      vinculo: 'presupone',
      explicacion: 'Es lo que hace que funcione también cuando se sale por una excepción.',
    },
  ],
  citas: [
    { recurso: '07-paper-1989-koenig-stroustrup-exceptions', lugar: '§6, pp. 11 y 12' },
    { recurso: '07-paper-2001-stroustrup-exception-safety', lugar: '§3, p. 3' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'R.1 y E.6' },
  ],
});
